// Command backend runs the calculator API and, optionally, serves the built interface.
package main

import (
	"log"
	"net/http"
	"os"
	"path/filepath"
	"time"

	"sezzle-calculator/backend/api"
)

func main() {
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}
	// Only the Docker image sets it. In development, Vite serves the interface.
	staticDir := os.Getenv("STATIC_DIR")
	if staticDir != "" {
		if _, err := os.Stat(filepath.Join(staticDir, "index.html")); err != nil {
			log.Fatalf("STATIC_DIR has no built interface: %v", err)
		}
	}
	server := &http.Server{
		Addr:         ":" + port,
		Handler:      newHandler(staticDir),
		ReadTimeout:  5 * time.Second, // a slow client cannot hold a connection open
		WriteTimeout: 10 * time.Second,
	}
	log.Printf("listening on port %s", port)
	log.Fatal(server.ListenAndServe())
}

// newHandler sends /api to the API and everything else to the files in staticDir, if there is one.
func newHandler(staticDir string) http.Handler {
	if staticDir == "" {
		return api.NewHandler()
	}
	mux := http.NewServeMux()
	apiHandler := api.NewHandler()
	mux.Handle("/api", apiHandler)
	mux.Handle("/api/", apiHandler)
	mux.Handle("/", http.FileServer(http.Dir(staticDir)))
	return mux
}
