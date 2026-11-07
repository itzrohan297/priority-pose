-- Priority Pose Database Schema
-- Run this migration in your Supabase SQL editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ═══════════════════════════════
-- PROFILES
-- ═══════════════════════════════
CREATE TABLE IF NOT EXISTS profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email TEXT NOT NULL,
  full_name TEXT,
  avatar_url TEXT,
  gender_preference TEXT CHECK (gender_preference IN ('male', 'female', 'unisex')),
  outfit_preferences TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    NEW.raw_user_meta_data->>'full_name'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ═══════════════════════════════
-- POSE CATEGORIES
-- ═══════════════════════════════
CREATE TABLE IF NOT EXISTS pose_categories (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  icon TEXT,
  pose_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ═══════════════════════════════
-- POSES
-- ═══════════════════════════════
CREATE TABLE IF NOT EXISTS poses (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  gender TEXT CHECK (gender IN ('male', 'female', 'unisex')) DEFAULT 'unisex',
  categories TEXT[] DEFAULT '{}',
  outfit_tags TEXT[] DEFAULT '{}',
  occasion TEXT[] DEFAULT '{}',
  difficulty TEXT CHECK (difficulty IN ('beginner', 'intermediate', 'advanced')) DEFAULT 'beginner',
  camera_angle TEXT,
  camera_distance TEXT,
  lighting_tips TEXT,
  background_suggestions TEXT,
  body_instructions JSONB DEFAULT '{}',
  step_by_step TEXT[] DEFAULT '{}',
  common_mistakes TEXT[] DEFAULT '{}',
  photographer_instructions TEXT,
  tags TEXT[] DEFAULT '{}',
  featured BOOLEAN DEFAULT FALSE,
  trending BOOLEAN DEFAULT FALSE,
  svg_illustration TEXT,
  image_url TEXT,
  landmarks JSONB,
  similar_pose_ids TEXT[] DEFAULT '{}',
  view_count INTEGER DEFAULT 0,
  save_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ═══════════════════════════════
-- SAVED POSES
-- ═══════════════════════════════
CREATE TABLE IF NOT EXISTS saved_poses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  pose_id TEXT REFERENCES poses(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, pose_id)
);

-- ═══════════════════════════════
-- SEARCH HISTORY
-- ═══════════════════════════════
CREATE TABLE IF NOT EXISTS search_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  query TEXT NOT NULL,
  filters JSONB DEFAULT '{}',
  result_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ═══════════════════════════════
-- USER PREFERENCES
-- ═══════════════════════════════
CREATE TABLE IF NOT EXISTS user_preferences (
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE PRIMARY KEY,
  gender_preference TEXT,
  outfit_preferences TEXT[] DEFAULT '{}',
  camera_permissions BOOLEAN DEFAULT FALSE,
  save_sessions BOOLEAN DEFAULT FALSE,
  search_history_enabled BOOLEAN DEFAULT TRUE,
  analytics_enabled BOOLEAN DEFAULT FALSE,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ═══════════════════════════════
-- PHOTO SESSIONS
-- ═══════════════════════════════
CREATE TABLE IF NOT EXISTS photo_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  pose_id TEXT REFERENCES poses(id),
  match_score INTEGER,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ═══════════════════════════════
-- POSE COLLECTIONS
-- ═══════════════════════════════
CREATE TABLE IF NOT EXISTS pose_collections (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  cover_image TEXT,
  pose_ids TEXT[] DEFAULT '{}',
  featured BOOLEAN DEFAULT FALSE,
  tags TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ═══════════════════════════════
-- INDEXES
-- ═══════════════════════════════
CREATE INDEX IF NOT EXISTS idx_poses_slug ON poses(slug);
CREATE INDEX IF NOT EXISTS idx_poses_gender ON poses(gender);
CREATE INDEX IF NOT EXISTS idx_poses_difficulty ON poses(difficulty);
CREATE INDEX IF NOT EXISTS idx_poses_featured ON poses(featured);
CREATE INDEX IF NOT EXISTS idx_poses_trending ON poses(trending);
CREATE INDEX IF NOT EXISTS idx_poses_categories ON poses USING GIN(categories);
CREATE INDEX IF NOT EXISTS idx_poses_tags ON poses USING GIN(tags);
CREATE INDEX IF NOT EXISTS idx_saved_poses_user ON saved_poses(user_id);
CREATE INDEX IF NOT EXISTS idx_search_history_user ON search_history(user_id);

-- ═══════════════════════════════
-- ROW LEVEL SECURITY
-- ═══════════════════════════════

-- Profiles: users can read/write their own
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their own profile" ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update their own profile" ON profiles FOR UPDATE USING (auth.uid() = id);

-- Poses: publicly readable, admin-only write
ALTER TABLE poses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Poses are publicly readable" ON poses FOR SELECT USING (TRUE);

-- Pose categories: publicly readable
ALTER TABLE pose_categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Pose categories are publicly readable" ON pose_categories FOR SELECT USING (TRUE);

-- Saved poses: users manage their own
ALTER TABLE saved_poses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their saved poses" ON saved_poses FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can save poses" ON saved_poses FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can unsave poses" ON saved_poses FOR DELETE USING (auth.uid() = user_id);

-- Search history: users manage their own
ALTER TABLE search_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their search history" ON search_history FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can add search history" ON search_history FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete their search history" ON search_history FOR DELETE USING (auth.uid() = user_id);

-- User preferences
ALTER TABLE user_preferences ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their preferences" ON user_preferences FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can update their preferences" ON user_preferences FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their preferences" ON user_preferences FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Photo sessions
ALTER TABLE photo_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their sessions" ON photo_sessions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create sessions" ON photo_sessions FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Pose collections: publicly readable
ALTER TABLE pose_collections ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Collections are publicly readable" ON pose_collections FOR SELECT USING (TRUE);
