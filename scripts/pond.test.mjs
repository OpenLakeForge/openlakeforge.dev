import assert from "node:assert/strict";
import { test } from "node:test";
import {
  CELL_CSS_PX,
  CREST_LEVEL,
  INNER_CREST_LEVEL,
  PondSimulation,
  STEP_MS,
  createPond,
} from "../src/lib/pond.ts";

const makeBuffer = (pond) => ({
  width: pond.canvasWidth,
  height: pond.canvasHeight,
  data: new Uint8ClampedArray(pond.canvasWidth * pond.canvasHeight * 4),
});

const stepN = (pond, n) => {
  for (let i = 0; i < n; i++) pond.step();
};

test("isotropy: circular symmetry along 0, 45, and 90 degrees without diamond distortion", () => {
  const pond = createPond();
  pond.resize(240, 240);
  pond.drop(120, 120);
  stepN(pond, 25);

  const sampleRay = (deg, r) => {
    const rad = (deg * Math.PI) / 180;
    return pond.sampleHeight(120 + r * Math.cos(rad), 120 + r * Math.sin(rad));
  };

  const findPeak = (deg) => {
    let bestR = 0;
    let bestH = -Infinity;
    for (let r = 12; r <= 84; r += 1) {
      const h = sampleRay(deg, r);
      if (h > bestH) {
        bestH = h;
        bestR = r;
      }
    }
    return { bestR, bestH };
  };

  const p0 = findPeak(0);
  const p45 = findPeak(45);
  const p90 = findPeak(90);

  assert.ok(p0.bestH > CREST_LEVEL, `expected visible crest at 0 deg, got ${p0.bestH}`);
  assert.equal(p0.bestR, p90.bestR, `0 deg vs 90 deg peak radius mismatch: ${p0.bestR} vs ${p90.bestR}`);
  assert.ok(Math.abs(p0.bestR - p45.bestR) <= 2, `0 deg vs 45 deg peak radius mismatch: ${p0.bestR} vs ${p45.bestR}`);

  const large = createPond();
  large.resize(320, 320);
  large.drop(160, 160);
  stepN(large, 35);
  const scanLarge = (deg) => {
    const rad = (deg * Math.PI) / 180;
    let bestR = 0;
    let bestH = -Infinity;
    for (let r = 20; r <= 120; r += 1) {
      const h = large.sampleHeight(160 + r * Math.cos(rad), 160 + r * Math.sin(rad));
      if (h > bestH) {
        bestH = h;
        bestR = r;
      }
    }
    return { bestR, bestH };
  };
  const l0 = scanLarge(0);
  const l45 = scanLarge(45);
  const l90 = scanLarge(90);

  assert.equal(l0.bestR, l90.bestR);
  assert.ok(Math.abs(l0.bestR - l45.bestR) <= 2, `peak radius drift at 35 steps: ${l0.bestR} vs ${l45.bestR}`);
  const peakDiff45 = Math.abs(l0.bestH - l45.bestH) / Math.max(Math.abs(l0.bestH), 1e-6);
  assert.ok(peakDiff45 < 0.03, `peak height drift at 35 steps: ${l0.bestH} vs ${l45.bestH} (${(peakDiff45 * 100).toFixed(2)}%)`);

  const h0 = large.sampleHeight(160 + l0.bestR, 160);
  const h45 = large.sampleHeight(160 + l0.bestR * Math.SQRT1_2, 160 + l0.bestR * Math.SQRT1_2);
  const h90 = large.sampleHeight(160, 160 + l0.bestR);

  assert.ok(Math.abs(h0 - h90) < 1e-4, `axial symmetry broken: ${h0} vs ${h90}`);
  const relDiff45 = Math.abs(h0 - h45) / Math.max(Math.abs(h0), 1e-6);
  assert.ok(relDiff45 < 0.08, `diagonal isotropy drift too large at 35 steps: h0=${h0}, h45=${h45} (${(relDiff45 * 100).toFixed(2)}%)`);
});

