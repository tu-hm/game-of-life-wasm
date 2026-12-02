<script lang="ts">
  import { onMount } from 'svelte';
  import { Game } from '$lib/game/game.svelte';
  import { Camera } from '$lib/view/camera.svelte';
  import AppHeader from '$lib/components/AppHeader/AppHeader.svelte';
  import GameCanvas from '$lib/components/GameCanvas/GameCanvas.svelte';
  import ControlPanel from '$lib/components/ControlPanel/ControlPanel.svelte';
  import StatsBar from '$lib/components/StatsBar/StatsBar.svelte';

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

<main class="app">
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

<style lang="scss">
  @use './App.scss';
</style>
