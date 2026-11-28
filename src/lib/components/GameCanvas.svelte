<script lang="ts">
  import { untrack } from 'svelte';
  import type { Game } from '$lib/game/game.svelte';
  import type { Camera } from '$lib/view/camera.svelte';
  import { GridRenderer } from '$lib/render/grid-renderer';
  import { attachPanZoom } from '$lib/input/pan-zoom';

  interface Props {
    game: Game;
    camera: Camera;
  }

  let { game, camera }: Props = $props();

  let canvas: HTMLCanvasElement;
  let renderer: GridRenderer | undefined;
  let width = $state(0);
  let height = $state(0);

  $effect(() => {
    const [w, h] = [width, height];
    untrack(() => camera.resize(w, h));
  });

  $effect(() => {
    void game.version;
    const rect = camera.visibleCells();
    renderer ??= new GridRenderer(canvas);
    renderer.draw({ pixels: game.pixels(rect), rect, camera });
  });

  $effect(() =>
    attachPanZoom(canvas, {
      onPan: (dx, dy) => camera.pan(dx, dy),
      onZoom: (x, y, factor) => camera.zoomAt(x, y, factor),
      onTap: (x, y) => {
        const cell = camera.cellAt(x, y);
        game.toggleCell(cell.x, cell.y);
      },
    }),
  );
</script>

<div class="viewport" bind:clientWidth={width} bind:clientHeight={height}>
  <canvas bind:this={canvas}></canvas>
</div>

<style>
  .viewport { position: relative; width: 100%; height: 100%; overflow: hidden; }
  canvas {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    cursor: crosshair;
    touch-action: none;
  }
  canvas:active { cursor: grabbing; }
</style>
