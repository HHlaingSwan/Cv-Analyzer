package route

import (
	"errors"
	"net/http"
	"net/mail"
	"strings"
	"time"

	"cv-analyzer/internal/auth"
	"cv-analyzer/internal/db"
	"cv-analyzer/internal/httpx"
)

type registerRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

type userDTO struct {
	ID        string    `json:"id"`
	Email     string    `json:"email"`
	CreatedAt time.Time `json:"created_at"`
}

func POST(w http.ResponseWriter, r *http.Request) {
	var req registerRequest
	if err := httpx.DecodeJSON(w, r, &req, 16*1024); err != nil {
		httpx.WriteError(w, http.StatusBadRequest, err.Error())
		return
	}

	email := strings.ToLower(strings.TrimSpace(req.Email))
	parsedAddr, err := mail.ParseAddress(email)
	if err != nil || parsedAddr.Address != email || len(email) > 320 {
		httpx.WriteError(w, http.StatusBadRequest, "Please enter a valid email address.")
		return
	}

	passwordHash, err := auth.HashPassword(req.Password)
	if err != nil {
		httpx.WriteError(w, http.StatusBadRequest, err.Error())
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

	var u userDTO
	err = pool.QueryRow(
		r.Context(),
		`INSERT INTO users (email, password_hash)
		 VALUES ($1, $2)
		 RETURNING id::text, email, created_at`,
		email,
		passwordHash,
	).Scan(&u.ID, &u.Email, &u.CreatedAt)
	if err != nil {
		if db.IsUniqueViolation(err) {
			httpx.WriteError(w, http.StatusConflict, "An account with this email already exists.")
			return
		}
		httpx.WriteError(w, http.StatusInternalServerError, "Could not create account right now.")
		return
	}

	token, err := auth.SignToken(u.ID, u.Email)
	if err != nil {
		httpx.WriteError(w, http.StatusInternalServerError, err.Error())
		return
	}

	auth.SetSessionCookie(w, r, token)
	httpx.WriteJSON(w, http.StatusCreated, map[string]any{"user": u})
}
