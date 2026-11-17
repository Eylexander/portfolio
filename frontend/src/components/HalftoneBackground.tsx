"use client";

import { useEffect, useRef } from "react";

// Halftone flow field. The domain-warped noise is evaluated once per grid point in the
// vertex shader and each point is drawn as a round dot, so per-pixel cost stays tiny.
const VERT = `
attribute vec2 a_pos;
uniform vec2 u_res;
uniform float u_time;
uniform float u_dpr;
uniform vec3 u_mouse;
uniform vec3 u_ripple;
uniform vec3 u_ink;
uniform vec3 u_a;
uniform vec3 u_b;
uniform float u_alpha;
varying vec3 v_col;
varying float v_alpha;
varying float v_size;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + 17.1; a *= 0.5; }
  return v;
}

void main() {
  vec2 uv = a_pos / u_res.y * 2.2;
  float t = u_time;
  vec2 q = vec2(fbm(uv + vec2(0.0, t * 0.06)), fbm(uv + vec2(5.2, 1.3 - t * 0.05)));
  float f = fbm(uv + 2.4 * q + vec2(t * 0.03, -t * 0.02));

  // Calm ellipse behind the hero title so it stays readable
  vec2 c = (a_pos - 0.5 * u_res) / u_res.y;
  float calm = smoothstep(0.15, 0.55, length(c * vec2(0.9, 1.8)));

  // Cursor lens: dots swell and lean away from the pointer
  vec2 dm = a_pos - u_mouse.xy;
  float rm = length(dm);
  float lens = exp(-rm * rm / 16000.0) * u_mouse.z;

  // Click ripple: a ring expanding from the last click, fading as it travels
  vec2 dr = a_pos - u_ripple.xy;
  float rr = length(dr);
  float k = (rr - u_ripple.z * 520.0) / 38.0;
  float wave = exp(-k * k) * exp(-u_ripple.z * 1.6);

  vec2 pos = a_pos + dm / max(rm, 1.0) * lens * 16.0 + dr / max(rr, 1.0) * wave * 10.0;
  float s = clamp(smoothstep(0.44, 0.66, f) * calm + lens * mix(0.35, 0.7, calm) + wave * 0.7, 0.0, 1.0);

  v_size = mix(1.5, 11.0, s) * u_dpr;
  gl_PointSize = v_size;
  v_alpha = mix(0.2, 1.0, s) * u_alpha;
  v_col = mix(mix(u_ink, u_a, smoothstep(0.4, 0.58, q.x)), u_b, smoothstep(0.52, 0.66, q.y));
  vec2 clip = pos / u_res * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
}
`;

const FRAG = `
precision mediump float;
varying vec3 v_col;
varying float v_alpha;
varying float v_size;
void main() {
  float d = length(gl_PointCoord - 0.5) * v_size;
  float a = v_alpha * clamp(v_size * 0.5 - d, 0.0, 1.0);
  gl_FragColor = vec4(v_col * a, a);
}
`;

const CELL = 12; // grid spacing in CSS px
const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
// ink, primary, spot, overall alpha. Keep in step with --primary / --spot in global.css
const LIGHT = [...hex("#3d3456"), ...hex("#7a4dc7"), ...hex("#e7407e"), 0.5];
const DARK = [...hex("#8b93b8"), ...hex("#9e74e6"), ...hex("#4cd5f0"), 0.75];

