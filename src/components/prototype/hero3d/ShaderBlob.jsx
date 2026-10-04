'use client';

// PROTOTYPE (throwaway) — hero variant B: an organic blob displaced by 3D
// simplex noise, fresnel-lit in the brand colors, with bloom. Moving the
// cursor tilts it toward the pointer; moving fast makes it more agitated.

import { useTheme } from '@mui/material/styles';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

// Stefan Gustavson / Ashima Arts 3D simplex noise (MIT).
const snoise = /* glsl */ `
  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 permute(vec4 x) { return mod289(((x * 34.0) + 10.0) * x); }
  vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
  float snoise(vec3 v) {
    const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
    vec3 i = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);
    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);
    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;
    i = mod289(i);
    vec4 p = permute(permute(permute(
      i.z + vec4(0.0, i1.z, i2.z, 1.0))
      + i.y + vec4(0.0, i1.y, i2.y, 1.0))
      + i.x + vec4(0.0, i1.x, i2.x, 1.0));
    float n_ = 0.142857142857;
    vec3 ns = n_ * D.wyz - D.xzx;
    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);
    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);
    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);
    vec4 s0 = floor(b0) * 2.0 + 1.0;
    vec4 s1 = floor(b1) * 2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));
    vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);
    vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
    p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
    vec4 m = max(0.5 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
    m = m * m;
    return 105.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
  }
`;

const vertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uEnergy;
  uniform vec2 uMouse;
  varying float vDisp;
  varying vec3 vNormal;
  varying vec3 vView;
  ${snoise}

  void main() {
    vec3 n = normal;
    float base = snoise(n * 1.3 + vec3(uTime * 0.22));
    float detail = snoise(n * 3.6 - vec3(uTime * 0.35)) * 0.3;
    float disp = (base + detail) * (0.14 + uEnergy * 0.16);
    vec3 toMouse = normalize(vec3(uMouse, 0.9));
    disp += pow(max(dot(n, toMouse), 0.0), 6.0) * 0.12;
    vec3 p = position + n * disp;
    vDisp = disp;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vNormal = normalize(normalMatrix * n);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uAccent;
  uniform vec3 uTeal;
  uniform vec3 uBase;
  varying float vDisp;
  varying vec3 vNormal;
  varying vec3 vView;

  void main() {
    float fres = pow(1.0 - max(dot(vNormal, vView), 0.0), 2.2);
    vec3 tint = mix(uTeal, uAccent, smoothstep(-0.15, 0.3, vDisp));
    vec3 col = mix(uBase, tint, 0.25 + fres * 0.75);
    col += uAccent * pow(fres, 3.0) * 1.4;
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

function Blob() {
  const mesh = useRef();
  const material = useRef();
  const { viewport, gl } = useThree();
  const pointer = useRef({ x: 0, y: 0, speed: 0, lastX: 0, lastY: 0 });

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uEnergy: { value: 0 },
      uMouse: { value: new THREE.Vector2() },
      uAccent: { value: new THREE.Color('#ec4899') },
      uTeal: { value: new THREE.Color('#6fc2b0') },
      uBase: { value: new THREE.Color('#0a192f') },
    }),
    [],
  );

  useEffect(() => {
    const el = gl.domElement;
    const onMove = (e) => {
      const r = el.getBoundingClientRect();
      const p = pointer.current;
      p.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      p.y = -(((e.clientY - r.top) / r.height) * 2 - 1);
      p.speed += Math.hypot(e.clientX - p.lastX, e.clientY - p.lastY);
      p.lastX = e.clientX;
      p.lastY = e.clientY;
    };
    window.addEventListener('pointermove', onMove);
    return () => window.removeEventListener('pointermove', onMove);
  }, [gl]);

  useFrame((state, delta) => {
    const u = material.current.uniforms;
    const p = pointer.current;
    u.uTime.value = state.clock.elapsedTime;
    const energyTarget = Math.min(1, p.speed / 120);
    p.speed *= 0.85;
    u.uEnergy.value += (energyTarget - u.uEnergy.value) * 0.06;
    u.uMouse.value.lerp(new THREE.Vector2(p.x, p.y), 0.08);
    const m = mesh.current;
    m.rotation.y += delta * 0.12;
    m.rotation.x += (-p.y * 0.35 - m.rotation.x) * 0.05;
    m.rotation.z += (p.x * 0.2 - m.rotation.z) * 0.05;
  });

  const wide = viewport.width > 7;
  return (
    <mesh ref={mesh} position={[wide ? viewport.width * 0.25 : 0, 0, 0]} scale={wide ? 0.95 : 0.8}>
      <icosahedronGeometry args={[1.25, 48]} />
      <shaderMaterial
        ref={material}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
      />
    </mesh>
  );
}

export default function ShaderBlob() {
  const theme = useTheme();
  return (
    <div aria-hidden style={{ position: 'absolute', inset: 0, zIndex: 0 }}>
      <Canvas camera={{ position: [0, 0, 6], fov: 45 }} dpr={[1, 2]}>
        <color attach="background" args={[theme.palette.background.default]} />
        <Blob />
        <EffectComposer>
          <Bloom intensity={0.8} luminanceThreshold={0.6} luminanceSmoothing={0.3} mipmapBlur />
        </EffectComposer>
      </Canvas>
    </div>
  );
}
