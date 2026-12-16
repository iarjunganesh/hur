'use client';

import {useId, useSyncExternalStore} from 'react';
import type {ReactNode} from 'react';
import {
  DEFAULT_PALETTE, PALETTES, PALETTE_LABELS, PALETTE_STORAGE_KEY,
  THEMES, THEME_STORAGE_KEY, isPalette, isTheme,
  type Palette, type Theme,
} from './lib/theme.ts';

const themeListeners = new Set<() => void>();
const paletteListeners = new Set<() => void>();
const DARK_QUERY = '(prefers-color-scheme: dark)';

/** The stored theme choice, or the operating system's preference when there is none. */
function resolveTheme(): Theme {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (isTheme(stored)) return stored;
  } catch {
    // Blocked storage falls through to the system preference.
  }
  return matchMedia(DARK_QUERY).matches ? 'dark' : 'light';
}

function themePinned(): boolean {
  try {
    return isTheme(localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return false;
  }
}

function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  themeListeners.forEach(listener => listener());
}

function subscribeTheme(onChange: () => void): () => void {
  themeListeners.add(onChange);
  const media = matchMedia(DARK_QUERY);
  const onSystemChange = (): void => { if (!themePinned()) applyTheme(resolveTheme()); };
  const onStorage = (event: StorageEvent): void => {
    if (event.key === THEME_STORAGE_KEY || event.key === null) applyTheme(resolveTheme());
  };
  media.addEventListener('change', onSystemChange);
  addEventListener('storage', onStorage);
  return () => {
    themeListeners.delete(onChange);
    media.removeEventListener('change', onSystemChange);
    removeEventListener('storage', onStorage);
  };
}

function chooseTheme(theme: Theme): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // A choice that cannot be remembered still applies for this visit.
  }
  applyTheme(theme);
}

function resolvePalette(): Palette {
  try {
    const stored = localStorage.getItem(PALETTE_STORAGE_KEY);
    if (isPalette(stored)) return stored;
  } catch {
    // Blocked storage uses the default palette.
  }
  return DEFAULT_PALETTE;
}

function applyPalette(palette: Palette): void {
  const {dataset} = document.documentElement;
  if (palette === DEFAULT_PALETTE) delete dataset.palette;
  else dataset.palette = palette;
  paletteListeners.forEach(listener => listener());
}

function subscribePalette(onChange: () => void): () => void {
  paletteListeners.add(onChange);
  const onStorage = (event: StorageEvent): void => {
    if (event.key === PALETTE_STORAGE_KEY || event.key === null) applyPalette(resolvePalette());
  };
  addEventListener('storage', onStorage);
  return () => {
    paletteListeners.delete(onChange);
    removeEventListener('storage', onStorage);
  };
}

function choosePalette(palette: Palette): void {
  try {
    if (palette === DEFAULT_PALETTE) localStorage.removeItem(PALETTE_STORAGE_KEY);
    else localStorage.setItem(PALETTE_STORAGE_KEY, palette);
  } catch {
    // A choice that cannot be remembered still applies for this visit.
  }
  applyPalette(palette);
}

// The inline script in the layout has already set the attributes; the server has no stored choice,
// so neither radio is checked and the palette shows the default until hydration.
const getThemeSnapshot = (): Theme | null => {
  const current = document.documentElement.dataset.theme;
  return isTheme(current) ? current : null;
};
const getThemeServerSnapshot = (): null => null;

const getPaletteSnapshot = (): Palette => {
  const current = document.documentElement.dataset.palette;
  return isPalette(current) ? current : DEFAULT_PALETTE;
};
const getPaletteServerSnapshot = (): Palette => DEFAULT_PALETTE;

const LABELS: Record<Theme, string> = {light: 'Light', dark: 'Dark'};

const ICONS: Record<Theme, ReactNode> = {
  light: <>
    <circle cx="9" cy="9" r="3.25" />
    <path d="M9 1.5v1.8M9 14.7v1.8M1.5 9h1.8M14.7 9h1.8M3.7 3.7l1.3 1.3M13 13l1.3 1.3M14.3 3.7L13 5M5 13l-1.3 1.3" />
  </>,
  dark: <path d="M15 10.4A6.4 6.4 0 0 1 7.6 3a6.5 6.5 0 1 0 7.4 7.4Z" />,
};

export function PaletteSelect() {
  const palette = useSyncExternalStore(subscribePalette, getPaletteSnapshot, getPaletteServerSnapshot);
  return <select className="palette-select" aria-label="Colour palette" title="Seasonal colour palette"
    value={palette} onChange={event => {
      const next = event.currentTarget.value;
      if (isPalette(next)) choosePalette(next);
    }}>
    {PALETTES.map(option => <option key={option} value={option}>{PALETTE_LABELS[option]}</option>)}
  </select>;
}

export function ThemeToggle() {
  const name = useId();
  const theme = useSyncExternalStore(subscribeTheme, getThemeSnapshot, getThemeServerSnapshot);
  return <fieldset className="theme-toggle">
    <legend className="sr-only">Colour theme</legend>
    {THEMES.map(option => <label className="theme-option" key={option} title={LABELS[option] + ' theme'}>
      <input type="radio" name={name} value={option} checked={theme === option} onChange={() => chooseTheme(option)} />
      <span className="theme-option-content">
        <span className="sr-only">{LABELS[option]}</span>
        <svg viewBox="0 0 18 18" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.4"
          strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICONS[option]}</svg>
      </span>
    </label>)}
  </fieldset>;
}
