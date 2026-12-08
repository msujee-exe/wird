// Appearance: 'system' follows the phone's light/dark setting; 'light' and 'dark' force one.
// The inline script in index.html applies the saved choice before first paint; this keeps it in sync after.

const KEY = 'wird:theme';
const HEADER_COLOURS = { light: '#3B2A1E', dark: '#1A130E' };
const systemDark = window.matchMedia('(prefers-color-scheme: dark)');

export const getThemePref = () => localStorage.getItem(KEY) || 'system';

function apply() {
  const pref = getThemePref();
  const theme = pref === 'system' ? (systemDark.matches ? 'dark' : 'light') : pref;
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', HEADER_COLOURS[theme]);
}

export function setThemePref(pref) {
  if (pref === 'system') localStorage.removeItem(KEY);
  else localStorage.setItem(KEY, pref);
  apply();
}

export function initTheme() {
  systemDark.addEventListener('change', apply);
  apply();
}
