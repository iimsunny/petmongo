import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '@/theme/colors';
import { radius, spacing } from '@/theme/spacing';
import { oneClickLogin } from '@/api/authApi';
import { useSessionStore } from '@/store/sessionStore';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Auth'>;

export const AuthScreen = ({ navigation }: Props) => {
  const setSession = useSessionStore((s) => s.setSession);
  const [phone, setPhone] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const onSubmit = async () => {
    setError('');
    if (!/^1\d{10}$/.test(phone.trim())) {
      setError('请输入有效的 11 位手机号');
      return;
    }
    if (!agreed) {
      setError('请先同意用户协议与隐私政策');
      return;
    }
    setLoading(true);
    try {
      const { user, token } = await oneClickLogin({ phone: phone.trim() });
      await setSession({ user, token });
      navigation.goBack();
    } catch (err) {
      setError(err instanceof Error ? err.message : '登录失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View style={styles.card}>
        <Text style={styles.title}>欢迎来到 Pétmongo</Text>
        <Text style={styles.subtitle}>输入手机号，一键登录或注册</Text>

        <TextInput
          style={styles.input}
          value={phone}
          onChangeText={setPhone}
          placeholder="请输入手机号"
          keyboardType="phone-pad"
          maxLength={11}
          placeholderTextColor={colors.textSecondary}
        />

        <Pressable style={styles.agreeRow} onPress={() => setAgreed((v) => !v)}>
          <View style={[styles.checkbox, agreed && styles.checkboxActive]} />
          <Text style={styles.agreeText}>
            我已阅读并同意《用户协议》《隐私政策》
          </Text>
        </Pressable>

        {!!error && <Text style={styles.error}>{error}</Text>}

        <Pressable
          disabled={loading}
          style={[styles.button, loading && { opacity: 0.6 }]}
          onPress={onSubmit}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>一键登录 / 注册</Text>
          )}
        </Pressable>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  card: {
    margin: spacing.xl,
    padding: spacing.xl,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    gap: spacing.md,
  },
  title: { fontSize: 22, fontWeight: '900', color: colors.textPrimary },
  subtitle: { fontSize: 13, color: colors.textSecondary, fontWeight: '700' },
  input: {
    borderWidth: 2,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
    backgroundColor: colors.surface,
  },
  agreeRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
  },
  checkboxActive: { backgroundColor: colors.primary },
  agreeText: { fontSize: 12, color: colors.textSecondary, fontWeight: '700' },
  error: { color: '#d32f2f', fontSize: 13, fontWeight: '700' },
  button: {
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    paddingVertical: spacing.md,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.borderStrong,
    marginTop: spacing.sm,
  },
  buttonText: { color: '#fff', fontSize: 15, fontWeight: '800' },
});
