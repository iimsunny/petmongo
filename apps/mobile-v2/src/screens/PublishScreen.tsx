import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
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
import { createDiscoverPost } from '@/api/discoverApi';
import { createResource } from '@/api/resourceApi';
import { useSessionStore } from '@/store/sessionStore';
import { useCityStore } from '@/store/cityStore';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList, TabParamList } from '@/navigation/types';

type Props = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, 'Publish'>,
  NativeStackScreenProps<RootStackParamList>
>;

type Mode = 'post' | 'resource';

const POST_CATEGORIES: readonly string[] = ['草坪', '遛狗', '萌宠', 'vlog', '科普'];
const RESOURCE_CATEGORIES: readonly string[] = [
  '草坪',
  '咖啡馆',
  '餐厅',
  '公园',
  '宠物医院',
];
const DEFAULT_POST_CATEGORY = POST_CATEGORIES[0]!;
const DEFAULT_RESOURCE_CATEGORY = RESOURCE_CATEGORIES[0]!;

const notify = (title: string, message?: string) => {
  if (Platform.OS === 'web') {
    // eslint-disable-next-line no-alert
    window.alert(message ? `${title}\n${message}` : title);
  } else {
    Alert.alert(title, message);
  }
};

export const PublishScreen = ({ navigation }: Props) => {
  const user = useSessionStore((s) => s.user);
  const city = useCityStore((s) => s.city);

  const [mode, setMode] = useState<Mode>('post');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<string>(DEFAULT_POST_CATEGORY);
  const [cityInput, setCityInput] = useState(city);
  const [tagsText, setTagsText] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [locationHint, setLocationHint] = useState('');
  const [safetyNote, setSafetyNote] = useState('');
  const [bestTime, setBestTime] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!user) {
    return (
      <SafeAreaView style={styles.root} edges={['top']}>
        <ScreenHeader title="发布" subtitle="分享你身边的宠物生活" />
        <View style={styles.loginPrompt}>
          <Text style={styles.loginTitle}>登录后即可发布</Text>
          <Text style={styles.loginSubtitle}>
            快速分享草坪、咖啡馆、萌宠 vlog，帮同城宠友避坑～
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

  const categories = mode === 'post' ? POST_CATEGORIES : RESOURCE_CATEGORIES;

  const switchMode = (next: Mode) => {
    if (next === mode) return;
    setMode(next);
    setCategory(next === 'post' ? DEFAULT_POST_CATEGORY : DEFAULT_RESOURCE_CATEGORY);
    setError(null);
  };

  const resetForm = () => {
    setTitle('');
    setTagsText('');
    setCoverUrl('');
    setLocationHint('');
    setSafetyNote('');
    setBestTime('');
  };

  const submit = async () => {
    setError(null);
    if (!title.trim()) {
      setError(mode === 'post' ? '请填写标题' : '请填写资源名');
      return;
    }
    if (!cityInput.trim()) {
      setError('请填写所在城市');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'post') {
        const tags = tagsText
          .split(/[,，\s]+/)
          .map((t) => t.trim())
          .filter(Boolean)
          .slice(0, 10);
        await createDiscoverPost({
          title: title.trim(),
          category,
          city: cityInput.trim() || undefined,
          tags,
          coverUrl: coverUrl.trim() || undefined,
        });
        notify('发布成功', '你的分享已上线～');
      } else {
        await createResource({
          name: title.trim(),
          category,
          city: cityInput.trim(),
          locationHint: locationHint.trim() || undefined,
          safetyNote: safetyNote.trim() || undefined,
          bestTime: bestTime.trim() || undefined,
          coverUrl: coverUrl.trim() || undefined,
        });
        notify('提交成功', '资源已进入审核，通过后将对所有人可见～');
      }
      resetForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : '发布失败');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <ScreenHeader title="发布" subtitle="分享 · 推荐 · 避坑" />

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.modeRow}>
          <ModeButton
            label="发帖"
            active={mode === 'post'}
            onPress={() => switchMode('post')}
          />
          <ModeButton
            label="提交资源"
            active={mode === 'resource'}
            onPress={() => switchMode('resource')}
          />
        </View>

        <Field label={mode === 'post' ? '标题' : '资源名'} required>
          <TextInput
            style={styles.input}
            value={title}
            onChangeText={setTitle}
            placeholder={mode === 'post' ? '一句话打动其他宠友～' : '例如：五龙湖公园草坪'}
            placeholderTextColor={colors.textSecondary}
            maxLength={60}
          />
        </Field>

        <Field label="分类" required>
          <View style={styles.categoryRow}>
            {categories.map((c) => (
              <CategoryChip
                key={c}
                label={c}
                active={category === c}
                onPress={() => setCategory(c)}
              />
            ))}
          </View>
        </Field>

        <Field label="城市" required>
          <TextInput
            style={styles.input}
            value={cityInput}
            onChangeText={setCityInput}
            placeholder="例如：上海"
            placeholderTextColor={colors.textSecondary}
            maxLength={20}
          />
        </Field>

        {mode === 'post' && (
          <Field label="标签">
            <TextInput
              style={styles.input}
              value={tagsText}
              onChangeText={setTagsText}
              placeholder="用逗号分隔，例如 金毛,遛狗,周末"
              placeholderTextColor={colors.textSecondary}
              maxLength={80}
            />
          </Field>
        )}

        {mode === 'resource' && (
          <>
            <Field label="位置提示">
              <TextInput
                style={styles.input}
                value={locationHint}
                onChangeText={setLocationHint}
                placeholder="例如：2 号口出左转 200 米"
                placeholderTextColor={colors.textSecondary}
                maxLength={80}
              />
            </Field>
            <Field label="安全提示">
              <TextInput
                style={[styles.input, styles.textarea]}
                value={safetyNote}
                onChangeText={setSafetyNote}
                placeholder="例如：草地有未修剪区域，注意毛刺"
                placeholderTextColor={colors.textSecondary}
                multiline
                maxLength={200}
              />
            </Field>
            <Field label="最佳时段">
              <TextInput
                style={styles.input}
                value={bestTime}
                onChangeText={setBestTime}
                placeholder="例如：工作日傍晚、周末清晨"
                placeholderTextColor={colors.textSecondary}
                maxLength={60}
              />
            </Field>
          </>
        )}

        <Field
          label="封面图片 URL"
          hint="OSS 上传能力即将上线；当前可贴一个可访问的图片链接"
        >
          <TextInput
            style={styles.input}
            value={coverUrl}
            onChangeText={setCoverUrl}
            placeholder="https://..."
            placeholderTextColor={colors.textSecondary}
            autoCapitalize="none"
            autoCorrect={false}
          />
        </Field>

        {!!error && <Text style={styles.error}>{error}</Text>}

        <Pressable
          disabled={submitting}
          style={[styles.submit, submitting && { opacity: 0.6 }]}
          onPress={submit}
        >
          {submitting ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.submitText}>
              {mode === 'post' ? '发布帖子' : '提交资源（待审核）'}
            </Text>
          )}
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
};

