import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '@/theme/colors';
import { radius, spacing } from '@/theme/spacing';
import { resolveMediaUrl } from '@/api/client';
import type { DiscoverPost } from '@/types/models';

type Props = {
  item: DiscoverPost;
  onPress?: (item: DiscoverPost) => void;
  /** 封面长宽比（width/height）。默认 0.75 (3:4) */
  aspectRatio?: number;
  /** 是否使用瀑布流模式：宽度交给外层控制 */
  masonry?: boolean;
};

export const DiscoverPostCard = ({
  item,
  onPress,
  aspectRatio = 3 / 4,
  masonry = false,
}: Props) => {
  const cover = resolveMediaUrl(item.coverUrl ?? item.mediaUrl ?? null);
  const [failedCover, setFailedCover] = useState<string | null>(null);
  const avatar = resolveMediaUrl(item.authorAvatarUrl ?? null);

  return (
    <Pressable
      onPress={onPress ? () => onPress(item) : undefined}
      style={({ pressed }) => [
        styles.card,
        masonry && styles.cardMasonry,
        pressed && { opacity: 0.85 },
      ]}
    >
      <View style={styles.coverWrap}>
        {cover && cover !== failedCover ? (
          <Image
            source={{ uri: cover }}
            style={[styles.cover, { aspectRatio }]}
            onError={() => setFailedCover(cover)}
          />
        ) : (
          <View
            style={[styles.cover, styles.coverPlaceholder, { aspectRatio }]}
          >
            <Text style={styles.coverPlaceholderText} numberOfLines={6}>
              {item.postType === 'text'
                ? item.body || item.title || '文字帖'
                : item.category}
            </Text>
          </View>
        )}
        {item.postType === 'video' && (
          <View style={styles.typeBadge}>
            <Text style={styles.typeBadgeText}>▶ 视频</Text>
          </View>
        )}
        {item.postType === 'text' && (
          <View style={styles.typeBadge}>
            <Text style={styles.typeBadgeText}>文字</Text>
          </View>
        )}
      </View>

      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={2}>
          {item.title}
        </Text>

        <View style={styles.footer}>
          <View style={styles.author}>
            {avatar ? (
              <Image source={{ uri: avatar }} style={styles.avatar} />
            ) : (
              <View style={[styles.avatar, styles.avatarFallback]}>
                <Text style={styles.avatarText}>
                  {(item.authorName ?? 'P').slice(0, 1).toUpperCase()}
                </Text>
              </View>
            )}
            <Text style={styles.authorName} numberOfLines={1}>
              {item.authorName}
            </Text>
          </View>

          <View style={styles.likesPill}>
            <Text style={styles.likesText}>♥ {item.likes}</Text>
          </View>
        </View>

        {!!item.city && (
          <View style={styles.metaRow}>
            <View style={styles.pill}>
              <Text style={styles.pillText}>{item.category}</Text>
            </View>
            <Text style={styles.metaText}>· {item.city}</Text>
          </View>
        )}
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    width: '48%',
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    marginBottom: spacing.lg,
    overflow: 'hidden',
  },
  cardMasonry: {
    width: '100%',
    marginBottom: 0,
  },
  coverWrap: {
    position: 'relative',
  },
  cover: {
    width: '100%',
    backgroundColor: '#f0f0f0',
    borderBottomWidth: 2,
    borderBottomColor: colors.borderStrong,
  },
  coverPlaceholder: {
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  coverPlaceholderText: {
    color: colors.textSecondary,
    fontWeight: '700',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
  },
  typeBadge: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.sm,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  typeBadgeText: { color: '#fff', fontSize: 11, fontWeight: '900' },
  body: { padding: spacing.md, gap: spacing.sm },
  title: { fontSize: 14, fontWeight: '800', color: colors.textPrimary, lineHeight: 18 },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  author: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  avatar: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    backgroundColor: colors.primarySoft,
  },
  avatarFallback: { alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 10, fontWeight: '900', color: colors.primary },
  authorName: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '700',
    flexShrink: 1,
  },
  likesPill: {
    backgroundColor: colors.primarySoft,
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  likesText: { fontSize: 11, color: colors.primary, fontWeight: '800' },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pill: {
    backgroundColor: colors.tagBlue,
    borderRadius: radius.md,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  pillText: { color: '#fff', fontSize: 11, fontWeight: '800' },
  metaText: { fontSize: 11, color: colors.textSecondary, fontWeight: '700' },
});
