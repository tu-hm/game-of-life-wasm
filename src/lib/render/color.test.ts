import { describe, expect, it } from 'vitest';
import { toRgba32 } from './color';

describe('toRgba32', () => {
  it('packs #rrggbb as little-endian RGBA bytes', () => {
    const value = toRgba32('#7ee787');
    const bytes = new Uint8Array(new Uint32Array([value]).buffer);
    expect([...bytes]).toEqual([0x7e, 0xe7, 0x87, 0xff]);
  });

  it('is an unsigned 32-bit number', () => {
    expect(toRgba32('#ffffff')).toBe(0xffffffff);
    expect(toRgba32('#000000')).toBe(0xff000000);
  });

  it('rejects other formats', () => {
    expect(() => toRgba32('red')).toThrow();
    expect(() => toRgba32('#fff')).toThrow();
  });
});
