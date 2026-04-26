import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { colors } from '@/theme/colors';
import { radius, spacing } from '@/theme/spacing';
import { resolveMediaUrl } from '@/api/client';
import { uploadImage } from '@/api/uploadApi';

type Aspect = [number, number];

type Props = {
  /** 当前已选 / 已上传的图片 URL（后端返回的相对路径或外链） */
  value?: string | null;
  /** 上传成功后回调，参数是后端返回的 URL（相对路径，例如 /media/xxx.jpg） */
  onChange: (url: string | null) => void;
  /** 显示用文案，默认"添加图片" */
  label?: string;
  /** 圆形（头像）还是方形（封面） */
  shape?: 'square' | 'circle';
  /** 裁剪比例，例如 [1,1] = 正方形头像，[16,9] = 横版封面 */
  aspect?: Aspect;
  /** 容器宽度，默认 100%。circle 模式建议固定，例如 96 */
  size?: number;
  /** 是否允许编辑（裁剪 / 调整），默认 true */
  allowsEditing?: boolean;
};

const showError = (msg: string) => {
  if (Platform.OS === 'web') {
    // eslint-disable-next-line no-alert
    window.alert(msg);
  } else {
    Alert.alert('提示', msg);
  }
};

export const ImagePickerField = ({
  value,
  onChange,
  label = '添加图片',
  shape = 'square',
  aspect,
  size,
  allowsEditing = true,
}: Props) => {
  const [busy, setBusy] = useState(false);
  const previewUrl = resolveMediaUrl(value);

  const pickAndUpload = async () => {
    if (busy) return;
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        showError('需要相册权限才能上传图片');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing,
        aspect,
        quality: 0.85,
      });
      if (result.canceled) return;
      const asset = result.assets[0];
      if (!asset) return;

      setBusy(true);
      const uploaded = await uploadImage({
        uri: asset.uri,
        mimeType: asset.mimeType,
        fileName: asset.fileName ?? undefined,
      });
      onChange(uploaded.url);
    } catch (err) {
      showError(err instanceof Error ? err.message : '上传失败');
    } finally {
      setBusy(false);
    }
  };

  const remove = () => {
    if (busy) return;
    onChange(null);
  };

  const containerStyle = [
    styles.box,
    shape === 'circle' && styles.boxCircle,
    size != null && { width: size, height: size },
    aspect && shape !== 'circle' && size == null
      ? { aspectRatio: aspect[0] / aspect[1] }
      : null,
  ];

  return (
    <View style={containerStyle}>
      {previewUrl ? (
        <>
          <Image
            source={{ uri: previewUrl }}
            style={[styles.image, shape === 'circle' && styles.imageCircle]}
            resizeMode="cover"
          />
          <View style={styles.overlay}>
            <Pressable
              onPress={pickAndUpload}
              style={styles.overlayBtn}
              disabled={busy}
            >
              <Text style={styles.overlayText}>
                {busy ? '上传中…' : '更换'}
              </Text>
            </Pressable>
            <Pressable
              onPress={remove}
              style={[styles.overlayBtn, styles.overlayBtnDanger]}
              disabled={busy}
            >
              <Text style={[styles.overlayText, styles.overlayTextDanger]}>
                移除
              </Text>
            </Pressable>
          </View>
        </>
      ) : (
        <Pressable
          onPress={pickAndUpload}
          style={[styles.empty, shape === 'circle' && styles.emptyCircle]}
          disabled={busy}
        >
          {busy ? (
            <ActivityIndicator color={colors.primary} />
          ) : (
            <>
              <Text style={styles.emptyIcon}>＋</Text>
              <Text style={styles.emptyLabel}>{label}</Text>
            </>
          )}
        </Pressable>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  box: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    position: 'relative',
  },
  boxCircle: {
    aspectRatio: 1,
    borderRadius: 999,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  emptyCircle: { borderRadius: 999 },
  emptyIcon: { fontSize: 32, fontWeight: '900', color: colors.textSecondary },
  emptyLabel: { fontSize: 12, fontWeight: '800', color: colors.textSecondary },
  image: { width: '100%', height: '100%' },
  imageCircle: { borderRadius: 999 },
  overlay: {
    position: 'absolute',
    right: spacing.sm,
    bottom: spacing.sm,
    flexDirection: 'row',
    gap: spacing.xs,
  },
  overlayBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
  },
  overlayBtnDanger: { backgroundColor: 'rgba(211, 47, 47, 0.85)' },
  overlayText: { color: '#fff', fontSize: 12, fontWeight: '900' },
  overlayTextDanger: { color: '#fff' },
});
