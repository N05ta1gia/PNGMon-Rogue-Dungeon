// tslint:disable
/* eslint-disable */
import {useEffect, useState} from 'react';

export interface ViewportMetrics {
  vw: number;
  vh: number;
  isPortrait: boolean;
  isLandscape: boolean;
  isShortLandscape: boolean;
  isCompactPhone: boolean;
}

export function readViewportMetrics(): ViewportMetrics {
  if (typeof window === 'undefined') {
    return {
      vw: 1280,
      vh: 720,
      isPortrait: false,
      isLandscape: true,
      isShortLandscape: false,
      isCompactPhone: false,
    };
  }
  const vv = window.visualViewport;
  const vw = Math.max(
    1,
    Math.round(vv?.width && vv.width > 0 ? vv.width : window.innerWidth || 1280),
  );
  const vh = Math.max(
    1,
    Math.round(
      vv?.height && vv.height > 0 ? vv.height : window.innerHeight || 720,
    ),
  );
  const isPortrait = vh > vw;
  const isLandscape = vw >= vh;
  const isShortLandscape = vw > vh && vh <= 520;
  const isCompactPhone = Math.min(vw, vh) <= 460;
  return {
    vw,
    vh,
    isPortrait,
    isLandscape,
    isShortLandscape,
    isCompactPhone,
  };
}

/**
 * Live reactive viewport & orientation metrics driven by ResizeObserver,
 * window.resize, orientationchange, and visualViewport.resize.
 */
export function useViewportMetrics(): ViewportMetrics {
  const [metrics, setMetrics] = useState<ViewportMetrics>(readViewportMetrics);

  useEffect(() => {
    const sync = () => {
      const next = readViewportMetrics();
      setMetrics((prev) =>
        prev.vw === next.vw &&
        prev.vh === next.vh &&
        prev.isPortrait === next.isPortrait &&
        prev.isShortLandscape === next.isShortLandscape &&
        prev.isCompactPhone === next.isCompactPhone
          ? prev
          : next,
      );
    };

    sync();

    let ro: ResizeObserver | null = null;
    if (
      typeof ResizeObserver !== 'undefined' &&
      typeof document !== 'undefined' &&
      document.documentElement
    ) {
      ro = new ResizeObserver(sync);
      ro.observe(document.documentElement);
    }

    const onOrientation = () => {
      sync();
      window.requestAnimationFrame(sync);
      window.setTimeout(sync, 120);
    };

    window.addEventListener('resize', sync);
    window.addEventListener('orientationchange', onOrientation);
    window.screen?.orientation?.addEventListener?.('change', onOrientation);
    window.visualViewport?.addEventListener?.('resize', sync);

    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', sync);
      window.removeEventListener('orientationchange', onOrientation);
      window.screen?.orientation?.removeEventListener?.('change', onOrientation);
      window.visualViewport?.removeEventListener?.('resize', sync);
    };
  }, []);

  return metrics;
}
