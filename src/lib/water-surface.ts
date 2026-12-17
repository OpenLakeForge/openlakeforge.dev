import type { Rgb } from "./pond";

export interface WaterSurfaceStyle {
  highlightRgb: Rgb;
  poolRgb: Rgb;
  opacity: number;
}

const VERTEX_SHADER = `
attribute vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform vec2 uResolution;
uniform float uTime;
uniform sampler2D uWaveTex;
uniform vec2 uWaveSize;
uniform float uHasWaves;
uniform float uScale;
uniform vec3 uHighlightRgb;
uniform vec3 uPoolRgb;
uniform float uOpacity;

float hash1(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec2 hash2(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash1(i);
  float b = hash1(i + vec2(1.0, 0.0));
  float c = hash1(i + vec2(0.0, 1.0));
  float d = hash1(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

vec2 distortionMap(vec2 p, float t) {
  vec2 q1 = p / 95.0;
  vec2 d1 = vec2(
    vnoise(q1 + vec2(t * 0.55, -t * 0.34)),
    vnoise(q1 + vec2(-t * 0.37, t * 0.51) + vec2(13.7, 29.3))
  ) * 2.0 - 1.0;

  vec2 q2 = (mat2(0.866, 0.5, -0.5, 0.866) * p) / 42.0;
  vec2 d2 = vec2(
    vnoise(q2 + vec2(-t * 0.85, -t * 0.58) + vec2(41.2, 7.8)),
    vnoise(q2 + vec2(t * 0.68, -t * 0.78) + vec2(5.4, 53.1))
  ) * 2.0 - 1.0;

  return d1 * 0.68 + d2 * 0.32;
}

vec2 voronoiMetrics(vec2 x, float t) {
  vec2 n = floor(x);
  vec2 f = fract(x);

  float d1 = 8.0;
  float d2 = 8.0;
  float d3 = 8.0;

  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j));
      vec2 o = hash2(n + g);
      vec2 r = g + 0.5 + 0.36 * sin(t + 6.2831853 * o) - f;
      float d = dot(r, r);
      if (d < d1) {
        d3 = d2;
        d2 = d1;
        d1 = d;
      } else if (d < d2) {
        d3 = d2;
        d2 = d;
      } else if (d < d3) {
        d3 = d;
      }
    }
  }
  float s1 = sqrt(d1);
  return vec2(sqrt(d2) - s1, sqrt(d3) - s1);
}

float swellField(vec2 q, float t) {
  vec2 sp = (q + vec2(t * 14.0, t * 8.0)) / 280.0;
  float n1 = vnoise(sp);
  float n2 = vnoise(sp * 1.9 + vec2(-t * 0.25, t * 0.30) + vec2(7.3, 19.1));
  return n1 * 0.68 + n2 * 0.32;
}

void main() {
  vec2 uv = gl_FragCoord.xy / max(uResolution, vec2(1.0));
  vec2 p = vec2(gl_FragCoord.x, uResolution.y - gl_FragCoord.y) / max(uScale, 0.5);

  if (uHasWaves > 0.5) {
    vec2 waveUv = vec2(uv.x, 1.0 - uv.y);
    vec2 texel = 1.0 / max(uWaveSize, vec2(1.0));
    float hL = texture2D(uWaveTex, waveUv - vec2(texel.x, 0.0)).r;
    float hR = texture2D(uWaveTex, waveUv + vec2(texel.x, 0.0)).r;
    float hU = texture2D(uWaveTex, waveUv - vec2(0.0, texel.y)).r;
    float hD = texture2D(uWaveTex, waveUv + vec2(0.0, texel.y)).r;
    float gx = hR - hL;
    float gy = hD - hU;
    p += vec2(gx, gy) * 42.0;
  }

  float t = uTime * 0.16;
  vec2 dp = p + distortionMap(p, t) * 34.0;

  float m0 = swellField(dp, t) - 0.53;
  float mx = swellField(dp + vec2(1.0, 0.0), t) - 0.53;
  float my = swellField(dp + vec2(0.0, 1.0), t) - 0.53;
  float mGrad = max(length(vec2(mx - m0, my - m0)), 0.0004);
  float poolPatchMask = smoothstep(0.0, 1.5, m0 / mGrad);

  vec2 causticUv = mat2(0.961, 0.276, -0.276, 0.961) * (dp + vec2(t * 18.0, -t * 11.0)) / 230.0;
  vec2 vm = voronoiMetrics(causticUv, t * 1.15);
  float edgePx = vm.x * 115.0;
  float vertexPx = vm.y * 115.0;

  float clusterMask = smoothstep(-0.03, 0.05, m0);
  float ribbonMask = (1.0 - smoothstep(1.3, 2.7, edgePx)) * clusterMask;
  float glintMask = (1.0 - smoothstep(2.0, 3.6, vertexPx)) * smoothstep(0.0, 0.05, m0);

  float poolAlpha = poolPatchMask * (0.09 * (uOpacity / 0.6));
  float ribbonAlpha = ribbonMask * (0.22 * uOpacity);
  float glintAlpha = glintMask * (0.38 * uOpacity);
  float hiAlpha = max(ribbonAlpha, glintAlpha);

  vec3 outPremul = uPoolRgb * (poolAlpha * (1.0 - hiAlpha)) + uHighlightRgb * hiAlpha;
  float outAlpha = hiAlpha + poolAlpha * (1.0 - hiAlpha);
  gl_FragColor = vec4(outPremul, outAlpha);
}
`;

