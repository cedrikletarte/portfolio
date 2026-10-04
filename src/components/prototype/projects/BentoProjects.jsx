'use client';

// PROTOTYPE (throwaway) — projects variant A: every project on one screen as
// a bento grid (big tiles for the most visual projects). Hovering a tile
// zooms it and flips through its gallery; clicking expands it into a case
// study through a shared-layout transition (the tile morphs into the modal).

import CloseIcon from '@mui/icons-material/Close';
import GitHubIcon from '@mui/icons-material/GitHub';
import NorthEastIcon from '@mui/icons-material/NorthEast';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Text from '@mui/material/Typography';
import { AnimatePresence, LayoutGroup, motion } from 'framer-motion';
import { useLenis } from 'lenis/react';
import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { useEffect, useState } from 'react';

import CTAButton from '@/components/ui/CTAButton';
import {
  FALLBACK_HIGHLIGHT_ICON,
  HEADER_ICONS,
  HIGHLIGHT_ICONS,
  renderBold,
} from '../../projects/projectVisuals';

// Which tile goes where, and the game's gallery order (its menu screen is
// the least interesting shot, so it goes last).
const AREAS = { gaming: 'game', earth: 'earth', server: 'server', ai: 'ai', website: 'site' };
const ORDER = {
  gaming: ['swinging', 'wallrun', 'fps', 'freecam', 'orthogonal', 'menu'].map(
    (name) => `/assets/screenshots/${name}.png`,
  ),
};
const RADIUS = 20;
// Reading order of the grid (left to right, top to bottom), so the tile
// numbers and the mobile stack follow it.
const READING_ORDER = ['gaming', 'earth', 'server', 'ai', 'website'];

function gallery(project) {
  return ORDER[project.key] ?? project.images;
}

