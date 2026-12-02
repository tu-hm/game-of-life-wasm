<script lang="ts">
  interface Props {
    running: boolean;
  }

  let { running }: Props = $props();
</script>

<header class="app-header">
  <h1 class="title">
    Game of Life
    <span class="badge" class:running>
      {running ? 'running' : 'paused'}
    </span>
  </h1>
  <p class="subtitle">Infinite board · Rust → WebAssembly · drag to pan, scroll/pinch to zoom, click to toggle</p>
</header>

<style lang="scss">
  @use './AppHeader.scss';
</style>
