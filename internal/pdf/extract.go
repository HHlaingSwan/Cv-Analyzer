package pdf

import (
	"bytes"
	"errors"
	"fmt"
	"strings"
	"unicode"

	ledongpdf "github.com/ledongthuc/pdf"
)

const (
	maxPDFPages      = 30
	maxExtractedChar = 60000
)

var ErrNoExtractableText = errors.New("We could not read text from this PDF. Please upload a text-based CV PDF (not a scanned image).")

func ExtractText(pdfBytes []byte) (extracted string, err error) {
	if len(pdfBytes) < 8 || !bytes.HasPrefix(pdfBytes, []byte("%PDF-")) {
		return "", ErrNoExtractableText
	}

	defer func() {
		if r := recover(); r != nil {
			extracted = ""
			err = ErrNoExtractableText
		}
	}()

	reader, err := ledongpdf.NewReader(bytes.NewReader(pdfBytes), int64(len(pdfBytes)))
	if err != nil {
		return "", ErrNoExtractableText
	}

	totalPages := reader.NumPage()
	if totalPages <= 0 {
		return "", ErrNoExtractableText
	}
	if totalPages > maxPDFPages {
		totalPages = maxPDFPages
	}

	var sb strings.Builder
	for pageIndex := 1; pageIndex <= totalPages; pageIndex++ {
		page := reader.Page(pageIndex)
		if page.V.IsNull() {
			continue
		}
		text, pageErr := page.GetPlainText(nil)
		if pageErr != nil {
			continue
		}
		cleaned := sanitizeText(text)
		if cleaned != "" {
			if sb.Len() > 0 {
				sb.WriteString("\n\n")
			}
			sb.WriteString(cleaned)
			if sb.Len() >= maxExtractedChar {
				break
			}
		}
	}

	out := strings.TrimSpace(sb.String())
	if len([]rune(out)) < 20 {
		return "", fmt.Errorf("%w", ErrNoExtractableText)
	}
	runes := []rune(out)
	if len(runes) > maxExtractedChar {
		out = string(runes[:maxExtractedChar])
	}
	return out, nil
}

func sanitizeText(s string) string {
	var b strings.Builder
	b.Grow(len(s))
	for _, r := range s {
		if r == '\n' || r == '\r' || r == '\t' || unicode.IsPrint(r) {
			b.WriteRune(r)
		} else if unicode.IsSpace(r) {
			b.WriteByte(' ')
		}
	}
	return strings.TrimSpace(b.String())
}
