package main

import (
	"backend/internal/events"
	"github.com/google/uuid"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"testing"
)

func TestManualDeletion(t *testing.T) {
	dir := t.TempDir()
	t.Setenv("DATA_DIR", dir)
	h := setupRoutes()
	id := uuid.NewString()
	token := strings.Repeat("a", 64)
	create := "{\"creator\":\"Pat\",\"name\":\"Trip\",\"managementToken\":\"" + token + "\"}"
	call := func(method, path, body, origin string, cookie *http.Cookie, status int) *httptest.ResponseRecorder {
		r := httptest.NewRequest(method, "https://example.org/api/v1/list/"+path, strings.NewReader(body))
		r.Header.Set("Origin", origin)
		r.Header.Set("Content-Type", "application/json")
		r.Header.Set("Idempotency-Key", id)
		if cookie != nil {
			r.AddCookie(cookie)
		}
		w := httptest.NewRecorder()
		h.ServeHTTP(w, r)
		if w.Code != status {
			t.Fatalf("%s %s got %d want %d", method, path, w.Code, status)
		}
		return w
	}
	origin := "https://example.org"
	legacy := uuid.NewString()
	id, legacy = legacy, id
	call("POST", "create", `{"creator":"Pat","name":"Trip"}`, origin, nil, 201)
	call("POST", "create", create, origin, nil, 409)
	id, legacy = legacy, id
	w := call("POST", "create", create, origin, nil, 201)
	c := w.Result().Cookies()[0]
	if !c.HttpOnly || !c.Secure || c.SameSite != http.SameSiteStrictMode || c.Path != "/api/v1/list/"+id+"/management" {
		t.Fatal("cookie scope")
	}
	p := id + "/management"
	call("POST", "create", strings.Replace(create, token, strings.Repeat("b", 64), 1), origin, nil, 409)
	call("DELETE", p, "", origin, nil, 403)
	call("DELETE", p, "", "https://elsewhere.org", c, 403)
	call("DELETE", p, "", "", c, 403)
	call("DELETE", legacy+"/management", "", origin, c, 403)
	call("POST", p+"/link", "", origin, nil, 403)
	link := call("POST", p+"/link", "", origin, c, 200)
	if !strings.Contains(link.Body.String(), token) || link.Header().Get("Cache-Control") != "no-store" {
		t.Fatal("link")
	}
	if strings.Contains(call("GET", id, "", "", nil, 200).Body.String(), token) {
		t.Fatal("public leak")
	}
	var wg sync.WaitGroup
	for range 20 {
		wg.Go(func() { _ = events.NewFileEventStore().Append(id, events.Event{ID: uuid.NewString()}) })
	}
	call("DELETE", p, "", origin, c, 204)
	wg.Wait()
	call("GET", id, "", "", nil, 410)
	call("POST", "create", create, origin, nil, 410)
	call("GET", legacy, "", "", nil, 200)
	data, err := os.ReadFile(filepath.Join(dir, id, "events.jsonl"))
	if err != nil || string(data) != "{\"deleted\":true}\n" {
		t.Fatal("retained events")
	}
}

func TestLoopbackManagementCookieSecure(t *testing.T) {
	t.Setenv("DATA_DIR", t.TempDir())
	body := `{"creator":"Pat","name":"Trip","managementToken":"` + strings.Repeat("a", 64) + `"}`
	r := httptest.NewRequest(http.MethodPost, "http://localhost/api/v1/list/create", strings.NewReader(body))
	r.Header.Set("Origin", "http://localhost")
	r.Header.Set("Content-Type", "application/json")
	r.Header.Set("Idempotency-Key", uuid.NewString())
	w := httptest.NewRecorder()
	setupRoutes().ServeHTTP(w, r)
	cookies := w.Result().Cookies()
	if w.Code != http.StatusCreated || len(cookies) != 1 || !cookies[0].Secure {
		t.Fatalf("expected a Secure management cookie on loopback, got status %d and %d cookies", w.Code, len(cookies))
	}
}
