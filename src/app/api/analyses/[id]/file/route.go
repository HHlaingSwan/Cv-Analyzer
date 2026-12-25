package route

import (
	"errors"
	"fmt"
	"net/http"
	"strconv"

	"cv-analyzer/internal/auth"
	"cv-analyzer/internal/db"
	"cv-analyzer/internal/httpx"
	"cv-analyzer/internal/storage"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
)

func GET(w http.ResponseWriter, r *http.Request) {
	claims, err := auth.FromRequest(r)
	if err != nil {
		httpx.WriteError(w, http.StatusUnauthorized, "Your session has expired. Please sign in again.")
		return
	}

	id := r.PathValue("id")
	if _, err := uuid.Parse(id); err != nil {
		httpx.WriteError(w, http.StatusBadRequest, "Invalid analysis ID.")
		return
	}

	pool, err := db.Pool(r.Context())
	if err != nil {
		httpx.WriteError(w, http.StatusServiceUnavailable, "Could not connect to database.")
		return
	}

	var cvObjectKey string
	err = pool.QueryRow(
		r.Context(),
		`SELECT cv_object_key
		 FROM analyses
		 WHERE id = $1::uuid AND user_id = $2::uuid`,
		id,
		claims.Subject,
	).Scan(&cvObjectKey)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			httpx.WriteError(w, http.StatusNotFound, "CV file not found.")
			return
		}
		httpx.WriteError(w, http.StatusInternalServerError, "Failed to look up CV file.")
		return
	}

	pdfBytes, err := storage.Default().ReadPDF(cvObjectKey)
	if err != nil {
		httpx.WriteError(w, http.StatusNotFound, "Stored CV PDF is no longer available on disk.")
		return
	}

	disposition := "inline"
	if r.URL.Query().Get("download") == "1" {
		disposition = "attachment"
	}
	filename := fmt.Sprintf("cv-%s.pdf", id[:8])

	w.Header().Set("Content-Type", "application/pdf")
	w.Header().Set("Content-Disposition", fmt.Sprintf(`%s; filename=%q`, disposition, filename))
	w.Header().Set("Content-Length", strconv.Itoa(len(pdfBytes)))
	w.Header().Set("X-Content-Type-Options", "nosniff")
	w.Header().Set("Cache-Control", "private, no-store")
	w.Header().Set("Content-Security-Policy", "default-src 'none'; sandbox")
	w.WriteHeader(http.StatusOK)
	_, _ = w.Write(pdfBytes)
}
