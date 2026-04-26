import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '@/theme/colors';
import { radius, spacing } from '@/theme/spacing';
import { resolveMediaUrl } from '@/api/client';
import type { Resource } from '@/types/models';
import { FavoriteButton } from './FavoriteButton';

type Props = {
  item: Resource;
  onPress?: (item: Resource) => void;
  onFavoriteChange?: (id: string, favorited: boolean) => void;
  onRequireAuth?: () => void;
  showFavorite?: boolean;
  /** 显示我提交时的状态徽章（pending/approved 等） */
  showStatus?: boolean;
};

const STATUS_LABELS: Record<string, string> = {
  pending: '审核中',
  approved: '已通过',
  rejected: '已拒绝',
};

export const ResourceCard = ({
  item,
  onPress,
  onFavoriteChange,
  onRequireAuth,
  showFavorite = true,
  showStatus = false,
}: Props) => {
  const media = item.media ?? [];
  const cover = media.find((m) => m.type === 'image');
  const coverUrl = resolveMediaUrl(cover?.url ?? item.coverUrl ?? null);
  const tags = item.tags ?? [];
  const statusLabel =
    showStatus && item.status ? STATUS_LABELS[item.status] ?? item.status : null;

  return (
    <Pressable
      onPress={onPress ? () => onPress(item) : undefined}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      <View style={styles.cover}>
        {coverUrl ? (
          <Image source={{ uri: coverUrl }} style={styles.coverImage} />
        ) : (
          <View style={styles.coverPlaceholder}>
            <Text style={styles.coverPlaceholderText}>暂无图片</Text>
          </View>
        )}
        {showFavorite && (
          <View style={styles.favWrap}>
            <FavoriteButton
              targetType="resource"
              targetId={item.id}
              favorited={!!item.favorited}
              size="md"
              onChange={(v) => onFavoriteChange?.(item.id, v)}
              onRequireAuth={onRequireAuth}
            />
          </View>
        )}
      </View>

      <View style={styles.content}>
        <View style={styles.headerRow}>
          <Text style={styles.title} numberOfLines={1}>
            {item.title}
          </Text>
          <View
            style={[
              styles.badge,
              !item.verified && { backgroundColor: colors.textSecondary },
            ]}
          >
            <Text style={styles.badgeText}>{item.verified ? '已验证' : '待验证'}</Text>
          </View>
        </View>

        <Text style={styles.subtitle}>
          {item.category} · {item.city}
          {statusLabel ? ` · ${statusLabel}` : ''}
        </Text>

        {tags.length > 0 && (
          <View style={styles.tagRow}>
            {tags.map((tag, idx) => (
              <View key={`${tag}-${idx}`} style={styles.tag}>
                <Text style={styles.tagText}>{tag}</Text>
              </View>
            ))}
          </View>
        )}

        {item.safety && (
          <View style={styles.safetyRow}>
            <Text style={styles.safetyLabel}>安全提示</Text>
            <Text style={styles.safetyText}>{item.safety}</Text>
          </View>
        )}
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    marginBottom: spacing.xl,
    borderWidth: 2,
    borderColor: colors.borderStrong,
  },
  cardPressed: {
    opacity: 0.85,
  },
  cover: {
    height: 160,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    borderBottomWidth: 2,
    borderBottomColor: colors.borderStrong,
    overflow: 'hidden',
    backgroundColor: '#f0f0f0',
    position: 'relative',
  },
  coverImage: { width: '100%', height: '100%' },
  coverPlaceholder: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  coverPlaceholderText: { color: '#666', fontWeight: '700', fontSize: 12 },
  favWrap: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
  },
  content: { padding: spacing.lg, gap: spacing.md },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  title: {
    flex: 1,
    fontSize: 18,
    fontWeight: '900',
    color: colors.textPrimary,
    letterSpacing: -0.5,
  },
  badge: {
    backgroundColor: colors.tagBlue,
    borderRadius: radius.md,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 2,
    borderColor: colors.borderStrong,
  },
  badgeText: { color: '#fff', fontSize: 12, fontWeight: '800' },
  subtitle: { color: colors.textSecondary, fontSize: 13, fontWeight: '700' },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tag: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 2,
    borderColor: colors.borderStrong,
  },
  tagText: { fontSize: 12, color: colors.textPrimary, fontWeight: '700' },
  safetyRow: {
    backgroundColor: colors.warningBg,
    borderRadius: radius.md,
    padding: 10,
    gap: 4,
    borderWidth: 2,
    borderColor: colors.borderStrong,
  },
  safetyLabel: { fontSize: 12, color: colors.warningText, fontWeight: '800' },
  safetyText: { fontSize: 13, color: colors.textPrimary, fontWeight: '500' },
});