interface Uniforms {
  resolution: WebGLUniformLocation | null;
  time: WebGLUniformLocation | null;
  waveTex: WebGLUniformLocation | null;
  waveSize: WebGLUniformLocation | null;
  hasWaves: WebGLUniformLocation | null;
  scale: WebGLUniformLocation | null;
  highlightRgb: WebGLUniformLocation | null;
  poolRgb: WebGLUniformLocation | null;
  opacity: WebGLUniformLocation | null;
}

const compileShader = (
  gl: WebGLRenderingContext,
  type: number,
  source: string,
): WebGLShader | null => {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
};

/** WebGL1 cel-shaded water surface renderer with wave-field refraction. */
export class WaterSurface {
  private readonly canvas: HTMLCanvasElement;
  private readonly gl: WebGLRenderingContext;
  private readonly program: WebGLProgram;
  private readonly buffer: WebGLBuffer;
  private readonly waveTex: WebGLTexture;
  private readonly posLoc: number;
  private readonly uniforms: Uniforms;

  private scale = 1;
  private waveCols = 0;
  private waveRows = 0;
  private hasWaves = false;
  private highlightRgb: [number, number, number] = [1, 1, 1];
  private poolRgb: [number, number, number] = [166 / 255, 225 / 255, 1];
  private opacity = 0.6;

  constructor(
    canvas: HTMLCanvasElement,
    gl: WebGLRenderingContext,
    program: WebGLProgram,
    buffer: WebGLBuffer,
    waveTex: WebGLTexture,
    posLoc: number,
    uniforms: Uniforms,
  ) {
    this.canvas = canvas;
    this.gl = gl;
    this.program = program;
    this.buffer = buffer;
    this.waveTex = waveTex;
    this.posLoc = posLoc;
    this.uniforms = uniforms;
  }

  setStyle(style: WaterSurfaceStyle): void {
    this.highlightRgb = [
      style.highlightRgb[0] / 255,
      style.highlightRgb[1] / 255,
      style.highlightRgb[2] / 255,
    ];
    this.poolRgb = [
      style.poolRgb[0] / 255,
      style.poolRgb[1] / 255,
      style.poolRgb[2] / 255,
    ];
    this.opacity = Math.min(1, Math.max(0, style.opacity));
  }

