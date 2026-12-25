package proxy

import (
	"net/http"
	"strings"

	"cv-analyzer/internal/auth"

	nextproxy "nextjs.org/go/proxy"
)

var Config = nextproxy.Config{
	Matcher: []nextproxy.Matcher{
		{Source: "/analyze"},
		{Source: "/analyze/:path*"},
		{Source: "/analyses"},
		{Source: "/analyses/:path*"},
		{Source: "/login"},
	},
}

func Proxy(w http.ResponseWriter, r *http.Request) {
	_, err := auth.FromRequest(r)
	isAuthenticated := err == nil
	path := r.URL.Path

	if path == "/login" {
		if isAuthenticated {
			http.Redirect(w, r, "/analyze", http.StatusSeeOther)
			return
		}
		nextproxy.Next(w)
		return
	}

	if strings.HasPrefix(path, "/analyze") || strings.HasPrefix(path, "/analyses") {
		if !isAuthenticated {
			http.Redirect(w, r, "/login", http.StatusSeeOther)
			return
		}
	}

	nextproxy.Next(w)
}
