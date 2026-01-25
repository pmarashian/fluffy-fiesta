import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { loadSettings, saveSettings } from '../settingsStorage';

// Mock console.warn to avoid test output pollution
const originalConsoleWarn = console.warn;
let localStorageMock: any;

beforeEach(() => {
  console.warn = vi.fn();

  // Mock localStorage
  localStorageMock = {
    getItem: vi.fn(),
    setItem: vi.fn(),
    removeItem: vi.fn(),
    clear: vi.fn(),
  };

  // Stub the global localStorage
  vi.stubGlobal('localStorage', localStorageMock);
});

afterEach(() => {
  console.warn = originalConsoleWarn;
  vi.unstubAllGlobals();
});

describe('settingsStorage', () => {
  beforeEach(() => {
    // Reset all mocks before each test
    vi.clearAllMocks();
    // Reset localStorage mock
    localStorageMock.getItem.mockClear();
    localStorageMock.setItem.mockClear();
  });

  describe('loadSettings', () => {
    it('returns default settings when localStorage is available but no saved settings exist', () => {
      localStorageMock.getItem.mockReturnValue(null);

      const settings = loadSettings();

      expect(settings).toEqual({
        music_volume: 0.7,
        sfx_volume: 0.8,
        control_scheme: 'wasd'
      });
      expect(localStorageMock.getItem).toHaveBeenCalledWith('pixel-game-settings');
    });

    it('loads and returns saved settings when available', () => {
      const savedSettings = {
        music_volume: 0.5,
        sfx_volume: 0.9,
        control_scheme: 'arrows'
      };
      localStorageMock.getItem.mockReturnValue(JSON.stringify(savedSettings));

      const settings = loadSettings();

      expect(settings).toEqual(savedSettings);
      expect(localStorageMock.getItem).toHaveBeenCalledWith('pixel-game-settings');
    });

    it('handles localStorage unavailability gracefully', () => {
      // Mock localStorage to throw an error (unavailable)
      localStorageMock.getItem.mockImplementation(() => {
        throw new Error('localStorage not available');
      });
      localStorageMock.setItem.mockImplementation(() => {
        throw new Error('localStorage not available');
      });

      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

      const settings = loadSettings();

      expect(settings).toEqual({
        music_volume: 0.7,
        sfx_volume: 0.8,
        control_scheme: 'wasd'
      });
      expect(consoleSpy).toHaveBeenCalledWith('localStorage not available; settings will not persist.');

      consoleSpy.mockRestore();
    });

    it('handles JSON parsing errors gracefully', () => {
      localStorageMock.getItem.mockReturnValue('invalid json');

      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

      const settings = loadSettings();

      expect(settings).toEqual({
        music_volume: 0.7,
        sfx_volume: 0.8,
        control_scheme: 'wasd'
      });
      expect(consoleSpy).toHaveBeenCalledWith('Failed to parse saved settings, using defaults:', expect.any(Error));

      consoleSpy.mockRestore();
    });

    it('validates and merges partial saved settings with defaults', () => {
      const partialSettings = {
        music_volume: 0.3,
        // missing sfx_volume and control_scheme
      };
      localStorageMock.getItem.mockReturnValue(JSON.stringify(partialSettings));

      const settings = loadSettings();

      expect(settings).toEqual({
        music_volume: 0.3, // from saved
        sfx_volume: 0.8, // default
        control_scheme: 'wasd' // default
      });
    });

    it('validates and fixes invalid saved settings', () => {
      const invalidSettings = {
        music_volume: 'invalid',
        sfx_volume: null,
        control_scheme: 'invalid'
      };
      localStorageMock.getItem.mockReturnValue(JSON.stringify(invalidSettings));

      const settings = loadSettings();

      expect(settings).toEqual({
        music_volume: 0.7, // default (invalid number)
        sfx_volume: 0.8, // default (null)
        control_scheme: 'wasd' // default (invalid enum)
      });
    });
  });

  describe('saveSettings', () => {
    it('saves valid settings to localStorage', () => {
      const settings = {
        music_volume: 0.5,
        sfx_volume: 0.9,
        control_scheme: 'arrows' as const
      };

      saveSettings(settings);

      expect(localStorageMock.setItem).toHaveBeenCalledWith(
        'pixel-game-settings',
        JSON.stringify(settings)
      );
    });

    it('handles localStorage unavailability gracefully', () => {
      localStorageMock.setItem.mockImplementation(() => {
        throw new Error('localStorage not available');
      });

      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

      const settings = {
        music_volume: 0.5,
        sfx_volume: 0.9,
        control_scheme: 'arrows' as const
      };

      saveSettings(settings);

      expect(consoleSpy).toHaveBeenCalledWith('localStorage not available; settings will not persist.');

      consoleSpy.mockRestore();
    });

    it('rejects invalid settings and does not save', () => {
      const invalidSettings = {
        music_volume: 'invalid',
        sfx_volume: 0.9,
        control_scheme: 'arrows'
      };

      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

      saveSettings(invalidSettings as any);

      // Only the availability check should call setItem, not the actual save
      expect(localStorageMock.setItem).toHaveBeenCalledTimes(1); // availability check
      expect(localStorageMock.setItem).toHaveBeenCalledWith('__localStorage_test__', 'test');
      expect(consoleSpy).toHaveBeenCalledWith('Invalid settings provided, not saving:', invalidSettings);

      consoleSpy.mockRestore();
    });

    it('rejects settings with invalid control_scheme', () => {
      const invalidSettings = {
        music_volume: 0.5,
        sfx_volume: 0.9,
        control_scheme: 'invalid'
      };

      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

      saveSettings(invalidSettings as any);

      // Only the availability check should call setItem, not the actual save
      expect(localStorageMock.setItem).toHaveBeenCalledTimes(1); // availability check
      expect(localStorageMock.setItem).toHaveBeenCalledWith('__localStorage_test__', 'test');
      expect(consoleSpy).toHaveBeenCalledWith('Invalid settings provided, not saving:', invalidSettings);

      consoleSpy.mockRestore();
    });
  });
});