-- ============================================================
-- VANGUARD NEXUS v2.0 — Supabase Database Schema
-- Run this in your Supabase SQL Editor
-- ============================================================

-- Enable pgcrypto for encryption
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ── admin_users ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS admin_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  display_name TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  last_login_at TIMESTAMPTZ
);

-- ── vault_resources ──────────────────────────────────────────
CREATE TYPE resource_category AS ENUM ('tools', 'datasets', 'papers', 'tactics');
CREATE TYPE link_status_type AS ENUM ('active', 'dead', 'unchecked');
CREATE TYPE severity_type AS ENUM ('low', 'medium', 'high', 'critical');
CREATE TYPE event_layer_type AS ENUM ('conflict', 'cyber', 'infrastructure', 'protest', 'cbrn');
CREATE TYPE case_item_type AS ENUM ('resource', 'event', 'pulse', 'ai_result');

CREATE TABLE IF NOT EXISTS vault_resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  url TEXT NOT NULL,
  category resource_category DEFAULT 'tools',
  threat_tags TEXT[] DEFAULT '{}',
  source_type TEXT DEFAULT 'Website',
  link_status link_status_type DEFAULT 'unchecked',
  last_checked_at TIMESTAMPTZ,
  archived BOOLEAN DEFAULT false,
  created_by UUID REFERENCES admin_users(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ── map_events ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS map_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  layer event_layer_type DEFAULT 'conflict',
  severity severity_type DEFAULT 'medium',
  lat FLOAT8 NOT NULL,
  lng FLOAT8 NOT NULL,
  source TEXT DEFAULT '',
  source_url TEXT DEFAULT '',
  expires_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '30 days'),
  archived BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ── pulse_items ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS pulse_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  content TEXT DEFAULT '',
  source_name TEXT DEFAULT '',
  source_url TEXT DEFAULT '',
  severity severity_type DEFAULT 'medium',
  lat FLOAT8,
  lng FLOAT8,
  archived BOOLEAN DEFAULT false,
  created_by UUID REFERENCES admin_users(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ── case_folder_items ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS case_folder_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES admin_users(id),
  item_type case_item_type NOT NULL,
  item_id UUID,
  label TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  saved_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- ROW LEVEL SECURITY POLICIES
-- ============================================================

ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE vault_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE map_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE pulse_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE case_folder_items ENABLE ROW LEVEL SECURITY;

-- vault_resources
CREATE POLICY "vault_read_public" ON vault_resources FOR SELECT TO public USING (archived = false);
CREATE POLICY "vault_manage_public" ON vault_resources FOR ALL TO public USING (true) WITH CHECK (true);

-- map_events
CREATE POLICY "map_read_public" ON map_events FOR SELECT TO public USING (archived = false);
CREATE POLICY "map_manage_public" ON map_events FOR ALL TO public USING (true) WITH CHECK (true);

-- pulse_items
CREATE POLICY "pulse_read_public" ON pulse_items FOR SELECT TO public USING (archived = false);
CREATE POLICY "pulse_manage_public" ON pulse_items FOR ALL TO public USING (true) WITH CHECK (true);

-- case_folder_items
CREATE POLICY "case_manage_public" ON case_folder_items FOR ALL TO public USING (true) WITH CHECK (true);

-- admin_users
CREATE POLICY "admin_read_public" ON admin_users FOR SELECT TO public USING (true);
CREATE POLICY "admin_manage_public" ON admin_users FOR ALL TO public USING (true) WITH CHECK (true);

-- ============================================================
-- ENABLE REALTIME
-- ============================================================
ALTER PUBLICATION supabase_realtime ADD TABLE pulse_items;
ALTER PUBLICATION supabase_realtime ADD TABLE map_events;

-- ============================================================
-- SAMPLE DATA
-- ============================================================
INSERT INTO admin_users (id, email, display_name) VALUES
  ('00000000-0000-0000-0000-000000000000', 'public@vanguard.nexus', 'Public Analyst')
ON CONFLICT (id) DO NOTHING;

INSERT INTO vault_resources (title, description, url, category, threat_tags, source_type) VALUES
  ('Maltego', 'OSINT and graphical link analysis tool for gathering and connecting information.', 'https://www.maltego.com', 'tools', ARRAY['Cyber', 'Infrastructure'], 'Website'),
  ('Shodan', 'Search engine for Internet-connected devices.', 'https://www.shodan.io', 'tools', ARRAY['Cyber', 'Infrastructure'], 'Website'),
  ('ACLED Dataset', 'Armed Conflict Location & Event Data Project.', 'https://acleddata.com', 'datasets', ARRAY['Infrastructure'], 'Website');

INSERT INTO map_events (title, description, layer, severity, lat, lng, source) VALUES
  ('Airstrike near Idlib', 'Syria targeting infrastructure.', 'conflict', 'high', 35.9312, 36.6339, 'SOHR'),
  ('DDoS on financial infra', 'Large-scale DDoS targeting banking.', 'cyber', 'critical', 50.4501, 30.5234, 'CERT-UA');

INSERT INTO pulse_items (title, content, source_name, severity, lat, lng) VALUES
  ('CISA Advisory', 'Critical vulnerability in Siemens SCADA systems.', 'CISA', 'critical', 38.8951, -77.0364),
  ('ACLED reports Sahel violence surge', '40% increase in conflict events.', 'ACLED', 'high', 14.6928, -1.0000);
