import { Settings } from '../types/Settings';

// Default settings values
const DEFAULT_SETTINGS: Settings = {
  music_volume: 0.7,
  sfx_volume: 0.8,
  control_scheme: 'wasd'
};

// localStorage key for settings
const SETTINGS_STORAGE_KEY = 'pixel-game-settings';

/**
 * Checks if localStorage is available in the current environment
 */
function isLocalStorageAvailable(): boolean {
  try {
    const testKey = '__localStorage_test__';
    localStorage.setItem(testKey, 'test');
    localStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}

/**
 * Loads settings from localStorage, falling back to defaults if localStorage is unavailable or parsing fails
 */
export function loadSettings(): Settings {
  if (!isLocalStorageAvailable()) {
    console.warn('localStorage not available; high scores will not persist.');
    return { ...DEFAULT_SETTINGS };
  }

  try {
    const storedSettings = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (storedSettings) {
      const parsedSettings = JSON.parse(storedSettings) as Settings;
      // Merge with defaults to ensure all required fields are present
      // in case the stored settings are missing some fields
      return {
        music_volume: parsedSettings.music_volume ?? DEFAULT_SETTINGS.music_volume,
        sfx_volume: parsedSettings.sfx_volume ?? DEFAULT_SETTINGS.sfx_volume,
        control_scheme: parsedSettings.control_scheme ?? DEFAULT_SETTINGS.control_scheme
      };
    }
  } catch (error) {
    console.warn('Failed to parse settings from localStorage, using defaults:', error);
  }

  return { ...DEFAULT_SETTINGS };
}

/**
 * Saves settings to localStorage
 */
export function saveSettings(settings: Settings): void {
  if (!isLocalStorageAvailable()) {
    console.warn('localStorage not available; high scores will not persist.');
    return;
  }

  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch (error) {
    console.warn('Failed to save settings to localStorage:', error);
  }
}