test("linear superposition: colliding drops equal exact sum of individual ponds", () => {
  const pondA = new PondSimulation();
  const pondB = new PondSimulation();
  const pondAB = new PondSimulation();

  pondA.resize(240, 240);
  pondB.resize(240, 240);
  pondAB.resize(240, 240);

  pondA.drop(80, 120);
  pondB.drop(160, 120);
  pondAB.drop(80, 120);
  pondAB.drop(160, 120);

  let peakMid = 0;
  for (let s = 0; s < 30; s++) {
    pondA.step();
    pondB.step();
    pondAB.step();
    const mid = pondAB.sampleHeight(120, 120);
    if (mid > peakMid) peakMid = mid;

    for (let y = 24; y <= 216; y += 24) {
      for (let x = 24; x <= 216; x += 24) {
        const expected = pondA.sampleHeight(x, y) + pondB.sampleHeight(x, y);
        const actual = pondAB.sampleHeight(x, y);
        assert.ok(
          Math.abs(actual - expected) < 1e-5,
          `superposition mismatch at step ${s} (${x},${y}): actual=${actual}, expected=${expected}`,
        );
      }
    }
  }

  assert.ok(peakMid > CREST_LEVEL * 2, `expected strong constructive peak at collision zone, got ${peakMid}`);
});

test("wave travel, refresh-rate invariance, and settling", () => {
  const pond60 = createPond();
  const pond120 = createPond();
  const pond144 = createPond();

  for (const p of [pond60, pond120, pond144]) {
    p.resize(1000, 400);
    p.drop(200, 200);
  }

  for (let i = 0; i < 60; i++) pond60.advance(1000 / 60);
  for (let i = 0; i < 120; i++) pond120.advance(1000 / 120);
  for (let i = 0; i < 144; i++) pond144.advance(1000 / 144);

  for (const x of [240, 320, 370]) {
    const h60 = pond60.sampleHeight(x, 200);
    const h120 = pond120.sampleHeight(x, 200);
    const h144 = pond144.sampleHeight(x, 200);
    assert.ok(Math.abs(h60 - h120) < 1e-5, `60Hz vs 120Hz drift at x=${x}: ${h60} vs ${h120}`);
    assert.ok(Math.abs(h60 - h144) < 1e-5, `60Hz vs 144Hz drift at x=${x}: ${h60} vs ${h144}`);
  }

  for (let i = 0; i < 60; i++) pond60.advance(STEP_MS);
  assert.ok(!pond60.isSettled(), "pond should still be rippling after 2s");

  let maxFarWave = 0;
  for (let x = 500; x <= 600; x += CELL_CSS_PX) {
    maxFarWave = Math.max(maxFarWave, Math.abs(pond60.sampleHeight(x, 200)));
  }
  assert.ok(maxFarWave > 0.01, `expected wavefront to travel >300px after 2s, max amplitude=${maxFarWave}`);

  let steps = 120;
  while (!pond60.isSettled() && steps < 1000) {
    pond60.step();
    steps++;
  }
  assert.equal(pond60.isSettled(), true, "pond should eventually settle");
});

test("boundary absorption: sponge damps edge waves without strong reflection back to center", () => {
  const pond = createPond();
  pond.resize(240, 240);
  pond.drop(120, 120);

  let maxLateCenterAmp = 0;
  for (let s = 1; s <= 150; s++) {
    pond.step();
    if (s >= 60) {
      maxLateCenterAmp = Math.max(maxLateCenterAmp, Math.abs(pond.sampleHeight(120, 120)));
    }
  }

  assert.ok(
    maxLateCenterAmp < CREST_LEVEL,
    `sponge should prevent strong wall reflections from creating visible crests at center: ${maxLateCenterAmp}`,
  );
});

