package main

import (
	"context"
	"io"
	"maps"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"sync"
	"testing"

	"backend/internal/observability"

	"github.com/google/uuid"
	metrics "go.opentelemetry.io/proto/otlp/collector/metrics/v1"
	metricpb "go.opentelemetry.io/proto/otlp/metrics/v1"
	"google.golang.org/protobuf/proto"
)

type lostResponse struct {
	*httptest.ResponseRecorder
	failed bool
}

func (w *lostResponse) Write([]byte) (int, error) {
	w.failed = true
	return 0, io.ErrClosedPipe
}

func TestPersistedProductMetricsWithoutTraces(t *testing.T) {
	dir := t.TempDir()
	t.Setenv("DATA_DIR", dir)
	var mu sync.Mutex
	got := map[string]int64{}
	receiver := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == "/v1/traces" {
			t.Error("unexpected sampled trace")
		}
		if r.URL.Path != "/v1/metrics" {
			return
		}
		buf, err := io.ReadAll(r.Body)
		var batch metrics.ExportMetricsServiceRequest
		if err != nil || proto.Unmarshal(buf, &batch) != nil {
			t.Error("bad export")
			return
		}
		mu.Lock()
		defer mu.Unlock()
		for _, resource := range batch.ResourceMetrics {
			for _, scope := range resource.ScopeMetrics {
				for _, m := range scope.Metrics {
					if !strings.HasPrefix(m.Name, "togetherlist.") {
						continue
					}
					sum := m.GetSum()
					if !sum.GetIsMonotonic() || sum.GetAggregationTemporality() != metricpb.AggregationTemporality_AGGREGATION_TEMPORALITY_DELTA {
						t.Errorf("expected delta counter %s", m.Name)
					}
					for _, p := range sum.GetDataPoints() {
						if len(p.Exemplars) > 0 {
							t.Error("unexpected product exemplar")
						}
						var labels []string
						for _, attr := range p.Attributes {
							labels = append(labels, attr.Key+"="+attr.Value.GetStringValue())
						}
						sort.Strings(labels)
						got[m.Name+"/"+strings.Join(labels, ",")] += p.GetAsInt()
					}
				}
			}
		}
	}))
	defer receiver.Close()
	tel, err := observability.New(context.Background(), observability.Config{Endpoint: receiver.URL, SampleRatio: 0})
	if err != nil {
		t.Fatal(err)
	}
	handler := setupRoutesWithTelemetry(tel)
	server := httptest.NewServer(handler)
	defer server.Close()
	token := strings.Repeat("a", 64)
	call := func(method, path, body, key string, status int) {
		t.Helper()
		req, err := http.NewRequest(method, server.URL+path, strings.NewReader(body))
		if err != nil {
			t.Fatal(err)
		}
		req.Header.Set("Origin", server.URL)
		req.Header.Set("X-Source", "UNTRUSTED")
		req.Header.Set("Content-Type", "application/json")
		req.Header.Set("Idempotency-Key", key)
		req.AddCookie(&http.Cookie{Name: "tl-management", Value: token})
		res, err := server.Client().Do(req)
		if err != nil {
			t.Fatal(err)
		}
		defer res.Body.Close()
		if res.StatusCode != status {
			t.Fatalf("%s: %d want %d", path, res.StatusCode, status)
		}
	}
	id, item := uuid.NewString(), uuid.NewString()
	path := "/api/v1/list/" + id
	create := `{"name":"SECRET","creator":"Alex","managementToken":"` + token + `"}`
	// Simulate losing the response after commit, then retry over real HTTP.
	first := httptest.NewRequest("POST", server.URL+"/api/v1/list/create", strings.NewReader(create))
	first.Header.Set("Origin", server.URL)
	first.Header.Set("Idempotency-Key", id)
	lost := &lostResponse{ResponseRecorder: httptest.NewRecorder()}
	handler.ServeHTTP(lost, first)
	if !lost.failed || lost.Code != 201 {
		t.Fatal("did not lose a successful create response")
	}
	for range 2 {
		call("POST", "/api/v1/list/create", create, id, 201)
		call("POST", path+"/items", `{"title":"milk","createdBy":"Alex"}`, item, 201)
		call("GET", path, "", "", 200)
	}
	call("POST", path+"/items", `{"title":"changed","createdBy":"Alex"}`, item, 409)
	call("POST", path+"/participants", `{"name":"Sam","addedBy":"Alex"}`, "", 201)
	call("PUT", path+"/name", `{"name":"new","renamedBy":"Alex"}`, "", 200)
	base := path + "/items/" + item
	call("PUT", base+"/title", `{"newTitle":"tea"}`, "", 200)
	call("PUT", base+"/description", `{"description":"cold"}`, "", 200)
	call("PUT", base+"/assigned-to", `{"assignedTo":["Alex"]}`, "", 200)
	for _, value := range []string{"true", "false"} {
		call("PUT", base+"/completed", `{"isCompleted":`+value+`,"completedBy":"Alex"}`, "", 200)
	}
	mcpItem := func(tool, args string) {
		t.Helper()
		call("POST", "/mcp", `{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"`+tool+`","arguments":{"list_id":"`+id+`","item_id":"`+item+`",`+args+`}}}`, "", 200)
	}
	mcpItem("update_item_title", `"title":"PRIVATE"`)
	mcpItem("update_item_description", `"description":"SECRET"`)
	mcpItem("update_item_description", `"description":"PRIVATE"`)
	for _, value := range []string{"true", "false", "true"} {
		mcpItem("complete_item", `"completed":`+value+`,"completed_by":"Alex"`)
	}
	log := filepath.Join(dir, id, "events.jsonl")
	data, err := os.ReadFile(log)
	if err != nil || strings.Count(string(data), "\n") != 15 {
		t.Fatalf("unexpected history: %s %v", data, err)
	}
	call("POST", path+"/management/status", "", "", 200)
	call("DELETE", path+"/management", "", "", 204)
	call("DELETE", path+"/management", "", "", 410)
	data, err = os.ReadFile(log)
	if err != nil || string(data) != "{\"deleted\":true}\n" {
		t.Fatal("missing tombstone")
	}
	call("POST", "/mcp", `{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"create_list","arguments":{"name":"SECRET","creator":"Alex"}}}`, "", 200)
	blocked := uuid.NewString()
	if err := os.WriteFile(filepath.Join(dir, blocked), nil, 0600); err != nil {
		t.Fatal(err)
	}
	call("POST", "/api/v1/list/create", create, blocked, 500)
	if err := tel.Shutdown(context.Background()); err != nil {
		t.Fatal(err)
	}
	mu.Lock()
	defer mu.Unlock()
	want := map[string]int64{
		"togetherlist.item.edited.count/field=description,source=mcp":                2,
		"togetherlist.item.edited.count/field=title,source=mcp":                      1,
		"togetherlist.item.completion.changed.count/direction=reopened,source=mcp":   1,
		"togetherlist.item.completion.changed.count/direction=completed,source=mcp":  2,
		"togetherlist.item.edited.count/field=description,source=rest":               1,
		"togetherlist.item.edited.count/field=title,source=rest":                     1,
		"togetherlist.item.completion.changed.count/direction=reopened,source=rest":  1,
		"togetherlist.item.completion.changed.count/direction=completed,source=rest": 1,
		"togetherlist.list.created.count/source=rest":                                1,
		"togetherlist.list.created.count/source=mcp":                                 1,
		"togetherlist.list.deleted.count/source=rest":                                1,
		"togetherlist.participant.added.count/source=rest":                           1,
		"togetherlist.item.added.count/source=rest":                                  1,
		"togetherlist.item.assignment.changed.count/source=rest":                     1,
		"togetherlist.list.renamed.count/source=rest":                                1,
	}
	if !maps.Equal(got, want) {
		t.Fatalf("got %v want %v", got, want)
	}
}
