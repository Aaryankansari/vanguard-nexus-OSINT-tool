-- ============================================================
-- VANGUARD NEXUS v2.0 — Supabase Database Schema
-- Run this in your Supabase SQL Editor
-- ============================================================

-- Enable pgcrypto for encryption
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ── admin_users ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS admin_users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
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
  user_id UUID NOT NULL REFERENCES admin_users(id),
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

-- vault_resources: anyone can read non-archived
CREATE POLICY "vault_read" ON vault_resources
  FOR SELECT
  TO public
  USING (archived = false);

-- vault_resources: allow public to manage (since we removed login)
CREATE POLICY "vault_manage_public" ON vault_resources
  FOR ALL
  TO public
  USING (true)
  WITH CHECK (true);

-- map_events: anyone can read non-archived
CREATE POLICY "map_read" ON map_events
  FOR SELECT
  TO public
  USING (archived = false);

CREATE POLICY "map_manage_public" ON map_events
  FOR ALL
  TO public
  USING (true)
  WITH CHECK (true);

-- pulse_items: anyone can read non-archived
CREATE POLICY "pulse_read" ON pulse_items
  FOR SELECT
  TO public
  USING (archived = false);

CREATE POLICY "pulse_manage_public" ON pulse_items
  FOR ALL
  TO public
  USING (true)
  WITH CHECK (true);

-- case_folder_items: anyone can manage (simpler for seamless mode)
CREATE POLICY "case_public" ON case_folder_items
  FOR ALL
  TO public
  USING (true)
  WITH CHECK (true);

-- admin_users: public can read
CREATE POLICY "admin_read" ON admin_users
  FOR SELECT
  TO public
  USING (true);

CREATE POLICY "admin_manage_public" ON admin_users
  FOR ALL
  TO public
  USING (true)
  WITH CHECK (true);


-- ============================================================
-- ENABLE REALTIME
-- ============================================================

ALTER PUBLICATION supabase_realtime ADD TABLE pulse_items;
ALTER PUBLICATION supabase_realtime ADD TABLE map_events;


-- ============================================================
-- INDEXES
-- ============================================================

CREATE INDEX IF NOT EXISTS idx_vault_category ON vault_resources(category);
CREATE INDEX IF NOT EXISTS idx_vault_archived ON vault_resources(archived);
CREATE INDEX IF NOT EXISTS idx_vault_link_status ON vault_resources(link_status);
CREATE INDEX IF NOT EXISTS idx_map_layer ON map_events(layer);
CREATE INDEX IF NOT EXISTS idx_map_archived ON map_events(archived);
CREATE INDEX IF NOT EXISTS idx_map_expires ON map_events(expires_at);
CREATE INDEX IF NOT EXISTS idx_pulse_severity ON pulse_items(severity);
CREATE INDEX IF NOT EXISTS idx_pulse_archived ON pulse_items(archived);
CREATE INDEX IF NOT EXISTS idx_case_user ON case_folder_items(user_id);


-- ============================================================
-- SAMPLE DATA (Optional — remove for production)
-- ============================================================

-- Sample vault resources
INSERT INTO vault_resources (title, description, url, category, threat_tags, source_type) VALUES
  ('Maltego', 'OSINT and graphical link analysis tool for gathering and connecting information.', 'https://www.maltego.com', 'tools', ARRAY['Cyber', 'Infrastructure'], 'Website'),
  ('Shodan', 'Search engine for Internet-connected devices. Useful for infrastructure reconnaissance.', 'https://www.shodan.io', 'tools', ARRAY['Cyber', 'Infrastructure'], 'Website'),
  ('SpiderFoot', 'Open source intelligence automation tool for OSINT collection.', 'https://www.spiderfoot.net', 'tools', ARRAY['Cyber'], 'Website'),
  ('ACLED Dataset', 'Armed Conflict Location & Event Data Project — global conflict event data.', 'https://acleddata.com', 'datasets', ARRAY['Infrastructure'], 'Website'),
  ('GTD - Global Terrorism Database', 'Comprehensive open-source database on terrorist events worldwide since 1970.', 'https://www.start.umd.edu/gtd/', 'datasets', ARRAY['CBRN', 'Financial'], 'Website'),
  ('Radicalization Pathways — A Systematic Review', 'Peer-reviewed meta-analysis of online radicalization research.', 'https://doi.org/example/radicalization', 'papers', ARRAY['Propaganda'], 'PDF'),
  ('MITRE ATT&CK Framework', 'Knowledge base of adversary tactics and techniques based on real-world observations.', 'https://attack.mitre.org', 'tactics', ARRAY['Cyber'], 'Website'),
  ('Bellingcat Investigation Toolkit', 'Collection of online research tools curated by Bellingcat investigators.', 'https://www.bellingcat.com/resources/', 'tools', ARRAY['Propaganda', 'Infrastructure'], 'Website');

