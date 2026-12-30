package additem

import (
	"encoding/json"
	"net/http"
	"strings"
	"time"

	"backend/internal/events"

	"github.com/google/uuid"
)

// AddItemRequest represents the incoming request body.
type AddItemRequest struct {
	Title     string `json:"title"`
	CreatedBy string `json:"createdBy"`
}

// AddItemResponse represents the response body.
type AddItemResponse struct {
	ItemID string `json:"itemId"`
}

// Handler handles POST requests to add a new item to a list.
// Expected URL pattern: /api/v1/list/{id}/items
func Handler(w http.ResponseWriter, r *http.Request) {
	if !events.ValidateRequestID(w, r) {
		return
	}
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	// Extract list ID from URL path
	listID := r.PathValue("id")
	if parsed, err := uuid.Parse(listID); err != nil || parsed.Version() != 4 {
		http.Error(w, "Invalid list ID", http.StatusBadRequest)
		return
	}

	var req AddItemRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid request body", http.StatusBadRequest)
		return
	}

	title := strings.TrimSpace(req.Title)
	if title == "" {
		http.Error(w, "Title is required", http.StatusBadRequest)
		return
	}

	createdBy := strings.TrimSpace(req.CreatedBy)
	if createdBy == "" {
		http.Error(w, "CreatedBy is required", http.StatusBadRequest)
		return
	}

	// Generate new item ID
	itemID := uuid.New().String()
	if r.Header.Get("Idempotency-Key") != "" {
		parsed, err := uuid.Parse(r.Header.Get("Idempotency-Key"))
		if err != nil || parsed.Version() != 4 {
			http.Error(w, "Invalid idempotency key", http.StatusBadRequest)
			return
		}
		itemID = parsed.String()
	}
	existing, err := events.NewFileEventStore().ReadAll(listID)
	if err == events.ErrDeleted {
		http.Error(w, "List deleted", http.StatusGone)
		return
	}
	if err != nil {
		http.Error(w, "Failed to read list", http.StatusInternalServerError)
		return
	}
	if len(existing) == 0 {
		http.Error(w, "List not found", http.StatusNotFound)
		return
	}

	// Create and persist ItemAdded event
	store := events.NewFileEventStore()
	event := events.Event{
		ExpectedRevision: r.Header.Get("If-Match"),
		ID:               events.RequestID(r),
		Type:             events.EventTypeItemAdded,
		Timestamp:        time.Now().UTC(),
		Payload: events.ItemAddedPayload{
			ItemID:    itemID,
			Title:     title,
			CreatedBy: createdBy,
		},
	}

	if err := store.Append(listID, event); err != nil {
		events.WriteAppendError(w, err, "Failed to add item")
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	_ = json.NewEncoder(w).Encode(AddItemResponse{ItemID: itemID})
}
