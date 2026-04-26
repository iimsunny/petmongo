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

export type DiscoverPost = {
  id: string;
  title: string;
  authorName: string;
  authorAvatarUrl?: string | null;
  coverUrl?: string | null;
  mediaUrl?: string | null;
  category: string;
  city?: string | null;
  tags: string[];
  postType: 'image' | 'video' | string;
  likes: number;
  createdAt: string;
  favorited?: boolean;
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
};
