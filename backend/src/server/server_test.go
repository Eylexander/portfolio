package server

import (
	"net/http"
	"net/http/httptest"
	"os"
	"testing"

	"github.com/golang-jwt/jwt/v5"
)

func TestOnlyUploadedFilesAreCachedForever(t *testing.T) {
	t.Chdir(t.TempDir())
	t.Setenv("JWT_SECRET", "test")
	if err := os.MkdirAll("uploads/dir", 0o755); err != nil {
		t.Fatal(err)
	}
	for _, name := range []string{"uploads/1.png", "secret.txt"} {
		if err := os.WriteFile(name, []byte("x"), 0o644); err != nil {
			t.Fatal(err)
		}
	}
	token, err := jwt.NewWithClaims(jwt.SigningMethodHS256, Claims{Username: "admin"}).SignedString([]byte("test"))
	if err != nil {
		t.Fatal(err)
	}
	router := NewServer(nil).router

	// The delete comes last: it removes the file the first case reads.
	for _, tc := range []struct {
		method, path string
		status       int
		cached       bool
	}{
		{"GET", "/api/v1/uploads/1.png", http.StatusOK, true},
		{"GET", "/api/v1/uploads/missing.png", http.StatusNotFound, false},
		{"GET", "/api/v1/uploads/../secret.txt", http.StatusNotFound, false},
		{"GET", "/api/v1/uploads/dir/", http.StatusNotFound, false},
		{"GET", "/api/v1/uploads/", http.StatusNotFound, false},
		{"GET", "/api/v1/uploads", http.StatusOK, false},
		{"DELETE", "/api/v1/uploads/1.png", http.StatusOK, false},
	} {
		req := httptest.NewRequest(tc.method, tc.path, nil)
		req.Header.Set("Authorization", "Bearer "+token)
		res := httptest.NewRecorder()
		router.ServeHTTP(res, req)

		if cached := res.Header().Get("Cache-Control") != ""; res.Code != tc.status || cached != tc.cached {
			t.Errorf("%s %s: status %d, cached %v; want %d, %v", tc.method, tc.path, res.Code, cached, tc.status, tc.cached)
		}
	}
}
