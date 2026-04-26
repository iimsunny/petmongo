import { useState } from 'react';
import {
  ActivityIndicator,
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
import { useSessionStore } from '@/store/sessionStore';
import { updateUser } from '@/api/usersApi';
import { ImagePickerField } from '@/components/ImagePickerField';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'ProfileEdit'>;

const GENDERS = ['公', '母', '未知'];

export const ProfileEditScreen = ({ navigation }: Props) => {
  const user = useSessionStore((s) => s.user);
  const setUser = useSessionStore((s) => s.setUser);

  const [nickname, setNickname] = useState(user?.nickname ?? '');
  const [city, setCity] = useState(user?.city ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl ?? '');
  const [coverUrl, setCoverUrl] = useState(user?.coverUrl ?? '');
  const [petName, setPetName] = useState(user?.petName ?? '');
  const [petBreed, setPetBreed] = useState(user?.petBreed ?? '');
  const [petGender, setPetGender] = useState(user?.petGender ?? '未知');
  const [petBirthday, setPetBirthday] = useState(user?.petBirthday ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!user) {
    return (
      <SafeAreaView style={styles.root} edges={['top']}>
        <View style={styles.center}>
          <Text style={styles.error}>请先登录</Text>
        </View>
      </SafeAreaView>
    );
  }

  const onSave = async () => {
    setError(null);
    setSaving(true);
    try {
      const updated = await updateUser(user.id, {
        nickname: nickname.trim() || null,
        city: city.trim() || null,
        bio: bio.trim() || null,
        avatarUrl: avatarUrl.trim() || null,
        coverUrl: coverUrl.trim() || null,
        petName: petName.trim() || null,
        petBreed: petBreed.trim() || null,
        petGender: petGender.trim() || null,
        petBirthday: petBirthday.trim() || null,
      });
      await setUser(updated);
      navigation.goBack();
    } catch (err) {
      setError(err instanceof Error ? err.message : '保存失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={10}>
          <Text style={styles.cancel}>取消</Text>
        </Pressable>
        <Text style={styles.title}>编辑资料</Text>
        <Pressable onPress={onSave} disabled={saving} hitSlop={10}>
          {saving ? (
            <ActivityIndicator color={colors.primary} />
          ) : (
            <Text style={styles.save}>保存</Text>
          )}
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Section title="基本信息">
          <View style={styles.avatarRow}>
            <View style={{ width: 96 }}>
              <Text style={styles.fieldLabel}>头像</Text>
              <ImagePickerField
                value={avatarUrl}
                onChange={(url) => setAvatarUrl(url ?? '')}
                label="头像"
                shape="circle"
                aspect={[1, 1]}
                size={96}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>封面</Text>
              <ImagePickerField
                value={coverUrl}
                onChange={(url) => setCoverUrl(url ?? '')}
                label="封面"
                shape="square"
                aspect={[16, 9]}
              />
            </View>
          </View>
          <LabeledInput label="昵称" value={nickname} onChange={setNickname} maxLength={30} />
          <LabeledInput label="城市" value={city} onChange={setCity} maxLength={20} />
          <LabeledInput
            label="个人简介"
            value={bio}
            onChange={setBio}
            multiline
            maxLength={200}
          />
        </Section>

        <Section title="我的宠物">
          <LabeledInput label="名字" value={petName} onChange={setPetName} maxLength={30} />
          <LabeledInput label="品种" value={petBreed} onChange={setPetBreed} maxLength={30} />
          <View>
            <Text style={styles.fieldLabel}>性别</Text>
            <View style={styles.chipRow}>
              {GENDERS.map((g) => (
                <Pressable
                  key={g}
                  onPress={() => setPetGender(g)}
                  style={[styles.chip, petGender === g && styles.chipActive]}
                >
                  <Text
                    style={[styles.chipText, petGender === g && styles.chipTextActive]}
                  >
                    {g}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
          <LabeledInput
            label="生日"
            value={petBirthday}
            onChange={setPetBirthday}
            placeholder="YYYY-MM-DD"
            autoCap="none"
          />
        </Section>

        {!!error && <Text style={styles.error}>{error}</Text>}
      </ScrollView>
    </SafeAreaView>
  );
};

const Section = ({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) => (
  <View style={styles.section}>
    <Text style={styles.sectionTitle}>{title}</Text>
    <View style={{ gap: spacing.md }}>{children}</View>
  </View>
);

const LabeledInput = ({
  label,
  value,
  onChange,
  multiline,
  maxLength,
  placeholder,
  autoCap = 'sentences',
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  multiline?: boolean;
  maxLength?: number;
  placeholder?: string;
  autoCap?: 'none' | 'sentences' | 'words' | 'characters';
}) => (
  <View>
    <Text style={styles.fieldLabel}>{label}</Text>
    <TextInput
      style={[styles.input, multiline && { minHeight: 72, textAlignVertical: 'top' }]}
      value={value}
      onChangeText={onChange}
      multiline={multiline}
      maxLength={maxLength}
      placeholder={placeholder}
      placeholderTextColor={colors.textSecondary}
      autoCapitalize={autoCap}
      autoCorrect={false}
    />
  </View>
);

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.lg,
    borderBottomWidth: 2,
    borderBottomColor: colors.borderStrong,
    backgroundColor: colors.surface,
  },
  title: { fontSize: 16, fontWeight: '900', color: colors.textPrimary },
  cancel: { fontSize: 14, color: colors.textSecondary, fontWeight: '800' },
  save: { fontSize: 14, color: colors.primary, fontWeight: '900' },

  content: {
    padding: spacing.xl,
    gap: spacing.lg,
    paddingBottom: spacing.xxxl * 2,
  },

  section: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    padding: spacing.lg,
    gap: spacing.md,
  },
  sectionTitle: { fontSize: 14, fontWeight: '900', color: colors.textPrimary },

  fieldLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.textSecondary,
    marginBottom: 6,
  },
  input: {
    borderWidth: 2,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
    backgroundColor: colors.surface,
  },

  chipRow: { flexDirection: 'row', gap: spacing.sm },
  chip: {
    paddingHorizontal: spacing.lg,
    paddingVertical: 8,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 13, fontWeight: '800', color: colors.textPrimary },
  chipTextActive: { color: '#fff' },

  avatarRow: {
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'flex-start',
  },

  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  error: {
    color: '#d32f2f',
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'center',
  },
});
