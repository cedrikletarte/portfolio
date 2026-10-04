'use client';

// PROTOTYPE (throwaway) — hero variant A: GPU particles that assemble into
// the initials "CL", get pushed away by the cursor, and re-assemble on click.

import { useTheme } from '@mui/material/styles';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

const vertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uProgress;
  uniform vec2 uMouse;
  uniform float uRadius;
  uniform float uSize;
  uniform float uPixelRatio;
  uniform float uSpan;
  uniform float uCenterX;
  attribute vec3 aTarget;
  attribute vec3 aStart;
  attribute float aSeed;
  varying float vMix;
  varying float vAlpha;

  void main() {
    float t = clamp(uProgress * 1.5 - aSeed * 0.5, 0.0, 1.0);
    t = 1.0 - pow(1.0 - t, 3.0);
    vec3 p = mix(aStart, aTarget, t);

    p.x += sin(uTime * 1.3 + aSeed * 40.0) * 1.2;
    p.y += cos(uTime * 1.1 + aSeed * 30.0) * 1.2;

    vec2 d = p.xy - uMouse;
    float dist = length(d);
    float f = 1.0 - smoothstep(0.0, uRadius, dist);
    p.xy += normalize(d + 0.0001) * f * uRadius * 0.7;

    vMix = clamp((aTarget.x - uCenterX) / uSpan + 0.5 + (aSeed - 0.5) * 0.35, 0.0, 1.0);
    vAlpha = 0.85 - f * 0.35;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = uSize * uPixelRatio * (1.0 + f * 1.2);
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  varying float vMix;
  varying float vAlpha;

  void main() {
    float r = length(gl_PointCoord - 0.5);
    if (r > 0.5) discard;
    float a = 1.0 - smoothstep(0.0, 0.5, r);
    gl_FragColor = vec4(mix(uColorA, uColorB, vMix), a * vAlpha);
    #include <colorspace_fragment>
  }
`;

// Rasterize the initials on a 2D canvas and keep one point per filled cell.
function sampleText(text, fontSize, step) {
  const family = getComputedStyle(document.documentElement).getPropertyValue('--font-raleway');
  const font = `800 ${fontSize}px ${family || 'sans-serif'}`;
  const ctx = document.createElement('canvas').getContext('2d');
  ctx.font = font;
  const w = Math.ceil(ctx.measureText(text).width);
  const h = Math.ceil(fontSize * 1.1);
  ctx.canvas.width = w;
  ctx.canvas.height = h;
  ctx.font = font;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff';
  ctx.fillText(text, 0, h / 2);
  const { data } = ctx.getImageData(0, 0, w, h);
  const points = [];
  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) {
      if (data[(y * w + x) * 4 + 3] > 128) points.push(x - w / 2, h / 2 - y);
    }
  }
  return { points, width: w };
}

// Targets = sampled letter pixels; starts = random scatter across the hero.
function buildGeometry(size) {
  const narrow = size.width < 900;
  const fontSize = Math.min(size.height * 0.55, size.width * (narrow ? 0.45 : 0.26));
  const { points, width } = sampleText('CL', fontSize, narrow ? 4 : 5);
  const offsetX = narrow ? 0 : size.width * 0.24;
  const count = points.length / 2;
  const target = new Float32Array(count * 3);
  const start = new Float32Array(count * 3);
  const seed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    target[i * 3] = points[i * 2] + offsetX;
    target[i * 3 + 1] = points[i * 2 + 1];
    start[i * 3] = (Math.random() - 0.5) * size.width * 1.4;
    start[i * 3 + 1] = (Math.random() - 0.5) * size.height * 1.4;
    start[i * 3 + 2] = (Math.random() - 0.5) * 400;
    seed[i] = Math.random();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(target, 3));
  g.setAttribute('aTarget', new THREE.BufferAttribute(target, 3));
  g.setAttribute('aStart', new THREE.BufferAttribute(start, 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  return { geometry: g, span: width, centerX: offsetX };
}

function Particles({ dark }) {
  const { size, gl, viewport, clock } = useThree();
  const material = useRef();
  const mouseTarget = useRef(new THREE.Vector2(9999, 9999));
  // Clock time of the last (re)assembly; the clock starts with the canvas.
  const restartAt = useRef(0);

  const { geometry, span, centerX } = useMemo(() => buildGeometry(size), [size]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uProgress: { value: 0 },
      uMouse: { value: new THREE.Vector2(9999, 9999) },
      uRadius: { value: 110 },
      uSize: { value: 2.6 },
      uPixelRatio: { value: 1 },
      uSpan: { value: 1 },
      uCenterX: { value: 0 },
      uColorA: { value: new THREE.Color('#ec4899') },
      uColorB: { value: new THREE.Color('#6fc2b0') },
    }),
    [],
  );

  useEffect(() => {
    const el = gl.domElement;
    const onMove = (e) => {
      const r = el.getBoundingClientRect();
      const inside =
        e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      if (!inside) return mouseTarget.current.set(9999, 9999);
      mouseTarget.current.set(e.clientX - r.left - r.width / 2, r.height / 2 - (e.clientY - r.top));
    };
    const onDown = (e) => {
      const r = el.getBoundingClientRect();
      if (e.clientY >= r.top && e.clientY <= r.bottom) restartAt.current = clock.elapsedTime;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerdown', onDown);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
    };
  }, [gl, clock]);

  useFrame((state) => {
    const u = material.current.uniforms;
    u.uTime.value = state.clock.elapsedTime;
    u.uPixelRatio.value = viewport.dpr;
    u.uSpan.value = span;
    u.uCenterX.value = centerX;
    const elapsed = state.clock.elapsedTime - restartAt.current;
    u.uProgress.value = Math.min(1, elapsed / 2.4);
    const m = u.uMouse.value;
    if (mouseTarget.current.x > 9000) m.copy(mouseTarget.current);
    else if (m.x > 9000) m.copy(mouseTarget.current);
    else m.lerp(mouseTarget.current, 0.18);
  });

  return (
    <points geometry={geometry}>
      <shaderMaterial
        ref={material}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={dark ? THREE.AdditiveBlending : THREE.NormalBlending}
      />
    </points>
  );
}

export default function ParticlesCL() {
  const dark = useTheme().palette.mode === 'dark';
  return (
    <div aria-hidden style={{ position: 'absolute', inset: 0, zIndex: 0 }}>
      <Canvas
        orthographic
        camera={{ zoom: 1, position: [0, 0, 500], near: 0.1, far: 2000 }}
        dpr={[1, 2]}
        gl={{ antialias: false, alpha: true }}
      >
        <Particles dark={dark} />
      </Canvas>
    </div>
  );
}
