// tslint:disable
/* eslint-disable */
import {GAME_DESCRIPTION, getConfig} from '../../constants';
import {ensureMonsterUiAnimStyles} from '../../monsterAnimations';
import {gameAudio} from '../../utils/helper';

export function injectCrtThemeStyles(): void {
  if (typeof document === 'undefined') return;
  document.title = getConfig('title');
  let metaDescription = document.querySelector<HTMLMetaElement>(
    'meta[name="description"]',
  );
  if (!metaDescription) {
    metaDescription = document.createElement('meta');
    metaDescription.name = 'description';
    document.head.appendChild(metaDescription);
  }
  metaDescription.content = GAME_DESCRIPTION;

  if (!document.getElementById('pngmon-md-fonts')) {
    const link = document.createElement('link');
    link.id = 'pngmon-md-fonts';
    link.rel = 'stylesheet';
    link.media = 'print';
    link.onload = () => {
      link.media = 'all';
    };
    link.onerror = () => {
      link.remove();
    };
    link.href =
      'https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@600;700&family=JetBrains+Mono:wght@400;600;700&family=Share+Tech+Mono&display=swap';
    document.head.appendChild(link);
  }

  if (!document.getElementById('pngmon-md-ux-styles')) {
    const style = document.createElement('style');
    style.id = 'pngmon-md-ux-styles';
    style.textContent = `
      :root {
        --crt-bg: #030907;
        --crt-surface: #050e0b;
        --crt-phosphor: #4ade80;
        --crt-cyan: #22d3ee;
        --crt-amber: #f59e0b;
        --crt-crimson: #ef4444;
      }
      html, body, #root {
        width: 100%;
        width: 100dvw;
        height: 100%;
        height: 100dvh;
        margin: 0;
        padding: 0;
        overflow: hidden;
        overscroll-behavior: none;
        background-color: #030907;
      }
      *, *::before, *::after {
        scrollbar-width: none;
        -ms-overflow-style: none;
      }
      *::-webkit-scrollbar {
        display: none;
        width: 0;
        height: 0;
      }
      body, button, input, select, textarea {
        font-family: 'JetBrains Mono', 'Share Tech Mono', 'Consolas', 'Menlo', 'ui-monospace', monospace;
        font-variant-numeric: tabular-nums;
        -webkit-font-smoothing: antialiased;
      }
      .crt-display {
        font-family: 'Chakra Petch', 'Share Tech Mono', 'JetBrains Mono', monospace;
        letter-spacing: 0.04em;
      }
      .crt-num {
        font-variant-numeric: tabular-nums;
      }
      .crt-scanlines {
        position: fixed;
        inset: 0;
        pointer-events: none;
        opacity: 0.05;
        background-image: repeating-linear-gradient(
          to bottom,
          rgba(74, 222, 128, 0.9) 0px,
          rgba(74, 222, 128, 0.9) 1px,
          transparent 1px,
          transparent 3px
        );
      }
      .crt-frame {
        position: relative;
        box-shadow: 0 0 0 1px rgba(34, 197, 94, 0.16), 0 14px 38px rgba(0, 0, 0, 0.88);
      }
      .crt-frame::before,
      .crt-frame::after {
        content: '';
        position: absolute;
        width: 10px;
        height: 10px;
        pointer-events: none;
        z-index: 2;
      }
      .crt-frame::before {
        top: 0;
        left: 0;
        border-top: 2px solid #4ade80;
        border-left: 2px solid #4ade80;
      }
      .crt-frame::after {
        bottom: 0;
        right: 0;
        border-bottom: 2px solid #22d3ee;
        border-right: 2px solid #22d3ee;
      }
      .crt-frame-amber::before {
        border-top-color: #fbbf24;
        border-left-color: #fbbf24;
      }
      .crt-frame-amber::after {
        border-bottom-color: #f59e0b;
        border-right-color: #f59e0b;
      }
      .crt-frame-crimson::before {
        border-top-color: #f87171;
        border-left-color: #f87171;
      }
      .crt-frame-crimson::after {
        border-bottom-color: #ef4444;
        border-right-color: #ef4444;
      }
      .crt-frame-cyan::before {
        border-top-color: #22d3ee;
        border-left-color: #22d3ee;
      }
      .crt-frame-cyan::after {
        border-bottom-color: #4ade80;
        border-right-color: #4ade80;
      }
      button:not([data-touch-control="true"]), [role="button"], select, input, textarea {
        touch-action: manipulation;
      }
      body.pngmon-gamepad-active button:focus,
      body.pngmon-gamepad-active select:focus,
      body.pngmon-gamepad-active input:focus,
      body.pngmon-gamepad-active [data-tv-focusable]:focus {
        outline: 2px solid #4ade80 !important;
        outline-offset: 2px !important;
        box-shadow: 0 0 14px rgba(74, 222, 128, 0.7) !important;
      }
      @keyframes pngmon-arm-fill {
        0% { transform: scaleX(0); }
        100% { transform: scaleX(1); }
      }
    `;
    document.head.appendChild(style);
  }
  ensureMonsterUiAnimStyles();
  gameAudio.setVolume(getConfig('defaultSfxVolume'));
}
