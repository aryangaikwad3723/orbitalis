'use client';

import { useEffect, useState } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useStore } from '@/stores/useStore';
import { SPEED_OF_LIGHT_KM_S } from '@/lib/constants';

const NEPTUNE_LIGHT_SEC = 4_495_060_000 / SPEED_OF_LIGHT_KM_S;

export default function JourneyScrollDriver() {
  const setScrollProgress = useStore((s) => s.setScrollProgress);
  const autoCruise = useStore((s) => s.autoCruise);
  const setAutoCruise = useStore((s) => s.setAutoCruise);
  const reducedMotion = useStore((s) => s.reducedMotion);
  const [photonFollow, setPhotonFollow] = useState(false);

  useEffect(() => {
    const onPhoton = (e: Event) => {
      const active = (e as CustomEvent<{ active?: boolean }>).detail?.active;
      setPhotonFollow((prev) => (typeof active === 'boolean' ? active : !prev));
    };
    window.addEventListener('scale:photonMode', onPhoton);
    return () => window.removeEventListener('scale:photonMode', onPhoton);
  }, []);

  // Follow One Photon: locks scroll to real 1x speed of light from the Sun outward
  useEffect(() => {
    if (!photonFollow || reducedMotion) return;
    setAutoCruise(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
    let raf = 0;
    const start = performance.now();

    const stopOnWheel = () => setPhotonFollow(false);
    window.addEventListener('wheel', stopOnWheel, { passive: true, once: true });
    window.addEventListener('touchstart', stopOnWheel, { passive: true, once: true });

    const step = () => {
      const elapsedSec = (performance.now() - start) / 1000;
      const root = document.getElementById('guided-tour-root');
      const maxY = root ? root.scrollHeight - window.innerHeight : 0;
      // 0..0.74 progress spans Sun -> Neptune (~14,994s at 1x light speed)
      const targetProgress = Math.min(0.74, (elapsedSec / NEPTUNE_LIGHT_SEC) * 0.74);
      window.scrollTo(0, targetProgress * maxY);
      window.dispatchEvent(new CustomEvent('scale:photonTick', { detail: { elapsedSec } }));
      if (targetProgress < 0.74) {
        raf = requestAnimationFrame(step);
      } else {
        setPhotonFollow(false);
      }
    };
    raf = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('wheel', stopOnWheel);
      window.removeEventListener('touchstart', stopOnWheel);
      window.dispatchEvent(new CustomEvent('scale:photonTick', { detail: { elapsedSec: null } }));
    };
  }, [photonFollow, reducedMotion, setAutoCruise]);

  // Smooth auto-cruise glide toggled via Spacebar or ProbeHUD
  useEffect(() => {
    if (!autoCruise || reducedMotion) return;
    let raf = 0;
    let last = performance.now();

    const stopOnUserWheel = () => setAutoCruise(false);
    window.addEventListener('wheel', stopOnUserWheel, { passive: true, once: true });
    window.addEventListener('touchstart', stopOnUserWheel, { passive: true, once: true });

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const root = document.getElementById('guided-tour-root');
      const maxY = root ? root.scrollHeight - window.innerHeight : 0;
      if (window.scrollY >= maxY - 2) {
        setAutoCruise(false);
        return;
      }
      window.scrollBy(0, dt * 135);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('wheel', stopOnUserWheel);
      window.removeEventListener('touchstart', stopOnUserWheel);
    };
  }, [autoCruise, reducedMotion, setAutoCruise]);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    let lenis: Lenis | null = null;
    let rafId = 0;

    if (!reducedMotion) {
      lenis = new Lenis({
        duration: 1.05,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        autoRaf: false,
      });
      lenis.on('scroll', () => {
        ScrollTrigger.update();
      });
      const raf = (time: number) => {
        lenis?.raf(time);
        rafId = requestAnimationFrame(raf);
      };
      rafId = requestAnimationFrame(raf);
    }

    // Keep ScrollTrigger and programmatic scrollTo synced with Lenis
    const onScrollTo = (e: Event) => {
      const id = (e as CustomEvent<{ id?: string }>).detail?.id;
      if (!id) return;
      const targetEl = document.getElementById(id);
      if (!targetEl) return;
      if (lenis && !reducedMotion) {
        lenis.scrollTo(targetEl, { duration: 1.15 });
      } else {
        targetEl.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' });
      }
    };
    window.addEventListener('scale:scrollTo', onScrollTo);

    // If arriving via /#planet-... hash (e.g. closing a planet view back to the tour), align scroll position
    if (window.location.hash && window.location.hash.length > 1) {
      const hashId = window.location.hash.slice(1);
      const targetEl = document.getElementById(hashId);
      if (targetEl) {
        requestAnimationFrame(() => {
          targetEl.scrollIntoView({ behavior: 'auto', block: 'center' });
          if (lenis && !reducedMotion) {
            lenis.scrollTo(targetEl, { immediate: true });
          }
          ScrollTrigger.update();
        });
      }
    }

    let lastProgress = -1;
    const commitProgress = (raw: number) => {
      const clamped = Math.max(0, Math.min(1, raw));
      if (Math.abs(clamped - lastProgress) > 0.0004) {
        lastProgress = clamped;
        setScrollProgress(clamped);
      }
    };

    const syncNativeScroll = () => {
      if (lenis) return;
      const root = document.getElementById('guided-tour-root');
      if (root) {
        const maxScroll = Math.max(1, root.scrollHeight - window.innerHeight);
        commitProgress(window.scrollY / maxScroll);
      }
      ScrollTrigger.update();
    };
    window.addEventListener('scroll', syncNativeScroll, { passive: true });

    const trigger = ScrollTrigger.create({
      trigger: '#guided-tour-root',
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      onUpdate: (self) => {
        commitProgress(self.progress);
      },
    });

    // GPU-only scroll reveals across section headings, stats, and archival NASA media
    const revealEls = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'));
    let io: IntersectionObserver | null = null;
    if (reducedMotion) {
      revealEls.forEach((el) => {
        el.dataset.reveal = 'visible';
      });
    } else if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              (entry.target as HTMLElement).dataset.reveal = 'visible';
              io?.unobserve(entry.target);
            }
          }
        },
        { threshold: 0.08, rootMargin: '0px 0px -4% 0px' },
      );
      revealEls.forEach((el) => io?.observe(el));
    } else {
      revealEls.forEach((el) => {
        el.dataset.reveal = 'visible';
      });
    }

    return () => {
      window.removeEventListener('scale:scrollTo', onScrollTo);
      window.removeEventListener('scroll', syncNativeScroll);
      io?.disconnect();
      trigger.kill();
      cancelAnimationFrame(rafId);
      lenis?.destroy();
    };
  }, [reducedMotion, setScrollProgress]);

  return null;
}
