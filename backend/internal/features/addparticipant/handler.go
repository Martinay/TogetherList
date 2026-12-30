package addparticipant

import (
	"encoding/json"
	"errors"
	"net/http"
	"slices"
	"strings"
	"time"
	"unicode/utf16"

	"backend/internal/events"

	"github.com/google/uuid"
)

func Handler(w http.ResponseWriter, r *http.Request) {
	if !events.ValidateRequestID(w, r) {
		return
	}
	listID := r.PathValue("id")
	if parsed, err := uuid.Parse(listID); err != nil || parsed.Version() != 4 {
		http.Error(w, "Invalid list ID", http.StatusBadRequest)
		return
	}

	var req struct {
		Name    string `json:"name"`
		AddedBy string `json:"addedBy"`
	}
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 8192)).Decode(&req); err != nil {
		http.Error(w, "Invalid request body", http.StatusBadRequest)
		return
	}
	req.Name = strings.TrimSpace(req.Name)
	if req.Name == "" || len(utf16.Encode([]rune(req.Name))) > 80 || req.AddedBy == "" {
		http.Error(w, "A participant name of up to 80 characters and addedBy are required", http.StatusBadRequest)
		return
	}

	store := events.NewFileEventStore()
	event := events.Event{
		ID: events.RequestID(r), Type: events.EventTypeParticipantAdded, Timestamp: time.Now().UTC(),
		Payload: events.ParticipantAddedPayload{Name: req.Name, AddedBy: req.AddedBy},
	}

	for range 5 {
		history, err := store.ReadAll(listID)
		if err == events.ErrDeleted {
			http.Error(w, "List deleted", http.StatusGone)
			return
		}
		if err != nil {
			http.Error(w, "Failed to load list", http.StatusInternalServerError)
			return
		}
		if len(history) == 0 {
			http.Error(w, "List not found", http.StatusNotFound)
			return
		}
		state, err := events.ReconstructListState(history)
		if err != nil {
			http.Error(w, "Failed to load list", http.StatusInternalServerError)
			return
		}
		if !slices.Contains(state.Participants, req.AddedBy) {
			http.Error(w, "User is not a participant of this list", http.StatusForbidden)
			return
		}
		if !slices.ContainsFunc(history, func(previous events.Event) bool { return previous.ID == event.ID }) &&
			slices.ContainsFunc(state.Participants, func(name string) bool { return strings.EqualFold(strings.TrimSpace(name), req.Name) }) {
			http.Error(w, "Participant already exists", http.StatusConflict)
			return
		}
		event.ExpectedRevision = state.Revision
		err = store.Append(listID, event)
		if errors.Is(err, events.ErrRevisionConflict) {
			continue
		}
		if err != nil {
			events.WriteAppendError(w, err, "Failed to add participant")
			return
		}
		w.WriteHeader(http.StatusCreated)
		return
	}
	http.Error(w, "List changed; try again", http.StatusServiceUnavailable)
}