-- Sample map events
INSERT INTO map_events (title, description, layer, severity, lat, lng, source) VALUES
  ('Airstrike reported near Idlib', 'Multiple airstrikes reported in northwestern Syria targeting infrastructure.', 'conflict', 'high', 35.9312, 36.6339, 'SOHR'),
  ('DDoS attack on financial infrastructure', 'Large-scale DDoS targeting banking services in Eastern Europe.', 'cyber', 'critical', 50.4501, 30.5234, 'CERT-UA'),
  ('Port of Odessa disruption', 'Major shipping delays due to mine threat in Black Sea corridor.', 'infrastructure', 'medium', 46.4825, 30.7233, 'Maritime Intel'),
  ('Mass protest in Tbilisi', 'Large-scale protests in Georgian capital over foreign agent law.', 'protest', 'medium', 41.7151, 44.8271, 'Civil Society Monitor'),
  ('CBRN drill in Seoul', 'Joint US-ROK chemical defense exercise in metropolitan Seoul.', 'cbrn', 'low', 37.5665, 126.9780, 'DOD Press Release'),
  ('Drone strike in Sahel region', 'Counter-terrorism operations targeting militant camps.', 'conflict', 'high', 15.4542, -3.5107, 'French MOD'),
  ('Ransomware attack on hospital network', 'Healthcare infrastructure targeted by ransomware group.', 'cyber', 'critical', 51.5074, -0.1278, 'NHS Alert'),
  ('Pipeline sabotage attempt', 'Attempted sabotage of natural gas pipeline in Baltic region.', 'infrastructure', 'high', 56.9496, 24.1052, 'Baltic Security Monitor');

-- Sample pulse items
INSERT INTO pulse_items (title, content, source_name, severity, lat, lng) VALUES
  ('CISA Advisory: Critical vulnerability in industrial control systems', 'CISA has issued an advisory for a critical vulnerability affecting Siemens SCADA systems used in water treatment and power generation facilities. CVE-2025-XXXX allows remote code execution. Patch immediately.', 'CISA', 'critical', 38.8951, -77.0364),
  ('ACLED reports surge in Sahel violence', 'Armed Conflict Location & Event Data Project reports a 40% increase in conflict events across the Sahel region in Q1 2025, driven by JNIM and ISGS operations.', 'ACLED', 'high', 14.6928, -1.0000),
  ('UK Home Office releases updated terrorist threats assessment', 'The UK threat level remains at SUBSTANTIAL. Report highlights growing concern over lone-actor attacks inspired by online extremist content.', 'UK Home Office', 'medium', NULL, NULL),
  ('Bellingcat investigation reveals supply chain for sanctioned goods', 'New open-source investigation documents a sophisticated network circumventing export controls on dual-use technology through intermediary companies in Central Asia.', 'Bellingcat', 'high', NULL, NULL),
  ('UN Security Council briefing on maritime security', 'Latest UNSC session addresses Houthi attacks on commercial shipping in the Red Sea and Gulf of Aden. New resolution expected.', 'UNSC', 'medium', 12.8628, 45.0369);
