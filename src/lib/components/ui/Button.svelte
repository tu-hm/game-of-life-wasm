<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';

  interface Props extends HTMLButtonAttributes {
    children: Snippet;
  }

  let { children, type = 'button', ...rest }: Props = $props();
</script>

<button {type} {...rest}>{@render children()}</button>

<style>
  button {
    background: #1f2430;
    color: inherit;
    border: 1px solid #333a48;
    border-radius: 6px;
    padding: 0.4rem 0.9rem;
    cursor: pointer;
    font: inherit;
  }
  button:hover:not(:disabled) { background: #2a3140; }
  button:disabled { opacity: 0.5; cursor: default; }
</style>