export default function HalftoneBackground({ className = "" }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const gl = canvas?.getContext("webgl", { premultipliedAlpha: true, antialias: false });
    if (!canvas || !gl) return; // no WebGL: the plain themed background remains

    const shader = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const vs = shader(gl.VERTEX_SHADER, VERT);
    const fs = shader(gl.FRAGMENT_SHADER, FRAG);
    const prog = gl.createProgram()!;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.warn("HalftoneBackground:", gl.getShaderInfoLog(vs) || gl.getShaderInfoLog(fs) || gl.getProgramInfoLog(prog));
      return;
    }
    gl.useProgram(prog);
    const U = Object.fromEntries(
      ["res", "time", "dpr", "mouse", "ripple", "ink", "a", "b", "alpha"].map((n) => [n, gl.getUniformLocation(prog, `u_${n}`)])
    );

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    const aPos = gl.getAttribLocation(prog, "a_pos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    let w = 0, h = 0, dpr = 1, count = 0;
    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      // Centered grid, one point per cell, slightly overflowing the edges
      const cols = Math.ceil(w / CELL) + 1, rows = Math.ceil(h / CELL) + 1;
      const ox = (w - (cols - 1) * CELL) / 2, oy = (h - (rows - 1) * CELL) / 2;
      const pts = new Float32Array(cols * rows * 2);
      for (let i = 0; i < cols * rows; i++) {
        pts[i * 2] = ox + (i % cols) * CELL;
        pts[i * 2 + 1] = oy + Math.floor(i / cols) * CELL;
      }
      gl.bufferData(gl.ARRAY_BUFFER, pts, gl.STATIC_DRAW);
      count = cols * rows;
    };
    resize();

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isDark = () => document.documentElement.classList.contains("dark");
    const pal = (isDark() ? DARK : LIGHT).slice();
    const mouse = { x: 0, y: 0, on: 0, tx: 0, ty: 0, ton: 0 };
    const ripple = { x: 0, y: 0, at: -1e4 };
    const start = performance.now();

    const onMove = (e: PointerEvent) => {
      mouse.tx = e.clientX;
      mouse.ty = e.clientY;
      mouse.ton = 1;
    };
    const onDown = (e: PointerEvent) => {
      onMove(e);
      if (!still) Object.assign(ripple, { x: e.clientX, y: e.clientY, at: performance.now() });
    };
    const onUp = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") mouse.ton = 0; // a lifted finger releases the lens
    };
    const onLeave = () => {
      mouse.ton = 0;
    };
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    document.documentElement.addEventListener("mouseleave", onLeave);

    let raf = 0, last = start;
    const frame = (now: number) => {
      const dt = Math.min(now - last, 50) / 16.67; // normalise easing to 60fps
      last = now;
      const ease = (r: number) => 1 - Math.pow(1 - r, dt);

      // Crossfade palettes when the theme flips
      const target = isDark() ? DARK : LIGHT;
      for (let i = 0; i < pal.length; i++) pal[i] += (target[i] - pal[i]) * ease(0.08);
      if (mouse.on < 0.01) {
        mouse.x = mouse.tx; // appear under the pointer instead of sweeping in from the last spot
        mouse.y = mouse.ty;
      }
      mouse.x += (mouse.tx - mouse.x) * ease(0.2);
      mouse.y += (mouse.ty - mouse.y) * ease(0.2);
      mouse.on += (mouse.ton - mouse.on) * ease(0.06);

      gl.uniform2f(U.res, w, h);
      gl.uniform1f(U.time, still ? 0 : (now - start) / 1000);
      gl.uniform1f(U.dpr, dpr);
      gl.uniform3f(U.mouse, mouse.x, mouse.y, mouse.on);
      gl.uniform3f(U.ripple, ripple.x, ripple.y, (now - ripple.at) / 1000);
      gl.uniform3f(U.ink, pal[0], pal[1], pal[2]);
      gl.uniform3f(U.a, pal[3], pal[4], pal[5]);
      gl.uniform3f(U.b, pal[6], pal[7], pal[8]);
      gl.uniform1f(U.alpha, pal[9]);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.POINTS, 0, count);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      document.documentElement.removeEventListener("mouseleave", onLeave);
      // No loseContext(): strict-mode remounts reuse this canvas and would get a dead context
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`fixed inset-0 -z-10 h-full w-full pointer-events-none ${className}`}
    />
  );
}
