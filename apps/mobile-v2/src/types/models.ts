export type MediaAsset = {
  id: string;
  type: 'image' | 'video' | string;
  url: string;
  thumbUrl?: string | null;
  sortOrder?: number;
};

export type Resource = {
  id: string;
  title: string;
  category: string;
  city: string;
  tags: string[];
  safety?: string | null;
  bestTime?: string | null;
  locationHint?: string | null;
  verified: boolean;
  coverUrl?: string | null;
  media?: MediaAsset[];
  favorited?: boolean;
  status?: string;
  submittedAt?: string;
};

export type ResourceDetail = Resource & {
  createdAt: string;
  submitter: {
    id: string;
    nickname: string | null;
    avatarUrl: string | null;
  } | null;
};

export type PostType = 'text' | 'image' | 'video';

export type DiscoverPost = {
  id: string;
  title: string;
  authorId?: string | null;
  authorName: string;
  authorAvatarUrl?: string | null;
  coverUrl?: string | null;
  /** @deprecated 旧字段保留兼容；使用 imageUrls/videoUrl */
  mediaUrl?: string | null;
  imageUrls?: string[];
  videoUrl?: string | null;
  body?: string | null;
  category: string;
  city?: string | null;
  tags: string[];
  postType: PostType | string;
  likes: number;
  createdAt: string;
  liked?: boolean;
  /** @deprecated 帖子不再支持收藏 */
  favorited?: boolean;
  commentCount?: number;
};

export type DiscoverPostDetail = DiscoverPost & {
  followedAuthor?: boolean;
};

export type Comment = {
  id: string;
  postId: string;
  userId: string | null;
  body: string;
  createdAt: string;
  userNickname: string | null;
  userPhone: string | null;
  userAvatarUrl: string | null;
  isAuthor: boolean;
};

export type UserBrief = {
  id: string;
  nickname: string | null;
  phone: string | null;
  avatarUrl: string | null;
  bio: string | null;
  city: string | null;
  followedAt?: string;
};

export type User = {
  id: string;
  phone: string | null;
  email: string | null;
  nickname: string | null;
  avatarUrl: string | null;
  coverUrl: string | null;
  city: string | null;
  bio: string | null;
  petName: string | null;
  petBreed: string | null;
  petGender: string | null;
  petBirthday: string | null;
  followingCount?: number;
  followersCount?: number;
  likesReceivedCount?: number;
  followedByMe?: boolean;
};
