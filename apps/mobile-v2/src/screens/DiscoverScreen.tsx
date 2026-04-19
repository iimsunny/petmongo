import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { ScreenHeader } from '@/components/ScreenHeader';

export const DiscoverScreen = () => (
  <SafeAreaView style={styles.root} edges={['top']}>
    <ScreenHeader title="发现" subtitle="社区推荐、草坪、vlog" />
    <View style={styles.placeholder}>
      <Text style={styles.text}>发现页 - 待从 App.js 迁移</Text>
    </View>
  </SafeAreaView>
);

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  text: { color: colors.textSecondary, fontWeight: '700' },
});