test("drop impact taper: decays smoothly to zero at r=11 cells with no boundary cutoff ring", () => {
  const pond = createPond();
  pond.resize(240, 240);
  pond.drop(120, 120);

  const h8 = Math.abs(pond.sampleHeight(120 + 8 * CELL_CSS_PX, 120));
  const h9 = Math.abs(pond.sampleHeight(120 + 9 * CELL_CSS_PX, 120));
  const h10 = Math.abs(pond.sampleHeight(120 + 10 * CELL_CSS_PX, 120));
  const h11 = Math.abs(pond.sampleHeight(120 + 11 * CELL_CSS_PX, 120));

  assert.ok(h8 > h9 && h9 > h10 && h10 > h11, `expected smooth monotonic taper across r=8..11 cells: ${[h8, h9, h10, h11]}`);
  assert.ok(h9 < 0.001, `expected negligible tail at r=9 cells, got ${h9}`);
  assert.equal(h11, 0, `expected exact zero at support boundary r=11 cells, got ${h11}`);

  const buffer = makeBuffer(pond);
  pond.render(buffer, {
    crestRgb: [255, 255, 255],
    lightRgb: [166, 225, 255],
    opacity: 0.6,
  });
  let outerRingPixels = 0;
  for (let y = 0; y < buffer.height; y++) {
    for (let x = 0; x < buffer.width; x++) {
      const distPx = Math.hypot(x + 0.5 - 120, y + 0.5 - 120);
      if (distPx >= 34 && distPx <= 48 && buffer.data[(y * buffer.width + x) * 4 + 3] > 0) {
        outerRingPixels++;
      }
    }
  }
  assert.equal(outerRingPixels, 0, `expected no cutoff ring artifact at r=34..48px, found ${outerRingPixels} pixels`);
});

test("cel-shaded render: outputs crisp crestRgb, nested inner crest contour, lightRgb trough contours with zero dark pixels, and keeps calm pixels transparent", () => {
  const pond = createPond();
  pond.resize(240, 240);
  const buffer = makeBuffer(pond);
  const style = {
    crestRgb: [255, 255, 255],
    lightRgb: [166, 225, 255],
    opacity: 0.6,
  };

  pond.drop(100, 120, 0.85);
  pond.drop(140, 120, 0.85);
  stepN(pond, 10);

  assert.ok(
    pond.sampleHeight(122, 122) > INNER_CREST_LEVEL,
    `expected colliding peak above INNER_CREST_LEVEL (${INNER_CREST_LEVEL})`,
  );

  const dirty = pond.render(buffer, style);
  assert.ok(dirty !== null, "expected non-null dirty box");
  assert.ok(dirty.x >= 0 && dirty.y >= 0 && dirty.x2 <= buffer.width && dirty.y2 <= buffer.height);

  let crestPixels = 0;
  let innerCrestPixels = 0;
  let troughPixels = 0;
  const px = buffer.data;

  for (let y = 0; y < buffer.height; y++) {
    for (let x = 0; x < buffer.width; x++) {
      const o = (y * buffer.width + x) * 4;
      const a = px[o + 3];
      const insideDirty = x >= dirty.x && x < dirty.x2 && y >= dirty.y && y < dirty.y2;

      if (!insideDirty) {
        assert.equal(a, 0, `calm pixel outside dirty box at (${x},${y}) should be transparent`);
        continue;
      }
      if (a === 0) continue;

      const r = px[o];
      const g = px[o + 1];
      const b = px[o + 2];

      assert.ok(
        r >= 150 && g >= 210 && b >= 245,
        `expected light pool pixel at (${x},${y}), got rgb(${r},${g},${b}) a=${a}`,
      );

      if (r > 240 && g > 240 && b > 240) {
        crestPixels++;
        if (a > Math.round(style.opacity * 255) + 5) {
          innerCrestPixels++;
        }
      } else if (r <= 200) {
        troughPixels++;
      }
    }
  }

  assert.ok(crestPixels > 0, "expected crisp crest contour pixels");
  assert.ok(troughPixels > 0, "expected light trough contour pixels");
  assert.ok(innerCrestPixels > 0, "expected nested inner crest contour pixels where h crosses INNER_CREST_LEVEL");

  const peakCenterAlpha = px[(122 * buffer.width + 122) * 4 + 3];
  assert.equal(peakCenterAlpha, 0, `expected hollow peak center at (122,122), got alpha=${peakCenterAlpha}`);

  pond.clear();
  const clearedBox = pond.render(buffer, style);
  assert.deepEqual(clearedBox, dirty);
  for (let i = 3; i < px.length; i += 4) {
    assert.equal(px[i], 0, "expected all pixels transparent after clear + render");
  }
  assert.equal(pond.render(buffer, style), null, "expected null dirty box when already clear");

  for (let x = 80; x <= 160; x += CELL_CSS_PX) {
    pond.wake(x, 120);
  }
  stepN(pond, 2);
  const wakeDirty = pond.render(buffer, style);
  assert.ok(wakeDirty !== null, "expected pointer wake stroke to produce visible wake");
  let wakeInnerFlash = 0;
  let wakeLightPixels = 0;
  for (let i = 0; i < px.length; i += 4) {
    const a = px[i + 3];
    if (a === 0) continue;
    assert.ok(
      px[i] >= 150 && px[i + 1] >= 210 && px[i + 2] >= 245,
      `expected wake pixel to stay light without dark shading, got rgb(${px[i]},${px[i + 1]},${px[i + 2]}) a=${a}`,
    );
    wakeLightPixels++;
    if (a > Math.round(style.opacity * 255) + 5) wakeInnerFlash++;
  }
  assert.ok(wakeLightPixels > 0, "expected pointer wake stroke to render light contour pixels");
  assert.equal(wakeInnerFlash, 0, "expected default wake stroke to stay delicate below inner crest flash");
});

