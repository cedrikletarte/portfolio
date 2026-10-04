'use client';

// PROTOTYPE (throwaway) — projects variant B: pinned, full-bleed showcase.
// Each project is a full-screen layer (its screenshot blurred as backdrop,
// the sharp screenshot tilting into place on the right); scrolling wipes the
// next layer up over the previous one while the short copy on the left
// swaps with a masked slide.

import GitHubIcon from '@mui/icons-material/GitHub';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Text from '@mui/material/Typography';
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValueEvent,
  useScroll,
  useTransform,
} from 'framer-motion';
import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';

import CTAButton from '@/components/ui/CTAButton';

const ORDER = {
  gaming: ['swinging', 'wallrun', 'fps', 'freecam', 'orthogonal', 'menu'].map(
    (name) => `/assets/screenshots/${name}.png`,
  ),
};
const ASPECT = { ai: '1 / 1' };
const STEP_VH = 110;
// Share of each step spent wiping to the next project (the rest is dwell).
const WIPE = 0.6;

function gallery(project) {
  return ORDER[project.key] ?? project.images;
}

function Layer({ project, index, total, progress, active }) {
  const images = gallery(project);
  const [frame, setFrame] = useState(0);

  // Multi-shot projects (the game) flip through their gallery while shown.
  useEffect(() => {
    if (!active || images.length < 2) return undefined;
    const id = setInterval(() => setFrame((f) => (f + 1) % images.length), 2200);
    return () => clearInterval(id);
  }, [active, images.length]);

  const step = 1 / (total - 1);
  const start = (index - WIPE) * step;
  const end = index * step;
  const first = index === 0;
  const inset = useTransform(progress, first ? [0, 1] : [start, end], first ? [0, 0] : [100, 0]);
  const clipPath = useMotionTemplate`inset(${inset}% 0% 0% 0%)`;
  const backdropScale = useTransform(progress, [start, end + step], [1.25, 1.05]);
  const fgY = useTransform(progress, first ? [0, 1] : [start, end], first ? [0, 0] : [140, 0]);
  const fgRotate = useTransform(progress, first ? [0, 1] : [start, end], first ? [0, 0] : [22, 0]);
  const transform = useMotionTemplate`perspective(1400px) translateY(${fgY}px) rotateX(${fgRotate}deg)`;
  const src = images[frame];

  return (
    <motion.div style={{ position: 'absolute', inset: 0, clipPath, zIndex: index }}>
      <motion.div style={{ position: 'absolute', inset: 0, scale: backdropScale }}>
        <Image
          src={images[0]}
          alt=""
          fill
          sizes="100vw"
          style={{ objectFit: 'cover', filter: 'blur(36px) brightness(0.4) saturate(1.4)' }}
        />
      </motion.div>
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          background: `radial-gradient(60% 80% at 75% 50%, ${project.accent}33, transparent 70%)`,
        }}
      />
      <Box
        component={motion.div}
        style={{ transform }}
        sx={{
          position: 'absolute',
          right: '4%',
          top: '50%',
          mt: '-27vh',
          height: '54vh',
          aspectRatio: ASPECT[project.key] ?? '16 / 10',
          maxWidth: '54%',
          borderRadius: 3,
          overflow: 'hidden',
          border: `1px solid ${project.accent}60`,
          boxShadow: `0 40px 100px -20px rgba(0,0,0,0.8), 0 0 60px -20px ${project.accent}`,
        }}
      >
        <AnimatePresence initial={false}>
          <motion.div
            key={src}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6 }}
            style={{ position: 'absolute', inset: 0 }}
          >
            <Image src={src} alt="" fill sizes="54vw" style={{ objectFit: 'cover' }} />
          </motion.div>
        </AnimatePresence>
      </Box>
    </motion.div>
  );
}

