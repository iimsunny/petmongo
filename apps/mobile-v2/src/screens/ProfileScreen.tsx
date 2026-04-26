import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  ActivityIndicator,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '@/theme/colors';
import { radius, spacing } from '@/theme/spacing';
import { ScreenHeader } from '@/components/ScreenHeader';
import { ResourceCard } from '@/components/ResourceCard';
import { DiscoverPostCard } from '@/components/DiscoverPostCard';
import { useSessionStore } from '@/store/sessionStore';
import { fetchUser } from '@/api/usersApi';
import { resolveMediaUrl } from '@/api/client';
import {
  fetchMyPosts,
  fetchMyResources,
  fetchMyFavorites,
  fetchMyLikes,
} from '@/api/meApi';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList, TabParamList } from '@/navigation/types';
import type { DiscoverPost, Resource, User } from '@/types/models';

type Props = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, 'Profile'>,
  NativeStackScreenProps<RootStackParamList>
>;

type UserStats = {
  followingCount?: number;
  followersCount?: number;
  likesReceivedCount?: number;
};

type TabKey = 'posts' | 'resources' | 'likes' | 'favorites';

const TABS: { key: TabKey; label: string }[] = [
  { key: 'posts', label: '我的帖子' },
  { key: 'resources', label: '我提交的' },
  { key: 'likes', label: '我的喜欢' },
  { key: 'favorites', label: '收藏地标' },
];

