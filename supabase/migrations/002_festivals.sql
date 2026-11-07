-- Priority Pose — Festival Pose Studio Schema
-- Migration 002 — Run in Supabase SQL editor AFTER migration 001

-- ═══════════════════════════════
-- FESTIVALS
-- ═══════════════════════════════
CREATE TABLE IF NOT EXISTS festivals (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  local_name TEXT,
  description TEXT,
  long_description TEXT,
  region TEXT[] DEFAULT '{}',
  country TEXT[] DEFAULT '{}',
  category TEXT[] DEFAULT '{}',
  date_info JSONB DEFAULT '{}',
  photography_tips TEXT[] DEFAULT '{}',
  lighting_tips TEXT,
  background_suggestions TEXT[] DEFAULT '{}',
  camera_angle_suggestions TEXT[] DEFAULT '{}',
  accessories TEXT[] DEFAULT '{}',
  tags TEXT[] DEFAULT '{}',
  featured BOOLEAN DEFAULT FALSE,
  emoji TEXT,
  cover_color TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ═══════════════════════════════
-- FESTIVAL OUTFIT RECOMMENDATIONS
-- ═══════════════════════════════
CREATE TABLE IF NOT EXISTS festival_outfits (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  festival_id TEXT REFERENCES festivals(id) ON DELETE CASCADE NOT NULL,
  gender TEXT CHECK (gender IN ('male', 'female', 'unisex')) NOT NULL,
  traditional TEXT[] DEFAULT '{}',
  modern TEXT[] DEFAULT '{}',
  colours TEXT[] DEFAULT '{}',
  accessories TEXT[] DEFAULT '{}',
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ═══════════════════════════════
-- FESTIVAL POSES
-- ═══════════════════════════════
-- Festival-specific poses (not the same as the main poses table)
CREATE TABLE IF NOT EXISTS festival_poses (
  id TEXT PRIMARY KEY,
  festival_id TEXT REFERENCES festivals(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  gender TEXT CHECK (gender IN ('male', 'female', 'unisex', 'couple', 'group')) DEFAULT 'unisex',
  props TEXT[] DEFAULT '{}',
  background TEXT,
  camera_angle TEXT,
  expression TEXT,
  linked_pose_slug TEXT,  -- references poses.slug if applicable
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ═══════════════════════════════
-- FESTIVAL COLLECTIONS (user saved)
-- ═══════════════════════════════
CREATE TABLE IF NOT EXISTS festival_collections (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  festival_id TEXT REFERENCES festivals(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, festival_id)
);

-- ═══════════════════════════════
-- FESTIVAL DATES
-- (For admin management of variable dates per year)
-- ═══════════════════════════════
CREATE TABLE IF NOT EXISTS festival_dates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  festival_id TEXT REFERENCES festivals(id) ON DELETE CASCADE NOT NULL,
  year INTEGER NOT NULL,
  start_date DATE,
  end_date DATE,
  is_confirmed BOOLEAN DEFAULT FALSE,
  source_note TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(festival_id, year)
);

-- ═══════════════════════════════
-- INDEXES
-- ═══════════════════════════════
CREATE INDEX IF NOT EXISTS idx_festivals_slug ON festivals(slug);
CREATE INDEX IF NOT EXISTS idx_festivals_featured ON festivals(featured);
CREATE INDEX IF NOT EXISTS idx_festivals_region ON festivals USING GIN(region);
CREATE INDEX IF NOT EXISTS idx_festivals_category ON festivals USING GIN(category);
CREATE INDEX IF NOT EXISTS idx_festivals_tags ON festivals USING GIN(tags);
CREATE INDEX IF NOT EXISTS idx_festival_poses_festival ON festival_poses(festival_id);
CREATE INDEX IF NOT EXISTS idx_festival_outfits_festival ON festival_outfits(festival_id);
CREATE INDEX IF NOT EXISTS idx_festival_collections_user ON festival_collections(user_id);
CREATE INDEX IF NOT EXISTS idx_festival_dates_festival ON festival_dates(festival_id);

-- ═══════════════════════════════
-- ROW LEVEL SECURITY
-- ═══════════════════════════════

-- Festivals: publicly readable
ALTER TABLE festivals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Festivals are publicly readable" ON festivals FOR SELECT USING (TRUE);

-- Festival outfits: publicly readable
ALTER TABLE festival_outfits ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Festival outfits are publicly readable" ON festival_outfits FOR SELECT USING (TRUE);

-- Festival poses: publicly readable
ALTER TABLE festival_poses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Festival poses are publicly readable" ON festival_poses FOR SELECT USING (TRUE);

-- Festival dates: publicly readable
ALTER TABLE festival_dates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Festival dates are publicly readable" ON festival_dates FOR SELECT USING (TRUE);

-- Festival collections: users manage their own
ALTER TABLE festival_collections ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their festival collections" ON festival_collections FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can save festivals" ON festival_collections FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can remove festivals from collection" ON festival_collections FOR DELETE USING (auth.uid() = user_id);
