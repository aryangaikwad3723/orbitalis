'use client';

import { useSyncExternalStore } from 'react';

type FrameLoopMode = 'always' | 'demand' | 'never';

function subscribeVisibility(callback: () => void): () => void {
  document.addEventListener('visibilitychange', callback);
  return () => {
    document.removeEventListener('visibilitychange', callback);
  };
}

function getVisibilitySnapshot(): FrameLoopMode {
  return document.hidden ? 'never' : 'always';
}

function getServerSnapshot(): FrameLoopMode {
  return 'always';
}

/**
 * Pauses the R3F frame loop when the browser tab is hidden,
 * and resumes it when the tab becomes visible again.
 *
 * Returns the current frameloop mode string for use in the Canvas prop.
 */
export function useFrameLoop(): FrameLoopMode {
  return useSyncExternalStore(
    subscribeVisibility,
    getVisibilitySnapshot,
    getServerSnapshot,
  );
}
