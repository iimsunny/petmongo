import type { Resource } from '@/types/models';

export type RootStackParamList = {
  Tabs: undefined;
  Auth: undefined;
  /**
   * 资源详情：必填 id；可选 `initial` —— 列表已有的精简数据，
   * 用于跳转后立即渲染骨架，背景再 fetch 完整详情覆盖。
   */
  ResourceDetail: { id: string; initial?: Resource };
  ProfileEdit: undefined;
};

export type TabParamList = {
  Home: undefined;
  Discover: undefined;
  Publish: undefined;
  Profile: undefined;
};
