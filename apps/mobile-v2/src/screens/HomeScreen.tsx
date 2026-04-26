import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { fetchResources } from '@/api/resourceApi';
import type { Resource } from '@/types/models';
import { ResourceCard } from '@/components/ResourceCard';
import { CategoryChip } from '@/components/CategoryChip';
import { ScreenHeader } from '@/components/ScreenHeader';
import { useCityStore } from '@/store/cityStore';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList, TabParamList } from '@/navigation/types';

type Props = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, 'Home'>,
  NativeStackScreenProps<RootStackParamList>
>;

const CATEGORIES = ['全部', '草坪', '咖啡馆', '餐厅', '公园', '宠物医院'] as const;

export const HomeScreen = ({ navigation }: Props) => {
  const city = useCityStore((s) => s.city);
  const [category, setCategory] = useState<string>('全部');
  const [items, setItems] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (opts?: { silent?: boolean }) => {
      if (!opts?.silent) setLoading(true);
      setError(null);
      try {
        const data = await fetchResources({
          city,
          category: category === '全部' ? undefined : category,
        });
        setItems(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : '加载失败');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [city, category],
  );

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = () => {
    setRefreshing(true);
    load({ silent: true });
  };

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <ScreenHeader
        title="Pétmongo"
        subtitle={`${city} · 宠物友好资源`}
      />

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
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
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
            <Text style={styles.emptyText}>暂无资源，换个分类试试～</Text>
          </View>
        ) : (
          items.map((item) => (
            <ResourceCard
              key={item.id}
              item={item}
              onPress={(r) =>
                navigation.navigate('ResourceDetail', {
                  id: r.id,
                  initial: r,
                })
              }
              onFavoriteChange={(id, fav) =>
                setItems((prev) =>
                  prev.map((x) => (x.id === id ? { ...x, favorited: fav } : x)),
                )
              }
              onRequireAuth={() => navigation.navigate('Auth')}
            />
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  filterRow: { paddingVertical: spacing.sm },
  list: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  center: {
    paddingVertical: spacing.xxxl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: { color: colors.textSecondary, fontSize: 14, fontWeight: '700' },
  errorText: { color: '#d32f2f', fontSize: 14, fontWeight: '700' },
});
