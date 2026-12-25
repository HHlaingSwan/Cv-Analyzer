package route

import (
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"strings"

	"cv-analyzer/internal/ai"
	"cv-analyzer/internal/auth"
	"cv-analyzer/internal/db"
	"cv-analyzer/internal/httpx"
	"cv-analyzer/internal/pdf"
	"cv-analyzer/internal/storage"
)

const maxStoredAnalyses = 10

var MaxDuration = 60

func POST(w http.ResponseWriter, r *http.Request) {
	claims, err := auth.FromRequest(r)
	if err != nil {
		httpx.WriteError(w, http.StatusUnauthorized, "Your session has expired. Please sign in again.")
		return
	}

	r.Body = http.MaxBytesReader(w, r.Body, 4<<20) // 4 MiB total multipart envelope
	if err := r.ParseMultipartForm(4 << 20); err != nil {
		var maxErr *http.MaxBytesError
		if errors.As(err, &maxErr) {
			httpx.WriteError(w, http.StatusRequestEntityTooLarge, "Upload exceeds the 3 MB PDF limit.")
			return
		}
		httpx.WriteError(w, http.StatusBadRequest, "Invalid multipart form upload.")
		return
	}
	if r.MultipartForm != nil {
		defer r.MultipartForm.RemoveAll()
	}

	apiKey := strings.TrimSpace(r.Header.Get("X-AI-Api-Key"))
	if apiKey == "" {
		apiKey = strings.TrimSpace(r.FormValue("aiApiKey"))
	}
	provider := strings.TrimSpace(r.Header.Get("X-AI-Provider"))
	if provider == "" {
		provider = strings.TrimSpace(r.FormValue("aiProvider"))
	}
	model := strings.TrimSpace(r.Header.Get("X-AI-Model"))
	if model == "" {
		model = strings.TrimSpace(r.FormValue("aiModel"))
	}
	if apiKey == "" {
		httpx.WriteError(w, http.StatusBadRequest, "Add your Gemini or OpenRouter API key before running an analysis.")
		return
	}

	jobTitle := strings.TrimSpace(r.FormValue("jobTitle"))
	jobDescription := strings.TrimSpace(r.FormValue("jobDescription"))
	if jobTitle == "" || jobDescription == "" {
		httpx.WriteError(w, http.StatusBadRequest, "Please provide both job title and job description.")
		return
	}
	if len(jobTitle) > 300 {
		httpx.WriteError(w, http.StatusBadRequest, "Job title must be 300 characters or fewer.")
		return
	}
	if len(jobDescription) > 30000 {
		httpx.WriteError(w, http.StatusBadRequest, "Job description must be 30,000 characters or fewer.")
		return
	}

	file, _, err := r.FormFile("cvFile")
	if err != nil {
		httpx.WriteError(w, http.StatusBadRequest, "Please attach a PDF CV file.")
		return
	}
	defer file.Close()

	cvBytes, err := io.ReadAll(io.LimitReader(file, storage.MaxPDFBytes+1))
	if err != nil {
		httpx.WriteError(w, http.StatusBadRequest, "Failed to read uploaded PDF.")
		return
	}
	if len(cvBytes) > storage.MaxPDFBytes {
		httpx.WriteError(w, http.StatusRequestEntityTooLarge, "PDF exceeds the 3 MB file size limit.")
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

	// Pre-flight quota check before spending user AI tokens.
	var existingCount int
	if err := pool.QueryRow(
		r.Context(),
		`SELECT COUNT(*) FROM analyses WHERE user_id = $1::uuid`,
		claims.Subject,
	).Scan(&existingCount); err != nil {
		httpx.WriteError(w, http.StatusInternalServerError, "Failed to check analysis history quota.")
		return
	}
	if existingCount >= maxStoredAnalyses {
		httpx.WriteError(
			w,
			http.StatusConflict,
			"History limit reached (10 stored analyses). Delete an older analysis from History before creating a new one.",
		)
		return
	}

	cvText, err := pdf.ExtractText(cvBytes)
	if err != nil {
		httpx.WriteError(w, http.StatusUnprocessableEntity, err.Error())
		return
	}

	analysisResult, err := ai.AnalyzeCV(
		r.Context(),
		ai.Config{
			Provider: provider,
			APIKey:   apiKey,
			Model:    model,
		},
		jobTitle,
		jobDescription,
		cvText,
	)
	if err != nil {
		httpx.WriteError(w, http.StatusBadGateway, err.Error())
		return
	}

	resultJSON, err := json.Marshal(analysisResult)
	if err != nil {
		httpx.WriteError(w, http.StatusInternalServerError, "Failed to serialize analysis result.")
		return
	}

	store := storage.Default()
	objectKey, err := store.SavePDF(claims.Subject, cvBytes)
	if err != nil {
		httpx.WriteError(w, http.StatusInternalServerError, "Could not store uploaded CV PDF.")
		return
	}

	tx, err := pool.Begin(r.Context())
	if err != nil {
		_ = store.DeletePDF(objectKey)
		httpx.WriteError(w, http.StatusInternalServerError, "Failed to start database transaction.")
		return
	}
	defer tx.Rollback(r.Context())

	// Serialize concurrent uploads per user so stored history never exceeds maxStoredAnalyses.
	var lockedUserID string
	if err := tx.QueryRow(
		r.Context(),
		`SELECT id::text FROM users WHERE id = $1::uuid FOR UPDATE`,
		claims.Subject,
	).Scan(&lockedUserID); err != nil {
		_ = store.DeletePDF(objectKey)
		httpx.WriteError(w, http.StatusUnauthorized, "User account no longer exists. Please sign in again.")
		return
	}

	var txCount int
	if err := tx.QueryRow(
		r.Context(),
		`SELECT COUNT(*) FROM analyses WHERE user_id = $1::uuid`,
		claims.Subject,
	).Scan(&txCount); err != nil {
		_ = store.DeletePDF(objectKey)
		httpx.WriteError(w, http.StatusInternalServerError, "Failed to verify history limit.")
		return
	}
	if txCount >= maxStoredAnalyses {
		_ = store.DeletePDF(objectKey)
		httpx.WriteError(
			w,
			http.StatusConflict,
			"History limit reached (10 stored analyses). Delete an older analysis from History before creating a new one.",
		)
		return
	}

	var analysisID string
	if err := tx.QueryRow(
		r.Context(),
		`INSERT INTO analyses (user_id, job_title, job_description, cv_object_key, analysis_result, overall_score)
		 VALUES ($1::uuid, $2, $3, $4, $5::jsonb, $6)
		 RETURNING id::text`,
		claims.Subject,
		jobTitle,
		jobDescription,
		objectKey,
		resultJSON,
		analysisResult.OverallScore,
	).Scan(&analysisID); err != nil {
		_ = store.DeletePDF(objectKey)
		httpx.WriteError(w, http.StatusInternalServerError, "Failed to save analysis record.")
		return
	}

	if err := tx.Commit(r.Context()); err != nil {
		_ = store.DeletePDF(objectKey)
		httpx.WriteError(w, http.StatusInternalServerError, "Failed to commit analysis record.")
		return
	}

	httpx.WriteJSON(w, http.StatusCreated, map[string]any{
		"success":    true,
		"analysisId": analysisID,
	})
}
