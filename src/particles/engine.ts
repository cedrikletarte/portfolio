import { Camera, Geometry, Mesh, Program, Renderer } from 'ogl';
import { CAMERA } from './camera';
import { particleSeeds, type PointCloud } from './shapes';

/**
 * The live particle engine (OGL, points only). Both shapes of the current transition are
 * uploaded once; the shader morphs between them with a quintic ease and a per-particle stagger,
 * so the JavaScript per frame is a handful of uniforms. Loaded only on the live path.
 */

/** Highest device pixel ratio the canvas renders at. */
export const MAX_DPR = 1.5;

export interface FrameState {
  /** Linear progress of the morph from shape A to shape B, 0–1. */
  mix: number;
  /** Seconds, for the ambient drift. */
  time: number;
  /** Rotation around the vertical and horizontal axes (radians). */
  rotationY: number;
  rotationX: number;
  /** Where the shape sits, in world units. */
  offset: readonly [number, number];
  /** Distance of the camera from the shape. */
  distance: number;
}

export interface Engine {
  /** Uploads the shapes the next frames morph between. */
  setPair(a: PointCloud, b: PointCloud): void;
  render(state: FrameState): void;
  /** Width / height of the canvas. */
  readonly aspect: number;
  destroy(): void;
}

export interface EngineOptions {
  points: number;
  /** Fraction of the morph each particle waits for, by its seed: 0.25 makes a wave. */
  stagger: number;
  /** Amplitude of the ambient drift. */
  drift: number;
  /** Point size relative to the full-screen sequence: smaller canvases draw finer points. */
  pointScale?: number;
}

const vertex = /* glsl */ `
attribute vec3 position;
attribute vec3 posB;
attribute vec3 colA;
attribute vec3 colB;
attribute float seed;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
uniform float uTime;
uniform float uDrift;
uniform float uSize;
uniform float uMix;
uniform float uStagger;
varying float vSeed;
varying vec3 vColor;

// Quintic smootherstep
float ease(float x) { return x * x * x * (x * (x * 6.0 - 15.0) + 10.0); }

void main() {
  float f = uMix <= 0.0 ? 0.0 : ease(clamp((uMix - seed * uStagger) / (1.0 - uStagger), 0.0, 1.0));
  vec3 p = mix(position, posB, f);
  p += uDrift * vec3(sin(uTime * 0.7 + seed * 40.0), cos(uTime * 0.6 + seed * 31.0), sin(uTime * 0.5 + seed * 23.0));
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float glow = step(0.95, seed);
  gl_PointSize = uSize * (2.0 + seed * 2.0 + glow * 8.0) * (4.2 / -mv.z);
  vSeed = seed;
  vColor = mix(colA, colB, f);
}`;

const fragment = /* glsl */ `
precision mediump float;
varying float vSeed;
varying vec3 vColor;

void main() {
  float d = length(gl_PointCoord - 0.5);
  float glow = step(0.95, vSeed);
  float a = glow > 0.5 ? exp(-d * d * 28.0) * 0.5 : smoothstep(0.5, 0.0, d);
  float core = smoothstep(0.16, 0.0, d) * (1.0 - glow);
  gl_FragColor = vec4(vColor * (0.75 + vSeed * 0.35) + core * 0.45, a * 0.9);
}`;

/** Starts the engine on `canvas`, or returns null when WebGL is unavailable. */
export function createEngine(canvas: HTMLCanvasElement, options: EngineOptions): Engine | null {
  let renderer: Renderer;
  try {
    renderer = new Renderer({
      canvas,
      dpr: Math.min(window.devicePixelRatio || 1, MAX_DPR),
      alpha: true,
      // As in three.js (the prototype): additive particles composite at full brightness
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      powerPreference: 'high-performance',
    });
  } catch {
    return null;
  }
  const gl = renderer.gl;
  if (!gl) return null;
  gl.clearColor(0, 0, 0, 0);

  const n = options.points;
  const attribute = (size: number) => ({
    size,
    data: new Float32Array(n * size),
    usage: gl.DYNAMIC_DRAW,
  });
  const geometry = new Geometry(gl, {
    position: attribute(3),
    posB: attribute(3),
    colA: attribute(3),
    colB: attribute(3),
    seed: { size: 1, data: particleSeeds(n) },
  });
  const program = new Program(gl, {
    vertex,
    fragment,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uDrift: { value: options.drift },
      uSize: { value: renderer.dpr * (options.pointScale ?? 1) },
      uMix: { value: 0 },
      uStagger: { value: options.stagger },
    },
  });
  // OGL only warns when a shader fails; treat it as WebGL being unavailable
  if (!gl.getProgramParameter(program.program, gl.LINK_STATUS)) {
    program.remove();
    return null;
  }
  // Additive blending: overlapping particles glow
  program.setBlendFunc(gl.SRC_ALPHA, gl.ONE);
  const mesh = new Mesh(gl, { mode: gl.POINTS, geometry, program, frustumCulled: false });
  const camera = new Camera(gl, { fov: CAMERA.fov, near: 0.1, far: 100 });

  const upload = (name: string, data: Float32Array) => {
    const attr = geometry.attributes[name]!;
    (attr.data as Float32Array).set(data);
    attr.needsUpdate = true;
  };

  // The canvas fills its parent; OGL sizes the canvas inline, so the parent is what is measured
  const host = canvas.parentElement ?? canvas;
  let aspect = 1;
  const resize = () => {
    const w = Math.max(1, host.clientWidth);
    const h = Math.max(1, host.clientHeight);
    renderer.setSize(w, h);
    aspect = w / h;
    camera.perspective({ aspect });
  };
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(host);

  return {
    get aspect() {
      return aspect;
    },
    setPair(a, b) {
      upload('position', a.positions);
      upload('colA', a.colors);
      upload('posB', b.positions);
      upload('colB', b.colors);
    },
    render(state) {
      program.uniforms.uMix!.value = state.mix;
      program.uniforms.uTime!.value = state.time;
      mesh.rotation.y = state.rotationY;
      mesh.rotation.x = state.rotationX;
      mesh.position.set(state.offset[0], state.offset[1], 0);
      camera.position.set(0, CAMERA.position[1], state.distance);
      camera.lookAt([0, 0, 0]);
      renderer.render({ scene: mesh, camera });
    },
    destroy() {
      observer.disconnect();
      geometry.remove();
      program.remove();
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
