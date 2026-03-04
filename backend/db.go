package main

import (
	"context"
	"fmt"
	"os"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

var dbpool *pgxpool.Pool

func initDB() error {
	dbURL := os.Getenv("DATABASE_URL")
	if dbURL == "" {
		return fmt.Errorf("DATABASE_URL not set")
	}

	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()

	config, err := pgxpool.ParseConfig(dbURL)
	if err != nil {
		return fmt.Errorf("unable to parse DATABASE_URL: %w", err)
	}

	// Use simple protocol – required for Supabase transaction pooler (port 6543)
	config.ConnConfig.DefaultQueryExecMode = pgx.QueryExecModeSimpleProtocol

	pool, err := pgxpool.NewWithConfig(ctx, config)
	if err != nil {
		return fmt.Errorf("unable to create connection pool: %w", err)
	}

	if err = pool.Ping(ctx); err != nil {
		return fmt.Errorf("unable to ping database: %w", err)
	}

	dbpool = pool

	migCtx, migCancel := context.WithTimeout(context.Background(), 60*time.Second)
	defer migCancel()
	return runMigrations(migCtx)
}

// runMigrations ensures the users table exists.
// The full schema lives in supabase/schema.sql and should be applied once via
// the Supabase dashboard or psql. This just ensures the minimum is in place
// so the backend can start against a fresh DB.
func runMigrations(ctx context.Context) error {
	_, err := dbpool.Exec(ctx, `
		CREATE TABLE IF NOT EXISTS users (
			id               UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
			steam_id         VARCHAR(32) UNIQUE NOT NULL,
			wallet_address   VARCHAR(42) UNIQUE,
			username         VARCHAR(100),
			avatar_url       TEXT,
			total_sales      INT         NOT NULL DEFAULT 0,
			total_purchases  INT         NOT NULL DEFAULT 0,
			positive_ratings INT         NOT NULL DEFAULT 0,
			negative_ratings INT         NOT NULL DEFAULT 0,
			is_banned        BOOLEAN     NOT NULL DEFAULT FALSE,
			created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
			last_login       TIMESTAMPTZ
		)
	`)
	if err != nil {
		return fmt.Errorf("failed to create users table: %w", err)
	}

	// If the table already exists with wallet_address NOT NULL, relax the constraint
	_, _ = dbpool.Exec(ctx, `ALTER TABLE users ALTER COLUMN wallet_address DROP NOT NULL`)

	// Drop the FK to auth.users if it exists – we use Steam auth, not Supabase Auth
	_, _ = dbpool.Exec(ctx, `ALTER TABLE users DROP CONSTRAINT IF EXISTS users_id_fkey`)
	fmt.Println("[DB] Migrations complete")
	return nil
}