  resize(
    cssWidth: number,
    cssHeight: number,
    dpr = Math.min(globalThis.devicePixelRatio || 1, 1.5),
  ): void {
    const safeDpr = Number.isFinite(dpr) && dpr > 0 ? dpr : 1;
    const w = Math.max(1, Math.round(cssWidth * safeDpr));
    const h = Math.max(1, Math.round(cssHeight * safeDpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    this.scale = safeDpr;
    this.gl.viewport(0, 0, w, h);
  }

  setWaveField(cols: number, rows: number, packedHeights: Uint8Array): void {
    if (cols < 1 || rows < 1 || packedHeights.length !== cols * rows) {
      return;
    }
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.waveTex);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);

    if (cols === this.waveCols && rows === this.waveRows) {
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, cols, rows, gl.LUMINANCE, gl.UNSIGNED_BYTE, packedHeights);
    } else {
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.LUMINANCE,
        cols,
        rows,
        0,
        gl.LUMINANCE,
        gl.UNSIGNED_BYTE,
        packedHeights,
      );
      this.waveCols = cols;
      this.waveRows = rows;
    }
    this.hasWaves = true;
  }

  clearWaves(): void {
    this.hasWaves = false;
  }

  draw(timeSec: number): void {
    const gl = this.gl;
    gl.useProgram(this.program);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.enableVertexAttribArray(this.posLoc);
    gl.vertexAttribPointer(this.posLoc, 2, gl.FLOAT, false, 0, 0);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.waveTex);

    gl.uniform2f(this.uniforms.resolution, this.canvas.width, this.canvas.height);
    gl.uniform1f(this.uniforms.time, timeSec);
    gl.uniform1i(this.uniforms.waveTex, 0);
    gl.uniform2f(this.uniforms.waveSize, Math.max(this.waveCols, 1), Math.max(this.waveRows, 1));
    gl.uniform1f(this.uniforms.hasWaves, this.hasWaves ? 1 : 0);
    gl.uniform1f(this.uniforms.scale, this.scale);
    gl.uniform3f(this.uniforms.highlightRgb, this.highlightRgb[0], this.highlightRgb[1], this.highlightRgb[2]);
    gl.uniform3f(this.uniforms.poolRgb, this.poolRgb[0], this.poolRgb[1], this.poolRgb[2]);
    gl.uniform1f(this.uniforms.opacity, this.opacity);

    gl.disable(gl.BLEND);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  clear(): void {
    const gl = this.gl;
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }
}

export function createWaterSurface(canvas: HTMLCanvasElement): WaterSurface | null {
  const gl = canvas.getContext("webgl", {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
  });
  if (!gl) return null;

  const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
  if (!vs || !fs) {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
    return null;
  }

  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return null;
  }
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }

  const posLoc = gl.getAttribLocation(program, "aPos");
  const buffer = gl.createBuffer();
  const waveTex = gl.createTexture();
  if (posLoc < 0 || !buffer || !waveTex) {
    if (buffer) gl.deleteBuffer(buffer);
    if (waveTex) gl.deleteTexture(waveTex);
    gl.deleteProgram(program);
    return null;
  }

  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, waveTex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, 1, 1, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, new Uint8Array([128]));

  const uniforms: Uniforms = {
    resolution: gl.getUniformLocation(program, "uResolution"),
    time: gl.getUniformLocation(program, "uTime"),
    waveTex: gl.getUniformLocation(program, "uWaveTex"),
    waveSize: gl.getUniformLocation(program, "uWaveSize"),
    hasWaves: gl.getUniformLocation(program, "uHasWaves"),
    scale: gl.getUniformLocation(program, "uScale"),
    highlightRgb: gl.getUniformLocation(program, "uHighlightRgb"),
    poolRgb: gl.getUniformLocation(program, "uPoolRgb"),
    opacity: gl.getUniformLocation(program, "uOpacity"),
  };

  return new WaterSurface(canvas, gl, program, buffer, waveTex, posLoc, uniforms);
}
