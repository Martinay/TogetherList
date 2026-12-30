package events

import (
	"context"
	"net/http"
)

// PersistedAction exposes only fixed categories to observers, never event payloads.
type PersistedAction uint8

const (
	ActionListCreated PersistedAction = iota + 1
	ActionListDeleted
	ActionParticipantAdded
	ActionListRenamed
	ActionItemAdded
	ActionItemCompleted
	ActionItemAssigned
	ActionItemTitleEdited
	ActionItemDescriptionEdited
	ActionItemReopened
)

func (s *FileEventStore) observeAppend(event Event) {
	if s.onPersist == nil {
		return
	}
	switch event.Type {
	case EventTypeListCreated:
		s.onPersist(ActionListCreated)
	case EventTypeParticipantAdded:
		s.onPersist(ActionParticipantAdded)
	case EventTypeListRenamed:
		s.onPersist(ActionListRenamed)
	case EventTypeItemAdded:
		s.onPersist(ActionItemAdded)
	case EventTypeItemAssigned:
		s.onPersist(ActionItemAssigned)
	case EventTypeItemTitleEdited:
		s.onPersist(ActionItemTitleEdited)
	case EventTypeItemDescriptionEdited:
		s.onPersist(ActionItemDescriptionEdited)
	case EventTypeItemCompleted:
		payload, ok := event.Payload.(ItemCompletedPayload)
		if !ok {
			return
		}
		if payload.IsCompleted {
			s.onPersist(ActionItemCompleted)
		} else {
			s.onPersist(ActionItemReopened)
		}
	}
}

type observerKey struct{}

// ObserveWrites binds the REST observer at route registration, never from client data.
func ObserveWrites(next http.Handler, observer func(PersistedAction)) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		next.ServeHTTP(w, r.WithContext(context.WithValue(r.Context(), observerKey{}, observer)))
	})
}

func RequestStore(r *http.Request) *FileEventStore {
	observer, _ := r.Context().Value(observerKey{}).(func(PersistedAction))
	return NewObservedStore(observer)
}

func NewObservedStore(observer func(PersistedAction)) *FileEventStore {
	store := NewFileEventStore()
	store.onPersist = observer
	return store
}
