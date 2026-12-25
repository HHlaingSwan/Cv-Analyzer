package route

import (
	"errors"
	"net/http"
	"strings"
	"time"

	"cv-analyzer/internal/auth"
	"cv-analyzer/internal/db"
	"cv-analyzer/internal/httpx"

	"github.com/jackc/pgx/v5"
)

// Precomputed bcrypt hash (cost 12) used to equalize timing when email does not exist.
const dummyBcryptHash = "$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj4oL8x.8b2W"

type loginRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

type loginUserDTO struct {
	ID        string    `json:"id"`
	Email     string    `json:"email"`
	CreatedAt time.Time `json:"created_at"`
}

func POST(w http.ResponseWriter, r *http.Request) {
	var req loginRequest
	if err := httpx.DecodeJSON(w, r, &req, 16*1024); err != nil {
		httpx.WriteError(w, http.StatusBadRequest, err.Error())
		return
	}

	email := strings.ToLower(strings.TrimSpace(req.Email))
	if email == "" || req.Password == "" {
		httpx.WriteError(w, http.StatusBadRequest, "Email and password are required.")
		return
	}

	pool, err := db.Pool(r.Context())
	if err != nil {
		if errors.Is(err, db.ErrMissingDatabaseURL) {
			httpx.WriteError(w, http.StatusServiceUnavailable, "Database is not configured (missing DATABASE_URL).")
			return
		}
		httpx.WriteError(w, http.StatusServiceUnavailable, "Could not connect to database.")
		return
	}

	var (
		u            loginUserDTO
		passwordHash string
	)
	err = pool.QueryRow(
		r.Context(),
		`SELECT id::text, email, password_hash, created_at
		 FROM users
		 WHERE LOWER(email) = LOWER($1)`,
		email,
	).Scan(&u.ID, &u.Email, &passwordHash, &u.CreatedAt)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			_ = auth.CheckPassword(dummyBcryptHash, req.Password)
			httpx.WriteError(w, http.StatusUnauthorized, "Invalid email or password.")
			return
		}
		httpx.WriteError(w, http.StatusInternalServerError, "Could not sign in right now.")
		return
	}

	if !auth.CheckPassword(passwordHash, req.Password) {
		httpx.WriteError(w, http.StatusUnauthorized, "Invalid email or password.")
		return
	}

	token, err := auth.SignToken(u.ID, u.Email)
	if err != nil {
		httpx.WriteError(w, http.StatusInternalServerError, err.Error())
		return
	}

	auth.SetSessionCookie(w, r, token)
	httpx.WriteJSON(w, http.StatusOK, map[string]any{"user": u})
}
