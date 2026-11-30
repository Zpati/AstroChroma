import { test } from 'node:test';
import assert from 'node:assert/strict';
import { removeEdgeGlow, denoiseFaint } from '../src/utils/mono-cleanup';

const W = 300, H = 200;
const blob = (d: Float32Array, cx: number, cy: number, s: number, a: number) => {
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) d[y * W + x] += a * Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (2 * s * s));
};
const noisy = () => Float32Array.from({ length: W * H }, (_, i) => 0.1 + (((i * 7919) % 101) / 101 - 0.5) * 0.002);

test('kenar parlaması modele eklenir, merkezdeki nesne kalır', () => {
  const data = noisy();
  blob(data, 150, 100, 18, 0.2);
  blob(data, 290, 110, 28, 0.03);
  const model = new Float32Array(W * H).fill(0.1);
  const n = removeEdgeGlow(data, model, W, H); assert.equal(n, 1, `sayı ${n}, kenar ${data[110*W+285]-model[110*W+285]}`);
  assert.ok(data[110 * W + 285] - model[110 * W + 285] < 0.008);
  assert.ok(data[100 * W + 150] - model[100 * W + 150] > 0.19);
});

test('yumuşatma gürültüyü azaltır, parlak pikseli korur', () => {
  const data = noisy();
  data[50 * W + 50] = 0.8;
  const model = new Float32Array(W * H).fill(0.1);
  const out = denoiseFaint(data, model, W, H, 0.0006);
  assert.ok(Math.abs(out[50 * W + 50] - 0.7) < 1e-5);
  const spread = (f: (i: number) => number) => {
    let s = 0;
    for (let i = 100 * W; i < 101 * W; i++) s += Math.abs(f(i));
    return s;
  };
  assert.ok(spread((i) => out[i]) < spread((i) => data[i] - 0.1));
});
