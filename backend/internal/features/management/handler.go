package management

import (
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"net/http"
	"net/url"

	"backend/internal/events"

	"github.com/google/uuid"
)

const cookieName = "tl-management"

func SameOrigin(r *http.Request) bool {
	raw := r.Header.Get("Origin")
	if len(r.Header.Values("Origin")) != 1 {
		return false
	}
	origin, err := url.Parse(raw)
	if err != nil || origin.Host != r.Host || raw != origin.Scheme+"://"+r.Host {
		return false
	}
	return origin.Scheme == "https" || (origin.Scheme == "http" && r.TLS == nil && (origin.Hostname() == "localhost" || origin.Hostname() == "127.0.0.1" || origin.Hostname() == "::1"))
}

func Digest(token string) []byte {
	if len(token) != 64 {
		return nil
	}
	if _, err := hex.DecodeString(token); err != nil {
		return nil
	}
	digest := sha256.Sum256([]byte(token))
	return digest[:]
}

func SetCookie(w http.ResponseWriter, r *http.Request, id, token string) {
	age := 365 * 24 * 60 * 60
	if token == "" {
		age = -1
	}
	http.SetCookie(w, &http.Cookie{
		Name: cookieName, Value: token, Path: "/api/v1/list/" + id + "/management",
		HttpOnly: true, Secure: r.Header.Get("Origin") == "https://"+r.Host,
		SameSite: http.SameSiteStrictMode, MaxAge: age,
	})
}

func Handler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "no-store")
	id := r.PathValue("id")
	parsed, err := uuid.Parse(id)
	if err != nil || parsed.Version() != 4 || parsed.String() != id {
		http.Error(w, "Invalid list ID", http.StatusBadRequest)
		return
	}
	if !SameOrigin(r) {
		http.Error(w, "Forbidden", http.StatusForbidden)
		return
	}
	action := r.PathValue("action")
	var token string
	switch action {
	case "exchange":
		var req struct {
			Token string `json:"token"`
		}
		if json.NewDecoder(http.MaxBytesReader(w, r.Body, 256)).Decode(&req) != nil {
			http.Error(w, "Bad request", http.StatusBadRequest)
			return
		}
		token = req.Token
	case "link", "status", "":
		if c, err := r.Cookie(cookieName); err == nil {
			token = c.Value
		}
	default:
		http.NotFound(w, r)
		return
	}
	digest := Digest(token)
	err = events.ErrForbidden
	if digest != nil {
		err = events.NewFileEventStore().Manage(id, digest, r.Method == http.MethodDelete)
	}
	if err == events.ErrDeleted {
		http.Error(w, "List deleted", http.StatusGone)
		return
	}
	if err != nil && err != events.ErrForbidden {
		http.Error(w, "Management failed", http.StatusInternalServerError)
		return
	}
	if action == "status" {
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(map[string]bool{"owner": err == nil})
		return
	}
	if err != nil {
		http.Error(w, "Forbidden", http.StatusForbidden)
		return
	}
	if action == "link" {
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(map[string]string{"token": token})
		return
	}
	if r.Method == http.MethodDelete {
		token = ""
	}
	SetCookie(w, r, id, token)
	w.WriteHeader(http.StatusNoContent)
}