export const ProfileScreen = ({ navigation }: Props) => {
  const user = useSessionStore((s) => s.user);
  const setUser = useSessionStore((s) => s.setUser);
  const logout = useSessionStore((s) => s.logout);

  const [stats, setStats] = useState<UserStats>({});
  const [refreshing, setRefreshing] = useState(false);

  const [activeTab, setActiveTab] = useState<TabKey>('posts');

  const [posts, setPosts] = useState<DiscoverPost[]>([]);
  const [postsLoading, setPostsLoading] = useState(false);
  const [postsError, setPostsError] = useState<string | null>(null);

  const [resources, setResources] = useState<Resource[]>([]);
  const [resourcesLoading, setResourcesLoading] = useState(false);
  const [resourcesError, setResourcesError] = useState<string | null>(null);

  const [favResources, setFavResources] = useState<Resource[]>([]);
  const [favPosts, setFavPosts] = useState<DiscoverPost[]>([]);
  const [favLoading, setFavLoading] = useState(false);
  const [favError, setFavError] = useState<string | null>(null);

  const [likedPosts, setLikedPosts] = useState<DiscoverPost[]>([]);
  const [likesLoading, setLikesLoading] = useState(false);
  const [likesError, setLikesError] = useState<string | null>(null);

  /** 防止快速切换账号时，旧请求晚到覆盖新账号的数据 */
  const profileFetchGen = useRef(0);

  const loadStats = useCallback(
    async (era?: number) => {
      if (!user?.id) return;
      const marker = era ?? profileFetchGen.current;
      const uid = user.id;
      try {
        const latest = (await fetchUser(uid)) as User & UserStats;
        if (marker !== profileFetchGen.current) return;
        setStats({
          followingCount: latest.followingCount,
          followersCount: latest.followersCount,
          likesReceivedCount: latest.likesReceivedCount,
        });
        const prev = useSessionStore.getState().user;
        if (!prev || prev.id !== uid) return;
        await setUser({
          ...prev,
          nickname: latest.nickname ?? prev.nickname,
          city: latest.city ?? prev.city,
          bio: latest.bio ?? prev.bio,
          avatarUrl: latest.avatarUrl ?? prev.avatarUrl,
          coverUrl: latest.coverUrl ?? prev.coverUrl,
          petName: latest.petName ?? prev.petName,
          petBreed: latest.petBreed ?? prev.petBreed,
          petGender: latest.petGender ?? prev.petGender,
          petBirthday: latest.petBirthday ?? prev.petBirthday,
        });
      } catch {
        /* keep cache */
      }
    },
    [user?.id],
  );

  const loadPosts = useCallback(
    async (era?: number) => {
      if (!user?.id) return;
      const marker = era ?? profileFetchGen.current;
      setPostsLoading(true);
      setPostsError(null);
      try {
        const data = await fetchMyPosts();
        if (marker !== profileFetchGen.current) return;
        setPosts(data);
      } catch (err) {
        if (marker !== profileFetchGen.current) return;
        setPostsError(err instanceof Error ? err.message : '加载失败');
      } finally {
        if (marker === profileFetchGen.current) setPostsLoading(false);
      }
    },
    [user?.id],
  );

  const loadResources = useCallback(
    async (era?: number) => {
      if (!user?.id) return;
      const marker = era ?? profileFetchGen.current;
      setResourcesLoading(true);
      setResourcesError(null);
      try {
        const data = await fetchMyResources();
        if (marker !== profileFetchGen.current) return;
        setResources(data);
      } catch (err) {
        if (marker !== profileFetchGen.current) return;
        setResourcesError(err instanceof Error ? err.message : '加载失败');
      } finally {
        if (marker === profileFetchGen.current) setResourcesLoading(false);
      }
    },
    [user?.id],
  );

  const loadFavorites = useCallback(
    async (era?: number) => {
      if (!user?.id) return;
      const marker = era ?? profileFetchGen.current;
      setFavLoading(true);
      setFavError(null);
      try {
        const data = await fetchMyFavorites('all');
        if (marker !== profileFetchGen.current) return;
        setFavResources(data.resources ?? []);
        setFavPosts(data.posts ?? []);
      } catch (err) {
        if (marker !== profileFetchGen.current) return;
        setFavError(err instanceof Error ? err.message : '加载失败');
      } finally {
        if (marker === profileFetchGen.current) setFavLoading(false);
      }
    },
    [user?.id],
  );

  const loadLikes = useCallback(
    async (era?: number) => {
      if (!user?.id) return;
      const marker = era ?? profileFetchGen.current;
      setLikesLoading(true);
      setLikesError(null);
      try {
        const data = await fetchMyLikes();
        if (marker !== profileFetchGen.current) return;
        setLikedPosts(data);
      } catch (err) {
        if (marker !== profileFetchGen.current) return;
        setLikesError(err instanceof Error ? err.message : '加载失败');
      } finally {
        if (marker === profileFetchGen.current) setLikesLoading(false);
      }
    },
    [user?.id],
  );

  useEffect(() => {
    if (!user?.id) {
      profileFetchGen.current += 1;
      setPosts([]);
      setResources([]);
      setFavResources([]);
      setFavPosts([]);
      setLikedPosts([]);
      setStats({});
      setPostsError(null);
      setResourcesError(null);
      setFavError(null);
      setLikesError(null);
      return;
    }
    profileFetchGen.current += 1;
    const era = profileFetchGen.current;
    // 切换账号时先清空，避免短暂显示上一登录用户的收藏/帖子
    setPosts([]);
    setResources([]);
    setFavResources([]);
    setFavPosts([]);
    setLikedPosts([]);
    void loadStats(era);
    void loadPosts(era);
    void loadResources(era);
    void loadFavorites(era);
    void loadLikes(era);
  }, [user?.id, loadStats, loadPosts, loadResources, loadFavorites, loadLikes]);

  useFocusEffect(
    useCallback(() => {
      if (!user?.id) return;
      const era = profileFetchGen.current;
      void loadFavorites(era);
      void loadLikes(era);
      void loadPosts(era);
      void loadResources(era);
    }, [user?.id, loadFavorites, loadLikes, loadPosts, loadResources]),
  );

  const onRefresh = async () => {
    if (!user?.id) return;
    setRefreshing(true);
    const era = profileFetchGen.current;
    await Promise.all([
      loadStats(era),
      loadPosts(era),
      loadResources(era),
      loadFavorites(era),
      loadLikes(era),
    ]);
    setRefreshing(false);
  };

  const goPostDetail = (p: DiscoverPost) =>
    navigation.navigate('PostDetail', { id: p.id, initial: p });

  if (!user) {
    return (
      <SafeAreaView style={styles.root} edges={['top']}>
        <ScreenHeader title="我的" />
        <View style={styles.loginPrompt}>
          <Text style={styles.loginTitle}>登录以查看我的主页</Text>
          <Text style={styles.loginSubtitle}>
            同步草坪收藏、我的发帖和关注
          </Text>
          <Pressable
            style={styles.loginButton}
            onPress={() => navigation.navigate('Auth')}
          >
            <Text style={styles.loginButtonText}>一键登录 / 注册</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const avatar = resolveMediaUrl(user.avatarUrl);
  const cover = resolveMediaUrl(user.coverUrl);

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <ScreenHeader title="我的" />

      <ScrollView
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        contentContainerStyle={styles.content}
      >
        <View style={styles.header}>
          {cover ? (
            <Image source={{ uri: cover }} style={styles.cover} />
          ) : (
            <View style={[styles.cover, styles.coverFallback]} />
          )}

          <View style={styles.headerBody}>
            {avatar ? (
              <Image source={{ uri: avatar }} style={styles.avatar} />
            ) : (
              <View style={[styles.avatar, styles.avatarFallback]}>
                <Text style={styles.avatarText}>
                  {(user.nickname ?? 'P').slice(0, 1).toUpperCase()}
                </Text>
              </View>
            )}

            <Text style={styles.name}>
              {user.nickname ?? user.phone ?? '未命名宠友'}
            </Text>
            <Text style={styles.meta}>
              {user.city ?? '暂未设置城市'}
            </Text>
            {!!user.bio && <Text style={styles.bio}>{user.bio}</Text>}

            <View style={styles.statsRow}>
              <StatItem label="发帖" value={posts.length} />
              <Divider />
              <StatItem label="关注" value={stats.followingCount ?? 0} />
              <Divider />
              <StatItem label="粉丝" value={stats.followersCount ?? 0} />
            </View>

            <View style={styles.actionRow}>
              <Pressable
                style={styles.primaryBtn}
                onPress={() => navigation.navigate('ProfileEdit')}
              >
                <Text style={styles.primaryBtnText}>编辑资料</Text>
              </Pressable>
              <Pressable style={styles.secondaryBtn} onPress={logout}>
                <Text style={styles.secondaryBtnText}>退出登录</Text>
              </Pressable>
            </View>
          </View>
        </View>

        <View style={styles.tabBar}>
          {TABS.map((t) => (
            <Pressable
              key={t.key}
              onPress={() => setActiveTab(t.key)}
              style={[
                styles.tabBtn,
                activeTab === t.key && styles.tabBtnActive,
              ]}
            >
              <Text
                numberOfLines={1}
                style={[
                  styles.tabText,
                  activeTab === t.key && styles.tabTextActive,
                ]}
              >
                {t.label}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.tabPanel}>
          {activeTab === 'posts' && (
            <PostsPanel
              loading={postsLoading}
              error={postsError}
              items={posts}
              onItemPress={goPostDetail}
              onRetry={loadPosts}
            />
          )}
          {activeTab === 'resources' && (
            <ResourcesPanel
              loading={resourcesLoading}
              error={resourcesError}
              items={resources}
              onPress={(r) =>
                navigation.navigate('ResourceDetail', {
                  id: r.id,
                  initial: r,
                })
              }
              onRetry={loadResources}
            />
          )}
          {activeTab === 'likes' && (
            <LikesPanel
              loading={likesLoading}
              error={likesError}
              items={likedPosts}
              onItemPress={goPostDetail}
              onRetry={loadLikes}
            />
          )}
          {activeTab === 'favorites' && (
            <FavoritesPanel
              loading={favLoading}
              error={favError}
              resources={favResources}
              posts={favPosts}
              onResourcePress={(r) =>
                navigation.navigate('ResourceDetail', {
                  id: r.id,
                  initial: r,
                })
              }
              onPostPress={goPostDetail}
              onRetry={loadFavorites}
            />
          )}
        </View>

        <SectionCard title="我的宠物">
          {user.petName || user.petBreed ? (
            <View style={styles.petRow}>
              <View style={styles.petAvatar}>
                <Text style={styles.petAvatarText}>
                  {(user.petName ?? '🐾').slice(0, 1)}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.petName}>{user.petName ?? '未命名'}</Text>
                <Text style={styles.petMeta}>
                  {[user.petBreed, user.petGender, user.petBirthday]
                    .filter(Boolean)
                    .join(' · ') || '资料待完善'}
                </Text>
              </View>
            </View>
          ) : (
            <Text style={styles.empty}>还没添加宠物，点"编辑资料"添加</Text>
          )}
        </SectionCard>

        <SectionCard title="账号">
          <RowItem label="手机号" value={user.phone ?? '未绑定'} />
          <RowItem label="邮箱" value={user.email ?? '未绑定'} />
          <RowItem label="用户 ID" value={user.id} mono />
        </SectionCard>
      </ScrollView>
    </SafeAreaView>
  );
};

const PanelEmpty = ({ text }: { text: string }) => (
  <View style={styles.panelEmpty}>
    <Text style={styles.panelEmptyText}>{text}</Text>
  </View>
);

const PanelLoading = () => (
  <View style={styles.panelLoading}>
    <ActivityIndicator color={colors.primary} />
  </View>
);

const PanelError = ({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) => (
  <View style={styles.panelEmpty}>
    <Text style={[styles.panelEmptyText, { color: '#d32f2f' }]}>{message}</Text>
    <Pressable style={styles.retryBtn} onPress={onRetry}>
      <Text style={styles.retryText}>重试</Text>
    </Pressable>
  </View>
);

const PostsPanel = ({
  loading,
  error,
  items,
  onItemPress,
  onRetry,
}: {
  loading: boolean;
  error: string | null;
  items: DiscoverPost[];
  onItemPress: (p: DiscoverPost) => void;
  onRetry: () => void;
}) => {
  if (loading && items.length === 0) return <PanelLoading />;
  if (error) return <PanelError message={error} onRetry={onRetry} />;
  if (items.length === 0)
    return <PanelEmpty text="还没有发过帖，去发现页发布第一条吧～" />;
  return (
    <View style={styles.grid}>
      {items.map((item) => (
        <DiscoverPostCard key={item.id} item={item} onPress={onItemPress} />
      ))}
    </View>
  );
};

const LikesPanel = ({
  loading,
  error,
  items,
  onItemPress,
  onRetry,
}: {
  loading: boolean;
  error: string | null;
  items: DiscoverPost[];
  onItemPress: (p: DiscoverPost) => void;
  onRetry: () => void;
}) => {
  if (loading && items.length === 0) return <PanelLoading />;
  if (error) return <PanelError message={error} onRetry={onRetry} />;
  if (items.length === 0)
    return <PanelEmpty text="还没有喜欢的帖子，去发现页点心心吧～" />;
  return (
    <View style={styles.grid}>
      {items.map((item) => (
        <DiscoverPostCard key={item.id} item={item} onPress={onItemPress} />
      ))}
    </View>
  );
};

const ResourcesPanel = ({
  loading,
  error,
  items,
  onPress,
  onRetry,
}: {
  loading: boolean;
  error: string | null;
  items: Resource[];
  onPress: (r: Resource) => void;
  onRetry: () => void;
}) => {
  if (loading && items.length === 0) return <PanelLoading />;
  if (error) return <PanelError message={error} onRetry={onRetry} />;
  if (items.length === 0)
    return <PanelEmpty text="还没有提交过资源，发布一个吧～" />;
  return (
    <View>
      {items.map((item) => (
        <ResourceCard
          key={item.id}
          item={item}
          showStatus
          showFavorite={false}
          onPress={onPress}
        />
      ))}
    </View>
  );
};

const FavoritesPanel = ({
  loading,
  error,
  resources,
  posts,
  onResourcePress,
  onPostPress,
  onRetry,
}: {
  loading: boolean;
  error: string | null;
  resources: Resource[];
  posts: DiscoverPost[];
  onResourcePress: (r: Resource) => void;
  onPostPress: (p: DiscoverPost) => void;
  onRetry: () => void;
}) => {
  if (loading && resources.length === 0 && posts.length === 0)
    return <PanelLoading />;
  if (error) return <PanelError message={error} onRetry={onRetry} />;
  if (resources.length === 0 && posts.length === 0)
    return (
      <PanelEmpty text="还没有收藏的地标，去首页点 ☆ 收藏喜欢的地标吧～" />
    );
  return (
    <View style={{ gap: spacing.lg }}>
      {resources.length > 0 && (
        <View>
          {resources.map((item) => (
            <ResourceCard
              key={item.id}
              item={item}
              showFavorite={false}
              onPress={onResourcePress}
            />
          ))}
        </View>
      )}
      {posts.length > 0 && (
        <View>
          <Text style={styles.subSectionTitle}>帖子 · {posts.length}</Text>
          <View style={styles.grid}>
            {posts.map((item) => (
              <DiscoverPostCard
                key={item.id}
                item={item}
                onPress={onPostPress}
              />
            ))}
          </View>
        </View>
      )}
    </View>
  );
};

const StatItem = ({ label, value }: { label: string; value: number }) => (
  <View style={styles.statItem}>
    <Text style={styles.statValue}>{value}</Text>
    <Text style={styles.statLabel}>{label}</Text>
  </View>
);

const Divider = () => <View style={styles.statDivider} />;

const SectionCard = ({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) => (
  <View style={styles.section}>
    <Text style={styles.sectionTitle}>{title}</Text>
    <View style={styles.sectionBody}>{children}</View>
  </View>
);

const RowItem = ({
  label,
  value,
  mono,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) => (
  <View style={styles.rowItem}>
    <Text style={styles.rowLabel}>{label}</Text>
    <Text
      style={[styles.rowValue, mono && { fontSize: 11 }]}
      numberOfLines={1}
      selectable
    >
      {value}
    </Text>
  </View>
);

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.xl, paddingBottom: spacing.xxxl, gap: spacing.lg },

  header: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    overflow: 'hidden',
  },
  cover: {
    width: '100%',
    height: 110,
    backgroundColor: colors.primarySoft,
  },
  coverFallback: { backgroundColor: colors.primarySoft },
  headerBody: {
    padding: spacing.xl,
    paddingTop: spacing.xxl,
    gap: spacing.sm,
    alignItems: 'center',
    marginTop: -40,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 3,
    borderColor: colors.surface,
    backgroundColor: colors.primarySoft,
  },
  avatarFallback: { alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 30, fontWeight: '900', color: colors.primary },
  name: { fontSize: 20, fontWeight: '900', color: colors.textPrimary },
  meta: { fontSize: 13, color: colors.textSecondary, fontWeight: '700' },
  bio: {
    fontSize: 13,
    color: colors.textPrimary,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 18,
    marginTop: spacing.sm,
  },

  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
    marginTop: spacing.md,
  },
  statItem: { alignItems: 'center', gap: 2, minWidth: 56 },
  statValue: { fontSize: 18, fontWeight: '900', color: colors.textPrimary },
  statLabel: { fontSize: 11, color: colors.textSecondary, fontWeight: '700' },
  statDivider: {
    width: 1,
    height: 24,
    backgroundColor: colors.borderStrong,
  },

  actionRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  primaryBtn: {
    paddingHorizontal: spacing.xxl,
    paddingVertical: 10,
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: colors.borderStrong,
  },
  primaryBtnText: { color: '#fff', fontSize: 13, fontWeight: '900' },
  secondaryBtn: {
    paddingHorizontal: spacing.xxl,
    paddingVertical: 10,
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: colors.borderStrong,
  },
  secondaryBtnText: { color: colors.textPrimary, fontSize: 13, fontWeight: '800' },

  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    padding: 3,
    gap: 2,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: radius.pill,
    alignItems: 'center',
  },
  tabBtnActive: { backgroundColor: colors.primary },
  tabText: { fontSize: 12, fontWeight: '800', color: colors.textSecondary },
  tabTextActive: { color: '#fff' },

  tabPanel: { minHeight: 120 },
  panelLoading: {
    paddingVertical: spacing.xxl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  panelEmpty: {
    paddingVertical: spacing.xxl,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  panelEmptyText: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  retryBtn: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
  },
  retryText: { color: colors.textPrimary, fontSize: 13, fontWeight: '900' },

  subSectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },

  section: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    padding: spacing.lg,
    gap: spacing.md,
  },
  sectionTitle: { fontSize: 14, fontWeight: '900', color: colors.textPrimary },
  sectionBody: { gap: spacing.md },

  petRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  petAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  petAvatarText: { fontSize: 22 },
  petName: { fontSize: 15, fontWeight: '800', color: colors.textPrimary },
  petMeta: { fontSize: 12, color: colors.textSecondary, fontWeight: '700', marginTop: 2 },
  empty: { fontSize: 13, color: colors.textSecondary, fontWeight: '700' },

  rowItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.lg,
  },
  rowLabel: { fontSize: 13, color: colors.textSecondary, fontWeight: '700' },
  rowValue: {
    flex: 1,
    textAlign: 'right',
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },

  loginPrompt: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xxl,
    gap: spacing.md,
  },
  loginTitle: { fontSize: 18, fontWeight: '900', color: colors.textPrimary },
  loginSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: '700',
    textAlign: 'center',
  },
  loginButton: {
    marginTop: spacing.lg,
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.md,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: colors.borderStrong,
  },
  loginButtonText: { color: '#fff', fontSize: 15, fontWeight: '900' },
});
