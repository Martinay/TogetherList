package observability

import (
	"context"

	"backend/internal/events"
	"go.opentelemetry.io/otel/attribute"
	"go.opentelemetry.io/otel/metric"
	sdkmetric "go.opentelemetry.io/otel/sdk/metric"
	"go.opentelemetry.io/otel/sdk/metric/metricdata"
)

func productCounters(m metric.Meter) map[events.PersistedAction]metric.Int64Counter {
	counters := make(map[events.PersistedAction]metric.Int64Counter)
	for kind, name := range map[events.PersistedAction]string{
		events.ActionListCreated:      "list.created",
		events.ActionListDeleted:      "list.deleted",
		events.ActionParticipantAdded: "participant.added",
		events.ActionListRenamed:      "list.renamed",
		events.ActionItemAdded:        "item.added",
		events.ActionItemCompleted:    "item.completion.changed",
		events.ActionItemAssigned:     "item.assignment.changed",
		events.ActionItemTitleEdited:  "item.edited",
	} {
		counters[kind], _ = m.Int64Counter("togetherlist." + name + ".count")
	}
	counters[events.ActionItemDescriptionEdited] = counters[events.ActionItemTitleEdited]
	counters[events.ActionItemReopened] = counters[events.ActionItemCompleted]
	return counters
}

func (t *Telemetry) RecordREST(kind events.PersistedAction) { t.record(kind, "rest") }
func (t *Telemetry) RecordMCP(kind events.PersistedAction)  { t.record(kind, "mcp") }

func (t *Telemetry) record(kind events.PersistedAction, source string) {
	if t == nil {
		return
	}
	if counter := t.product[kind]; counter != nil {
		attrs := []attribute.KeyValue{attribute.String("source", source)}
		switch kind {
		case events.ActionItemCompleted:
			attrs = append(attrs, attribute.String("direction", "completed"))
		case events.ActionItemReopened:
			attrs = append(attrs, attribute.String("direction", "reopened"))
		case events.ActionItemTitleEdited:
			attrs = append(attrs, attribute.String("field", "title"))
		case events.ActionItemDescriptionEdited:
			attrs = append(attrs, attribute.String("field", "description"))
		}
		counter.Add(context.Background(), 1, metric.WithAttributes(attrs...))
	}
}

// A quiet interval has no delta points. Avoid sending empty OTLP requests.
type productExporter struct{ sdkmetric.Exporter }

func (e productExporter) Export(ctx context.Context, data *metricdata.ResourceMetrics) error {
	if len(data.ScopeMetrics) == 0 {
		return nil
	}
	return e.Exporter.Export(ctx, data)
}
