package viewlist

import (
	"encoding/json"
	"net/http"

	"backend/internal/events"

	"github.com/google/uuid"
)

// Handler handles GET requests to view a list's current state.
// Expected URL pattern: /api/v1/list/{id}
func Handler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	// Extract list ID from URL path
	listID := r.PathValue("id")
	if parsed, err := uuid.Parse(listID); err != nil || parsed.Version() != 4 {
		http.Error(w, "Invalid list ID", http.StatusBadRequest)
		return
	}

	// Read all events for this list
	store := events.NewFileEventStore()
	allEvents, err := store.ReadAll(listID)
	if err == events.ErrDeleted {
		http.Error(w, "List deleted", http.StatusGone)
		return
	}
	if err != nil {
		http.Error(w, "Failed to read list", http.StatusInternalServerError)
		return
	}

	// Reconstruct state from events
	state, err := events.ReconstructListState(allEvents)
	if err != nil {
		http.Error(w, "Failed to reconstruct list state", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	query := r.URL.Query()
	switch query.Get("view") {
	case "active":
		targets := make(map[string]bool)
		for _, id := range query["target"] {
			targets[id] = true
		}
		count := 0
		for id, item := range state.Items {
			if item.Completed {
				count++
				// Replay needs the current value of the field it is about to edit.
				if !targets[id] {
					delete(state.Items, id)
				}
			}
		}
		_ = json.NewEncoder(w).Encode(struct {
			*events.ListState
			Count int `json:"completed_count"`
		}{state, count})
	case "completed":
		// Send only sort keys so the browser can use its exact locale collation
		// before selecting a page. Never send descriptions in the index.
		if key := query.Get("key"); key != "" {
			if key != "title" && key != "created" && key != "completed" {
				http.Error(w, "Invalid sort key", http.StatusBadRequest)
				return
			}
			keys := make(map[string]string)
			for id, item := range state.Items {
				if !item.Completed {
					continue
				}
				switch key {
				case "title":
					keys[id] = item.Title
				case "created":
					keys[id] = item.CreatedAt
				case "completed":
					keys[id] = item.CompletedAt
				}
			}
			_ = json.NewEncoder(w).Encode(struct {
				Revision string            `json:"revision"`
				Keys     map[string]string `json:"keys"`
			}{state.Revision, keys})
			return
		}
		ids := query["item"]
		if len(ids) == 0 || len(ids) > 20 {
			http.Error(w, "Invalid page", http.StatusBadRequest)
			return
		}
		page := make(map[string]*events.ItemState)
		for _, id := range ids {
			if item := state.Items[id]; item != nil && item.Completed {
				page[id] = item
			}
		}
		state.Items = page
		_ = json.NewEncoder(w).Encode(state)
	default:
		_ = json.NewEncoder(w).Encode(state)
	}
}
