CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS hur_workspace (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  version integer NOT NULL CHECK (version >= 0),
  state jsonb NOT NULL
);

CREATE TABLE IF NOT EXISTS hur_events (
  version integer PRIMARY KEY CHECK (version > 0),
  recorded_at timestamptz NOT NULL DEFAULT now(),
  command jsonb NOT NULL
);

CREATE OR REPLACE FUNCTION hur_reject_event_change() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Workspace events are append-only';
END;
$$;

DROP TRIGGER IF EXISTS hur_events_no_change ON hur_events;
CREATE TRIGGER hur_events_no_change BEFORE UPDATE OR DELETE OR TRUNCATE ON hur_events
FOR EACH STATEMENT EXECUTE FUNCTION hur_reject_event_change();

CREATE TABLE IF NOT EXISTS hur_policy_vectors (
  policy_id text PRIMARY KEY,
  content_hash text NOT NULL,
  model text NOT NULL,
  revision text NOT NULL,
  embedding vector(384) NOT NULL
);
