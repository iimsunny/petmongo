import { useCallback, useEffect, useState } from 'react';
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

  const onRefresh = () => {
    setRefreshing(true);
    load({ silent: true });
  };

  const commitSearch = () => setQueryKey(keyword.trim());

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
          <View style={styles.grid}>
            {items.map((item) => (
              <DiscoverPostCard
                key={item.id}
                item={item}
                onFavoriteChange={(id, fav) =>
                  setItems((prev) =>
                    prev.map((x) => (x.id === id ? { ...x, favorited: fav } : x)),
                  )
                }
                onRequireAuth={() => navigation.navigate('Auth')}
              />
            ))}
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
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  center: {
    paddingVertical: spacing.xxxl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: { color: colors.textSecondary, fontSize: 14, fontWeight: '700' },
  errorText: { color: '#d32f2f', fontSize: 14, fontWeight: '700' },
});
