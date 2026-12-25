package storage

import (
	"bytes"
	"errors"
	"fmt"
	"io"
	"os"
	"strings"

	"github.com/google/uuid"
)

const MaxPDFBytes = 3 * 1024 * 1024 // 3 MiB

var (
	ErrInvalidPDF       = errors.New("uploaded file is not a valid PDF")
	ErrInvalidObjectKey = errors.New("invalid storage object key")
)

type Store interface {
	SavePDF(userID string, data []byte) (objectKey string, err error)
	ReadPDF(objectKey string) ([]byte, error)
	DeletePDF(objectKey string) error
}

type LocalStore struct {
	baseDir string
}

func Default() *LocalStore {
	dir := strings.TrimSpace(os.Getenv("UPLOAD_DIR"))
	if dir == "" {
		dir = "./uploads"
	}
	return &LocalStore{baseDir: dir}
}

func (s *LocalStore) openRoot() (*os.Root, error) {
	if err := os.MkdirAll(s.baseDir, 0o750); err != nil {
		return nil, fmt.Errorf("preparing upload directory: %w", err)
	}
	root, err := os.OpenRoot(s.baseDir)
	if err != nil {
		return nil, fmt.Errorf("opening upload root: %w", err)
	}
	return root, nil
}

func validateObjectKey(objectKey string) (userDir string, fileName string, err error) {
	parts := strings.Split(objectKey, "/")
	if len(parts) != 2 {
		return "", "", ErrInvalidObjectKey
	}
	if _, err := uuid.Parse(parts[0]); err != nil {
		return "", "", ErrInvalidObjectKey
	}
	if !strings.HasSuffix(parts[1], ".pdf") {
		return "", "", ErrInvalidObjectKey
	}
	fileID := strings.TrimSuffix(parts[1], ".pdf")
	if _, err := uuid.Parse(fileID); err != nil {
		return "", "", ErrInvalidObjectKey
	}
	return parts[0], parts[1], nil
}

func (s *LocalStore) SavePDF(userID string, data []byte) (string, error) {
	if _, err := uuid.Parse(userID); err != nil {
		return "", fmt.Errorf("invalid user ID: %w", err)
	}
	if len(data) < 8 || !bytes.HasPrefix(data, []byte("%PDF-")) {
		return "", ErrInvalidPDF
	}
	if len(data) > MaxPDFBytes {
		return "", fmt.Errorf("PDF exceeds 3 MB limit")
	}

	root, err := s.openRoot()
	if err != nil {
		return "", err
	}
	defer root.Close()

	if err := root.Mkdir(userID, 0o750); err != nil && !errors.Is(err, os.ErrExist) {
		return "", fmt.Errorf("creating user upload folder: %w", err)
	}

	objectKey := userID + "/" + uuid.NewString() + ".pdf"
	f, err := root.OpenFile(objectKey, os.O_WRONLY|os.O_CREATE|os.O_EXCL, 0o640)
	if err != nil {
		return "", fmt.Errorf("creating PDF file: %w", err)
	}

	_, writeErr := f.Write(data)
	closeErr := f.Close()
	if writeErr != nil {
		_ = root.Remove(objectKey)
		return "", fmt.Errorf("writing PDF file: %w", writeErr)
	}
	if closeErr != nil {
		_ = root.Remove(objectKey)
		return "", fmt.Errorf("closing PDF file: %w", closeErr)
	}

	return objectKey, nil
}

func (s *LocalStore) ReadPDF(objectKey string) ([]byte, error) {
	if _, _, err := validateObjectKey(objectKey); err != nil {
		return nil, err
	}

	root, err := s.openRoot()
	if err != nil {
		return nil, err
	}
	defer root.Close()

	f, err := root.Open(objectKey)
	if err != nil {
		return nil, fmt.Errorf("reading PDF file: %w", err)
	}
	defer f.Close()

	data, err := io.ReadAll(io.LimitReader(f, MaxPDFBytes+1))
	if err != nil {
		return nil, fmt.Errorf("reading PDF content: %w", err)
	}
	if len(data) > MaxPDFBytes {
		return nil, fmt.Errorf("stored PDF exceeds size limit")
	}
	return data, nil
}

func (s *LocalStore) DeletePDF(objectKey string) error {
	if _, _, err := validateObjectKey(objectKey); err != nil {
		return err
	}

	root, err := s.openRoot()
	if err != nil {
		return err
	}
	defer root.Close()

	if err := root.Remove(objectKey); err != nil && !errors.Is(err, os.ErrNotExist) {
		return fmt.Errorf("deleting PDF file: %w", err)
	}
	return nil
}
