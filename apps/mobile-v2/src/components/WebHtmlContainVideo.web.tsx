import React, {
  createElement,
  useCallback,
  useMemo,
  useState,
  type SyntheticEvent,
} from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { containVideoRect } from '@/utils/videoContain';

type Props = {
  uri: string;
  stageW: number;
  stageH: number;
};

/**
 * Web 上 expo-av 会把数字枚举当作 CSS object-fit，导致无效、画面只露一角。
 * 使用原生 &lt;video&gt; + 合法 object-fit: contain + 与客户端一致的等比框。
 */
export function WebHtmlContainVideo({ uri, stageW, stageH }: Props) {
  const [meta, setMeta] = useState<{ w: number; h: number } | null>(null);

  const rect = useMemo(() => {
    if (stageW <= 0 || stageH <= 0) return { w: 1, h: 1 };
    if (!meta) return { w: stageW, h: stageH };
    return containVideoRect(stageW, stageH, meta.w, meta.h);
  }, [meta, stageW, stageH]);

  const onLoadedMetadata = useCallback((e: SyntheticEvent<HTMLVideoElement>) => {
    const v = e.currentTarget;
    if (v.videoWidth > 0 && v.videoHeight > 0) {
      setMeta({ w: v.videoWidth, h: v.videoHeight });
    }
  }, []);

  const video = createElement('video', {
    key: uri,
    src: uri,
    controls: true,
    playsInline: true,
    onLoadedMetadata,
    style: {
      width: rect.w,
      height: rect.h,
      objectFit: 'contain',
      backgroundColor: '#000',
      display: 'block',
    },
  });

  return (
    <View style={styles.wrap}>
      {!meta && (
        <View style={styles.spin} pointerEvents="none">
          <ActivityIndicator color="rgba(255,255,255,0.85)" />
        </View>
      )}
      {video}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    width: '100%',
    backgroundColor: '#000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  spin: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
