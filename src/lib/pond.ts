export const CELL_CSS_PX = 4;
export const CANVAS_PX_PER_CELL = 4;
export const STEP_MS = 1000 / 60;
export const MAX_STEPS_PER_FRAME = 3;

export const WAVE_C2 = 0.52;
export const DAMPING = 0.990;
export const SPONGE_WIDTH = 8;
export const SPONGE_EDGE_DAMPING = 0.82;

export const CREST_LEVEL = 0.036;
export const INNER_CREST_LEVEL = CREST_LEVEL * 3.2;
export const TROUGH_LEVEL = -0.032;

const ACTIVE_EPS = 0.002;
const SETTLE_EPS = 0.0015;

export type Rgb = readonly [number, number, number];

export interface DirtyBox {
  x: number;
  y: number;
  x2: number;
  y2: number;
}

export interface PondStyle {
  crestRgb: Rgb;
  lightRgb: Rgb;
  opacity: number;
}

export interface PixelBuffer {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

const smooth = (a: number, b: number, v: number): number => {
  const t = Math.min(Math.max((v - a) / (b - a), 0), 1);
  return t * t * (3 - 2 * t);
};

/** 2D isotropic wave solver and cel-shaded contour renderer for the hero pond. */
export class PondSimulation {
  private _cols = 0;
  private _rows = 0;
  private now = new Float32Array(0);
  private before = new Float32Array(0);
  private height = new Float32Array(0);
  private slope = new Float32Array(0);
  private damp = new Float32Array(0);
  private active = new Uint8Array(0);

  private activeBox: DirtyBox | null = null;
  private drawn: DirtyBox | null = null;
  private accumulatorMs = 0;
  private settled = true;

  get cols(): number {
    return this._cols;
  }

  get rows(): number {
    return this._rows;
  }

  get canvasWidth(): number {
    return this._cols * CANVAS_PX_PER_CELL;
  }

  get canvasHeight(): number {
    return this._rows * CANVAS_PX_PER_CELL;
  }

  resize(widthPx: number, heightPx: number): boolean {
    const nextCols = widthPx > 0 ? Math.ceil(widthPx / CELL_CSS_PX) : 0;
    const nextRows = heightPx > 0 ? Math.ceil(heightPx / CELL_CSS_PX) : 0;
    if (nextCols === this._cols && nextRows === this._rows) return false;

    this._cols = nextCols;
    this._rows = nextRows;
    const size = nextCols * nextRows;
    this.now = new Float32Array(size);
    this.before = new Float32Array(size);
    this.height = new Float32Array(size);
    this.slope = new Float32Array(size);
    this.damp = new Float32Array(size);
    this.active = new Uint8Array(size);
    this.activeBox = null;
    this.drawn = null;
    this.accumulatorMs = 0;
    this.settled = true;

    if (nextCols >= 3 && nextRows >= 3) {
      for (let y = 1; y < nextRows - 1; y++) {
        for (let x = 1; x < nextCols - 1; x++) {
          const edgeDist = Math.min(x - 1, nextCols - 2 - x, y - 1, nextRows - 2 - y);
          const i = y * nextCols + x;
          if (edgeDist < SPONGE_WIDTH) {
            const t = 1 - edgeDist / SPONGE_WIDTH;
            this.damp[i] = DAMPING - (DAMPING - SPONGE_EDGE_DAMPING) * t;
          } else {
            this.damp[i] = DAMPING;
          }
        }
      }
    }
    return true;
  }

  clear(): void {
    this.now.fill(0);
    this.before.fill(0);
    this.height.fill(0);
    this.slope.fill(0);
    this.active.fill(0);
    this.activeBox = null;
    this.accumulatorMs = 0;
    this.settled = true;
  }

  drop(xPx: number, yPx: number, strength = 0.85): void {
    if (this._cols < 3 || this._rows < 3 || !Number.isFinite(xPx) || !Number.isFinite(yPx) || strength === 0) {
      return;
    }
    const cx = Math.round(xPx / CELL_CSS_PX);
    const cy = Math.round(yPx / CELL_CSS_PX);
    const radius = 11;
    const sigma = 2.4;
    const inv2Sigma2 = 1 / (2 * sigma * sigma);
    const r2Max = radius * radius;

    let minX = this._cols;
    let minY = this._rows;
    let maxX = -1;
    let maxY = -1;

    for (let dy = -radius; dy <= radius; dy++) {
      const y0 = cy + dy;
      if (y0 <= 0 || y0 >= this._rows - 1) continue;
      for (let dx = -radius; dx <= radius; dx++) {
        const r2 = dx * dx + dy * dy;
        if (r2 > r2Max) continue;
        const x0 = cx + dx;
        if (x0 <= 0 || x0 >= this._cols - 1) continue;
        const u = r2 * inv2Sigma2;
        const taper = 1 - r2 / r2Max;
        const val = -strength * (1 - u) * Math.exp(-u) * taper * taper;
        const i = y0 * this._cols + x0;
        this.now[i] += val;
        this.before[i] += 0.85 * val;
        if (x0 < minX) minX = x0;
        if (x0 > maxX) maxX = x0;
        if (y0 < minY) minY = y0;
        if (y0 > maxY) maxY = y0;
      }
    }

    if (maxX >= 0) {
      this.expandActiveBox(minX, minY, maxX, maxY);
      this.settled = false;
    }
  }

