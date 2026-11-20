package http

import (
	"encoding/json"
	"net/http"

	"github.com/charm1092/YT_video_search/api"
	"github.com/charm1092/YT_video_search/internal/search"
)

type HTTPHandler struct {
}

func NewHTTPHandler() *HTTPHandler {
	return &HTTPHandler{}
}

func (h *HTTPHandler) HandlerSearch(w http.ResponseWriter, r *http.Request) {

	params := r.URL.Query()
	videoID := params.Get("video_id")
	query := params.Get("q")
	videoURL := "https://www.youtube.com/watch?v=" + videoID

	if query == "" {
		return
	}

	segmentsPath, err := search.PrepareSubtitles(videoURL, videoID)
	if err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}

	matches, err := search.FindWordInFile(segmentsPath, query)
	if err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(matches)
}

func (h *HTTPHandler) HandlerExplain(w http.ResponseWriter, r *http.Request) {
	var req struct {
		VideoID string `json:"video_id"`
		Query   string `json:"q"`
		StartMs *int   `json:"start_ms"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}

	videoURL := "https://www.youtube.com/watch?v=" + req.VideoID

	if req.StartMs == nil || *req.StartMs < 0 {
		http.Error(w, "нужен start_ms в миллисекундах", http.StatusBadRequest)
		return
	}

	segmentsPath, err := search.PrepareSubtitles(videoURL, req.VideoID)
	if err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}

	query := req.Query
	startMs := *req.StartMs

	subtitleContext, err := search.FindContextBySelected(
		search.FoundSegment{Start: startMs},
		segmentsPath,
	)

	if err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}

	explaining, err := api.Explain(query, subtitleContext)
	if err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(explaining)
}