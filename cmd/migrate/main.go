package main

import (
	"bufio"
	"context"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
)

func loadDotEnvFile(path string) {
	f, err := os.Open(path)
	if err != nil {
		return
	}
	defer f.Close()

	scanner := bufio.NewScanner(f)
	for scanner.Scan() {
		line := strings.TrimSpace(scanner.Text())
		if line == "" || strings.HasPrefix(line, "#") {
			continue
		}
		line = strings.TrimPrefix(line, "export ")
		idx := strings.IndexByte(line, '=')
		if idx <= 0 {
			continue
		}
		key := strings.TrimSpace(line[:idx])
		val := strings.TrimSpace(line[idx+1:])
		if len(val) >= 2 && ((val[0] == '"' && val[len(val)-1] == '"') || (val[0] == '\'' && val[len(val)-1] == '\'')) {
			val = val[1 : len(val)-1]
		}
		if key != "" && os.Getenv(key) == "" {
			_ = os.Setenv(key, val)
		}
	}
}

func main() {
	// Match Next.js env precedence without overriding explicit shell variables.
	loadDotEnvFile(".env.local")
	loadDotEnvFile(".env")

	dsn := strings.TrimSpace(os.Getenv("DATABASE_URL"))
	if dsn == "" || dsn == "your_database_connection_string" {
		fmt.Fprintln(os.Stderr, "error: DATABASE_URL is missing or still set to placeholder in .env.local / .env")
		os.Exit(1)
	}

	cfg, err := pgx.ParseConfig(dsn)
	if err != nil {
		fmt.Fprintln(os.Stderr, "error: DATABASE_URL is not a valid PostgreSQL connection string")
		os.Exit(1)
	}
	// Simple protocol supports multi-statement SQL files and pooled endpoints (Neon/PgBouncer).
	cfg.DefaultQueryExecMode = pgx.QueryExecModeSimpleProtocol

	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()

	conn, err := pgx.ConnectConfig(ctx, cfg)
	if err != nil {
		fmt.Fprintf(os.Stderr, "error: could not connect to PostgreSQL host %q: %v\n", cfg.Host, sanitizeErr(err, cfg.Password))
		os.Exit(1)
	}
	defer conn.Close(ctx)

	if _, err := conn.Exec(ctx, `
		CREATE TABLE IF NOT EXISTS schema_migrations (
			filename TEXT PRIMARY KEY,
			applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
		);
	`); err != nil {
		fmt.Fprintf(os.Stderr, "error: failed to initialize schema_migrations table: %v\n", sanitizeErr(err, cfg.Password))
		os.Exit(1)
	}

	entries, err := filepath.Glob(filepath.Join("db", "migrations", "*.sql"))
	if err != nil {
		fmt.Fprintf(os.Stderr, "error: reading db/migrations: %v\n", err)
		os.Exit(1)
	}
	sort.Strings(entries)

	if len(entries) == 0 {
		fmt.Println("No migration files found in db/migrations.")
		return
	}

	for _, path := range entries {
		name := filepath.Base(path)

		var alreadyApplied bool
		if err := conn.QueryRow(
			ctx,
			"SELECT EXISTS (SELECT 1 FROM schema_migrations WHERE filename = $1)",
			name,
		).Scan(&alreadyApplied); err != nil {
			fmt.Fprintf(os.Stderr, "error: checking migration %s: %v\n", name, sanitizeErr(err, cfg.Password))
			os.Exit(1)
		}

		sqlBytes, err := os.ReadFile(path)
		if err != nil {
			fmt.Fprintf(os.Stderr, "error: reading %s: %v\n", path, err)
			os.Exit(1)
		}

		tx, err := conn.Begin(ctx)
		if err != nil {
			fmt.Fprintf(os.Stderr, "error: starting transaction for %s: %v\n", name, sanitizeErr(err, cfg.Password))
			os.Exit(1)
		}

		if _, err := tx.Exec(ctx, string(sqlBytes)); err != nil {
			_ = tx.Rollback(ctx)
			fmt.Fprintf(os.Stderr, "error: applying %s: %v\n", name, sanitizeErr(err, cfg.Password))
			os.Exit(1)
		}

		if !alreadyApplied {
			if _, err := tx.Exec(
				ctx,
				"INSERT INTO schema_migrations (filename) VALUES ($1)",
				name,
			); err != nil {
				_ = tx.Rollback(ctx)
				fmt.Fprintf(os.Stderr, "error: recording %s: %v\n", name, sanitizeErr(err, cfg.Password))
				os.Exit(1)
			}
		}

		if err := tx.Commit(ctx); err != nil {
			fmt.Fprintf(os.Stderr, "error: committing %s: %v\n", name, sanitizeErr(err, cfg.Password))
			os.Exit(1)
		}

		if alreadyApplied {
			fmt.Printf("Verified migration: %s (already recorded, idempotent check passed)\n", name)
		} else {
			fmt.Printf("Applied migration:  %s\n", name)
		}
	}

	fmt.Println("Database migrations complete.")
}

func sanitizeErr(err error, password string) error {
	if err == nil || password == "" {
		return err
	}
	return errors.New(strings.ReplaceAll(err.Error(), password, "***"))
}
