import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '@/theme/colors';
import { radius, spacing } from '@/theme/spacing';
import { resolveMediaUrl } from '@/api/client';
import { fetchResourceById } from '@/api/resourceApi';
import type { ResourceDetail } from '@/types/models';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/navigation/types';
import { FavoriteButton } from '@/components/FavoriteButton';

type Props = NativeStackScreenProps<RootStackParamList, 'ResourceDetail'>;

const HEADER_BACK_HIT = 12;

const formatDate = (iso?: string | null): string | null => {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

const notify = (title: string, message?: string) => {
  if (Platform.OS === 'web') {
    // eslint-disable-next-line no-alert
    window.alert(message ? `${title}\n${message}` : title);
  } else {
    Alert.alert(title, message);
  }
};

const copyText = async (text: string): Promise<boolean> => {
  try {
    if (
      Platform.OS === 'web' &&
      typeof navigator !== 'undefined' &&
      navigator.clipboard
    ) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through */
  }
  // Native 端不强依赖 Clipboard 模块，提示一下让用户长按复制
  return false;
};

export const ResourceDetailScreen = ({ route, navigation }: Props) => {
  const { id, initial } = route.params;
  const { width } = useWindowDimensions();

  const [detail, setDetail] = useState<ResourceDetail | null>(
    initial
      ? {
          ...initial,
          createdAt: '',
          submitter: null,
        }
      : null,
  );
  const [loading, setLoading] = useState(!initial);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (silent?: boolean) => {
      if (!silent) setLoading(true);
      setError(null);
      try {
        const data = await fetchResourceById(id);
        setDetail(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : '加载失败');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [id],
  );

  useEffect(() => {
    void load();
  }, [load]);

  const onRefresh = () => {
    setRefreshing(true);
    void load(true);
  };

  if (!detail && loading) {
    return (
      <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
        <TopBar
          onBack={() => navigation.goBack()}
          title="资源详情"
        />
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (!detail) {
    return (
      <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
        <TopBar
          onBack={() => navigation.goBack()}
          title="资源详情"
        />
        <View style={styles.center}>
          <Text style={styles.errorText}>{error ?? '资源不存在'}</Text>
          <Pressable style={styles.retryBtn} onPress={() => void load()}>
            <Text style={styles.retryText}>重试</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const mediaList = detail.media ?? [];
  const heroUrl = resolveMediaUrl(
    mediaList.find((m) => m.type === 'image')?.url ?? detail.coverUrl ?? null,
  );

  // 用于横滑相册（去重 + 优先）
  const galleryUrls = (() => {
    const list: string[] = [];
    const push = (u?: string | null) => {
      const r = resolveMediaUrl(u ?? null);
      if (r && !list.includes(r)) list.push(r);
    };
    push(detail.coverUrl);
    mediaList.forEach((m) => push(m.url));
    return list;
  })();

  const created = formatDate(detail.createdAt);
  const submitter = detail.submitter;
  const submitterAvatar = resolveMediaUrl(submitter?.avatarUrl ?? null);

  const onCopyLocation = async () => {
    if (!detail.locationHint) return;
    const ok = await copyText(detail.locationHint);
    notify(ok ? '已复制位置' : '请长按下方文字手动复制');
  };

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <TopBar
        onBack={() => navigation.goBack()}
        title={detail.title}
        rightSlot={
          <FavoriteButton
            targetType="resource"
            targetId={detail.id}
            favorited={!!detail.favorited}
            size="md"
            onChange={(v) =>
              setDetail((prev) => (prev ? { ...prev, favorited: v } : prev))
            }
            onRequireAuth={() => navigation.navigate('Auth')}
          />
        }
      />

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: spacing.xxxl * 2 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* 主图 / 相册 */}
        {galleryUrls.length === 0 ? (
          <View style={[styles.heroPlaceholder, { height: width * 0.6 }]}>
            <Text style={styles.heroPlaceholderText}>暂无图片</Text>
          </View>
        ) : galleryUrls.length === 1 ? (
          <Image
            source={{ uri: heroUrl ?? galleryUrls[0]! }}
            style={[styles.hero, { height: width * 0.6 }]}
            resizeMode="cover"
          />
        ) : (
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            style={{ height: width * 0.6 }}
          >
            {galleryUrls.map((u, i) => (
              <Image
                key={`${u}-${i}`}
                source={{ uri: u }}
                style={{
                  width,
                  height: width * 0.6,
                  backgroundColor: '#eee',
                }}
                resizeMode="cover"
              />
            ))}
          </ScrollView>
        )}

        <View style={styles.body}>
          {/* 标题 + 验证徽章 */}
          <View style={styles.titleRow}>
            <Text style={styles.title}>{detail.title}</Text>
            <View
              style={[
                styles.badge,
                detail.verified ? styles.badgeOk : styles.badgePending,
              ]}
            >
              <Text style={styles.badgeText}>
                {detail.verified ? '已验证' : '待验证'}
              </Text>
            </View>
          </View>

          <Text style={styles.meta}>
            {detail.category} · {detail.city}
            {created ? ` · ${created} 提交` : ''}
          </Text>

          {detail.tags.length > 0 && (
            <View style={styles.tagRow}>
              {detail.tags.map((t, i) => (
                <View style={styles.tag} key={`${t}-${i}`}>
                  <Text style={styles.tagText}>{t}</Text>
                </View>
              ))}
            </View>
          )}

          {/* 信息区块 */}
          {detail.locationHint && (
            <Section
              tone="location"
              label="位置提示"
              text={detail.locationHint}
              actionLabel="复制位置"
              onAction={onCopyLocation}
            />
          )}
          {detail.safety && (
            <Section tone="warning" label="安全提示" text={detail.safety} />
          )}
          {detail.bestTime && (
            <Section tone="info" label="推荐时段" text={detail.bestTime} />
          )}

          {/* 提交者 */}
          {submitter && (
            <View style={styles.submitterCard}>
              <Text style={styles.submitterTitle}>由用户提交</Text>
              <View style={styles.submitterRow}>
                <View style={styles.avatar}>
                  {submitterAvatar ? (
                    <Image
                      source={{ uri: submitterAvatar }}
                      style={styles.avatarImg}
                    />
                  ) : (
                    <Text style={styles.avatarFallback}>
                      {(submitter.nickname ?? '友').slice(0, 1)}
                    </Text>
                  )}
                </View>
                <Text style={styles.submitterName}>
                  {submitter.nickname ?? '匿名宠友'}
                </Text>
              </View>
            </View>
          )}

          {/* 状态/审核 */}
          {!detail.verified && (
            <View style={styles.pendingNote}>
              <Text style={styles.pendingNoteText}>
                ⓘ 此资源由社区提交，正在等待审核。审核通过前展示信息可能存在变动。
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const TopBar = ({
  onBack,
  title,
  rightSlot,
}: {
  onBack: () => void;
  title: string;
  rightSlot?: React.ReactNode;
}) => (
  <View style={styles.topBar}>
    <Pressable
      onPress={onBack}
      hitSlop={HEADER_BACK_HIT}
      style={styles.backBtn}
    >
      <Text style={styles.backText}>‹ 返回</Text>
    </Pressable>
    <Text style={styles.topBarTitle} numberOfLines={1}>
      {title}
    </Text>
    <View style={styles.topBarRight}>{rightSlot}</View>
  </View>
);

const Section = ({
  label,
  text,
  tone,
  actionLabel,
  onAction,
}: {
  label: string;
  text: string;
  tone: 'warning' | 'info' | 'location';
  actionLabel?: string;
  onAction?: () => void;
}) => {
  const toneStyle =
    tone === 'warning'
      ? styles.sectionWarning
      : tone === 'location'
        ? styles.sectionLocation
        : styles.sectionInfo;
  const labelToneStyle =
    tone === 'warning'
      ? styles.sectionLabelWarning
      : tone === 'location'
        ? styles.sectionLabelLocation
        : styles.sectionLabelInfo;

  return (
    <View style={[styles.section, toneStyle]}>
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionLabel, labelToneStyle]}>{label}</Text>
        {actionLabel && onAction && (
          <Pressable onPress={onAction} hitSlop={6}>
            <Text style={styles.sectionAction}>{actionLabel}</Text>
          </Pressable>
        )}
      </View>
      <Text style={styles.sectionText} selectable>
        {text}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.md,
  },
  errorText: { color: '#d32f2f', fontSize: 14, fontWeight: '800' },
  retryBtn: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
  },
  retryText: { color: colors.textPrimary, fontSize: 13, fontWeight: '900' },

  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    backgroundColor: colors.surface,
    borderBottomWidth: 2,
    borderBottomColor: colors.borderStrong,
  },
  backBtn: { paddingVertical: 4, paddingRight: spacing.sm, minWidth: 64 },
  topBarRight: {
    minWidth: 64,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  backText: { fontSize: 15, fontWeight: '900', color: colors.textPrimary },
  topBarTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '900',
    color: colors.textPrimary,
    textAlign: 'center',
  },

  hero: { width: '100%', backgroundColor: '#eee' },
  heroPlaceholder: {
    width: '100%',
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 2,
    borderBottomColor: colors.borderStrong,
  },
  heroPlaceholderText: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },

  body: { padding: spacing.xl, gap: spacing.lg },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  title: {
    flex: 1,
    fontSize: 24,
    fontWeight: '900',
    color: colors.textPrimary,
    letterSpacing: -0.5,
  },
  badge: {
    borderRadius: radius.md,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 2,
    borderColor: colors.borderStrong,
  },
  badgeOk: { backgroundColor: colors.tagBlue },
  badgePending: { backgroundColor: colors.textSecondary },
  badgeText: { color: '#fff', fontSize: 12, fontWeight: '900' },

  meta: { color: colors.textSecondary, fontSize: 13, fontWeight: '700' },

  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tag: {
    borderWidth: 2,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: colors.surface,
  },
  tagText: { fontSize: 12, fontWeight: '800', color: colors.textPrimary },

  section: {
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    padding: spacing.md,
    gap: spacing.xs,
  },
  sectionWarning: { backgroundColor: colors.warningBg },
  sectionInfo: { backgroundColor: colors.surface },
  sectionLocation: { backgroundColor: colors.surface },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionLabel: { fontSize: 12, fontWeight: '900' },
  sectionLabelWarning: { color: colors.warningText },
  sectionLabelInfo: { color: colors.textSecondary },
  sectionLabelLocation: { color: colors.textPrimary },
  sectionAction: {
    fontSize: 12,
    fontWeight: '900',
    color: colors.primary,
  },
  sectionText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
    lineHeight: 20,
  },

  submitterCard: {
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    padding: spacing.md,
    gap: spacing.sm,
    backgroundColor: colors.surface,
  },
  submitterTitle: {
    fontSize: 12,
    fontWeight: '900',
    color: colors.textSecondary,
  },
  submitterRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  avatarImg: { width: '100%', height: '100%' },
  avatarFallback: {
    fontSize: 14,
    fontWeight: '900',
    color: colors.textPrimary,
  },
  submitterName: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.textPrimary,
  },

  pendingNote: {
    borderRadius: radius.md,
    backgroundColor: colors.warningBg,
    padding: spacing.md,
    borderWidth: 2,
    borderColor: colors.borderStrong,
  },
  pendingNoteText: {
    fontSize: 12,
    color: colors.warningText,
    fontWeight: '700',
    lineHeight: 18,
  },
});
