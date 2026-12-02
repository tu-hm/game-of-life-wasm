<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';

  interface Props extends HTMLButtonAttributes {
    children: Snippet;
  }

  let { children, type = 'button', class: className, ...rest }: Props = $props();
</script>

<button class={['button', className]} {type} {...rest}>{@render children()}</button>

<style lang="scss">
  @use './Button.scss';
</style>
