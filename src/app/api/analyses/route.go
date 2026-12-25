package route

import (
	"errors"
	"net/http"
	"time"

	"cv-analyzer/internal/auth"
	"cv-analyzer/internal/db"
	"cv-analyzer/internal/httpx"
)

type analysisListItem struct {
	ID             string    `json:"id"`
	JobTitle       string    `json:"job_title"`
	JobDescription string    `json:"job_description"`
	OverallScore   int       `json:"overall_score"`
	CreatedAt      time.Time `json:"created_at"`
}

func GET(w http.ResponseWriter, r *http.Request) {
	claims, err := auth.FromRequest(r)
	if err != nil {
		httpx.WriteError(w, http.StatusUnauthorized, "Your session has expired. Please sign in again.")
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

	rows, err := pool.Query(
		r.Context(),
		`SELECT id::text, job_title, job_description, overall_score, created_at
		 FROM analyses
		 WHERE user_id = $1::uuid
		 ORDER BY created_at DESC
		 LIMIT 20`,
		claims.Subject,
	)
	if err != nil {
		httpx.WriteError(w, http.StatusInternalServerError, "Failed to fetch analyses.")
		return
	}
	defer rows.Close()

	items := make([]analysisListItem, 0)
	for rows.Next() {
		var item analysisListItem
		if err := rows.Scan(&item.ID, &item.JobTitle, &item.JobDescription, &item.OverallScore, &item.CreatedAt); err != nil {
			httpx.WriteError(w, http.StatusInternalServerError, "Failed to read analyses.")
			return
		}
		items = append(items, item)
	}
	if err := rows.Err(); err != nil {
		httpx.WriteError(w, http.StatusInternalServerError, "Failed reading analysis history.")
		return
	}

	httpx.WriteJSON(w, http.StatusOK, map[string]any{
		"analyses": items,
		"maxLimit": 10,
	})
}
