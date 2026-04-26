-- Pétmongo MVP database schema (PostgreSQL)

CREATE TABLE cities (
  id UUID PRIMARY KEY,
  name VARCHAR(64) NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE categories (
  id UUID PRIMARY KEY,
  name VARCHAR(32) NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE tags (
  id UUID PRIMARY KEY,
  name VARCHAR(64) NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE users (
  id UUID PRIMARY KEY,
  phone VARCHAR(32) UNIQUE,
  email VARCHAR(120) UNIQUE,
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  nickname VARCHAR(64),
  avatar_url TEXT,
  cover_url TEXT,
  city VARCHAR(64),
  bio TEXT,
  pet_name VARCHAR(64),
  pet_breed VARCHAR(64),
  pet_gender VARCHAR(16),
  pet_birthday DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_login_at TIMESTAMPTZ,
  following_count      INT NOT NULL DEFAULT 0,
  followers_count      INT NOT NULL DEFAULT 0,
  likes_received_count INT NOT NULL DEFAULT 0
);

CREATE TABLE resources (
  id UUID PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  category_id UUID NOT NULL REFERENCES categories(id),
  city_id UUID NOT NULL REFERENCES cities(id),
  cover_url TEXT,
  location_hint VARCHAR(160),
  safety_note VARCHAR(240),
  best_time VARCHAR(64),
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  status VARCHAR(16) NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE resource_tags (
  resource_id UUID NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
  tag_id UUID NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
  PRIMARY KEY (resource_id, tag_id)
);

CREATE TABLE submissions (
  id UUID PRIMARY KEY,
  resource_id UUID REFERENCES resources(id),
  submitter_id UUID,
  payload JSONB NOT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'pending',
  reviewer_id UUID,
  review_note VARCHAR(240),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_at TIMESTAMPTZ
);

CREATE TABLE media_assets (
  id UUID PRIMARY KEY,
  resource_id UUID NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
  type VARCHAR(16) NOT NULL,
  url TEXT NOT NULL,
  thumb_url TEXT,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE discover_posts (
  id UUID PRIMARY KEY,
  title VARCHAR(160) NOT NULL,
  author_id UUID REFERENCES users(id) ON DELETE SET NULL,
  author_name VARCHAR(64) NOT NULL,
  author_avatar_url TEXT,
  cover_url TEXT,
  -- post_type: 'text' | 'image' | 'video'
  post_type VARCHAR(16) NOT NULL DEFAULT 'image',
  -- 图文帖：image_urls 长度 1-9，video_url=NULL
  -- 视频帖：image_urls=[]，video_url 非空
  -- 文字帖：image_urls=[]，video_url=NULL，body 必填
  image_urls TEXT[] NOT NULL DEFAULT '{}',
  video_url TEXT,
  body TEXT,
  category VARCHAR(32) NOT NULL,
  city VARCHAR(64),
  tags TEXT[] NOT NULL DEFAULT '{}',
  likes INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (
    (post_type = 'text'  AND coalesce(array_length(image_urls,1),0) = 0 AND video_url IS NULL) OR
    (post_type = 'image' AND coalesce(array_length(image_urls,1),0) BETWEEN 1 AND 9 AND video_url IS NULL) OR
    (post_type = 'video' AND coalesce(array_length(image_urls,1),0) = 0 AND video_url IS NOT NULL)
  )
);

CREATE INDEX discover_posts_author_idx
  ON discover_posts (author_id, created_at DESC);

-- 收藏（仅地标资源；保留 'post' 兼容旧值，应用层不再写入）
CREATE TABLE favorites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_type VARCHAR(16) NOT NULL CHECK (target_type IN ('resource', 'post')),
  target_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, target_type, target_id)
);

CREATE INDEX favorites_user_idx
  ON favorites (user_id, created_at DESC);

CREATE INDEX favorites_target_idx
  ON favorites (target_type, target_id);

-- 帖子点赞（"喜欢"）
CREATE TABLE post_likes (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  post_id UUID NOT NULL REFERENCES discover_posts(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, post_id)
);

CREATE INDEX post_likes_user_idx ON post_likes (user_id, created_at DESC);
CREATE INDEX post_likes_post_idx ON post_likes (post_id);

-- 关注关系
CREATE TABLE follows (
  follower_id  UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  following_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (follower_id, following_id),
  CHECK (follower_id <> following_id)
);

CREATE INDEX follows_follower_idx  ON follows (follower_id, created_at DESC);
CREATE INDEX follows_following_idx ON follows (following_id, created_at DESC);

-- 帖子评论（仅文字 + emoji，不存图片）
CREATE TABLE post_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES discover_posts(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX post_comments_post_idx ON post_comments (post_id, created_at DESC);
CREATE INDEX post_comments_user_idx ON post_comments (user_id, created_at DESC);
