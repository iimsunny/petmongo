-- ===========================================
--  迁移：discover_posts.author_id + favorites
--  (apps phase F)
-- ===========================================

-- 1. discover_posts 增加 author_id（关联 users.id）
ALTER TABLE discover_posts
  ADD COLUMN IF NOT EXISTS author_id UUID REFERENCES users(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS discover_posts_author_idx
  ON discover_posts (author_id, created_at DESC);

-- 2. 收藏表（用户对资源 / 帖子的收藏）
CREATE TABLE IF NOT EXISTS favorites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_type VARCHAR(16) NOT NULL CHECK (target_type IN ('resource', 'post')),
  target_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, target_type, target_id)
);

CREATE INDEX IF NOT EXISTS favorites_user_idx
  ON favorites (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS favorites_target_idx
  ON favorites (target_type, target_id);
