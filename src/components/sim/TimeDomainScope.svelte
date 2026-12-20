<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { echarts, type ECharts } from '../../lib/echarts/setup';
  import Slider from './shared/Slider.svelte';
  import ChartCard from './shared/ChartCard.svelte';
  import { simulateTimeDomain } from '../../lib/pdn/timeDomain';
  import { MIX_PRESETS, LOAD_PRESETS, type NamedCap } from '../../lib/pdn/presets';

  let chartEl: HTMLDivElement;
  let chart: ECharts | null = null;

  let mixIdx = 2;
  let loadIdx = 1;
  let Vtarget = 3.3;

  $: mix = MIX_PRESETS[mixIdx].mix;
  $: loadSpec = LOAD_PRESETS[loadIdx];

  // With no decoupling caps the rail still has ~1 nF of plane + on-die
  // capacitance; modelling it as "zero" would be a singular circuit.
  const BARE_RAIL = { C: 1e-9, ESR: 0.05 };

  function totalFromMix(caps: { cap: NamedCap; count: number }[]) {
    if (caps.length === 0) return BARE_RAIL;
    let C = 0, G = 0; // total capacitance, total ESR conductance (parallel)
    for (const { cap, count } of caps) {
      C += cap.C * count;
      G += count / cap.ESR;
    }
    return { C, ESR: 1 / G };
  }

  $: totals = totalFromMix(mix);

  $: result = simulateTimeDomain({
    Vtarget,
    Rvrm: 0.05,
    Lvrm: 500e-9,
    Ctotal: totals.C,
    ESRtotal: totals.ESR,
    loadCurrent: (t) => {
      const rise = loadSpec.rise;
      const t0 = 1e-6;
      if (t < t0) return 0;
      if (t < t0 + rise) return loadSpec.step * ((t - t0) / rise);
      return loadSpec.step;
    },
    dt: 10e-9,
    tMax: 8e-6,
  });

  // The load is modelled as an ideal current step, so a starved rail can
  // swing to physically impossible values (below 0 V, tens of volts). A real
  // IC would brown out long before; clip the trace and say so.
  $: vMax = 2 * Vtarget;
  $: trace = Array.from(result.V, (v) => Math.min(vMax, Math.max(0, v)));
  $: clipped = result.V.some((v) => v < 0 || v > vMax);
  $: vpp = (Math.max(...trace) - Math.min(...trace)) * 1000;
  $: droop = (Vtarget - Math.min(...trace)) * 1000;

  function updateChart() {
    if (!chart) return;
    const tUs = Array.from(result.t).map((x) => x * 1e6);
    const V = trace;
    const I = Array.from(result.Iload);
    const axisColor = '#94a3b8';
    const splitColor = '#e2e8f0';
    const lineColor = '#cbd5e1';
    const nameColor = '#64748b';
    chart.setOption({
      animation: false,
      grid: [
        { top: 30, height: '45%', left: 56, right: 20 },
        { top: '62%', height: '28%', left: 56, right: 20 },
      ],
      xAxis: [
        { type: 'value', gridIndex: 0, name: '', axisLabel: { color: axisColor }, axisLine: { lineStyle: { color: lineColor } }, splitLine: { lineStyle: { color: splitColor } } },
        { type: 'value', gridIndex: 1, name: 't (μs)', nameTextStyle: { color: nameColor }, axisLabel: { color: axisColor }, axisLine: { lineStyle: { color: lineColor } }, splitLine: { lineStyle: { color: splitColor } } },
      ],
      yAxis: [
        { type: 'value', gridIndex: 0, name: 'Vdd (V)', nameTextStyle: { color: nameColor }, axisLabel: { color: axisColor }, axisLine: { lineStyle: { color: lineColor } }, splitLine: { lineStyle: { color: splitColor } }, scale: true },
        { type: 'value', gridIndex: 1, name: 'I_load (A)', nameTextStyle: { color: nameColor }, axisLabel: { color: axisColor }, axisLine: { lineStyle: { color: lineColor } }, splitLine: { lineStyle: { color: splitColor } } },
      ],
      tooltip: {
        trigger: 'axis',
        backgroundColor: '#ffffff',
        borderColor: '#e2e8f0',
        textStyle: { color: '#0f172a' },
      },
      series: [
        { type: 'line', xAxisIndex: 0, yAxisIndex: 0, showSymbol: false, data: tUs.map((t, i) => [t, V[i]]), lineStyle: { color: '#4f46e5', width: 1.5 } },
        { type: 'line', xAxisIndex: 1, yAxisIndex: 1, showSymbol: false, data: tUs.map((t, i) => [t, I[i]]), lineStyle: { color: '#f43f5e', width: 1.5 } },
      ],
    });
  }

  onMount(() => {
    chart = echarts.init(chartEl);
    updateChart();
    const ro = new ResizeObserver(() => chart?.resize());
    ro.observe(chartEl);
    return () => ro.disconnect();
  });

  $: if (chart && result && trace) updateChart();

  onDestroy(() => chart?.dispose());
</script>

<div class="not-prose space-y-4">
  <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 rounded-lg border border-slate-200 bg-white p-4">
    <label class="block">
      <span class="text-sm text-slate-700">프리셋 (cap 조합)</span>
      <select class="mt-1 w-full rounded border-slate-300" bind:value={mixIdx}>
        {#each MIX_PRESETS as p, i}
          <option value={i}>{p.name}</option>
        {/each}
      </select>
    </label>
    <label class="block">
      <span class="text-sm text-slate-700">Load step</span>
      <select class="mt-1 w-full rounded border-slate-300" bind:value={loadIdx}>
        {#each LOAD_PRESETS as p, i}
          <option value={i}>{p.name}</option>
        {/each}
      </select>
    </label>
    <Slider id="vtarget-td" label="V_target" bind:value={Vtarget} min={1.8} max={5.0} step={0.1} format={(v) => `${v.toFixed(1)} V`} />
    <div class="rounded bg-slate-50 p-2 text-sm">
      <div class="text-slate-500">현재 리플 (peak-peak)</div>
      <div class="font-mono text-lg {clipped ? 'text-rose-600' : 'text-indigo-700'}">
        {clipped ? '> ' : ''}{vpp >= 1000 ? `${(vpp / 1000).toFixed(2)} V` : `${vpp.toFixed(1)} mV`}
      </div>
      <div class="font-mono text-[11px] text-slate-500">최대 droop {droop >= 1000 ? `${(droop / 1000).toFixed(2)} V` : `${droop.toFixed(0)} mV`}</div>
    </div>
  </div>

  {#if clipped}
    <p class="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800" role="status">
      <b>레일 붕괴</b> — 이 cap 조합으로는 load step 을 감당하지 못합니다. 실제 IC 는 이 지점에서 brown-out / 리셋되므로 파형은 0 V ~ {vMax.toFixed(1)} V 로 잘라서 표시했습니다.
    </p>
  {/if}

  <ChartCard title="Vdd · load current (time domain)" aria="Vdd 전압과 load 전류 시간영역 파형">
    <div bind:this={chartEl} class="h-[380px] w-full"></div>
  </ChartCard>
</div>