const ModeButton = ({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) => (
  <Pressable
    style={[styles.modeBtn, active && styles.modeBtnActive]}
    onPress={onPress}
  >
    <Text style={[styles.modeText, active && styles.modeTextActive]}>{label}</Text>
  </Pressable>
);

const Field = ({
  label,
  required,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  children: React.ReactNode;
}) => (
  <View style={styles.field}>
    <View style={styles.fieldLabelRow}>
      <Text style={styles.fieldLabel}>
        {label}
        {required && <Text style={styles.requiredMark}> *</Text>}
      </Text>
    </View>
    {children}
    {!!hint && <Text style={styles.hint}>{hint}</Text>}
  </View>
);

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: {
    padding: spacing.xl,
    paddingBottom: spacing.xxxl * 2,
    gap: spacing.lg,
  },
  modeRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    padding: 4,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: colors.borderStrong,
  },
  modeBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: radius.pill,
  },
  modeBtnActive: { backgroundColor: colors.primary },
  modeText: { fontSize: 14, fontWeight: '800', color: colors.textSecondary },
  modeTextActive: { color: '#fff' },

  field: { gap: spacing.sm },
  fieldLabelRow: { flexDirection: 'row', alignItems: 'center' },
  fieldLabel: { fontSize: 13, fontWeight: '800', color: colors.textPrimary },
  requiredMark: { color: '#d32f2f' },
  hint: { fontSize: 11, color: colors.textSecondary, fontWeight: '600' },

  input: {
    borderWidth: 2,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
    backgroundColor: colors.surface,
  },
  textarea: { minHeight: 88, textAlignVertical: 'top' },
  categoryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },

  error: { color: '#d32f2f', fontSize: 13, fontWeight: '800' },
  submit: {
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    paddingVertical: spacing.md,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.borderStrong,
    marginTop: spacing.sm,
  },
  submitText: { color: '#fff', fontSize: 15, fontWeight: '900' },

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
    lineHeight: 20,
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
