import { useCallback, useEffect, useMemo, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '@/theme/colors';
import { radius, spacing } from '@/theme/spacing';
import { ScreenHeader } from '@/components/ScreenHeader';
import { CategoryChip } from '@/components/CategoryChip';
import { DiscoverPostCard } from '@/components/DiscoverPostCard';
import { fetchDiscoverPosts } from '@/api/discoverApi';
import type { DiscoverPost } from '@/types/models';
import { useCityStore } from '@/store/cityStore';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList, TabParamList } from '@/navigation/types';

type Props = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, 'Discover'>,
  NativeStackScreenProps<RootStackParamList>
>;

const CATEGORIES = ['推荐', '草坪', '遛狗', '萌宠', 'vlog', '科普'] as const;

/** 用 id 做稳定 hash，得到 [0..n-1] 的伪随机分桶 */
const stableHash = (id: string): number => {
  let h = 0;
  for (let i = 0; i < id.length; i++) {
    h = (h * 31 + id.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
};

/** 给每张卡分配一个稳定的封面长宽比，营造小红书瀑布流的错落感 */
const ASPECT_BUCKETS = [3 / 4, 1, 4 / 5, 5 / 6, 9 / 13, 1 / 1.2];
const computeAspect = (item: DiscoverPost): number => {
  if (item.postType === 'video') return 9 / 13;
  if (item.postType === 'text') return 1 / 1.05;
  const bucket = stableHash(item.id) % ASPECT_BUCKETS.length;
  return ASPECT_BUCKETS[bucket] ?? 3 / 4;
};

export const DiscoverScreen = ({ navigation }: Props) => {
  const city = useCityStore((s) => s.city);
  const [category, setCategory] = useState<string>('推荐');
  const [keyword, setKeyword] = useState('');
  const [queryKey, setQueryKey] = useState('');
  const [items, setItems] = useState<DiscoverPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (opts?: { silent?: boolean }) => {
      if (!opts?.silent) setLoading(true);
      setError(null);
      try {
        const data = await fetchDiscoverPosts({
          category,
          city,
          q: queryKey || undefined,
        });
        setItems(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : '加载失败');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [city, category, queryKey],
  );

  useEffect(() => {
    load();
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      void load({ silent: true });
    }, [load]),
  );

  const onRefresh = () => {
    setRefreshing(true);
    load({ silent: true });
  };

  const commitSearch = () => setQueryKey(keyword.trim());

  // 把帖子按估算高度交替分配到左右两列，形成错落瀑布流
  const columns = useMemo(() => {
    const left: { item: DiscoverPost; aspect: number }[] = [];
    const right: { item: DiscoverPost; aspect: number }[] = [];
    let lh = 0;
    let rh = 0;
    // 文本块（标题+作者+城市）大致估算成 90，封面用 1/aspect 表示相对高度
    for (const item of items) {
      const aspect = computeAspect(item);
      const h = 1 / aspect + 0.5;
      if (lh <= rh) {
        left.push({ item, aspect });
        lh += h;
      } else {
        right.push({ item, aspect });
        rh += h;
      }
    }
    return { left, right };
  }, [items]);

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <ScreenHeader title="发现" subtitle={`${city} · 社区推荐`} />

      <View style={styles.searchRow}>
        <TextInput
          style={styles.searchInput}
          value={keyword}
          onChangeText={setKeyword}
          onSubmitEditing={commitSearch}
          onBlur={commitSearch}
          returnKeyType="search"
          placeholder="搜索标题、作者或标签"
          placeholderTextColor={colors.textSecondary}
        />
      </View>

      <View style={styles.filterRow}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: spacing.xl }}
        >
          {CATEGORIES.map((c) => (
            <CategoryChip
              key={c}
              label={c}
              active={category === c}
              onPress={() => setCategory(c)}
            />
          ))}
        </ScrollView>
      </View>

      <ScrollView
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {loading && items.length === 0 ? (
          <View style={styles.center}>
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : error ? (
          <View style={styles.center}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : items.length === 0 ? (
          <View style={styles.center}>
            <Text style={styles.emptyText}>还没有内容，去第一位发帖吧～</Text>
          </View>
        ) : (
          <View style={styles.masonry}>
            <View style={styles.masonryColumn}>
              {columns.left.map(({ item, aspect }) => (
                <DiscoverPostCard
                  key={item.id}
                  item={item}
                  aspectRatio={aspect}
                  masonry
                  onPress={(p) =>
                    navigation.navigate('PostDetail', { id: p.id, initial: p })
                  }
                />
              ))}
            </View>
            <View style={styles.masonryColumn}>
              {columns.right.map(({ item, aspect }) => (
                <DiscoverPostCard
                  key={item.id}
                  item={item}
                  aspectRatio={aspect}
                  masonry
                  onPress={(p) =>
                    navigation.navigate('PostDetail', { id: p.id, initial: p })
                  }
                />
              ))}
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  searchRow: { paddingHorizontal: spacing.xl, paddingTop: spacing.sm },
  searchInput: {
    borderWidth: 2,
    borderColor: colors.borderStrong,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
    backgroundColor: colors.surface,
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  filterRow: { paddingVertical: spacing.sm },
  list: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxxl,
  },
  masonry: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  masonryColumn: {
    flex: 1,
    gap: spacing.md,
  },
  center: {
    paddingVertical: spacing.xxxl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: { color: colors.textSecondary, fontSize: 14, fontWeight: '700' },
  errorText: { color: '#d32f2f', fontSize: 14, fontWeight: '700' },
});
