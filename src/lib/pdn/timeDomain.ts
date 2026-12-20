/**
 * Lumped PDN step-response model.
 *
 *   Vtarget ──Rvrm──Lvrm──┬── V (rail, what the scope sees)
 *                         │
 *                       ESRtotal
 *                         │
 *                       Ctotal          I_load(t) drawn from the rail node
 *
 * State is [Vc, Ivrm] (capacitor voltage, VRM inductor current). The rail
 * voltage adds the ESR drop of the capacitor current:
 *   V = Vc + ESR · (Ivrm − Iload)
 */
export type SimParams = {
  Vtarget: number;
  Rvrm: number;
  Lvrm: number;
  Ctotal: number;
  ESRtotal: number;
  loadCurrent: (t: number) => number;
  dt: number;     // output sample step (s)
  tMax: number;
};

export type SimResult = {
  t: Float64Array;
  V: Float64Array;
  Ivrm: Float64Array;
  Iload: Float64Array;
};

/** state = [Vc, Ivrm]; returns [dVc, dIvrm] */
function derivs(
  state: [number, number],
  t: number,
  p: SimParams
): [number, number] {
  const [Vc, Ivrm] = state;
  const Icap = Ivrm - p.loadCurrent(t);
  const dVc = Icap / p.Ctotal;
  const dIvrm = (p.Vtarget - (Vc + p.ESRtotal * Icap) - p.Rvrm * Ivrm) / p.Lvrm;
  return [dVc, dIvrm];
}

function rk4Step(state: [number, number], t: number, h: number, p: SimParams): [number, number] {
  const k1 = derivs(state, t, p);
  const k2 = derivs([state[0] + (h / 2) * k1[0], state[1] + (h / 2) * k1[1]], t + h / 2, p);
  const k3 = derivs([state[0] + (h / 2) * k2[0], state[1] + (h / 2) * k2[1]], t + h / 2, p);
  const k4 = derivs([state[0] + h * k3[0], state[1] + h * k3[1]], t + h, p);
  return [
    state[0] + (h / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]),
    state[1] + (h / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]),
  ];
}

/** Cap on internal sub-steps per output sample, so a pathological input cannot hang the UI. */
const MAX_SUBSTEPS = 2000;

export function simulateTimeDomain(p: SimParams): SimResult {
  const n = Math.floor(p.tMax / p.dt) + 1;
  const t = new Float64Array(n);
  const V = new Float64Array(n);
  const Ivrm = new Float64Array(n);
  const Iload = new Float64Array(n);

  // Explicit RK4 diverges once h·ω exceeds ~2.8. A small Ctotal pushes the
  // LC resonance ω0 = 1/√(L·C) far above 1/dt, so integrate with enough
  // sub-steps to keep h well inside the stability region for both the
  // oscillatory (ω0) and the damping ((Rvrm+ESR)/L) time constants.
  const w0 = 1 / Math.sqrt(p.Lvrm * p.Ctotal);
  const wDamp = (p.Rvrm + p.ESRtotal) / p.Lvrm;
  const hMax = 0.2 / Math.max(w0, wDamp);
  const sub = Number.isFinite(hMax) && hMax > 0
    ? Math.min(MAX_SUBSTEPS, Math.max(1, Math.ceil(p.dt / hMax)))
    : 1;
  const h = p.dt / sub;

  let state: [number, number] = [p.Vtarget, 0];
  for (let i = 0; i < n; i++) {
    const ti = i * p.dt;
    const il = p.loadCurrent(ti);
    t[i] = ti;
    V[i] = state[0] + p.ESRtotal * (state[1] - il);
    Ivrm[i] = state[1];
    Iload[i] = il;
    for (let s = 0; s < sub; s++) state = rk4Step(state, ti + s * h, h, p);
  }
  return { t, V, Ivrm, Iload };
}
