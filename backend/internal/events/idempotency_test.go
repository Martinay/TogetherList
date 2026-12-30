package events

import (
	"sync"
	"sync/atomic"
	"testing"
	"time"
)

func TestIdempotentAppendConcurrentAndRestart(t *testing.T) {
	dir := t.TempDir()
	store := NewFileEventStoreWithDir(dir)
	var writes atomic.Int32
	store.onPersist = func(PersistedAction) { writes.Add(1) }
	event := Event{ID: "operation", Type: EventTypeItemAdded, Timestamp: time.Now().UTC(), Payload: ItemAddedPayload{ItemID: "item", Title: "Milk", CreatedBy: "Alex"}}
	var wg sync.WaitGroup
	for range 20 {
		wg.Add(1)
		go func() {
			defer wg.Done()
			if err := store.Append("list", event); err != nil {
				t.Error(err)
			}
		}()
	}
	wg.Wait()
	restarted := NewFileEventStoreWithDir(dir)
	restarted.onPersist = store.onPersist
	event.Timestamp = time.Now().UTC()
	if err := restarted.Append("list", event); err != nil {
		t.Fatal(err)
	}
	all, err := restarted.ReadAll("list")
	if err != nil || len(all) != 1 {
		t.Fatalf("events=%d err=%v", len(all), err)
	}
	event.Payload = ItemAddedPayload{ItemID: "item", Title: "Other", CreatedBy: "Alex"}
	if err := restarted.Append("list", event); err == nil {
		t.Fatal("expected key collision error")
	}
	if writes.Load() != 1 {
		t.Fatalf("persist notifications: %d", writes.Load())
	}
}

func TestRevisionCheckedUnderAppendLock(t *testing.T) {
	store := NewFileEventStoreWithDir(t.TempDir())
	first := Event{ID: "first", Type: EventTypeListRenamed, Payload: ListRenamedPayload{Name: "A"}}
	if err := store.Append("list", first); err != nil {
		t.Fatal(err)
	}
	next := Event{ID: "next", ExpectedRevision: "first", Type: EventTypeListRenamed, Payload: ListRenamedPayload{Name: "B"}}
	if err := store.Append("list", next); err != nil {
		t.Fatal(err)
	}
	if err := store.Append("list", next); err != nil {
		t.Fatalf("accepted retry must ignore stale revision: %v", err)
	}
	next.ID = "conflicting"
	if err := store.Append("list", next); err != ErrRevisionConflict {
		t.Fatalf("expected revision conflict, got %v", err)
	}
}

func TestOnlySuccessfulTombstoneCounts(t *testing.T) {
	store := NewFileEventStoreWithDir(t.TempDir())
	digest := []byte("digest")
	if err := store.Append("list", Event{ID: "first", Type: EventTypeListCreated, ManagementHash: digest}); err != nil {
		t.Fatal(err)
	}
	var deletes atomic.Int32
	store.onPersist = func(kind PersistedAction) {
		if kind != ActionListDeleted {
			t.Errorf("unexpected action %d", kind)
		}
		deletes.Add(1)
	}
	if err := store.Manage("list", []byte("wrong"), true); err != ErrForbidden {
		t.Fatal(err)
	}
	if err := store.Manage("list", digest, false); err != nil {
		t.Fatal(err)
	}
	var wg sync.WaitGroup
	var successes atomic.Int32
	for range 12 {
		wg.Go(func() {
			if err := store.Manage("list", digest, true); err == nil {
				successes.Add(1)
			} else if err != ErrDeleted {
				t.Error(err)
			}
		})
	}
	wg.Wait()
	if successes.Load() != 1 || deletes.Load() != 1 {
		t.Fatalf("successful deletes %d notifications %d", successes.Load(), deletes.Load())
	}
}
