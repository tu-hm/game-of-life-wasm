import { COLORS, SIMULATION } from '$lib/config';
import type { CellRect } from '$lib/geometry';
import { toRgba32 } from '$lib/render/color';
import { liveBounds, loadWasm, Universe, viewportPixels } from '$lib/wasm/universe';

const TICK_SMOOTHING = 0.2;

export class Game {
  ready = $state(false);
  running = $state(false);
  fps = $state<number>(SIMULATION.defaultFps);
  generation = $state(0);
  population = $state(0);
  chunkCount = $state(0);
  tickMs = $state(0);
  version = $state(0);

  #universe: Universe | null = null;
  #memory: WebAssembly.Memory | null = null;
  #rafId = 0;
  #lastTick = 0;

  async init(seed: CellRect = SIMULATION.initialSeed): Promise<void> {
    this.#memory = await loadWasm();
    this.#universe = new Universe();
    this.#universe.set_colors(toRgba32(COLORS.alive), toRgba32(COLORS.dead));
    this.#universe.randomize(seed.x, seed.y, seed.w, seed.h, SIMULATION.randomDensity);
    this.ready = true;
    this.#changed();
  }

  destroy(): void {
    this.pause();
    this.#universe?.free();
    this.#universe = null;
    this.ready = false;
  }

  pixels(rect: CellRect): Uint8ClampedArray<ArrayBuffer> | null {
    if (!this.#universe || !this.#memory) return null;
    return viewportPixels(this.#memory, this.#universe, rect);
  }

  bounds(): CellRect | null {
    return this.#universe ? liveBounds(this.#universe) : null;
  }

  step = (): void => {
    if (!this.#universe) return;
    const start = performance.now();
    this.#universe.tick();
    const elapsed = performance.now() - start;
    this.tickMs = this.generation === 0 ? elapsed : this.tickMs + (elapsed - this.tickMs) * TICK_SMOOTHING;
    this.generation++;
    this.#changed();
  };

  play = (): void => {
    if (this.running || !this.ready) return;
    this.running = true;
    this.#rafId = requestAnimationFrame(this.#loop);
  };

  pause = (): void => {
    this.running = false;
    cancelAnimationFrame(this.#rafId);
  };

  toggleRunning = (): void => (this.running ? this.pause() : this.play());

  randomize = (area: CellRect): void => {
    this.#universe?.randomize(area.x, area.y, area.w, area.h, SIMULATION.randomDensity);
    this.#reset();
  };

  clear = (): void => {
    this.#universe?.clear();
    this.#reset();
  };

  toggleCell = (x: number, y: number): void => {
    this.#universe?.toggle(x, y);
    this.#changed();
  };

  #loop = (t: number): void => {
    if (t - this.#lastTick >= 1000 / this.fps) {
      this.#lastTick = t;
      this.step();
    }
    this.#rafId = requestAnimationFrame(this.#loop);
  };

  #reset(): void {
    this.generation = 0;
    this.#changed();
  }

  #changed(): void {
    this.population = this.#universe?.population() ?? 0;
    this.chunkCount = this.#universe?.chunk_count() ?? 0;
    this.version++;
  }
}
