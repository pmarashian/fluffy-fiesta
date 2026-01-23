/**
 * Persistence service for localStorage operations with validation and migration
 */

import {
  HighScore,
  HighScoreEntry,
  Settings,
  createDefaultHighScore,
  createDefaultSettings,
  createHighScoreEntry
} from '../types/game';

// Storage keys
const STORAGE_KEYS = {
  HIGH_SCORES: 'pixelmaze_highscores_v2', // v2 to distinguish from old format
  SETTINGS: 'pixelmaze_settings_v1'
} as const;

// Migration functions for backward compatibility
function migrateOldHighScores(oldData: any): HighScore {
  const defaultHighScore = createDefaultHighScore();

  // Handle old format (array of numbers)
  if (Array.isArray(oldData) && oldData.length > 0 && typeof oldData[0] === 'number') {
    // Convert old number array to new HighScoreEntry format
    const entries: HighScoreEntry[] = oldData.map((score: number, index: number) =>
      createHighScoreEntry(
        `Player ${index + 1}`,
        score,
        0, // No time data in old format
        'default-maze',
        'easy'
      )
    );

    return {
      ...defaultHighScore,
      entries: entries.slice(0, defaultHighScore.maxEntries)
    };
  }

  // If it's already the new format or invalid, return defaults
  return defaultHighScore;
}

/**
 * Safely parse JSON from localStorage with error handling
 */
function safeJsonParse<T>(data: string | null, fallback: T): T {
  if (!data) return fallback;

  try {
    const parsed = JSON.parse(data);
    return parsed;
  } catch (error) {
    console.warn('Failed to parse localStorage data:', error);
    return fallback;
  }
}

/**
 * Validate HighScore data structure
 */
function validateHighScore(data: any): data is HighScore {
  if (!data || typeof data !== 'object') return false;
  if (!Array.isArray(data.entries)) return false;
  if (typeof data.maxEntries !== 'number') return false;

  // Validate each entry
  for (const entry of (data.entries as any[])) {
    if (!entry || typeof entry !== 'object') return false;
    if (typeof (entry as any).playerName !== 'string') return false;
    if (typeof (entry as any).score !== 'number') return false;
    if (typeof (entry as any).timeMs !== 'number') return false;
    if (typeof (entry as any).mazeId !== 'string') return false;
    if (!['easy', 'medium', 'hard'].includes((entry as any).difficulty)) return false;
    if (!((entry as any).dateAchieved instanceof Date) && typeof (entry as any).dateAchieved !== 'string') return false;
  }

  return true;
}

/**
 * Validate Settings data structure
 */
function validateSettings(data: any): data is Settings {
  if (!data || typeof data !== 'object') return false;

  // Validate audio settings
  if (!data.audio || typeof data.audio !== 'object') return false;
  if (typeof data.audio.masterVolume !== 'number') return false;
  if (typeof data.audio.musicVolume !== 'number') return false;
  if (typeof data.audio.sfxVolume !== 'number') return false;
  if (typeof data.audio.musicEnabled !== 'boolean') return false;
  if (typeof data.audio.sfxEnabled !== 'boolean') return false;

  // Validate graphics settings
  if (!data.graphics || typeof data.graphics !== 'object') return false;
  if (typeof data.graphics.fullscreen !== 'boolean') return false;
  if (typeof data.graphics.showMinimap !== 'boolean') return false;
  if (typeof data.graphics.particleEffects !== 'boolean') return false;
  if (typeof data.graphics.screenShake !== 'boolean') return false;

  // Validate controls settings
  if (!data.controls || typeof data.controls !== 'object') return false;
  if (!data.controls.keyBindings || typeof data.controls.keyBindings !== 'object') return false;
  if (typeof data.controls.mouseSensitivity !== 'number') return false;
  if (typeof data.controls.invertYAxis !== 'boolean') return false;

  // Validate gameplay settings
  if (!data.gameplay || typeof data.gameplay !== 'object') return false;
  if (typeof data.gameplay.autoSave !== 'boolean') return false;
  if (typeof data.gameplay.showTimer !== 'boolean') return false;
  if (typeof data.gameplay.showHints !== 'boolean') return false;
  if (!['easy', 'medium', 'hard'].includes(data.gameplay.difficulty)) return false;

  return true;
}