  wake(xPx: number, yPx: number, strength = 0.024): void {
    if (this._cols < 3 || this._rows < 3 || !Number.isFinite(xPx) || !Number.isFinite(yPx) || strength === 0) {
      return;
    }
    const cx = Math.round(xPx / CELL_CSS_PX);
    const cy = Math.round(yPx / CELL_CSS_PX);
    const radius = 2;
    const r2Max = radius * radius;

    let minX = this._cols;
    let minY = this._rows;
    let maxX = -1;
    let maxY = -1;

    for (let dy = -radius; dy <= radius; dy++) {
      const y0 = cy + dy;
      if (y0 <= 0 || y0 >= this._rows - 1) continue;
      for (let dx = -radius; dx <= radius; dx++) {
        const r2 = dx * dx + dy * dy;
        if (r2 > r2Max) continue;
        const x0 = cx + dx;
        if (x0 <= 0 || x0 >= this._cols - 1) continue;
        const i = y0 * this._cols + x0;
        this.now[i] -= strength * Math.exp(-r2 / 2);
        if (x0 < minX) minX = x0;
        if (x0 > maxX) maxX = x0;
        if (y0 < minY) minY = y0;
        if (y0 > maxY) maxY = y0;
      }
    }

    if (maxX >= 0) {
      this.expandActiveBox(minX, minY, maxX, maxY);
      this.settled = false;
    }
  }

  step(): boolean {
    const cols = this._cols;
    const rows = this._rows;
    if (cols < 3 || rows < 3 || this.settled) {
      this.activeBox = null;
      return false;
    }

    const now = this.now;
    const before = this.before;
    const damp = this.damp;

    let x1 = cols;
    let y1 = rows;
    let x2 = -1;
    let y2 = -1;
    let moving = false;

    for (let y = 1; y < rows - 1; y++) {
      const rowOffset = y * cols;
      for (let x = 1; x < cols - 1; x++) {
        const i = rowOffset + x;
        const c = now[i];
        const lap =
          (4 * (now[i - 1] + now[i + 1] + now[i - cols] + now[i + cols]) +
            (now[i - cols - 1] + now[i - cols + 1] + now[i + cols - 1] + now[i + cols + 1]) -
            20 * c) /
          6;
        const next = (2 * c - before[i] + WAVE_C2 * lap) * damp[i];
        before[i] = next;

        const absNext = next < 0 ? -next : next;
        const absC = c < 0 ? -c : c;
        if (absNext > SETTLE_EPS || absC > SETTLE_EPS) moving = true;
        if (absNext > ACTIVE_EPS) {
          if (x < x1) x1 = x;
          if (x > x2) x2 = x;
          if (y < y1) y1 = y;
          if (y > y2) y2 = y;
        }
      }
    }

    this.now = before;
    this.before = now;

    if (!moving) {
      this.now.fill(0);
      this.before.fill(0);
      this.settled = true;
      this.activeBox = null;
      return false;
    }

    this.settled = false;
    this.activeBox = x2 < 0 ? null : { x: x1, y: y1, x2, y2 };
    return true;
  }

  advance(dtMs: number): number {
    if (!Number.isFinite(dtMs) || dtMs <= 0 || this.settled) return 0;
    this.accumulatorMs += dtMs;
    let steps = 0;
    while (this.accumulatorMs + 1e-6 >= STEP_MS && steps < MAX_STEPS_PER_FRAME) {
      this.accumulatorMs = Math.max(0, this.accumulatorMs - STEP_MS);
      steps++;
      if (!this.step()) {
        this.accumulatorMs = 0;
        return steps;
      }
    }
    if (steps === MAX_STEPS_PER_FRAME && this.accumulatorMs + 1e-6 >= STEP_MS) {
      this.accumulatorMs = 0;
    }
    return steps;
  }

