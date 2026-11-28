import init, { Universe } from '$wasm/gol_wasm.js';
import type { CellRect } from '$lib/geometry';

export { Universe };

let memory: WebAssembly.Memory | null = null;

export async function loadWasm(): Promise<WebAssembly.Memory> {
  if (!memory) {
    const out = await init();
    memory = out.memory;
  }
  return memory;
}

export function viewportPixels(mem: WebAssembly.Memory, universe: Universe, rect: CellRect): Uint8ClampedArray<ArrayBuffer> {
  const ptr = universe.render(rect.x, rect.y, rect.w, rect.h);
  return new Uint8ClampedArray(mem.buffer, ptr, rect.w * rect.h * 4);
}

export function liveBounds(universe: Universe): CellRect | null {
  const b = universe.bounds();
  if (!b) return null;
  const [minX, minY, maxX, maxY] = b;
  return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
}
