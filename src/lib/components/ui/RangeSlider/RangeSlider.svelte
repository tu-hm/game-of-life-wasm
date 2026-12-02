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

<label class="range-slider">
  <span class="label">{label}</span>
  <input class="input" type="range" {min} {max} {step} bind:value />
</label>

<style lang="scss">
  @use './RangeSlider.scss';
</style>