/**
 * Persistence service class
 */
export class PersistenceService {
  /**
   * Load high scores from localStorage with validation and migration
   */
  static loadHighScores(): HighScore {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.HIGH_SCORES);

      if (!stored) {
        // Try to migrate from old format
        const oldStored = localStorage.getItem('pixelmaze_highscores'); // Old key
        if (oldStored) {
          const migrated = migrateOldHighScores(safeJsonParse(oldStored, []));
          // Save migrated data and clean up old key
          this.saveHighScores(migrated);
          localStorage.removeItem('pixelmaze_highscores');
          return migrated;
        }
        return createDefaultHighScore();
      }

      const parsed = safeJsonParse(stored, null);
      if (validateHighScore(parsed)) {
        // Ensure dates are Date objects
        (parsed as HighScore).entries.forEach((entry: HighScoreEntry) => {
          if (typeof entry.dateAchieved === 'string') {
            entry.dateAchieved = new Date(entry.dateAchieved);
          }
        });
        return parsed as HighScore;
      } else {
        console.warn('Invalid high scores data, using defaults');
        return createDefaultHighScore();
      }
    } catch (error) {
      console.warn('Error loading high scores:', error);
      return createDefaultHighScore();
    }
  }

  /**
   * Save high scores to localStorage
   */
  static saveHighScores(highScore: HighScore): void {
    try {
      // Sort entries by score descending and limit to maxEntries
      const sortedEntries = [...highScore.entries]
        .sort((a, b) => b.score - a.score)
        .slice(0, highScore.maxEntries);

      const dataToSave = {
        ...highScore,
        entries: sortedEntries
      };

      localStorage.setItem(STORAGE_KEYS.HIGH_SCORES, JSON.stringify(dataToSave));
    } catch (error) {
      console.warn('Error saving high scores:', error);
      // Don't throw - persistence failures shouldn't crash the game
    }
  }

  /**
   * Add a new high score entry
   */
  static addHighScoreEntry(
    playerName: string,
    score: number,
    timeMs: number,
    mazeId: string,
    difficulty: 'easy' | 'medium' | 'hard' = 'easy'
  ): void {
    const highScore = this.loadHighScores();
    const newEntry = createHighScoreEntry(playerName, score, timeMs, mazeId, difficulty);
    highScore.entries.push(newEntry);
    this.saveHighScores(highScore);
  }

  /**
   * Check if a score qualifies as a high score
   */
  static isHighScore(score: number): boolean {
    const highScore = this.loadHighScores();
    if (highScore.entries.length < highScore.maxEntries) {
      return true;
    }
    const lowestHighScore = Math.min(...highScore.entries.map(entry => entry.score));
    return score > lowestHighScore;
  }

  /**
   * Load settings from localStorage with validation
   */
  static loadSettings(): Settings {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (!stored) {
        return createDefaultSettings();
      }

      const parsed = safeJsonParse(stored, null);
      if (validateSettings(parsed)) {
        return parsed;
      } else {
        console.warn('Invalid settings data, using defaults');
        return createDefaultSettings();
      }
    } catch (error) {
      console.warn('Error loading settings:', error);
      return createDefaultSettings();
    }
  }

  /**
   * Save settings to localStorage
   */
  static saveSettings(settings: Settings): void {
    try {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    } catch (error) {
      console.warn('Error saving settings:', error);
      // Don't throw - persistence failures shouldn't crash the game
    }
  }

  /**
   * Clear all persisted data (useful for debugging or reset functionality)
   */
  static clearAllData(): void {
    try {
      localStorage.removeItem(STORAGE_KEYS.HIGH_SCORES);
      localStorage.removeItem(STORAGE_KEYS.SETTINGS);
      // Also clear old format keys
      localStorage.removeItem('pixelmaze_highscores');
    } catch (error) {
      console.warn('Error clearing data:', error);
    }
  }
}