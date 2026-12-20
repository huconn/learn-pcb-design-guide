// Regression tests for defects found in the 0.6.0 audit.
import { describe, it, expect } from 'vitest';
import { simulateTimeDomain, type SimParams } from '../src/lib/pdn/timeDomain';
import { microstripZ0, diffPairZ, widthForZ0 } from '../src/lib/pcb/microstrip';
import { simulateCrosstalk } from '../src/lib/si/crosstalkTime';
import { FAB_TIERS, evaluateFit } from '../src/lib/dfm/fabClasses';

const step = (amps: number, rise: number) => (t: number) =>
  t < 1e-6 ? 0 : t < 1e-6 + rise ? (amps * (t - 1e-6)) / rise : amps;

const base: SimParams = {
  Vtarget: 3.3, Rvrm: 0.05, Lvrm: 500e-9, Ctotal: 10e-6, ESRtotal: 0.01,
  loadCurrent: step(1, 10e-9), dt: 10e-9, tMax: 8e-6,
};

describe('simulateTimeDomain stability', () => {
  it.each([1e-12, 1e-9, 100e-9, 10e-6, 110e-6])('stays finite for Ctotal = %s F', (Ctotal) => {
    const { V } = simulateTimeDomain({ ...base, Ctotal });
    expect(Array.from(V).every(Number.isFinite)).toBe(true);
  });

  it('settles to Vtarget − I·Rvrm once the ringing has decayed', () => {
    const { V } = simulateTimeDomain({ ...base, Ctotal: 100e-6, ESRtotal: 0.05, tMax: 400e-6, dt: 100e-9 });
    expect(V[V.length - 1]).toBeCloseTo(3.3 - 1 * 0.05, 2);
  });

  it('ESR adds an immediate drop proportional to the load step', () => {
    const at = (ESRtotal: number) => {
      const { t, V } = simulateTimeDomain({ ...base, Ctotal: 100e-6, ESRtotal });
      const i = Array.from(t).findIndex((x) => x >= 1e-6 + 20e-9);
      return 3.3 - V[i];
    };
    // Just after a 1 A step the VRM inductor has not responded, so the extra
    // drop is ≈ ΔESR · 1 A.
    expect(at(0.1) - at(0.01)).toBeCloseTo(0.09, 2);
  });

  it('more capacitance means less droop', () => {
    const droop = (Ctotal: number) => 3.3 - Math.min(...simulateTimeDomain({ ...base, Ctotal }).V);
    expect(droop(100e-6)).toBeLessThan(droop(10e-6));
    expect(droop(10e-6)).toBeLessThan(droop(1e-6));
  });
});

describe('microstrip formula range guard', () => {
  it('returns NaN instead of a zero / negative impedance for very wide traces', () => {
    expect(microstripZ0(60, 2, 1.4, 4.2)).toBeNaN();
    expect(diffPairZ(30, 5, 2, 1.4, 4.2).Zdiff).toBeNaN();
  });

  it('never returns a non-positive impedance across the calculator slider ranges', () => {
    for (let w = 2; w <= 60; w += 2) {
      for (let h = 2; h <= 30; h += 2) {
        const z = microstripZ0(w, h, 1.378, 4.2);
        if (!Number.isNaN(z)) expect(z).toBeGreaterThan(0);
      }
    }
  });

  it('widthForZ0 still converges when part of the search range is out of bounds', () => {
    const w = widthForZ0(50, 6, 1.378, 4.2);
    expect(microstripZ0(w, 6, 1.378, 4.2)).toBeCloseTo(50, 1);
  });
});

describe('simulateCrosstalk', () => {
  const p = { Vs: 3.3, tRise: 0.5e-9, Td: 1e-9, Kb: 0.1, Kf: 0.05, tMax: 10e-9, dt: 10e-12 };

  it('NEXT saturates at Kb·Vs for a long line and ends by tRise + 2·Td', () => {
    const r = simulateCrosstalk(p);
    expect(r.nextPeak).toBeCloseTo(0.33, 3);
    const after = Array.from(r.t).findIndex((t) => t > p.tRise + 2 * p.Td + 0.05e-9);
    expect(Math.abs(r.vNext[after])).toBeLessThan(1e-9);
  });

  it('NEXT is reduced when the line is shorter than the edge (2·Td < tRise)', () => {
    const r = simulateCrosstalk({ ...p, Td: 0.1e-9 });
    expect(r.nextPeak).toBeCloseTo(0.33 * (0.2 / 0.5), 2);
  });

  it('FEXT is a negative pulse of amplitude Kf·Vs arriving at Td', () => {
    const r = simulateCrosstalk(p);
    expect(r.fextPeak).toBeCloseTo(-0.165, 3);
    const first = Array.from(r.vFext).findIndex((v) => v !== 0);
    expect(r.t[first]).toBeGreaterThanOrEqual(p.Td - p.dt);
  });
});

describe('DFM fit', () => {
  const [economy, , hdi] = FAB_TIERS;

  it('a relaxed design fits the economy tier', () => {
    expect(evaluateFit({ trace: 6, spacing: 6, drill: 0.3, annularRing: 5 }, economy).fits).toBe(true);
  });

  it('reports each violated rule', () => {
    const r = evaluateFit({ trace: 3, spacing: 3, drill: 0.15, annularRing: 3 }, economy);
    expect(r.fits).toBe(false);
    expect(r.fails).toHaveLength(4);
  });

  it('the same tight design fits HDI', () => {
    expect(evaluateFit({ trace: 3, spacing: 3, drill: 0.15, annularRing: 3 }, hdi).fits).toBe(true);
  });
});
