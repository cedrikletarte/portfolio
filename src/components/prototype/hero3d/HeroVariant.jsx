'use client';

// PROTOTYPE (throwaway) — question: which 3D hero should replace the 2D
// particle canvas? Three variants on the real home page, switchable via
// `?hero=A|B|C` or the floating bar (← / → keys):
//   A — GPU particles forming "CL", pushed by the cursor, click to replay
//   B — noise-displaced shader blob with bloom, reacts to pointer speed
//   C — current 2D HeroCanvas (baseline)

import dynamic from 'next/dynamic';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';
import HeroCanvas from '../../ui/HeroCanvas';

const ParticlesCL = dynamic(() => import('./ParticlesCL'), { ssr: false });
const ShaderBlob = dynamic(() => import('./ShaderBlob'), { ssr: false });

const VARIANTS = [
  { key: 'A', name: 'Particules CL', Component: ParticlesCL },
  { key: 'B', name: 'Blob shader + bloom', Component: ShaderBlob },
  { key: 'C', name: 'Actuel (2D)', Component: HeroCanvas },
];

function Switcher({ index, onChange }) {
  useEffect(() => {
    const onKey = (e) => {
      const t = e.target;
      if (t.closest?.('input, textarea, [contenteditable]')) return;
      if (e.key === 'ArrowLeft') onChange(index - 1);
      if (e.key === 'ArrowRight') onChange(index + 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, onChange]);

  const v = VARIANTS[index];
  const btn = {
    background: 'transparent',
    border: 'none',
    color: 'inherit',
    font: 'inherit',
    fontSize: 18,
    cursor: 'pointer',
    padding: '0 10px',
  };
  return (
    <div
      style={{
        position: 'fixed',
        bottom: 20,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 2000,
        display: 'flex',
        alignItems: 'center',
        gap: 4,
        padding: '8px 10px',
        borderRadius: 999,
        background: '#fde047',
        color: '#111',
        fontFamily: 'ui-monospace, monospace',
        fontSize: 13,
        fontWeight: 700,
        boxShadow: '0 6px 24px rgba(0,0,0,0.35)',
      }}
    >
      <button type="button" style={btn} onClick={() => onChange(index - 1)} aria-label="Previous">
        ←
      </button>
      <span>
        PROTO {v.key} ({v.name})
      </span>
      <button type="button" style={btn} onClick={() => onChange(index + 1)} aria-label="Next">
        →
      </button>
    </div>
  );
}

export default function HeroVariant() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const found = VARIANTS.findIndex((v) => v.key === params.get('hero'));
  const index = found === -1 ? 0 : found;
  const { Component } = VARIANTS[index];

  const go = (i) => {
    const next = VARIANTS[(i + VARIANTS.length) % VARIANTS.length].key;
    router.replace(`${pathname}?hero=${next}`, { scroll: false });
  };

  return (
    <>
      <Component />
      {process.env.NODE_ENV !== 'production' && <Switcher index={index} onChange={go} />}
    </>
  );
}
