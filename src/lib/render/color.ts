export function toRgba32(hex: string): number {
  const match = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!match) throw new Error(`Expected #rrggbb color, got "${hex}"`);
  const n = parseInt(match[1], 16);
  const [r, g, b] = [(n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff];
  return ((0xff << 24) | (b << 16) | (g << 8) | r) >>> 0;
}
