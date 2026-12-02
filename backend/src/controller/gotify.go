package controller

import (
	"bytes"
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"time"
)

var gotifyClient = &http.Client{Timeout: 10 * time.Second}

func sendGotifyNotification(title, message string) error {
	gotifyURL := os.Getenv("GOTIFY_URL")
	gotifyToken := os.Getenv("GOTIFY_TOKEN")

	if gotifyURL == "" || gotifyToken == "" {
		// Gotify not configured, skip notification
		return nil
	}

	body, err := json.Marshal(map[string]any{
		"title":    title,
		"message":  message,
		"priority": 5,
	})
	if err != nil {
		return err
	}

	req, err := http.NewRequest(http.MethodPost, gotifyURL+"/message", bytes.NewReader(body))
	if err != nil {
		return fmt.Errorf("failed to build gotify request: %w", err)
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("X-Gotify-Key", gotifyToken)

	resp, err := gotifyClient.Do(req)
	if err != nil {
		return fmt.Errorf("failed to send gotify notification: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode >= 400 {
		return fmt.Errorf("gotify returned error status: %s", resp.Status)
	}
	return nil
}
