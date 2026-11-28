<script lang="ts">
  interface Props {
    label: string;
    value: number;
    min: number;
    max: number;
    step?: number;
  }

  let { label, value = $bindable(), min, max, step = 1 }: Props = $props();
</script>

<label>
  {label}
  <input type="range" {min} {max} {step} bind:value />
</label>

<style>
  label { display: flex; align-items: center; gap: 0.5rem; font-size: 0.9rem; font-variant-numeric: tabular-nums; }
</style>
