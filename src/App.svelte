<script lang="ts">
  import { onMount } from 'svelte';
  import { Game } from '$lib/game/game.svelte';
  import { Camera } from '$lib/view/camera.svelte';
  import AppHeader from '$lib/components/AppHeader.svelte';
  import GameCanvas from '$lib/components/GameCanvas.svelte';
  import ControlPanel from '$lib/components/ControlPanel.svelte';
  import StatsBar from '$lib/components/StatsBar.svelte';

  const game = new Game();
  const camera = new Camera();

  function fitToContent() {
    const bounds = game.bounds();
    if (bounds) camera.fit(bounds);
  }

  onMount(() => {
    game.init();
    return () => game.destroy();
  });
</script>

<main>
  <div class="top">
    <AppHeader running={game.running} />
    <StatsBar
      generation={game.generation}
      population={game.population}
      chunkCount={game.chunkCount}
      tickMs={game.tickMs}
      cellSize={camera.cellSize}
    />
  </div>

  <div class="board">
    <GameCanvas {game} {camera} />
  </div>

  <div class="bottom">
    <ControlPanel
      ready={game.ready}
      running={game.running}
      bind:fps={game.fps}
      onToggleRunning={game.toggleRunning}
      onStep={game.step}
      onRandomize={() => game.randomize(camera.visibleCells())}
      onClear={game.clear}
      onResetView={() => camera.reset()}
      onFit={fitToContent}
    />
  </div>
</main>

<style>
  main { display: grid; grid-template-rows: auto 1fr auto; height: 100dvh; }
  .top, .bottom { display: grid; gap: 0.5rem; padding: 0.75rem 1rem; background: #0f1115; }
  .top { border-bottom: 1px solid #21262d; }
  .bottom { border-top: 1px solid #21262d; }
  .board { min-height: 0; }
</style>
