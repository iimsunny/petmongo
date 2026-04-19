import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '@/theme/colors';
import { radius, spacing } from '@/theme/spacing';
import { resolveMediaUrl } from '@/api/client';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'ResourceDetail'>;

export const ResourceDetailScreen = ({ route }: Props) => {
  const { resource } = route.params;
  const coverUrl = resolveMediaUrl(
    resource.media.find((m) => m.type === 'image')?.url ?? resource.coverUrl ?? null,
  );

  return (
    <SafeAreaView style={styles.root} edges={['bottom']}>
      <ScrollView contentContainerStyle={{ paddingBottom: spacing.xxxl }}>
        {coverUrl && <Image source={{ uri: coverUrl }} style={styles.cover} />}
        <View style={styles.body}>
          <Text style={styles.title}>{resource.title}</Text>
          <Text style={styles.meta}>
            {resource.category} · {resource.city}
            {resource.verified ? ' · 已验证' : ''}
          </Text>

          {resource.tags.length > 0 && (
            <View style={styles.tagRow}>
              {resource.tags.map((t, i) => (
                <View style={styles.tag} key={`${t}-${i}`}>
                  <Text style={styles.tagText}>{t}</Text>
                </View>
              ))}
            </View>
          )}

          {resource.locationHint && (
            <Section label="位置提示">{resource.locationHint}</Section>
          )}
          {resource.safety && <Section label="安全提示">{resource.safety}</Section>}
          {resource.bestTime && (
            <Section label="推荐时段">{resource.bestTime}</Section>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const Section = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <View style={styles.section}>
    <Text style={styles.sectionLabel}>{label}</Text>
    <Text style={styles.sectionText}>{children}</Text>
  </View>
);

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  cover: { width: '100%', height: 240, backgroundColor: '#eee' },
  body: { padding: spacing.xl, gap: spacing.lg },
  title: { fontSize: 24, fontWeight: '900', color: colors.textPrimary },
  meta: { color: colors.textSecondary, fontWeight: '700' },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tag: {
    borderWidth: 2,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  tagText: { fontSize: 12, fontWeight: '700', color: colors.textPrimary },
  section: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    padding: spacing.md,
    gap: spacing.xs,
  },
  sectionLabel: { fontSize: 12, fontWeight: '800', color: colors.warningText },
  sectionText: { fontSize: 14, fontWeight: '600', color: colors.textPrimary },
});
