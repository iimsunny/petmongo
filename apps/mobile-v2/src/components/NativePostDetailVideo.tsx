import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { ResizeMode, Video } from 'expo-av';
import { containVideoRect, normalizeNaturalSize } from '@/utils/videoContain';

export type NativePostDetailVideoProps = {
  uri: string;
  /** 来自外层 onLayout 的舞台宽高（逻辑像素） */
  stageW: number;
  stageH: number;
};

/**
 * iOS / Android 帖子详情内嵌视频：用 naturalSize + 显式宽高做 contain，
 * 避免仅靠 flex 时部分机型缩放异常。
 */
export function NativePostDetailVideo({
  uri,
  stageW,
  stageH,
}: NativePostDetailVideoProps) {
  const [natural, setNatural] = useState<{ w: number; h: number } | null>(null);

  useEffect(() => {
    setNatural(null);
  }, [uri]);

  /** 极少数机型 onReadyForDisplay 过晚：用舞台朝向猜默认比例，仅作 contain 外框，仍配合 CONTAIN */
  useEffect(() => {
    if (!uri) return;
    const t = setTimeout(() => {
      setNatural((prev) => {
        if (prev) return prev;
        const fallback =
          stageH > stageW ? { w: 9, h: 16 } : { w: 16, h: 9 };
        if (__DEV__) {
          console.warn(
            '[NativePostDetailVideo] onReadyForDisplay 超时，使用占位比例',
            fallback,
          );
        }
        return fallback;
      });
    }, 5000);
    return () => clearTimeout(t);
  }, [uri, stageW, stageH]);

  const videoRect = useMemo(() => {
    if (!natural || stageW <= 0 || stageH <= 0) return null;
    return containVideoRect(stageW, stageH, natural.w, natural.h);
  }, [natural, stageW, stageH]);

  const onVideoReady = useCallback(
    (evt: {
      naturalSize: {
        width: number;
        height: number;
        orientation: 'portrait' | 'landscape';
      };
    }) => {
      setNatural(normalizeNaturalSize(evt.naturalSize));
    },
    [],
  );

  const dims = videoRect ?? {
    w: Math.max(1, stageW),
    h: Math.max(1, stageH),
  };

  if (stageW <= 0 || stageH <= 0) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color="rgba(255,255,255,0.85)" />
      </View>
    );
  }

  return (
    <View style={styles.wrap} collapsable={false} pointerEvents="box-none">
      {!natural && (
        <View style={styles.spin} pointerEvents="none">
          <ActivityIndicator color="rgba(255,255,255,0.85)" />
        </View>
      )}
      <Video
        key={uri}
        style={{
          width: dims.w,
          height: dims.h,
          backgroundColor: '#000',
        }}
        videoStyle={styles.videoInner}
        source={{ uri }}
        useNativeControls
        resizeMode={ResizeMode.CONTAIN}
        isLooping={false}
        onReadyForDisplay={onVideoReady}
      />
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
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#000',
  },
  spin: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  videoInner: {
    backgroundColor: '#000',
  },
});
