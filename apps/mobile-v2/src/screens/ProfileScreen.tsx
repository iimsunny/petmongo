import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '@/theme/colors';
import { radius, spacing } from '@/theme/spacing';
import { ScreenHeader } from '@/components/ScreenHeader';
import { useSessionStore } from '@/store/sessionStore';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList, TabParamList } from '@/navigation/types';

type Props = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, 'Profile'>,
  NativeStackScreenProps<RootStackParamList>
>;

export const ProfileScreen = ({ navigation }: Props) => {
  const user = useSessionStore((s) => s.user);
  const logout = useSessionStore((s) => s.logout);

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <ScreenHeader title="我的" />
      <View style={styles.content}>
        {user ? (
          <>
            <Text style={styles.name}>{user.nickname ?? user.phone}</Text>
            <Text style={styles.meta}>{user.city ?? '尚未设置城市'}</Text>
            <Pressable style={styles.button} onPress={logout}>
              <Text style={styles.buttonText}>退出登录</Text>
            </Pressable>
          </>
        ) : (
          <>
            <Text style={styles.meta}>请先登录以使用完整功能</Text>
            <Pressable
              style={[styles.button, { backgroundColor: colors.primary }]}
              onPress={() => navigation.navigate('Auth')}
            >
              <Text style={[styles.buttonText, { color: '#fff' }]}>一键登录</Text>
            </Pressable>
          </>
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: {
    flex: 1,
    padding: spacing.xl,
    gap: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { fontSize: 22, fontWeight: '900', color: colors.textPrimary },
  meta: { fontSize: 14, color: colors.textSecondary, fontWeight: '700' },
  button: {
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    marginTop: spacing.md,
  },
  buttonText: { fontSize: 14, fontWeight: '800', color: colors.textPrimary },
});
