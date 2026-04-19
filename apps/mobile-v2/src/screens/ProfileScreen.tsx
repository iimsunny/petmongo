import { useCallback, useEffect, useState } from 'react';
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
import { useSessionStore } from '@/store/sessionStore';
import { fetchUser } from '@/api/usersApi';
import { resolveMediaUrl } from '@/api/client';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList, TabParamList } from '@/navigation/types';
import type { User } from '@/types/models';

type Props = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, 'Profile'>,
  NativeStackScreenProps<RootStackParamList>
>;

type UserStats = {
  followingCount?: number;
  followersCount?: number;
  likesReceivedCount?: number;
};

export const ProfileScreen = ({ navigation }: Props) => {
  const user = useSessionStore((s) => s.user);
  const setUser = useSessionStore((s) => s.setUser);
  const logout = useSessionStore((s) => s.logout);

  const [stats, setStats] = useState<UserStats>({});
  const [refreshing, setRefreshing] = useState(false);

  const loadStats = useCallback(async () => {
    if (!user) return;
    try {
      const latest = (await fetchUser(user.id)) as User & UserStats;
      setStats({
        followingCount: latest.followingCount,
        followersCount: latest.followersCount,
        likesReceivedCount: latest.likesReceivedCount,
      });
      await setUser({
        ...user,
        nickname: latest.nickname ?? user.nickname,
        city: latest.city ?? user.city,
        bio: latest.bio ?? user.bio,
        avatarUrl: latest.avatarUrl ?? user.avatarUrl,
        coverUrl: latest.coverUrl ?? user.coverUrl,
        petName: latest.petName ?? user.petName,
        petBreed: latest.petBreed ?? user.petBreed,
        petGender: latest.petGender ?? user.petGender,
        petBirthday: latest.petBirthday ?? user.petBirthday,
      });
    } catch {
      // 静默失败，保留缓存数据
    }
  }, [user?.id]);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadStats();
    setRefreshing(false);
  };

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
              <StatItem label="关注" value={stats.followingCount ?? 0} />
              <Divider />
              <StatItem label="粉丝" value={stats.followersCount ?? 0} />
              <Divider />
              <StatItem label="获赞" value={stats.likesReceivedCount ?? 0} />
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
