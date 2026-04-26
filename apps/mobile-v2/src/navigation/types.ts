import type { NavigatorScreenParams } from '@react-navigation/native';
import type { Resource, DiscoverPost } from '@/types/models';

export type TabParamList = {
  Home: undefined;
  Discover: undefined;
  /** 可选 editPostId：从帖子详情「编辑」跳转时带入 */
  Publish: { editPostId?: string } | undefined;
  Profile: undefined;
};

export type RootStackParamList = {
  Tabs: NavigatorScreenParams<TabParamList> | undefined;
  Auth: undefined;
  /**
   * 资源详情：必填 id；可选 `initial` —— 列表已有的精简数据，
   * 用于跳转后立即渲染骨架，背景再 fetch 完整详情覆盖。
   */
  ResourceDetail: { id: string; initial?: Resource };
  /** 帖子详情：与 ResourceDetail 同款 initial 思路 */
  PostDetail: { id: string; initial?: DiscoverPost };
  ProfileEdit: undefined;
};
