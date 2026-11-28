<script lang="ts">
  interface Props {
    running: boolean;
  }

  let { running }: Props = $props();
</script>

<header>
  <h1>Game of Life <span class="badge" class:on={running}>{running ? 'running' : 'paused'}</span></h1>
  <p>Infinite board · Rust → WebAssembly · drag to pan, scroll/pinch to zoom, click to toggle</p>
</header>

<style>
  header { text-align: center; }
  h1 { margin: 0; font-weight: 600; font-size: 1.25rem; display: inline-flex; align-items: center; gap: 0.5rem; }
  p { margin: 0.15rem 0 0; color: #8b949e; font-size: 0.85rem; }
  .badge { font-size: 0.7rem; font-weight: 500; padding: 0.1rem 0.45rem; border-radius: 999px; background: #1f2430; color: #8b949e; }
  .badge.on { background: #1b3a24; color: #7ee787; }
</style>
