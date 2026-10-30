CREATE TYPE item_kind AS ENUM ('article', 'podcast', 'video', 'paper');

CREATE TABLE sources (
  id              serial PRIMARY KEY,
  name            text NOT NULL,
  feed_url        text NOT NULL UNIQUE,
  site_url        text,
  category        text NOT NULL,
  ai_filter       boolean NOT NULL DEFAULT false,
  active          boolean NOT NULL DEFAULT true,
  last_fetched_at timestamptz,
  last_error      text
);

CREATE TABLE items (
  id           bigserial PRIMARY KEY,
  source_id    integer NOT NULL REFERENCES sources (id) ON DELETE CASCADE,
  kind         item_kind NOT NULL DEFAULT 'article',
  title        text NOT NULL,
  url          text NOT NULL UNIQUE,
  excerpt      text,
  published_at timestamptz NOT NULL,
  media_url    text,
  fetched_at   timestamptz NOT NULL DEFAULT now(),
  search       tsvector GENERATED ALWAYS AS (
                 to_tsvector('english', coalesce(title, '') || ' ' || coalesce(excerpt, ''))
               ) STORED
);

CREATE INDEX items_published_at_idx ON items (published_at DESC);
CREATE INDEX items_source_published_idx ON items (source_id, published_at DESC);
CREATE INDEX items_search_idx ON items USING gin (search);
