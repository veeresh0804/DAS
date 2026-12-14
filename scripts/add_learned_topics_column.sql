ALTER TABLE profiles
ADD COLUMN IF NOT EXISTS learned_topics TEXT[] DEFAULT '{}';
