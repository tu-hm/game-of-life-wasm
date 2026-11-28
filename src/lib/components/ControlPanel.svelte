<script lang="ts">
  import { SIMULATION } from '$lib/config';
  import Button from './ui/Button.svelte';
  import RangeSlider from './ui/RangeSlider.svelte';

  interface Props {
    ready: boolean;
    running: boolean;
    fps: number;
    onToggleRunning: () => void;
    onStep: () => void;
    onRandomize: () => void;
    onClear: () => void;
    onResetView: () => void;
    onFit: () => void;
  }

  let {
    ready,
    running,
    fps = $bindable(),
    onToggleRunning,
    onStep,
    onRandomize,
    onClear,
    onResetView,
    onFit,
  }: Props = $props();
</script>

<div class="controls">
  <div class="group">
    <Button onclick={onToggleRunning} disabled={!ready}>{running ? 'Pause' : 'Play'}</Button>
    <Button onclick={onStep} disabled={!ready || running}>Step</Button>
    <Button onclick={onRandomize} disabled={!ready} title="Randomize the visible area">Random</Button>
    <Button onclick={onClear} disabled={!ready}>Clear</Button>
  </div>
  <div class="group">
    <Button onclick={onFit} disabled={!ready} title="Zoom to fit all live cells">Fit</Button>
    <Button onclick={onResetView} title="Back to the origin at default zoom">Reset view</Button>
  </div>
  <RangeSlider label="Speed {fps} fps" bind:value={fps} min={SIMULATION.minFps} max={SIMULATION.maxFps} />
</div>

<style>
  .controls { display: flex; flex-wrap: wrap; gap: 0.75rem 1.25rem; align-items: center; justify-content: center; }
  .group { display: flex; gap: 0.5rem; }
</style>
