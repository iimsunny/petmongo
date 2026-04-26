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

type Props = {
  value: string[];
  onChange: (urls: string[]) => void;
  max?: number;
};

const showError = (msg: string) => {
  if (Platform.OS === 'web') {
    // eslint-disable-next-line no-alert
    window.alert(msg);
  } else {
    Alert.alert('提示', msg);
  }
};

export const MultiImagePicker = ({ value, onChange, max = 9 }: Props) => {
  const [busy, setBusy] = useState(false);

  const pick = async () => {
    if (busy) return;
    if (value.length >= max) {
      showError(`最多选择 ${max} 张`);
      return;
    }
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        showError('需要相册权限才能选择图片');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        selectionLimit: max - value.length,
        quality: 0.85,
      });
      if (result.canceled || result.assets.length === 0) return;
      setBusy(true);
      const uploaded: string[] = [];
      for (const asset of result.assets) {
        const r = await uploadImage({
          uri: asset.uri,
          mimeType: asset.mimeType,
          fileName: asset.fileName ?? undefined,
        });
        uploaded.push(r.url);
      }
      onChange([...value, ...uploaded].slice(0, max));
    } catch (err) {
      showError(err instanceof Error ? err.message : '上传失败');
    } finally {
      setBusy(false);
    }
  };

  const remove = (index: number) => {
    const next = [...value];
    next.splice(index, 1);
    onChange(next);
  };

  return (
    <View style={styles.grid}>
      {value.map((url, idx) => {
        const previewUrl = resolveMediaUrl(url);
        return (
          <View key={`${url}-${idx}`} style={styles.cell}>
            {previewUrl ? (
              <Image source={{ uri: previewUrl }} style={styles.image} />
            ) : (
              <View style={[styles.image, styles.placeholder]} />
            )}
            <Pressable style={styles.removeBtn} onPress={() => remove(idx)}>
              <Text style={styles.removeText}>×</Text>
            </Pressable>
          </View>
        );
      })}
      {value.length < max && (
        <Pressable style={[styles.cell, styles.addBtn]} onPress={pick}>
          {busy ? (
            <ActivityIndicator color={colors.primary} />
          ) : (
            <>
              <Text style={styles.addIcon}>＋</Text>
              <Text style={styles.addLabel}>
                {value.length}/{max}
              </Text>
            </>
          )}
        </Pressable>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  cell: {
    width: '31%',
    aspectRatio: 1,
    borderRadius: radius.md,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  image: { width: '100%', height: '100%' },
  placeholder: { backgroundColor: colors.surface },
  addBtn: {
    borderStyle: 'dashed',
  },
  addIcon: {
    fontSize: 28,
    fontWeight: '900',
    color: colors.textSecondary,
  },
  addLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.textSecondary,
  },
  removeBtn: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '900',
    lineHeight: 16,
  },
});
