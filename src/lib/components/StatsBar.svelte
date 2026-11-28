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

<dl>
  <div><dt>Generation</dt><dd>{fmt.format(generation)}</dd></div>
  <div><dt>Population</dt><dd>{fmt.format(population)}</dd></div>
  <div><dt>Chunks</dt><dd>{fmt.format(chunkCount)}</dd></div>
  <div><dt>Tick</dt><dd>{tickMs.toFixed(2)} ms</dd></div>
  <div><dt>Zoom</dt><dd>{cellSize.toFixed(1)} px/cell</dd></div>
</dl>

<style>
  dl { display: flex; flex-wrap: wrap; gap: 0.25rem 1.25rem; margin: 0; font-size: 0.85rem; justify-content: center; }
  div { display: flex; gap: 0.35rem; }
  dt { color: #8b949e; }
  dd { margin: 0; font-variant-numeric: tabular-nums; }
</style>
