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
import { login, register } from '@/api/authApi';
import { useSessionStore } from '@/store/sessionStore';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Auth'>;

export const AuthScreen = ({ navigation }: Props) => {
  const setSession = useSessionStore((s) => s.setSession);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [registering, setRegistering] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const onSubmit = async () => {
    setError('');
    const account = identifier.trim();
    if (!account || (registering && !/^1[3-9]\d{9}$/.test(account))) {
      setError(registering ? '请输入有效的 11 位手机号' : '请输入账号');
      return;
    }
    if (password.length < 6) {
      setError('密码至少 6 位');
      return;
    }
    setLoading(true);
    try {
      const { user, token } = registering
        ? await register({ phone: account, password })
        : await login({ identifier: account, password });
      await setSession({ user, token });
      navigation.goBack();
    } catch (err) {
      setError(err instanceof Error ? err.message : '操作失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View style={styles.card}>
        <Text style={styles.title}>欢迎来到 Pétmongo</Text>
        <Text style={styles.subtitle}>
          {registering ? '使用本地测试手机号和密码创建账号' : '使用账号和密码登录'}
        </Text>

        <TextInput
          style={styles.input}
          value={identifier}
          onChangeText={setIdentifier}
          accessibilityLabel={registering ? '手机号' : '账号'}
          placeholder={registering ? '请输入手机号' : '手机号、邮箱或昵称'}
          keyboardType={registering ? 'phone-pad' : 'default'}
          autoCapitalize="none"
          maxLength={registering ? 11 : 64}
          placeholderTextColor={colors.textSecondary}
          editable={!loading}
        />

        <TextInput
          style={styles.input}
          value={password}
          onChangeText={setPassword}
          accessibilityLabel="密码"
          placeholder="密码（至少 6 位）"
          placeholderTextColor={colors.textSecondary}
          secureTextEntry
          maxLength={64}
          editable={!loading}
        />

        {!!error && <Text style={styles.error}>{error}</Text>}

        <Pressable
          disabled={loading}
          style={[styles.button, loading && { opacity: 0.6 }]}
          onPress={onSubmit}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>{registering ? '注册' : '登录'}</Text>
          )}
        </Pressable>
        <Pressable
          disabled={loading}
          onPress={() => {
            setRegistering(!registering);
            setIdentifier('');
            setPassword('');
            setError('');
          }}
        >
          <Text style={styles.switchText}>
            {registering ? '已有账号？去登录' : '创建本地测试账号'}
          </Text>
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
  switchText: { textAlign: 'center', color: colors.textSecondary, fontWeight: '700' },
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
