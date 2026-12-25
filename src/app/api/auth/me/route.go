package route

import (
	"errors"
	"net/http"
	"time"

	"cv-analyzer/internal/auth"
	"cv-analyzer/internal/db"
	"cv-analyzer/internal/httpx"

	"github.com/jackc/pgx/v5"
)

type meUserDTO struct {
	ID        string    `json:"id"`
	Email     string    `json:"email"`
	CreatedAt time.Time `json:"created_at"`
}

func GET(w http.ResponseWriter, r *http.Request) {
	claims, err := auth.FromRequest(r)
	if err != nil {
		httpx.WriteJSON(w, http.StatusOK, map[string]any{"user": nil})
		return
	}

	pool, err := db.Pool(r.Context())
	if err != nil {
		// Fall back to verified JWT claims if DB is temporarily cold/unconfigured, or return null if invalid.
		httpx.WriteJSON(w, http.StatusOK, map[string]any{
			"user": map[string]any{
				"id":    claims.Subject,
				"email": claims.Email,
			},
		})
		return
	}

	var u meUserDTO
	err = pool.QueryRow(
		r.Context(),
		`SELECT id::text, email, created_at FROM users WHERE id = $1::uuid`,
		claims.Subject,
	).Scan(&u.ID, &u.Email, &u.CreatedAt)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			auth.ClearSessionCookie(w, r)
			httpx.WriteJSON(w, http.StatusOK, map[string]any{"user": nil})
			return
		}
		httpx.WriteError(w, http.StatusInternalServerError, "Failed to verify session.")
		return
	}

	httpx.WriteJSON(w, http.StatusOK, map[string]any{"user": u})
}
