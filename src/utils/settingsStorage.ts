import { Settings } from '../types/Settings';

const SETTINGS_KEY = 'pixel-maze-settings';

// Default settings as specified in requirements
const DEFAULT_SETTINGS: Settings = {
  music_volume: 0.7,
  sfx_volume: 0.8,
  control_scheme: 'wasd'
};

/**
 * Loads settings from localStorage, returning defaults if not available or invalid
 * @returns Settings object with loaded or default values
 */
export function loadSettings(): Settings {
  try {
    // Check if localStorage is available
    if (typeof Storage === 'undefined') {
      console.warn('localStorage not available; settings will not persist.');
      return { ...DEFAULT_SETTINGS };
    }

    const stored = localStorage.getItem(SETTINGS_KEY);
    if (!stored) {
      return { ...DEFAULT_SETTINGS };
    }

    const parsed = JSON.parse(stored);

    // Validate the parsed data structure
    if (typeof parsed !== 'object' || parsed === null) {
      console.warn('Invalid settings data structure, using defaults');
      return { ...DEFAULT_SETTINGS };
    }

    // Merge with defaults to ensure all required fields exist
    return {
      music_volume: typeof parsed.music_volume === 'number' ? parsed.music_volume : DEFAULT_SETTINGS.music_volume,
      sfx_volume: typeof parsed.sfx_volume === 'number' ? parsed.sfx_volume : DEFAULT_SETTINGS.sfx_volume,
      control_scheme: (parsed.control_scheme === 'wasd' || parsed.control_scheme === 'arrows') ? parsed.control_scheme : DEFAULT_SETTINGS.control_scheme
    };

  } catch (error) {
    console.warn('Failed to load settings from localStorage, using defaults:', error);
    return { ...DEFAULT_SETTINGS };
  }
}

/**
 * Saves settings to localStorage
 * @param settings Settings object to save
 */
export function saveSettings(settings: Settings): void {
  try {
    // Check if localStorage is available
    if (typeof Storage === 'undefined') {
      console.warn('localStorage not available; settings will not persist.');
      return;
    }

    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (error) {
    console.warn('Failed to save settings to localStorage:', error);
  }
}