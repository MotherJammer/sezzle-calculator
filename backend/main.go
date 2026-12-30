// Command backend runs the calculator API.
package main

import (
	"log"
	"net/http"
	"os"
	"time"

	"sezzle-calculator/backend/api"
)

func main() {
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}
	server := &http.Server{
		Addr:         ":" + port,
		Handler:      api.NewHandler(),
		ReadTimeout:  5 * time.Second, // a slow client cannot hold a connection open
		WriteTimeout: 10 * time.Second,
	}
	log.Printf("listening on port %s", port)
	log.Fatal(server.ListenAndServe())
}