  sampleHeight(xPx: number, yPx: number): number {
    if (this._cols === 0 || this._rows === 0 || !Number.isFinite(xPx) || !Number.isFinite(yPx)) {
      return 0;
    }
    const fx = Math.min(Math.max(xPx / CELL_CSS_PX, 0), this._cols - 1.0001);
    const fy = Math.min(Math.max(yPx / CELL_CSS_PX, 0), this._rows - 1.0001);
    const x0 = fx | 0;
    const y0 = fy | 0;
    const tx = fx - x0;
    const ty = fy - y0;
    const i = y0 * this._cols + x0;
    return (
      this.now[i] * (1 - tx) * (1 - ty) +
      this.now[i + 1] * tx * (1 - ty) +
      this.now[i + this._cols] * (1 - tx) * ty +
      this.now[i + this._cols + 1] * tx * ty
    );
  }

  isSettled(): boolean {
    return this.settled;
  }

  packHeights(out: Uint8Array): boolean {
    const len = this._cols * this._rows;
    if (this._cols < 3 || this._rows < 3 || out.length !== len) {
      return false;
    }
    const now = this.now;
    for (let i = 0; i < len; i++) {
      out[i] = Math.round(128 + Math.min(Math.max(now[i] * 254, -127), 127));
    }
    return true;
  }

  render(imageData: PixelBuffer, style: PondStyle): DirtyBox | null {
    const w = this.canvasWidth;
    const h = this.canvasHeight;
    if (this._cols < 3 || this._rows < 3 || imageData.width !== w || imageData.height !== h) {
      return null;
    }

    const px = imageData.data;
    const prevDrawn = this.drawn;
    if (prevDrawn) {
      for (let ry = prevDrawn.y; ry < prevDrawn.y2; ry++) {
        px.fill(0, (ry * w + prevDrawn.x) * 4, (ry * w + prevDrawn.x2) * 4);
      }
    }

    const cells = this.activeBox;
    if (!cells) {
      this.drawn = null;
      return prevDrawn;
    }

    this.derive(cells);
    const painted = this.paint(px, w, h, cells, style);
    this.drawn = painted;

    if (painted && prevDrawn) {
      return {
        x: Math.min(painted.x, prevDrawn.x),
        y: Math.min(painted.y, prevDrawn.y),
        x2: Math.max(painted.x2, prevDrawn.x2),
        y2: Math.max(painted.y2, prevDrawn.y2),
      };
    }
    return painted ?? prevDrawn;
  }

  private expandActiveBox(x: number, y: number, x2: number, y2: number): void {
    if (!this.activeBox) {
      this.activeBox = { x, y, x2, y2 };
      return;
    }
    this.activeBox.x = Math.min(this.activeBox.x, x);
    this.activeBox.y = Math.min(this.activeBox.y, y);
    this.activeBox.x2 = Math.max(this.activeBox.x2, x2);
    this.activeBox.y2 = Math.max(this.activeBox.y2, y2);
  }

  private derive(box: DirtyBox): void {
    const cols = this._cols;
    const rows = this._rows;
    const now = this.now;
    const height = this.height;
    const slope = this.slope;
    const active = this.active;

    const blurYa = Math.max(box.y - 4, 1);
    const blurYb = Math.min(box.y2 + 4, rows - 2);
    const blurXa = Math.max(box.x - 4, 1);
    const blurXb = Math.min(box.x2 + 4, cols - 2);

    for (let cy = blurYa; cy <= blurYb; cy++) {
      const rowOffset = cy * cols;
      for (let cx = blurXa; cx <= blurXb; cx++) {
        const i = rowOffset + cx;
        height[i] =
          (4 * now[i] +
            2 * (now[i - 1] + now[i + 1] + now[i - cols] + now[i + cols]) +
            now[i - cols - 1] +
            now[i - cols + 1] +
            now[i + cols - 1] +
            now[i + cols + 1]) /
          16;
      }
    }

    const slopeYa = Math.max(box.y - 3, 1);
    const slopeYb = Math.min(box.y2 + 3, rows - 2);
    const slopeXa = Math.max(box.x - 3, 1);
    const slopeXb = Math.min(box.x2 + 3, cols - 2);

    for (let cy = slopeYa; cy <= slopeYb; cy++) {
      const rowOffset = cy * cols;
      for (let cx = slopeXa; cx <= slopeXb; cx++) {
        const i = rowOffset + cx;
        const s = Math.hypot(height[i + 1] - height[i - 1], height[i + cols] - height[i - cols]) / 2;
        slope[i] = s;
        active[i] = s > 0.008 ? 1 : 0;
      }
    }
  }