test("packHeights: maps calm to 128, preserves monotonic positive/negative displacements in [0, 255], and rejects invalid buffers", () => {
  const uninitialized = createPond();
  assert.equal(uninitialized.packHeights(new Uint8Array(0)), false);

  const tiny = createPond();
  tiny.resize(CELL_CSS_PX * 2, CELL_CSS_PX * 2);
  assert.equal(tiny.packHeights(new Uint8Array(tiny.cols * tiny.rows)), false);

  const pond = createPond();
  pond.resize(240, 240);
  const len = pond.cols * pond.rows;

  assert.equal(pond.packHeights(new Uint8Array(0)), false);
  assert.equal(pond.packHeights(new Uint8Array(len - 1)), false);
  assert.equal(pond.packHeights(new Uint8Array(len + 1)), false);

  const out = new Uint8Array(len);
  assert.equal(pond.packHeights(out), true);
  for (let i = 0; i < len; i++) {
    assert.equal(out[i], 128, `expected calm height at index ${i} to pack to 128`);
  }

  pond.drop(80, 120, 2.0);
  pond.drop(160, 120, -2.0);
  stepN(pond, 6);

  assert.equal(pond.packHeights(out), true);
  const samples = [];
  for (let y = 0; y < pond.rows; y++) {
    for (let x = 0; x < pond.cols; x++) {
      const idx = y * pond.cols + x;
      const packed = out[idx];
      const h = pond.sampleHeight(x * CELL_CSS_PX, y * CELL_CSS_PX);
      assert.ok(packed >= 0 && packed <= 255, `packed value out of range at (${x},${y}): ${packed}`);
      if (h > 0.005) assert.ok(packed > 128, `expected positive height ${h} > 128, got ${packed}`);
      if (h < -0.005) assert.ok(packed < 128, `expected negative height ${h} < 128, got ${packed}`);
      if (h === 0) assert.equal(packed, 128);
      samples.push({ h, packed });
    }
  }

  samples.sort((a, b) => a.h - b.h);
  assert.ok(samples[0].packed < 128, "expected negative displacements below 128");
  assert.ok(samples[samples.length - 1].packed > 128, "expected positive displacements above 128");
  for (let i = 1; i < samples.length; i++) {
    assert.ok(
      samples[i].packed >= samples[i - 1].packed,
      `non-monotonic packing: h=${samples[i - 1].h}->${samples[i - 1].packed} then h=${samples[i].h}->${samples[i].packed}`,
    );
  }
});
