-- NetaLens Initial Database Schema Migration
-- Matches DATABASE_SCHEMA.md
-- All primary keys are UUIDs. Timestamps use TIMESTAMPTZ.

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. states
CREATE TABLE IF NOT EXISTS states (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    code TEXT UNIQUE NOT NULL
);

-- 2. political_parties
CREATE TABLE IF NOT EXISTS political_parties (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    abbreviation TEXT NULL,
    official_identifier TEXT NULL,
    website_url TEXT NULL
);

-- 3. constituencies
CREATE TABLE IF NOT EXISTS constituencies (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    state_id UUID NOT NULL REFERENCES states(id) ON DELETE RESTRICT,
    house TEXT NOT NULL,
    official_identifier TEXT NULL
);

-- 4. offices
CREATE TABLE IF NOT EXISTS offices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    level TEXT NOT NULL
);

-- 5. politicians
CREATE TABLE IF NOT EXISTS politicians (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    canonical_name TEXT NOT NULL,
    display_name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    gender TEXT NULL,
    date_of_birth DATE NULL,
    state_id UUID NULL REFERENCES states(id) ON DELETE SET NULL,
    current_status TEXT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. sources (source provenance is mandatory)
CREATE TABLE IF NOT EXISTS sources (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    source_type TEXT NOT NULL,
    url TEXT NOT NULL,
    publisher TEXT NULL,
    published_at TIMESTAMPTZ NULL,
    retrieved_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    license TEXT NULL,
    checksum TEXT NULL
);

-- 7. political_terms
CREATE TABLE IF NOT EXISTS political_terms (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    politician_id UUID NOT NULL REFERENCES politicians(id) ON DELETE CASCADE,
    office_id UUID NULL REFERENCES offices(id) ON DELETE SET NULL,
    party_id UUID NULL REFERENCES political_parties(id) ON DELETE SET NULL,
    constituency_id UUID NULL REFERENCES constituencies(id) ON DELETE SET NULL,
    house TEXT NULL,
    start_date DATE NULL,
    end_date DATE NULL,
    source_id UUID NOT NULL REFERENCES sources(id) ON DELETE RESTRICT
);

-- 8. elections
CREATE TABLE IF NOT EXISTS elections (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    election_type TEXT NOT NULL,
    year INT NOT NULL,
    house TEXT NOT NULL,
    state_id UUID NULL REFERENCES states(id) ON DELETE SET NULL
);

-- 9. election_results
CREATE TABLE IF NOT EXISTS election_results (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    election_id UUID NOT NULL REFERENCES elections(id) ON DELETE CASCADE,
    politician_id UUID NOT NULL REFERENCES politicians(id) ON DELETE CASCADE,
    constituency_id UUID NULL REFERENCES constituencies(id) ON DELETE SET NULL,
    party_id UUID NULL REFERENCES political_parties(id) ON DELETE SET NULL,
    votes BIGINT NULL,
    vote_percentage NUMERIC(7,4) NULL,
    rank INT NULL,
    result TEXT NULL,
    source_id UUID NOT NULL REFERENCES sources(id) ON DELETE RESTRICT
);

-- 10. affidavits
CREATE TABLE IF NOT EXISTS affidavits (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    politician_id UUID NOT NULL REFERENCES politicians(id) ON DELETE CASCADE,
    election_id UUID NOT NULL REFERENCES elections(id) ON DELETE RESTRICT,
    education TEXT NULL,
    occupation TEXT NULL,
    declared_assets NUMERIC(20,2) NULL,
    declared_liabilities NUMERIC(20,2) NULL,
    source_id UUID NOT NULL REFERENCES sources(id) ON DELETE RESTRICT
);

-- 11. legal_disclosures (neutral terminology: pending cases / convictions disclosed)
CREATE TABLE IF NOT EXISTS legal_disclosures (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    affidavit_id UUID NOT NULL REFERENCES affidavits(id) ON DELETE CASCADE,
    pending_cases INT NULL,
    convictions INT NULL,
    notes TEXT NULL,
    source_id UUID NOT NULL REFERENCES sources(id) ON DELETE RESTRICT
);

-- 12. education_records
CREATE TABLE IF NOT EXISTS education_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    politician_id UUID NOT NULL REFERENCES politicians(id) ON DELETE CASCADE,
    qualification TEXT NULL,
    institution TEXT NULL,
    year TEXT NULL,
    source_id UUID NOT NULL REFERENCES sources(id) ON DELETE RESTRICT
);

-- 13. claims (field-level provenance)
CREATE TABLE IF NOT EXISTS claims (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    politician_id UUID NOT NULL REFERENCES politicians(id) ON DELETE CASCADE,
    field_name TEXT NOT NULL,
    value_json JSONB NOT NULL,
    source_id UUID NOT NULL REFERENCES sources(id) ON DELETE RESTRICT,
    verification_status TEXT NOT NULL,
    verified_at TIMESTAMPTZ NULL,
    reviewed_by UUID NULL
);

-- 14. politician_reference_images
CREATE TABLE IF NOT EXISTS politician_reference_images (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    politician_id UUID NOT NULL REFERENCES politicians(id) ON DELETE CASCADE,
    storage_key TEXT NOT NULL,
    source_id UUID NOT NULL REFERENCES sources(id) ON DELETE RESTRICT,
    approved BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 15. face_embeddings
CREATE TABLE IF NOT EXISTS face_embeddings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    reference_image_id UUID NOT NULL REFERENCES politician_reference_images(id) ON DELETE CASCADE,
    model_version TEXT NOT NULL,
    embedding TEXT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 16. identification_jobs
CREATE TABLE IF NOT EXISTS identification_jobs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NULL,
    status TEXT NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ NULL
);

-- 17. identification_results
CREATE TABLE IF NOT EXISTS identification_results (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    job_id UUID NOT NULL REFERENCES identification_jobs(id) ON DELETE CASCADE,
    candidate_politician_id UUID NULL REFERENCES politicians(id) ON DELETE SET NULL,
    similarity_score NUMERIC(8,6) NULL,
    result_status TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 18. audit_events
CREATE TABLE IF NOT EXISTS audit_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    actor_id UUID NULL,
    action TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id UUID NULL,
    before_json JSONB NULL,
    after_json JSONB NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Performance & Lookup Indexes
CREATE INDEX IF NOT EXISTS idx_politicians_slug ON politicians(slug);
CREATE INDEX IF NOT EXISTS idx_politicians_canonical_name ON politicians(canonical_name);
CREATE INDEX IF NOT EXISTS idx_politicians_display_name ON politicians(display_name);
CREATE INDEX IF NOT EXISTS idx_politicians_state_id ON politicians(state_id);

CREATE INDEX IF NOT EXISTS idx_political_terms_politician_id ON political_terms(politician_id);
CREATE INDEX IF NOT EXISTS idx_political_terms_party_id ON political_terms(party_id);
CREATE INDEX IF NOT EXISTS idx_political_terms_office_id ON political_terms(office_id);

CREATE INDEX IF NOT EXISTS idx_election_results_election_id ON election_results(election_id);
CREATE INDEX IF NOT EXISTS idx_election_results_politician_id ON election_results(politician_id);

CREATE INDEX IF NOT EXISTS idx_claims_politician_id ON claims(politician_id);
CREATE INDEX IF NOT EXISTS idx_claims_verification_status ON claims(verification_status);

CREATE INDEX IF NOT EXISTS idx_sources_source_type ON sources(source_type);
CREATE INDEX IF NOT EXISTS idx_audit_events_created_at ON audit_events(created_at);
