package route

import (
	"encoding/json"
	"errors"
	"net/http"
	"time"

	"cv-analyzer/internal/auth"
	"cv-analyzer/internal/db"
	"cv-analyzer/internal/httpx"
	"cv-analyzer/internal/storage"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
)

type analysisDetailDTO struct {
	ID             string          `json:"id"`
	JobTitle       string          `json:"job_title"`
	JobDescription string          `json:"job_description"`
	CVFileURL      string          `json:"cv_file_url"`
	AnalysisResult json.RawMessage `json:"analysis_result"`
	OverallScore   int             `json:"overall_score"`
	CreatedAt      time.Time       `json:"created_at"`
}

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
		if errors.Is(err, db.ErrMissingDatabaseURL) {
			httpx.WriteError(w, http.StatusServiceUnavailable, "Database is not configured (missing DATABASE_URL).")
			return
		}
		httpx.WriteError(w, http.StatusServiceUnavailable, "Could not connect to database.")
		return
	}

	var (
		dto         analysisDetailDTO
		cvObjectKey string
	)
	err = pool.QueryRow(
		r.Context(),
		`SELECT id::text, job_title, job_description, cv_object_key, analysis_result, overall_score, created_at
		 FROM analyses
		 WHERE id = $1::uuid AND user_id = $2::uuid`,
		id,
		claims.Subject,
	).Scan(
		&dto.ID,
		&dto.JobTitle,
		&dto.JobDescription,
		&cvObjectKey,
		&dto.AnalysisResult,
		&dto.OverallScore,
		&dto.CreatedAt,
	)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			httpx.WriteError(w, http.StatusNotFound, "Analysis not found.")
			return
		}
		httpx.WriteError(w, http.StatusInternalServerError, "Failed to load analysis.")
		return
	}

	if cvObjectKey != "" {
		dto.CVFileURL = "/api/analyses/" + dto.ID + "/file"
	}

	httpx.WriteJSON(w, http.StatusOK, map[string]any{"analysis": dto})
}

func DELETE(w http.ResponseWriter, r *http.Request) {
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
		`DELETE FROM analyses
		 WHERE id = $1::uuid AND user_id = $2::uuid
		 RETURNING cv_object_key`,
		id,
		claims.Subject,
	).Scan(&cvObjectKey)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			httpx.WriteError(w, http.StatusNotFound, "Analysis not found.")
			return
		}
		httpx.WriteError(w, http.StatusInternalServerError, "Failed to delete analysis.")
		return
	}

	if cvObjectKey != "" {
		_ = storage.Default().DeletePDF(cvObjectKey)
	}

	httpx.WriteJSON(w, http.StatusOK, map[string]bool{"success": true})
}
