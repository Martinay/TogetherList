package createlist

import (
	"encoding/json"
	"net/http"
	"time"

	"backend/internal/events"
	"backend/internal/features/management"

	"github.com/google/uuid"
)

// CreateListRequest represents the incoming request body.
type CreateListRequest struct {
	ManagementToken string   `json:"managementToken"`
	Name            string   `json:"name"`
	Creator         string   `json:"creator"`
	Participants    []string `json:"participants"`
}

// CreateListResponse represents the response body.
type CreateListResponse struct {
	ListID string `json:"listId"`
}

// Handler handles POST requests to create a new list.
func Handler(w http.ResponseWriter, r *http.Request) {
	if !events.ValidateRequestID(w, r) {
		return
	}
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	var req CreateListRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid request body", http.StatusBadRequest)
		return
	}

	if req.Creator == "" {
		http.Error(w, "Creator name is required", http.StatusBadRequest)
		return
	}

	if req.Name == "" {
		http.Error(w, "List name is required", http.StatusBadRequest)
		return
	}

	// Ensure creator is in participant list
	participants := req.Participants
	creatorFound := false
	for _, p := range participants {
		if p == req.Creator {
			creatorFound = true
			break
		}
	}
	if !creatorFound {
		participants = append([]string{req.Creator}, participants...)
	}

	// Validate no duplicate participants
	seen := make(map[string]bool)
	for _, p := range participants {
		if seen[p] {
			http.Error(w, "Duplicate participant names are not allowed", http.StatusBadRequest)
			return
		}
		seen[p] = true
	}

	w.Header().Set("Cache-Control", "no-store")
	digest := management.Digest(req.ManagementToken)
	if req.ManagementToken != "" && (digest == nil || !management.SameOrigin(r)) {
		http.Error(w, "Invalid management request", http.StatusForbidden)
		return
	}
	// Generate new list ID
	listID := uuid.New().String()
	if r.Header.Get("Idempotency-Key") != "" {
		listID = events.RequestID(r)
	}

	// Create and persist ListCreated event
	store := events.NewFileEventStore()
	event := events.Event{
		ManagementHash: digest,
		ID:             listID,
		Type:           events.EventTypeListCreated,
		Timestamp:      time.Now().UTC(),
		Payload: events.ListCreatedPayload{
			Name:         req.Name,
			Participants: participants,
		},
	}

	if err := store.Append(listID, event); err != nil {
		events.WriteAppendError(w, err, "Failed to create list")
		return
	}

	if digest != nil {
		management.SetCookie(w, r, listID, req.ManagementToken)
	}
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	_ = json.NewEncoder(w).Encode(CreateListResponse{ListID: listID})
}