function Copy({ project, index, total }) {
  const t = useTranslations();
  const { key, accent, tags, repoUrl } = project;
  const rise = (delay) => ({
    initial: { y: '110%' },
    animate: { y: '0%', transition: { duration: 0.6, delay, ease: [0.2, 0.8, 0.2, 1] } },
    exit: { y: '-110%', transition: { duration: 0.3, ease: 'easeIn' } },
  });
  const mask = { overflow: 'hidden' };

  return (
    <Box
      sx={{
        position: 'absolute',
        left: { xs: 24, md: '5%' },
        top: '50%',
        transform: 'translateY(-50%)',
        width: { xs: 'calc(100% - 48px)', md: '36%' },
        zIndex: total + 1,
        color: '#fff',
      }}
    >
      <Box style={mask}>
        <motion.div {...rise(0)}>
          <Text
            sx={{ fontFamily: 'ui-monospace, monospace', color: accent, letterSpacing: 3, mb: 1 }}
          >
            {String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
          </Text>
        </motion.div>
      </Box>
      <Box style={mask}>
        <motion.div {...rise(0.05)}>
          <Text
            component="h3"
            sx={{ fontWeight: 800, fontSize: { xs: 34, md: 54 }, lineHeight: 1.05, mb: 2 }}
          >
            {t(`${key}.title`)}
          </Text>
        </motion.div>
      </Box>
      <Box style={mask}>
        <motion.div {...rise(0.12)}>
          <Text sx={{ fontSize: { md: 17 }, lineHeight: 1.65, opacity: 0.8, mb: 3 }}>
            {t(`${key}.description`)}
          </Text>
        </motion.div>
      </Box>
      <Box style={mask}>
        <motion.div {...rise(0.18)}>
          <Stack direction="row" gap={1} sx={{ flexWrap: 'wrap', mb: 3 }}>
            {tags.map((tag) => (
              <Box
                key={tag}
                sx={{
                  fontSize: 12,
                  fontWeight: 600,
                  px: 1.2,
                  py: 0.4,
                  borderRadius: 5,
                  border: `1px solid ${accent}80`,
                  color: accent,
                }}
              >
                {tag}
              </Box>
            ))}
          </Stack>
          {repoUrl && (
            <CTAButton
              variant="outlined"
              href={repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              startIcon={<GitHubIcon />}
              sx={{ borderColor: accent, color: '#fff', fontWeight: 600 }}
            >
              {t('navbar.github')}
            </CTAButton>
          )}
        </motion.div>
      </Box>
    </Box>
  );
}

export default function CinematicProjects({ projects }) {
  const ref = useRef(null);
  const total = projects.length;
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const [active, setActive] = useState(0);

  // Copy swaps halfway through each wipe.
  useMotionValueEvent(scrollYProgress, 'change', (v) => {
    const t = v * (total - 1);
    setActive(Math.min(total - 1, Math.floor(t + WIPE / 2)));
  });

  return (
    <Box ref={ref} sx={{ position: 'relative', height: `${total * STEP_VH}vh` }}>
      <Box
        sx={{
          position: 'sticky',
          top: 80,
          height: 'calc(100vh - 96px)',
          mx: { md: 3 },
          borderRadius: { md: 5 },
          overflow: 'hidden',
          background: '#060c1a',
        }}
      >
        {projects.map((project, i) => (
          <Layer
            key={project.key}
            project={project}
            index={i}
            total={total}
            progress={scrollYProgress}
            active={i === active}
          />
        ))}
        {/* left-side scrim for the copy */}
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            zIndex: total,
            pointerEvents: 'none',
            background: 'linear-gradient(to right, rgba(6,12,26,0.85) 0%, rgba(6,12,26,0) 55%)',
          }}
        />
        <AnimatePresence mode="wait">
          <Copy
            key={projects[active].key}
            project={projects[active]}
            index={active}
            total={total}
          />
        </AnimatePresence>
        <Stack
          direction="row"
          gap={1}
          sx={{ position: 'absolute', left: '5%', bottom: 28, zIndex: total + 1 }}
        >
          {projects.map((p, i) => (
            <Box
              key={p.key}
              sx={{
                width: i === active ? 44 : 18,
                height: 4,
                borderRadius: 2,
                background: i === active ? p.accent : 'rgba(255,255,255,0.25)',
                transition: 'all .4s',
              }}
            />
          ))}
        </Stack>
      </Box>
    </Box>
  );
}
