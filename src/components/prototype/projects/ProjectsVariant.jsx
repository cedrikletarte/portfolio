'use client';

// PROTOTYPE (throwaway) — question: how should the projects be displayed?
// Three variants on the real home page, switchable via `?projects=A|B|C`
// or the floating bar (← / → keys):
//   A — bento grid, tile expands into a case study (shared layout)
//   B — pinned full-bleed showcase with wipe transitions
//   C — current scroll story (baseline)

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';

import ProjectsStory from '../../projects/ProjectsStory';
import BentoProjects from './BentoProjects';
import CinematicProjects from './CinematicProjects';

const VARIANTS = [
  { key: 'A', name: 'Bento + étude de cas', Component: BentoProjects },
  { key: 'B', name: 'Vitrine cinématique', Component: CinematicProjects },
  { key: 'C', name: 'Actuel', Component: ProjectsStory },
];

function Switcher({ index, onChange }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest?.('input, textarea, [contenteditable]')) return;
      if (e.key === 'ArrowLeft') onChange(index - 1);
      if (e.key === 'ArrowRight') onChange(index + 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, onChange]);

  const btn = {
    background: 'transparent',
    border: 'none',
    color: 'inherit',
    font: 'inherit',
    fontSize: 18,
    cursor: 'pointer',
    padding: '0 10px',
  };
  const v = VARIANTS[index];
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

export default function ProjectsVariant({ projects }) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const found = VARIANTS.findIndex((v) => v.key === params.get('projects'));
  const index = found === -1 ? 0 : found;
  const { Component } = VARIANTS[index];

  const go = (i) => {
    const next = VARIANTS[(i + VARIANTS.length) % VARIANTS.length].key;
    router.replace(`${pathname}?projects=${next}`, { scroll: false });
  };

  return (
    <>
      <Component projects={projects} />
      {process.env.NODE_ENV !== 'production' && <Switcher index={index} onChange={go} />}
    </>
  );
}
