import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  ViewStyle,
} from 'react-native';
import { colors } from '@/theme/colors';
import { useSessionStore } from '@/store/sessionStore';
import { toggleFavorite, type FavoriteTarget } from '@/api/favoritesApi';

type Props = {
  targetType: FavoriteTarget;
  targetId: string;
  favorited: boolean;
  onChange?: (favorited: boolean) => void;
  size?: 'sm' | 'md' | 'lg';
  style?: ViewStyle | ViewStyle[];
  /** 父级未登录时按钮的回调（例如跳转到登录页）；不传则用 alert/console 提示 */
  onRequireAuth?: () => void;
};

export const FavoriteButton = ({
  targetType,
  targetId,
  favorited,
  onChange,
  size = 'md',
  style,
  onRequireAuth,
}: Props) => {
  const [loading, setLoading] = useState(false);
  const [local, setLocal] = useState(favorited);
  const token = useSessionStore((s) => s.token);

  useEffect(() => {
    setLocal(favorited);
  }, [favorited]);

  const dim = size === 'sm' ? 28 : size === 'lg' ? 40 : 34;
  const iconSize = size === 'sm' ? 14 : size === 'lg' ? 20 : 18;

  const handlePress = async (e?: { stopPropagation?: () => void }) => {
    e?.stopPropagation?.();
    if (!token) {
      if (onRequireAuth) onRequireAuth();
      return;
    }
    if (loading) return;
    setLoading(true);
    const prev = local;
    setLocal(!prev);
    try {
      const next = await toggleFavorite(targetType, targetId, prev);
      setLocal(next);
      onChange?.(next);
    } catch {
      setLocal(prev);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Pressable
      onPress={handlePress}
      hitSlop={8}
      style={[
        styles.btn,
        { width: dim, height: dim, borderRadius: dim / 2 },
        local && styles.btnActive,
        style as ViewStyle,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={local ? GOLD : '#999'} />
      ) : (
        <Text
          style={[
            styles.icon,
            { fontSize: iconSize },
            local ? styles.iconActive : styles.iconIdle,
          ]}
        >
          {local ? '★' : '☆'}
        </Text>
      )}
    </Pressable>
  );
};

const GOLD = '#f5a623';

const styles = StyleSheet.create({
  btn: {
    backgroundColor: 'rgba(255,255,255,0.95)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.borderStrong,
  },
  btnActive: {
    backgroundColor: '#fff8e6',
    borderColor: GOLD,
  },
  icon: {
    fontWeight: '900',
    lineHeight: 22,
  },
  iconIdle: { color: '#999' },
  iconActive: { color: GOLD },
});
