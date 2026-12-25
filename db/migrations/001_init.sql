-- PostgreSQL schema for CV Analyzer (pure Go backend)

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT NOT NULL CHECK (char_length(btrim(email)) >= 3 AND char_length(email) <= 320),
    password_hash TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_lower ON users (LOWER(email));

CREATE TABLE IF NOT EXISTS analyses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    job_title TEXT NOT NULL CHECK (char_length(btrim(job_title)) >= 1 AND char_length(job_title) <= 300),
    job_description TEXT NOT NULL CHECK (char_length(btrim(job_description)) >= 1),
    cv_object_key TEXT NOT NULL,
    analysis_result JSONB NOT NULL,
    overall_score INTEGER NOT NULL CHECK (overall_score >= 0 AND overall_score <= 100),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_analyses_user_created_at ON analyses (user_id, created_at DESC);
