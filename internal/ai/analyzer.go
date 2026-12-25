package ai

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"strings"
	"time"
)

const (
	ProviderGemini     = "gemini"
	ProviderOpenRouter = "openrouter"

	DefaultGeminiModel     = "gemini-helium"
	DefaultOpenRouterModel = "google/gemma-4-31b-it:free"
)

type SkillsAnalysis struct {
	Matched []string `json:"matched"`
	Missing []string `json:"missing"`
	Score   int      `json:"score"`
}

type ExperienceAnalysis struct {
	Relevance string `json:"relevance"`
	Years     int    `json:"years"`
	Alignment string `json:"alignment"`
}

type KeywordsAnalysis struct {
	Matched []string `json:"matched"`
	Missing []string `json:"missing"`
}

type AnalysisResult struct {
	OverallScore    int                `json:"overall_score"`
	Summary         string             `json:"summary"`
	Skills          SkillsAnalysis     `json:"skills"`
	Experience      ExperienceAnalysis `json:"experience"`
	Strengths       []string           `json:"strengths"`
	Weaknesses      []string           `json:"weaknesses"`
	Recommendations []string           `json:"recommendations"`
	Keywords        KeywordsAnalysis   `json:"keywords"`
}

type Config struct {
	Provider string
	APIKey   string
	Model    string
}

var httpClient = &http.Client{
	Timeout: 55 * time.Second,
}

const systemPrompt = `You are an expert CV and Resume analyst with deep knowledge of recruitment, technical hiring, and industry standards. Analyze the candidate's CV against the target job description and return objective, specific, actionable feedback.

Scoring guidelines (0-100):
- 90-100: Excellent fit, strong evidence across core requirements
- 75-89: Strong fit, minor skill or domain gaps
- 60-74: Moderate fit, notable gaps to address
- 40-59: Weak fit, significant requirement gaps
- 0-39: Poor fit, largely misaligned

Respond ONLY with a valid JSON object matching this exact schema:
{
  "overall_score": 0,
  "summary": "2-3 sentences summarizing candidate fit",
  "skills": {
    "matched": ["skill found in CV"],
    "missing": ["required skill missing from CV"],
    "score": 0
  },
  "experience": {
    "relevance": "assessment of experience relevance",
    "years": 0,
    "alignment": "alignment with key responsibilities"
  },
  "strengths": ["3-5 specific candidate strengths"],
  "weaknesses": ["3-5 concrete areas for improvement"],
  "recommendations": ["5-7 specific, actionable CV improvements"],
  "keywords": {
    "matched": ["important keyword found"],
    "missing": ["important keyword missing"]
  }
}`

func buildUserPrompt(jobTitle, jobDescription, cvText string) string {
	return fmt.Sprintf(
		"Analyze the following CV against this target role:\n\nJOB TITLE: %s\n\nJOB DESCRIPTION & RESPONSIBILITIES:\n%s\n\nCANDIDATE CV CONTENT:\n%s\n\nReturn only the JSON analysis object.",
		strings.TrimSpace(jobTitle),
		strings.TrimSpace(jobDescription),
		strings.TrimSpace(cvText),
	)
}

func normalizeGeminiModel(model string) string {
	m := strings.TrimSpace(model)
	m = strings.TrimPrefix(m, "models/")
	if m == "" {
		return DefaultGeminiModel
	}
	lower := strings.ToLower(m)
	if strings.HasPrefix(lower, "gemini-2.5-") ||
		strings.HasPrefix(lower, "gemini-2.0-") ||
		strings.HasPrefix(lower, "gemini-1.5-") ||
		lower == "gemini-4-argon" {
		return DefaultGeminiModel
	}
	return m
}

func AnalyzeCV(ctx context.Context, cfg Config, jobTitle, jobDescription, cvText string) (*AnalysisResult, error) {
	apiKey := strings.TrimSpace(cfg.APIKey)
	if apiKey == "" {
		return nil, errors.New("AI API key is required. Add your Gemini or OpenRouter API key before analyzing.")
	}

	provider := strings.ToLower(strings.TrimSpace(cfg.Provider))
	if provider == "" {
		provider = ProviderGemini
	}

	userPrompt := buildUserPrompt(jobTitle, jobDescription, cvText)

	var (
		rawText string
		err     error
	)
	switch provider {
	case ProviderGemini:
		rawText, err = callGeminiInteractions(ctx, apiKey, normalizeGeminiModel(cfg.Model), userPrompt)
	case ProviderOpenRouter:
		model := strings.TrimSpace(cfg.Model)
		if model == "" {
			model = DefaultOpenRouterModel
		}
		rawText, err = callOpenRouter(ctx, apiKey, model, userPrompt)
	default:
		return nil, fmt.Errorf("unsupported AI provider %q (use gemini or openrouter)", provider)
	}
	if err != nil {
		return nil, err
	}

	return parseAndNormalizeResult(rawText)
}

