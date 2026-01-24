import { Settings } from '../types/Settings';

// Default settings values
const DEFAULT_SETTINGS: Settings = {
  music_volume: 0.7,
  sfx_volume: 0.8,
  control_scheme: 'wasd'
};

// Key for localStorage
const SETTINGS_KEY = 'pixel-game-settings';

/**
 * Check if localStorage is available
 */
function isLocalStorageAvailable(): boolean {
  try {
    const test = '__localStorage_test__';
    localStorage.setItem(test, test);
    localStorage.removeItem(test);
    return true;
  } catch {
    return false;
  }
}

/**
 * Load settings from localStorage with fallback to defaults
 */
export function loadSettings(): Settings {
  if (!isLocalStorageAvailable()) {
    console.warn('localStorage not available; settings will not persist.');
    return { ...DEFAULT_SETTINGS };
  }

  try {
    const stored = localStorage.getItem(SETTINGS_KEY);
    if (!stored) {
      return { ...DEFAULT_SETTINGS };
    }

    const parsed = JSON.parse(stored);

    // Validate the parsed data has the expected structure
    if (typeof parsed === 'object' && parsed !== null) {
      return {
        music_volume: typeof parsed.music_volume === 'number' ? parsed.music_volume : DEFAULT_SETTINGS.music_volume,
        sfx_volume: typeof parsed.sfx_volume === 'number' ? parsed.sfx_volume : DEFAULT_SETTINGS.sfx_volume,
        control_scheme: (parsed.control_scheme === 'wasd' || parsed.control_scheme === 'arrows') ? parsed.control_scheme : DEFAULT_SETTINGS.control_scheme
      };
    }

    // If parsing succeeded but structure is invalid, return defaults
    return { ...DEFAULT_SETTINGS };
  } catch (error) {
    console.warn('Failed to parse settings from localStorage:', error);
    return { ...DEFAULT_SETTINGS };
  }
}

/**
 * Save settings to localStorage
 */
export function saveSettings(settings: Settings): void {
  if (!isLocalStorageAvailable()) {
    console.warn('localStorage not available; settings will not persist.');
    return;
  }

  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (error) {
    console.warn('Failed to save settings to localStorage:', error);
  }
}