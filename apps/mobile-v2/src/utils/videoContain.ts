/** expo 返回的 naturalSize 与 orientation 偶发不一致时，纠正为真实像素宽高比 */
export const normalizeNaturalSize = (ns: {
  width: number;
  height: number;
  orientation: 'portrait' | 'landscape';
}): { w: number; h: number } => {
  let w = Math.max(1, ns.width);
  let h = Math.max(1, ns.height);
  if (ns.orientation === 'portrait' && w > h) [w, h] = [h, w];
  if (ns.orientation === 'landscape' && h > w) [w, h] = [h, w];
  return { w, h };
};

/** 在固定矩形内完整显示视频（等价 object-fit: contain） */
export const containVideoRect = (
  boxW: number,
  boxH: number,
  vidW: number,
  vidH: number,
): { w: number; h: number } => {
  if (boxW <= 0 || boxH <= 0 || vidW <= 0 || vidH <= 0) {
    return { w: Math.max(1, boxW), h: Math.max(1, boxH) };
  }
  const scale = Math.min(boxW / vidW, boxH / vidH);
  return { w: vidW * scale, h: vidH * scale };
};
