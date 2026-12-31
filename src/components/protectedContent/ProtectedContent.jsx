/**
 * Makes it hard to take a page's content out of the app. A website can't block screenshots (the
 * system or a phone takes them), so this:
 * - covers the content when screenshot keys are pressed, and while the window is not in use;
 * - puts the viewer's name, IP address and system behind the text of its cards, so a picture shows whose it is;
 * - blocks copying, the right-click menu and printing (the css hides the content on paper).
 */
import { useEffect, useMemo, useState } from 'react';
import api from '../../api/client';
import { useAuth } from '../../auth/AuthContext';
import './protectedContent.css';

const escapeXml = (text) => text.replace(/[<>&'"]/g, (char) => `&#${char.charCodeAt(0)};`);

/** "Windows · Chrome", as far as the browser tells. */
function systemName() {
  const agent = navigator.userAgent || '';
  const nameOf = (list) => (list.find(([pattern]) => pattern.test(agent)) || [])[1];
  const isIpad = /Macintosh/.test(agent) && navigator.maxTouchPoints > 1; // iPads say they are a Mac
  const system = isIpad ? 'iPad' : nameOf([
    [/iPhone/, 'iPhone'], [/iPad/, 'iPad'], [/Android/, 'Android'], [/Windows/, 'Windows'],
    [/Macintosh/, 'Mac'], [/CrOS/, 'ChromeOS'], [/Linux/, 'Linux'],
  ]);
  const browser = nameOf([
    [/Edg/, 'Edge'], [/OPR|Opera/, 'Opera'], [/SamsungBrowser/, 'Samsung Internet'], [/Firefox|FxiOS/, 'Firefox'],
    [/Chrome|CriOS/, 'Chrome'], [/Safari/, 'Safari'],
  ]);
  return [system, browser].filter(Boolean).join(' · ');
}

const TILE = { width: 460, height: 230 };

/**
 * A repeating background image: the name with a smaller line of details below it, in staggered
 * rows. Every mark is also drawn one tile further on each side, so none is cut off at a tile's edge.
 */
function watermark(name, details) {
  const { width, height } = TILE;
  const marks = [[width / 4, height / 4], [(width * 3) / 4, (height * 3) / 4]].flatMap(([x, y]) => (
    [-width, 0, width].flatMap((dx) => [-height, 0, height].map((dy) => `<use href="#m" x="${x + dx}" y="${y + dy}"/>`))
  )).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><defs><g id="m"><g transform="rotate(-20)"
    text-anchor="middle" font-family="'Helvetica Neue', Helvetica, Arial, sans-serif" fill="#334155" fill-opacity="0.13">
    <text font-size="13" font-weight="600" letter-spacing="0.6">${escapeXml(name)}</text>
    <text y="15" font-size="10" letter-spacing="0.3">${escapeXml(details.filter(Boolean).join('  ·  '))}</text></g></g></defs>${marks}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

// Print Screen, and Cmd / Windows + Shift (+3, 4, 5 or S), which arrive before the picture is taken
const isScreenshotKey = (event) => event.key === 'PrintScreen' || (event.metaKey && event.shiftKey);
const isPrintOrSaveKey = (event) => (event.metaKey || event.ctrlKey) && ['p', 's'].includes(event.key.toLowerCase());

export default function ProtectedContent({ children }) {
  const { user } = useAuth();
  const [ip, setIp] = useState('');
  const [windowInactive, setWindowInactive] = useState(false);
  const [keysPressed, setKeysPressed] = useState(false); // stays until the reader clicks

  const profile = (user && user.profile) || {};
  const name = `${profile.firstName || ''} ${profile.lastName || ''}`.trim() || (user && user.username) || '';
  const background = useMemo(() => watermark(name, [ip, systemName()]), [name, ip]);

  useEffect(() => {
    // Without an answer the watermark has no address
    api.request('GET', '/auth/ip').then((result) => setIp((result && result.ip) || '')).catch(() => {});
  }, []);

  useEffect(() => {
    const onKey = (event) => {
      if (!event.key) return; // browser autofill sends key events without a key
      if (isScreenshotKey(event)) setKeysPressed(true);
      else if (event.type === 'keydown' && isPrintOrSaveKey(event)) event.preventDefault();
    };
    const onBlur = () => setWindowInactive(true);
    const onFocus = () => setWindowInactive(false);

    // Print Screen is only reported when the key is released
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKey);
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKey);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  const block = (event) => event.preventDefault();
  const show = () => {
    setKeysPressed(false);
    setWindowInactive(false);
  };

  return (
    <>
      <div className="pc" style={{ '--pc-watermark': background }} onCopy={block} onCut={block} onContextMenu={block} onDragStart={block}>
        {children}
      </div>
      {(keysPressed || windowInactive) && (
        <button type="button" className="pc-cover" style={{ backgroundImage: background }} onClick={show}>
          <i className="bx bx-lock-alt"></i>
          <strong>This page is protected</strong>
          <span>Screenshots are not allowed. Click to continue reading.</span>
        </button>
      )}
      <p className="pc-print">This page can't be printed. Please read it in the app.</p>
    </>
  );
}
