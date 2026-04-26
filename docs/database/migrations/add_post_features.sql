-- ===========================================
--  迁移：帖子重构 + 喜欢 + 关注 + 评论
--  (apps phase: post-detail)
-- ===========================================

-- 1. discover_posts 重构：新增 image_urls / video_url / body 列
--    旧的 media_url 列保留，作历史兼容；新代码不再写入
ALTER TABLE discover_posts ADD COLUMN IF NOT EXISTS image_urls TEXT[] NOT NULL DEFAULT '{}';
ALTER TABLE discover_posts ADD COLUMN IF NOT EXISTS video_url  TEXT;
ALTER TABLE discover_posts ADD COLUMN IF NOT EXISTS body       TEXT;

-- 1.1 把现有数据按 post_type 迁移到新列
UPDATE discover_posts
   SET image_urls = ARRAY[media_url]
 WHERE post_type = 'image'
   AND media_url IS NOT NULL
   AND coalesce(array_length(image_urls, 1), 0) = 0;

UPDATE discover_posts
   SET video_url = media_url
 WHERE post_type = 'video'
   AND media_url IS NOT NULL
   AND video_url IS NULL;

-- 1.2 把不满足新约束的旧数据归一化为 text 类型（防止 ADD CHECK 失败）
UPDATE discover_posts
   SET post_type = 'text',
       body = COALESCE(body, title)
 WHERE (post_type = 'image' AND coalesce(array_length(image_urls,1),0) = 0)
    OR (post_type = 'video' AND video_url IS NULL);

-- 1.3 加约束
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'discover_posts_media_check'
  ) THEN
    ALTER TABLE discover_posts ADD CONSTRAINT discover_posts_media_check
      CHECK (
        (post_type = 'text'  AND coalesce(array_length(image_urls,1),0) = 0 AND video_url IS NULL) OR
        (post_type = 'image' AND coalesce(array_length(image_urls,1),0) BETWEEN 1 AND 9 AND video_url IS NULL) OR
        (post_type = 'video' AND coalesce(array_length(image_urls,1),0) = 0 AND video_url IS NOT NULL)
      );
  END IF;
END $$;

-- 2. 帖子点赞（"喜欢"）
CREATE TABLE IF NOT EXISTS post_likes (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  post_id UUID NOT NULL REFERENCES discover_posts(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, post_id)
);

CREATE INDEX IF NOT EXISTS post_likes_user_idx ON post_likes (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS post_likes_post_idx ON post_likes (post_id);

-- 3. 关注关系
CREATE TABLE IF NOT EXISTS follows (
  follower_id  UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  following_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (follower_id, following_id),
  CHECK (follower_id <> following_id)
);

CREATE INDEX IF NOT EXISTS follows_follower_idx  ON follows (follower_id, created_at DESC);
CREATE INDEX IF NOT EXISTS follows_following_idx ON follows (following_id, created_at DESC);

-- 4. 帖子评论（仅文字 + emoji；不存图片）
CREATE TABLE IF NOT EXISTS post_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES discover_posts(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS post_comments_post_idx ON post_comments (post_id, created_at DESC);
CREATE INDEX IF NOT EXISTS post_comments_user_idx ON post_comments (user_id, created_at DESC);
