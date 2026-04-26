import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as VideoThumbnails from 'expo-video-thumbnails';
import { colors } from '@/theme/colors';
import { radius, spacing } from '@/theme/spacing';
import { resolveMediaUrl } from '@/api/client';
import { uploadImage, uploadVideo } from '@/api/uploadApi';

type Props = {
  value?: string | null;
  onChange: (url: string | null) => void;
  /** 编辑模式下锁定视频文件，仅允许改封面 */
  locked?: boolean;
  /** 视频封面（服务器图片 URL），默认首帧；可改时刻截取 */
  coverUrl?: string | null;
  onCoverChange?: (url: string | null) => void;
};

const showError = (msg: string) => {
  if (Platform.OS === 'web') {
    // eslint-disable-next-line no-alert
    window.alert(msg);
  } else {
    Alert.alert('提示', msg);
  }
};

export const VideoPickerField = ({
  value,
  onChange,
  locked,
  coverUrl,
  onCoverChange,
}: Props) => {
  const [busy, setBusy] = useState(false);
  const [frameModal, setFrameModal] = useState(false);
  const [frameSec, setFrameSec] = useState('0');
  /** 最近一次选择的本地视频 URI，用于截取封面 */
  const lastLocalUri = useRef<string | null>(null);
  const remoteThumbTried = useRef<string | null>(null);

  /** 仅有服务器视频地址、无封面时，尝试从远程视频截首帧（编辑旧帖等） */
  useEffect(() => {
    if (!value || coverUrl || !onCoverChange || Platform.OS === 'web') return;
    if (remoteThumbTried.current === value) return;
    let cancelled = false;
    (async () => {
      try {
        const u = resolveMediaUrl(value);
        if (!u) return;
        remoteThumbTried.current = value;
        const { uri } = await VideoThumbnails.getThumbnailAsync(u, {
          time: 0,
          quality: 0.85,
        });
        if (cancelled) return;
        const up = await uploadImage({ uri, mimeType: 'image/jpeg' });
        if (!cancelled) onCoverChange(up.url);
      } catch {
        remoteThumbTried.current = null;
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [value, coverUrl, onCoverChange]);

  const uploadCoverFromLocal = async (localUri: string, timeMs: number) => {
    if (!onCoverChange) return;
    try {
      if (Platform.OS === 'web') {
        showError('网页版请使用下方「上传封面图」');
        return;
      }
      const { uri } = await VideoThumbnails.getThumbnailAsync(localUri, {
        time: Math.max(0, Math.floor(timeMs)),
        quality: 0.85,
      });
      const up = await uploadImage({ uri, mimeType: 'image/jpeg' });
      onCoverChange(up.url);
    } catch (err) {
      showError(err instanceof Error ? err.message : '生成封面失败');
    }
  };

  const pickCoverImage = async () => {
    if (!onCoverChange) return;
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        showError('需要相册权限');
        return;
      }
      const r = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.85,
      });
      if (r.canceled || !r.assets[0]) return;
      setBusy(true);
      const up = await uploadImage({
        uri: r.assets[0].uri,
        mimeType: r.assets[0].mimeType,
        fileName: r.assets[0].fileName ?? undefined,
      });
      onCoverChange(up.url);
    } catch (err) {
      showError(err instanceof Error ? err.message : '封面上传失败');
    } finally {
      setBusy(false);
    }
  };

  const applyFrameSeconds = async () => {
    const raw = parseFloat(frameSec.replace(',', '.'));
    if (Number.isNaN(raw) || raw < 0 || raw > 120) {
      showError('请输入 0～120 之间的秒数');
      return;
    }
    const local = lastLocalUri.current;
    const remote = value ? resolveMediaUrl(value) : null;
    const src = local || remote;
    if (!src) {
      showError('请先选择视频');
      return;
    }
    setBusy(true);
    setFrameModal(false);
    try {
      await uploadCoverFromLocal(src, raw * 1000);
    } finally {
      setBusy(false);
    }
  };

  const pick = async () => {
    if (busy) return;
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        showError('需要相册权限才能选择视频');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['videos'],
        videoMaxDuration: 60,
        quality: 0.8,
      });
      if (result.canceled || result.assets.length === 0) return;
      const asset = result.assets[0];
      if (!asset) return;
      lastLocalUri.current = asset.uri;
      setBusy(true);
      const r = await uploadVideo({
        uri: asset.uri,
        mimeType: asset.mimeType,
        fileName: asset.fileName ?? undefined,
      });
      onChange(r.url);
      if (onCoverChange) {
        await uploadCoverFromLocal(asset.uri, 0);
      }
    } catch (err) {
      showError(err instanceof Error ? err.message : '视频上传失败');
    } finally {
      setBusy(false);
    }
  };

  const remove = () => {
    lastLocalUri.current = null;
    remoteThumbTried.current = null;
    onChange(null);
    onCoverChange?.(null);
  };

  const captureDefaultFrame = async () => {
    if (!onCoverChange) return;
    const local = lastLocalUri.current;
    const remote = value ? resolveMediaUrl(value) : null;
    const src = local || remote;
    if (!src) {
      showError('请先选择视频');
      return;
    }
    setBusy(true);
    try {
      await uploadCoverFromLocal(src, 0);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.box}>
      {value ? (
        <View style={styles.preview}>
          <Text style={styles.previewIcon}>▶</Text>
          <Text style={styles.previewText} numberOfLines={1}>
            视频已上传
          </Text>
          {!!onCoverChange && (
            <View style={styles.coverRow}>
              {coverUrl ? (
                <Image
                  source={{
                    uri: resolveMediaUrl(coverUrl) ?? coverUrl,
                  }}
                  style={styles.coverThumb}
                />
              ) : (
                <Text style={styles.coverHint}>封面生成中或未设置</Text>
              )}
              <View style={styles.coverActions}>
                <Pressable
                  onPress={() => setFrameModal(true)}
                  style={styles.coverBtn}
                  disabled={busy}
                >
                  <Text style={styles.coverBtnText}>按时刻截取</Text>
                </Pressable>
                <Pressable
                  onPress={() => void captureDefaultFrame()}
                  style={styles.coverBtn}
                  disabled={busy || !value}
                >
                  <Text style={styles.coverBtnText}>默认首帧</Text>
                </Pressable>
                <Pressable
                  onPress={pickCoverImage}
                  style={styles.coverBtn}
                  disabled={busy}
                >
                  <Text style={styles.coverBtnText}>上传图片</Text>
                </Pressable>
              </View>
            </View>
          )}
          {!locked ? (
            <View style={styles.actions}>
              <Pressable
                onPress={pick}
                style={styles.actionBtn}
                disabled={busy}
              >
                <Text style={styles.actionText}>{busy ? '处理中…' : '更换'}</Text>
              </Pressable>
              <Pressable
                onPress={remove}
                style={[styles.actionBtn, styles.actionBtnDanger]}
                disabled={busy}
              >
                <Text style={[styles.actionText, styles.actionTextDanger]}>
                  移除
                </Text>
              </Pressable>
            </View>
          ) : (
            <Text style={styles.lockedHint}>视频文件不可更换，可调整封面</Text>
          )}
        </View>
      ) : (
        <Pressable style={styles.empty} onPress={pick} disabled={busy}>
          {busy ? (
            <ActivityIndicator color={colors.primary} />
          ) : (
            <>
              <Text style={styles.emptyIcon}>＋</Text>
              <Text style={styles.emptyLabel}>选择视频（≤ 60s, 100MB）</Text>
            </>
          )}
        </Pressable>
      )}

      <Modal
        visible={frameModal}
        transparent
        animationType="fade"
        onRequestClose={() => setFrameModal(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setFrameModal(false)}
        >
          <Pressable style={styles.modalCard} onPress={(e) => e.stopPropagation()}>
            <Text style={styles.modalTitle}>截取封面时刻（秒）</Text>
            <Text style={styles.modalHint}>0 为开头第一帧，竖屏视频建议 0～2 秒</Text>
            <TextInput
              style={styles.modalInput}
              value={frameSec}
              onChangeText={setFrameSec}
              keyboardType="decimal-pad"
              placeholder="例如 0 或 1.5"
              placeholderTextColor={colors.textSecondary}
            />
            <View style={styles.modalBtns}>
              <Pressable
                style={[styles.modalBtn, styles.modalBtnGhost]}
                onPress={() => setFrameModal(false)}
              >
                <Text style={styles.modalBtnText}>取消</Text>
              </Pressable>
              <Pressable
                style={[styles.modalBtn, styles.modalBtnPrimary]}
                onPress={() => void applyFrameSeconds()}
              >
                <Text style={[styles.modalBtnText, { color: '#fff' }]}>确定</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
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
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  emptyIcon: { fontSize: 32, fontWeight: '900', color: colors.textSecondary },
  emptyLabel: { fontSize: 12, fontWeight: '800', color: colors.textSecondary },
  preview: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: '#1a1a1a',
    padding: spacing.sm,
  },
  previewIcon: { fontSize: 32, color: '#fff' },
  previewText: { color: '#fff', fontSize: 13, fontWeight: '800' },
  coverRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  coverThumb: {
    width: 56,
    height: 56,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
  },
  coverHint: { color: 'rgba(255,255,255,0.7)', fontSize: 11, flex: 1 },
  coverActions: { flex: 1, gap: 4 },
  coverBtn: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignSelf: 'flex-start',
  },
  coverBtnText: { color: '#fff', fontSize: 11, fontWeight: '800' },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
  actionBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
  },
  actionBtnDanger: { backgroundColor: 'rgba(211, 47, 47, 0.85)' },
  actionText: { color: '#fff', fontSize: 12, fontWeight: '900' },
  actionTextDanger: { color: '#fff' },
  lockedHint: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 11,
    fontWeight: '700',
    marginTop: spacing.xs,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    gap: spacing.sm,
  },
  modalTitle: { fontSize: 16, fontWeight: '900', color: colors.textPrimary },
  modalHint: { fontSize: 12, color: colors.textSecondary, fontWeight: '600' },
  modalInput: {
    borderWidth: 2,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    padding: spacing.md,
    fontSize: 16,
    fontWeight: '700',
  },
  modalBtns: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.sm },
  modalBtn: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
  },
  modalBtnGhost: { backgroundColor: colors.background },
  modalBtnPrimary: { backgroundColor: colors.primary },
  modalBtnText: { fontWeight: '900', fontSize: 14, color: colors.textPrimary },
});
