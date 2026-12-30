// Package events provides event sourcing types and storage.
package events

import "time"

// Event represents a single event in the event store.
// Events are immutable and append-only.
type Event struct {
	ManagementHash   []byte    `json:"managementHash,omitempty"`
	Deleted          bool      `json:"deleted,omitempty"`
	ExpectedRevision string    `json:"-"`
	ID               string    `json:"id"`
	Type             string    `json:"type"`
	Payload          any       `json:"payload"`
	Timestamp        time.Time `json:"timestamp"`
}

// Store defines the interface for event storage operations.
// Implementations will handle JSONL file persistence (one file per list).
type Store interface {
	// Append adds a new event to the store for a specific list.
	Append(listID string, event Event) error

	// ReadAll returns all events from the store for a specific list.
	ReadAll(listID string) ([]Event, error)

	// ReadSince returns events after the given timestamp for a specific list.
	ReadSince(listID string, since time.Time) ([]Event, error)
}
