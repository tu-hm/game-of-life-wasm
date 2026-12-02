<script lang="ts">
  interface Props {
    generation: number;
    population: number;
    chunkCount: number;
    tickMs: number;
    cellSize: number;
  }

  let { generation, population, chunkCount, tickMs, cellSize }: Props = $props();

  const fmt = new Intl.NumberFormat();
</script>

<dl class="stats-bar">
  <div class="stat">
    <dt class="label">Generation</dt>
    <dd class="value">{fmt.format(generation)}</dd>
  </div>
  <div class="stat">
    <dt class="label">Population</dt>
    <dd class="value">{fmt.format(population)}</dd>
  </div>
  <div class="stat">
    <dt class="label">Chunks</dt>
    <dd class="value">{fmt.format(chunkCount)}</dd>
  </div>
  <div class="stat">
    <dt class="label">Tick</dt>
    <dd class="value">{tickMs.toFixed(2)} ms</dd>
  </div>
  <div class="stat">
    <dt class="label">Zoom</dt>
    <dd class="value">{cellSize.toFixed(1)} px/cell</dd>
  </div>
</dl>

<style lang="scss">
  @use './StatsBar.scss';
</style>
