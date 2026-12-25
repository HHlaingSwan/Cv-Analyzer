package route

import (
	"net/http"

	"cv-analyzer/internal/auth"
	"cv-analyzer/internal/httpx"
)

func POST(w http.ResponseWriter, r *http.Request) {
	auth.ClearSessionCookie(w, r)
	httpx.WriteJSON(w, http.StatusOK, map[string]bool{"success": true})
}