var analysisJSONSchema = map[string]any{
	"type": "object",
	"properties": map[string]any{
		"overall_score": map[string]any{"type": "integer", "minimum": 0, "maximum": 100},
		"summary":       map[string]any{"type": "string"},
		"skills": map[string]any{
			"type": "object",
			"properties": map[string]any{
				"matched": map[string]any{"type": "array", "items": map[string]any{"type": "string"}},
				"missing": map[string]any{"type": "array", "items": map[string]any{"type": "string"}},
				"score":   map[string]any{"type": "integer", "minimum": 0, "maximum": 100},
			},
			"required": []string{"matched", "missing", "score"},
		},
		"experience": map[string]any{
			"type": "object",
			"properties": map[string]any{
				"relevance": map[string]any{"type": "string"},
				"years":     map[string]any{"type": "integer", "minimum": 0},
				"alignment": map[string]any{"type": "string"},
			},
			"required": []string{"relevance", "years", "alignment"},
		},
		"strengths":       map[string]any{"type": "array", "items": map[string]any{"type": "string"}},
		"weaknesses":      map[string]any{"type": "array", "items": map[string]any{"type": "string"}},
		"recommendations": map[string]any{"type": "array", "items": map[string]any{"type": "string"}},
		"keywords": map[string]any{
			"type": "object",
			"properties": map[string]any{
				"matched": map[string]any{"type": "array", "items": map[string]any{"type": "string"}},
				"missing": map[string]any{"type": "array", "items": map[string]any{"type": "string"}},
			},
			"required": []string{"matched", "missing"},
		},
	},
	"required": []string{
		"overall_score",
		"summary",
		"skills",
		"experience",
		"strengths",
		"weaknesses",
		"recommendations",
		"keywords",
	},
}

func callGeminiInteractions(ctx context.Context, apiKey, model, userPrompt string) (string, error) {
	payload := map[string]any{
		"model":              model,
		"system_instruction": systemPrompt,
		"input":              userPrompt,
		"store":              false,
		"response_format": map[string]any{
			"type":      "text",
			"mime_type": "application/json",
			"schema":    analysisJSONSchema,
		},
	}

	bodyBytes, err := json.Marshal(payload)
	if err != nil {
		return "", fmt.Errorf("encoding Gemini request: %w", err)
	}

	req, err := http.NewRequestWithContext(
		ctx,
		http.MethodPost,
		"https://generativelanguage.googleapis.com/v1/interactions",
		bytes.NewReader(bodyBytes),
	)
	if err != nil {
		return "", fmt.Errorf("creating Gemini request: %w", err)
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("x-goog-api-key", apiKey)

	resp, err := httpClient.Do(req)
	if err != nil {
		return "", errors.New("could not reach Gemini API. Please check your network and try again.")
	}
	defer resp.Body.Close()

	respBytes, err := io.ReadAll(io.LimitReader(resp.Body, 2<<20))
	if err != nil {
		return "", errors.New("failed reading Gemini API response")
	}

	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		msg := extractProviderError(respBytes)
		if resp.StatusCode == http.StatusUnauthorized || resp.StatusCode == http.StatusForbidden {
			return "", errors.New("Gemini API key was rejected. Please verify your Google AI Studio API key.")
		}
		if resp.StatusCode == http.StatusTooManyRequests {
			return "", errors.New("Gemini API rate limit reached on your key. Please wait a moment and try again.")
		}
		if msg != "" {
			return "", fmt.Errorf("Gemini API error (%d): %s", resp.StatusCode, msg)
		}
		return "", fmt.Errorf("Gemini API returned status %d", resp.StatusCode)
	}

	var parsed struct {
		OutputText string `json:"output_text"`
		Steps      []struct {
			Type    string `json:"type"`
			Content []struct {
				Type string `json:"type"`
				Text string `json:"text"`
			} `json:"content"`
		} `json:"steps"`
	}
	if err := json.Unmarshal(respBytes, &parsed); err != nil {
		return "", errors.New("received malformed response from Gemini API")
	}

	if strings.TrimSpace(parsed.OutputText) != "" {
		return parsed.OutputText, nil
	}

	var out strings.Builder
	for i := len(parsed.Steps) - 1; i >= 0; i-- {
		step := parsed.Steps[i]
		if step.Type != "model_output" {
			continue
		}
		for _, part := range step.Content {
			if part.Type == "text" && part.Text != "" {
				out.WriteString(part.Text)
			}
		}
		if out.Len() > 0 {
			break
		}
	}

	if strings.TrimSpace(out.String()) == "" {
		return "", errors.New("Gemini API returned an empty analysis response")
	}
	return out.String(), nil
}

