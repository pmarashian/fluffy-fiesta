import { Settings } from '../types/Settings';

const SETTINGS_KEY = 'pixelGameSettings';

// Default settings values
const DEFAULT_SETTINGS: Settings = {
  music_volume: 0.7,
  sfx_volume: 0.8,
  control_scheme: 'wasd'
};

/**
 * Loads settings from localStorage with fallback to defaults
 * @returns Settings object with loaded values or defaults
 */
export function loadSettings(): Settings {
  // Check if localStorage is available
  if (typeof Storage === 'undefined') {
    console.warn('localStorage not available; settings will not persist.');
    return { ...DEFAULT_SETTINGS };
  }

  try {
    const storedSettings = localStorage.getItem(SETTINGS_KEY);

    if (storedSettings) {
      const parsedSettings = JSON.parse(storedSettings);

      // Validate that parsed settings have the correct structure
      if (
        typeof parsedSettings === 'object' &&
        parsedSettings !== null &&
        typeof parsedSettings.music_volume === 'number' &&
        typeof parsedSettings.sfx_volume === 'number' &&
        (parsedSettings.control_scheme === 'wasd' || parsedSettings.control_scheme === 'arrows')
      ) {
        return parsedSettings as Settings;
      } else {
        console.warn('Invalid settings format in localStorage, using defaults');
        return { ...DEFAULT_SETTINGS };
      }
    }
  } catch (error) {
    console.warn('Error parsing settings from localStorage, using defaults:', error);
  }

  return { ...DEFAULT_SETTINGS };
}

/**
 * Saves settings to localStorage
 * @param settings The settings object to save
 */
export function saveSettings(settings: Settings): void {
  // Check if localStorage is available
  if (typeof Storage === 'undefined') {
    console.warn('localStorage not available; settings will not persist.');
    return;
  }

  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (error) {
    console.warn('Error saving settings to localStorage:', error);
  }
}