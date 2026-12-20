<script lang="ts">
  export let label: string;
  export let value: number;
  export let min: number;
  export let max: number;
  export let step: number = 1;
  export let format: (v: number) => string = (v) => String(v);
  /**
   * Optional hook for tests / styling. Deliberately NOT rendered as an HTML
   * id: several widgets on one page reuse short names like "cs", and a
   * duplicated id would point a <label for> at the wrong slider. The wrapping
   * <label> already associates the text with the input.
   */
  export let id: string | undefined = undefined;
</script>

<label class="block">
  <div class="flex items-baseline justify-between gap-2">
    <span class="text-sm text-slate-700">{label}</span>
    <span class="font-mono text-sm text-slate-900" aria-hidden="true">{format(value)}</span>
  </div>
  <input
    data-slider={id}
    type="range"
    {min}
    {max}
    {step}
    bind:value
    class="mt-1 w-full accent-sky-600"
    aria-valuetext={format(value)}
  />
</label>