function Tile({ project, index, onOpen }) {
  const t = useTranslations();
  const { key, accent, tags } = project;
  const images = gallery(project);
  const [hover, setHover] = useState(false);
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    if (!hover || images.length < 2) return undefined;
    const id = setInterval(() => setFrame((f) => (f + 1) % images.length), 1100);
    return () => clearInterval(id);
  }, [hover, images.length]);

  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`);
  };

  return (
    <Box
      component={motion.button}
      type="button"
      layoutId={`card-${key}`}
      onClick={() => onOpen(key)}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => {
        setHover(false);
        setFrame(0);
      }}
      onMouseMove={onMove}
      style={{ borderRadius: RADIUS }}
      sx={{
        gridArea: { md: AREAS[key] },
        position: 'relative',
        overflow: 'hidden',
        minHeight: { xs: 260, md: 0 },
        p: 0,
        border: `1px solid ${accent}40`,
        background: '#0b1528',
        cursor: 'pointer',
        textAlign: 'left',
        color: '#fff',
        font: 'inherit',
        boxShadow: hover ? `0 0 0 1px ${accent}90, 0 20px 50px -18px ${accent}80` : 'none',
        transition: 'box-shadow .4s',
      }}
    >
      <motion.div layoutId={`media-${key}`} style={{ position: 'absolute', inset: 0 }}>
        {images.map((src, i) => (
          <Image
            key={src}
            src={src}
            alt=""
            fill
            sizes="(max-width: 900px) 100vw, 60vw"
            style={{
              objectFit: 'cover',
              opacity: i === frame ? 1 : 0,
              transform: hover ? 'scale(1.06)' : 'scale(1)',
              transition: 'opacity .5s, transform 1.2s cubic-bezier(.2,.8,.2,1)',
            }}
          />
        ))}
      </motion.div>
      {/* legibility gradient + cursor spotlight */}
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(to top, rgba(6,12,26,0.95) 0%, rgba(6,12,26,0.55) 40%, rgba(6,12,26,0.05) 75%)',
        }}
      />
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          opacity: hover ? 1 : 0,
          transition: 'opacity .3s',
          background: `radial-gradient(380px circle at var(--mx) var(--my), ${accent}38, transparent 60%)`,
        }}
      />
      <Box
        sx={{
          position: 'absolute',
          top: 14,
          right: 14,
          width: 38,
          height: 38,
          borderRadius: '50%',
          display: 'grid',
          placeItems: 'center',
          background: hover ? accent : 'rgba(255,255,255,0.12)',
          color: hover ? '#0a192f' : '#fff',
          backdropFilter: 'blur(6px)',
          transform: hover ? 'rotate(45deg)' : 'rotate(0deg)',
          transition: 'all .35s',
        }}
      >
        <NorthEastIcon fontSize="small" />
      </Box>
      <Box sx={{ position: 'absolute', left: 0, right: 0, bottom: 0, p: { xs: 2.5, md: 3 } }}>
        <Text
          sx={{
            fontFamily: 'ui-monospace, monospace',
            fontSize: 12,
            color: accent,
            letterSpacing: 2,
            mb: 0.5,
          }}
        >
          {String(index + 1).padStart(2, '0')}
        </Text>
        <Text sx={{ fontWeight: 800, fontSize: { xs: 22, md: 26 }, lineHeight: 1.15, mb: 1.2 }}>
          {t(`${key}.title`)}
        </Text>
        {tags.length > 0 && (
          <Stack direction="row" gap={0.75} sx={{ flexWrap: 'wrap' }}>
            {tags.map((tag) => (
              <Box
                key={tag}
                sx={{
                  fontSize: 11,
                  fontWeight: 600,
                  px: 1,
                  py: 0.25,
                  borderRadius: 1,
                  background: 'rgba(255,255,255,0.1)',
                  border: '1px solid rgba(255,255,255,0.15)',
                }}
              >
                {tag}
              </Box>
            ))}
          </Stack>
        )}
      </Box>
    </Box>
  );
}

function CaseStudy({ project, onClose }) {
  const t = useTranslations();
  const { key, accent, tags, repoUrl, liveUrl } = project;
  const images = gallery(project);
  const [current, setCurrent] = useState(images[0]);
  const highlights = t.raw(`${key}.highlights`) ?? [];
  const icons = HIGHLIGHT_ICONS[key] ?? [];
  const HeaderIcon = HEADER_ICONS[key];

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <Box sx={{ position: 'fixed', inset: 0, zIndex: 1400, display: 'grid', placeItems: 'center' }}>
      <Box
        component={motion.div}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        sx={{
          position: 'absolute',
          inset: 0,
          background: 'rgba(4,10,22,0.7)',
          backdropFilter: 'blur(8px)',
        }}
      />
      <Box
        component={motion.div}
        layoutId={`card-${key}`}
        style={{ borderRadius: RADIUS }}
        role="dialog"
        aria-modal="true"
        aria-label={t(`${key}.title`)}
        sx={{
          position: 'relative',
          width: 'min(1100px, 94vw)',
          height: '90vh',
          overflow: 'hidden',
          background: (theme) => theme.palette.background.paper,
          border: `1px solid ${accent}50`,
          boxShadow: `0 40px 120px -30px ${accent}70`,
        }}
      >
        <IconButton
          onClick={onClose}
          aria-label="Close"
          sx={{
            position: 'absolute',
            top: 14,
            right: 14,
            zIndex: 2,
            bgcolor: 'rgba(0,0,0,0.55)',
            color: '#fff',
            '&:hover': { bgcolor: accent, color: '#0a192f' },
          }}
        >
          <CloseIcon />
        </IconButton>
        <Box data-lenis-prevent sx={{ height: '100%', overflowY: 'auto' }}>
          <Box
            component={motion.div}
            layoutId={`media-${key}`}
            sx={{ position: 'relative', height: { xs: '34vh', md: '48vh' } }}
          >
            <Image
              key={current}
              src={current}
              alt={`${t(`${key}.title`)} screenshot`}
              fill
              sizes="1100px"
              style={{ objectFit: 'cover' }}
            />
            <Box
              sx={{
                position: 'absolute',
                inset: 0,
                background: (theme) =>
                  `linear-gradient(to top, ${theme.palette.background.paper} 0%, transparent 45%)`,
              }}
            />
          </Box>

          <Box
            component={motion.div}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0, transition: { delay: 0.25, duration: 0.45 } }}
            exit={{ opacity: 0, transition: { duration: 0.1 } }}
            sx={{ px: { xs: 3, md: 6 }, pb: 6, mt: { xs: -4, md: -8 }, position: 'relative' }}
          >
            {images.length > 1 && (
              <Stack direction="row" gap={1} sx={{ mb: 3, flexWrap: 'wrap' }}>
                {images.map((src) => (
                  <Box
                    key={src}
                    component="button"
                    type="button"
                    onClick={() => setCurrent(src)}
                    sx={{
                      position: 'relative',
                      width: 96,
                      height: 54,
                      p: 0,
                      borderRadius: 1.5,
                      overflow: 'hidden',
                      cursor: 'pointer',
                      border: `2px solid ${src === current ? accent : 'transparent'}`,
                      opacity: src === current ? 1 : 0.6,
                      transition: 'all .25s',
                      '&:hover': { opacity: 1 },
                    }}
                  >
                    <Image src={src} alt="" fill sizes="96px" style={{ objectFit: 'cover' }} />
                  </Box>
                ))}
              </Stack>
            )}

            <Stack direction="row" spacing={2} sx={{ alignItems: 'center', mb: 2 }}>
              {HeaderIcon && (
                <Box
                  sx={{
                    width: 52,
                    height: 52,
                    borderRadius: 2.5,
                    display: 'grid',
                    placeItems: 'center',
                    color: accent,
                    background: `${accent}20`,
                    border: `1px solid ${accent}50`,
                  }}
                >
                  <HeaderIcon />
                </Box>
              )}
              <Box>
                <Text sx={{ fontSize: 12, letterSpacing: 2, color: accent, fontWeight: 600 }}>
                  {t(`${key}.tagline`).toUpperCase()}
                </Text>
                <Text component="h3" sx={{ fontWeight: 800, fontSize: { xs: 26, md: 36 } }}>
                  {t(`${key}.title`)}
                </Text>
              </Box>
            </Stack>

            <Text
              sx={{ fontSize: { md: 18 }, lineHeight: 1.7, maxWidth: 760, mb: 4, opacity: 0.85 }}
            >
              {t(`${key}.description`)}
            </Text>

            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' },
                gap: 2,
                mb: 4,
              }}
            >
              {highlights.map((h, i) => {
                const Icon = icons[i] ?? FALLBACK_HIGHLIGHT_ICON;
                return (
                  <Box
                    key={i}
                    sx={{
                      p: 2.5,
                      borderRadius: 2.5,
                      border: `1px solid ${accent}30`,
                      background: `${accent}0a`,
                    }}
                  >
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1 }}>
                      <Icon sx={{ color: accent, fontSize: 20 }} />
                      <Text sx={{ fontWeight: 700 }}>{h.title}</Text>
                    </Stack>
                    {h.desc ? (
                      <Text variant="body2" sx={{ opacity: 0.75, lineHeight: 1.6 }}>
                        {renderBold(h.desc)}
                      </Text>
                    ) : null}
                    {h.items?.map((item, j) => (
                      <Text key={j} variant="body2" sx={{ opacity: 0.75, lineHeight: 1.7 }}>
                        {renderBold(item)}
                      </Text>
                    ))}
                  </Box>
                );
              })}
            </Box>

            <Stack direction="row" gap={1} sx={{ flexWrap: 'wrap', mb: 3 }}>
              {tags.map((tag) => (
                <Chip
                  key={tag}
                  label={tag}
                  size="small"
                  sx={{ bgcolor: `${accent}15`, color: accent, fontWeight: 600 }}
                />
              ))}
            </Stack>
            <Stack direction="row" spacing={2}>
              {repoUrl && (
                <CTAButton
                  variant="outlined"
                  href={repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  startIcon={<GitHubIcon />}
                  sx={{ borderColor: accent, color: accent, fontWeight: 600 }}
                >
                  {t('navbar.github')}
                </CTAButton>
              )}
              {liveUrl && (
                <CTAButton
                  variant="contained"
                  href={liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  startIcon={<OpenInNewIcon />}
                  sx={{ bgcolor: accent, color: '#0a192f', fontWeight: 600 }}
                >
                  {t('work.liveDemo')}
                </CTAButton>
              )}
            </Stack>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}

export default function BentoProjects({ projects }) {
  const [openKey, setOpenKey] = useState(null);
  const lenis = useLenis();
  const open = projects.find((p) => p.key === openKey);

  // Freeze the page behind the case study (its own scroll area opts out of
  // Lenis with data-lenis-prevent).
  useEffect(() => {
    if (!lenis) return undefined;
    if (openKey) lenis.stop();
    else lenis.start();
    return () => lenis.start();
  }, [openKey, lenis]);

  return (
    <LayoutGroup>
      <Box
        sx={{
          maxWidth: 1180,
          mx: 'auto',
          px: { xs: 2, md: 3 },
          pb: 10,
          display: 'grid',
          gap: 2,
          gridTemplateColumns: { xs: '1fr', md: 'repeat(6, 1fr)' },
          gridTemplateRows: { md: '250px 250px 230px' },
          gridTemplateAreas: {
            md: `"game game game game earth earth"
                 "game game game game server server"
                 "ai ai ai site site site"`,
          },
          position: 'relative',
        }}
      >
        {READING_ORDER.map((key) => projects.find((p) => p.key === key)).map((project, i) => (
          <Tile key={project.key} project={project} index={i} onOpen={setOpenKey} />
        ))}
      </Box>
      <AnimatePresence>
        {open && <CaseStudy key={open.key} project={open} onClose={() => setOpenKey(null)} />}
      </AnimatePresence>
    </LayoutGroup>
  );
}
