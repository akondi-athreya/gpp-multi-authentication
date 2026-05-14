-- In-place migration: rename legacy tables to PRD table names
-- This migration will only run renames if the legacy tables exist.

DO $$
BEGIN
  -- Rename accounts -> auth_providers
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'accounts'
  ) THEN
    EXECUTE 'ALTER TABLE public.accounts RENAME TO auth_providers';
  END IF;

  -- Rename account -> auth_providers (if singular)
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'account'
  ) THEN
    EXECUTE 'ALTER TABLE public.account RENAME TO auth_providers';
  END IF;

  -- Rename users_old -> users (common legacy name)
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'users_old'
  ) THEN
    EXECUTE 'ALTER TABLE public.users_old RENAME TO users';
  END IF;

  -- Ensure sequences for id columns are renamed where present
  PERFORM (
    SELECT 1 FROM pg_catalog.pg_class WHERE relkind = 'S' AND relname = 'accounts_id_seq'
  );
  IF EXISTS (SELECT 1 FROM pg_class WHERE relkind = 'S' AND relname = 'accounts_id_seq') THEN
    EXECUTE 'ALTER SEQUENCE public.accounts_id_seq RENAME TO auth_providers_id_seq';
  END IF;

  IF EXISTS (SELECT 1 FROM pg_class WHERE relkind = 'S' AND relname = 'users_old_id_seq') THEN
    EXECUTE 'ALTER SEQUENCE public.users_old_id_seq RENAME TO users_id_seq';
  END IF;

  -- Add any other safe, idempotent rename checks here as needed.
END$$;

-- Note: This migration is intentionally conservative — it renames a small set
-- of likely legacy table names to their PRD equivalents. If your existing DB
-- uses different legacy names, update this file accordingly before applying.