  private paint(
    px: Uint8ClampedArray,
    w: number,
    hPx: number,
    cells: DirtyBox,
    style: PondStyle,
  ): DirtyBox | null {
    const cols = this._cols;
    const rows = this._rows;
    const height = this.height;
    const slope = this.slope;
    const active = this.active;

    const crestR = style.crestRgb[0];
    const crestG = style.crestRgb[1];
    const crestB = style.crestRgb[2];
    const lightR = style.lightRgb[0];
    const lightG = style.lightRgb[1];
    const lightB = style.lightRgb[2];
    const crestOpacity = Math.min(1, Math.max(0, style.opacity));
    const innerCrestOpacity = Math.min(1, crestOpacity * 1.25);
    const troughLineOpacity = crestOpacity * 0.85;

    const xStart = Math.max((cells.x - 2) * CANVAS_PX_PER_CELL, 0);
    const yStart = Math.max((cells.y - 2) * CANVAS_PX_PER_CELL, 0);
    const xEnd = Math.min((cells.x2 + 3) * CANVAS_PX_PER_CELL, w);
    const yEnd = Math.min((cells.y2 + 3) * CANVAS_PX_PER_CELL, hPx);

    let minRx = w;
    let minRy = hPx;
    let maxRx = -1;
    let maxRy = -1;

    for (let ry = yStart; ry < yEnd; ry++) {
      const fy = Math.min(Math.max((ry + 0.5) / CANVAS_PX_PER_CELL - 0.5, 0), rows - 1.001);
      const y0 = fy | 0;
      const ty = fy - y0;
      const oneMinusTy = 1 - ty;
      const rowCellOffset = y0 * cols;
      const rowPxOffset = ry * w;

      for (let rx = xStart; rx < xEnd; rx++) {
        const fx = Math.min(Math.max((rx + 0.5) / CANVAS_PX_PER_CELL - 0.5, 0), cols - 1.001);
        const x0 = fx | 0;
        const i = rowCellOffset + x0;
        if (!(active[i] | active[i + 1] | active[i + cols] | active[i + cols + 1])) continue;

        const tx = fx - x0;
        const oneMinusTx = 1 - tx;
        const a = oneMinusTx * oneMinusTy;
        const b = tx * oneMinusTy;
        const c = oneMinusTx * ty;
        const d = tx * ty;

        const h = height[i] * a + height[i + 1] * b + height[i + cols] * c + height[i + cols + 1] * d;
        const s = slope[i] * a + slope[i + 1] * b + slope[i + cols] * c + slope[i + cols + 1] * d;

        const invSlope = 1 / Math.max(s, 0.01);
        const dist = Math.abs(h - CREST_LEVEL) * invSlope;
        const crestLine = (1 - smooth(0.28, 0.52, dist)) * smooth(0.010, 0.024, s);
        const innerDist = Math.abs(h - INNER_CREST_LEVEL) * invSlope;
        const innerCrestLine = (1 - smooth(0.26, 0.46, innerDist)) * smooth(0.012, 0.026, s);
        const crestAlpha = Math.max(crestLine * crestOpacity, innerCrestLine * innerCrestOpacity);

        const troughDist = Math.abs(h - TROUGH_LEVEL) * invSlope;
        const troughLineAlpha =
          (1 - smooth(0.26, 0.48, troughDist)) * smooth(0.010, 0.024, s) * troughLineOpacity;

        const outAlpha = crestAlpha + troughLineAlpha * (1 - crestAlpha);
        if (outAlpha > 0.004) {
          const o = (rowPxOffset + rx) * 4;
          const bgWeight = troughLineAlpha * (1 - crestAlpha);
          const invOut = 1 / outAlpha;
          px[o] = (crestR * crestAlpha + lightR * bgWeight) * invOut;
          px[o + 1] = (crestG * crestAlpha + lightG * bgWeight) * invOut;
          px[o + 2] = (crestB * crestAlpha + lightB * bgWeight) * invOut;
          px[o + 3] = outAlpha * 255;

          if (rx < minRx) minRx = rx;
          if (rx > maxRx) maxRx = rx;
          if (ry < minRy) minRy = ry;
          if (ry > maxRy) maxRy = ry;
        }
      }
    }

    return maxRx < 0 ? null : { x: minRx, y: minRy, x2: maxRx + 1, y2: maxRy + 1 };
  }
}

export function createPond(): PondSimulation {
  return new PondSimulation();
}