func callOpenRouter(ctx context.Context, apiKey, model, userPrompt string) (string, error) {
	payload := map[string]any{
		"model": model,
		"messages": []map[string]string{
			{"role": "system", "content": systemPrompt},
			{"role": "user", "content": userPrompt},
		},
		"temperature": 0.2,
		"max_tokens":  4096,
	}

	bodyBytes, err := json.Marshal(payload)
	if err != nil {
		return "", fmt.Errorf("encoding OpenRouter request: %w", err)
	}

	req, err := http.NewRequestWithContext(
		ctx,
		http.MethodPost,
		"https://openrouter.ai/api/v1/chat/completions",
		bytes.NewReader(bodyBytes),
	)
	if err != nil {
		return "", fmt.Errorf("creating OpenRouter request: %w", err)
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Bearer "+apiKey)
	req.Header.Set("X-Title", "CV Analyzer")

	resp, err := httpClient.Do(req)
	if err != nil {
		return "", errors.New("could not reach OpenRouter API. Please check your network and try again.")
	}
	defer resp.Body.Close()

	respBytes, err := io.ReadAll(io.LimitReader(resp.Body, 2<<20))
	if err != nil {
		return "", errors.New("failed reading OpenRouter API response")
	}

	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		msg := extractProviderError(respBytes)
		if resp.StatusCode == http.StatusUnauthorized || resp.StatusCode == http.StatusForbidden {
			return "", errors.New("OpenRouter API key was rejected. Please verify your API key.")
		}
		if resp.StatusCode == http.StatusTooManyRequests {
			return "", errors.New("OpenRouter rate limit reached on your key. Please wait and retry.")
		}
		if msg != "" {
			return "", fmt.Errorf("OpenRouter error (%d): %s", resp.StatusCode, msg)
		}
		return "", fmt.Errorf("OpenRouter returned status %d", resp.StatusCode)
	}

	var parsed struct {
		Choices []struct {
			Message struct {
				Content string `json:"content"`
			} `json:"message"`
		} `json:"choices"`
	}
	if err := json.Unmarshal(respBytes, &parsed); err != nil {
		return "", errors.New("received malformed response from OpenRouter API")
	}
	if len(parsed.Choices) == 0 || strings.TrimSpace(parsed.Choices[0].Message.Content) == "" {
		return "", errors.New("OpenRouter returned an empty analysis response")
	}
	return parsed.Choices[0].Message.Content, nil
}

func extractProviderError(raw []byte) string {
	var errEnvelope struct {
		Error struct {
			Message string `json:"message"`
		} `json:"error"`
	}
	if err := json.Unmarshal(raw, &errEnvelope); err == nil && errEnvelope.Error.Message != "" {
		msg := strings.TrimSpace(errEnvelope.Error.Message)
		if len(msg) > 240 {
			msg = msg[:240] + "..."
		}
		return msg
	}
	return ""
}

func extractJSONObject(raw string) string {
	trimmed := strings.TrimSpace(raw)
	trimmed = strings.TrimPrefix(trimmed, "```json")
	trimmed = strings.TrimPrefix(trimmed, "```JSON")
	trimmed = strings.TrimPrefix(trimmed, "```")
	trimmed = strings.TrimSuffix(trimmed, "```")
	trimmed = strings.TrimSpace(trimmed)

	start := strings.IndexByte(trimmed, '{')
	end := strings.LastIndexByte(trimmed, '}')
	if start >= 0 && end > start {
		return trimmed[start : end+1]
	}
	return trimmed
}

func clampScore(v int) int {
	if v < 0 {
		return 0
	}
	if v > 100 {
		return 100
	}
	return v
}

func nonNilSlice(s []string) []string {
	if s == nil {
		return []string{}
	}
	return s
}

func parseAndNormalizeResult(raw string) (*AnalysisResult, error) {
	cleaned := extractJSONObject(raw)

	var res AnalysisResult
	if err := json.Unmarshal([]byte(cleaned), &res); err != nil {
		return nil, errors.New("AI model returned invalid JSON output. Try running the analysis again or switching models.")
	}

	res.OverallScore = clampScore(res.OverallScore)
	res.Skills.Score = clampScore(res.Skills.Score)
	if res.Experience.Years < 0 {
		res.Experience.Years = 0
	}
	res.Skills.Matched = nonNilSlice(res.Skills.Matched)
	res.Skills.Missing = nonNilSlice(res.Skills.Missing)
	res.Strengths = nonNilSlice(res.Strengths)
	res.Weaknesses = nonNilSlice(res.Weaknesses)
	res.Recommendations = nonNilSlice(res.Recommendations)
	res.Keywords.Matched = nonNilSlice(res.Keywords.Matched)
	res.Keywords.Missing = nonNilSlice(res.Keywords.Missing)

	if strings.TrimSpace(res.Summary) == "" {
		return nil, errors.New("AI analysis result was incomplete (missing summary).")
	}

	return &res, nil
}
