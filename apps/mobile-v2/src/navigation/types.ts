import type { Resource } from '@/types/models';

export type RootStackParamList = {
  Tabs: undefined;
  Auth: undefined;
  ResourceDetail: { resource: Resource };
  ProfileEdit: undefined;
};

export type TabParamList = {
  Home: undefined;
  Discover: undefined;
  Publish: undefined;
  Profile: undefined;
};
