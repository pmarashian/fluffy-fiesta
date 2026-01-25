import { Settings } from '../types/Settings';

/**
 * Default settings values used when no saved settings exist
 */
const DEFAULT_SETTINGS: Settings = {
  music_volume: 0.7,
  sfx_volume: 0.8,
  control_scheme: 'wasd'
};

/**
 * localStorage key for storing settings
 */
const SETTINGS_KEY = 'pixel-game-settings';

/**
 * Checks if localStorage is available
 */
function isLocalStorageAvailable(): boolean {
  try {
    const test = '__localStorage_test__';
    localStorage.setItem(test, 'test');
    localStorage.removeItem(test);
    return true;
  } catch {
    return false;
  }
}

/**
 * Loads settings from localStorage with error handling
 * Returns default settings if localStorage is unavailable or parsing fails
 */
export function loadSettings(): Settings {
  // Check if localStorage is available
  if (!isLocalStorageAvailable()) {
    console.warn('localStorage not available; settings will not persist.');
    return { ...DEFAULT_SETTINGS };
  }

  try {
    const stored = localStorage.getItem(SETTINGS_KEY);
    if (!stored) {
      // No saved settings, return defaults
      return { ...DEFAULT_SETTINGS };
    }

    // Parse stored settings
    const parsed = JSON.parse(stored);

    // Validate and merge with defaults to ensure all required fields exist
    return {
      music_volume: typeof parsed.music_volume === 'number' ? parsed.music_volume : DEFAULT_SETTINGS.music_volume,
      sfx_volume: typeof parsed.sfx_volume === 'number' ? parsed.sfx_volume : DEFAULT_SETTINGS.sfx_volume,
      control_scheme: (parsed.control_scheme === 'wasd' || parsed.control_scheme === 'arrows') ? parsed.control_scheme : DEFAULT_SETTINGS.control_scheme
    };
  } catch (error) {
    // JSON parsing failed, log error and return defaults
    console.warn('Failed to parse saved settings, using defaults:', error);
    return { ...DEFAULT_SETTINGS };
  }
}

/**
 * Saves settings to localStorage with error handling
 */
export function saveSettings(settings: Settings): void {
  // Check if localStorage is available
  if (!isLocalStorageAvailable()) {
    console.warn('localStorage not available; settings will not persist.');
    return;
  }

  try {
    // Validate settings before saving
    if (typeof settings.music_volume !== 'number' ||
        typeof settings.sfx_volume !== 'number' ||
        (settings.control_scheme !== 'wasd' && settings.control_scheme !== 'arrows')) {
      console.warn('Invalid settings provided, not saving:', settings);
      return;
    }

    // Save to localStorage
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (error) {
    // Saving failed, log error
    console.warn('Failed to save settings:', error);
  }
}