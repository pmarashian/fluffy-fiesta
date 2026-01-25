import { HighScore } from '../types/HighScore';

/**
 * Default empty high scores array
 */
const DEFAULT_HIGH_SCORES: HighScore[] = [];

/**
 * localStorage key for storing high scores
 */
const HIGH_SCORES_KEY = 'pixel-game-high-scores';

/**
 * Maximum number of high scores to store
 */
const MAX_HIGH_SCORES = 10;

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
 * Saves a high score to localStorage with timestamp
 * @param score The score achieved
 * @param level The level where the score was achieved
 */
export function saveHighScore(score: number, level: number): void {
  // Check if localStorage is available
  if (!isLocalStorageAvailable()) {
    console.warn('localStorage not available; high scores will not persist.');
    return;
  }

  try {
    // Validate input
    if (typeof score !== 'number' || typeof level !== 'number' || score < 0 || level < 1) {
      console.warn('Invalid score or level provided, not saving:', { score, level });
      return;
    }

    // Load existing high scores
    const existingScores = loadHighScores();

    // Create new high score entry
    const newScore: HighScore = {
      score,
      level,
      timestamp: new Date().toISOString()
    };

    // Add new score and sort by score descending
    const allScores = [...existingScores, newScore].sort((a, b) => b.score - a.score);

    // Keep only top MAX_HIGH_SCORES
    const topScores = allScores.slice(0, MAX_HIGH_SCORES);

    // Save to localStorage
    localStorage.setItem(HIGH_SCORES_KEY, JSON.stringify(topScores));
  } catch (error) {
    // Saving failed, log error
    console.warn('Failed to save high score:', error);
  }
}

/**
 * Gets the top high scores from localStorage, sorted by score descending
 * @returns Array of top 10 high scores (or fewer if less are saved)
 */
export function getHighScores(): HighScore[] {
  return loadHighScores();
}

/**
 * Loads high scores from localStorage with error handling
 * Returns empty array if localStorage is unavailable or parsing fails
 */
function loadHighScores(): HighScore[] {
  // Check if localStorage is available
  if (!isLocalStorageAvailable()) {
    console.warn('localStorage not available; high scores will not persist.');
    return [...DEFAULT_HIGH_SCORES];
  }

  try {
    const stored = localStorage.getItem(HIGH_SCORES_KEY);
    if (!stored) {
      // No saved high scores, return empty array
      return [...DEFAULT_HIGH_SCORES];
    }

    // Parse stored high scores
    const parsed = JSON.parse(stored);

    // Validate that it's an array
    if (!Array.isArray(parsed)) {
      console.warn('Stored high scores is not an array, using empty array');
      return [...DEFAULT_HIGH_SCORES];
    }

    // Validate each high score entry
    const validScores: HighScore[] = parsed.filter((item: any) => {
      return (
        item &&
        typeof item === 'object' &&
        typeof item.score === 'number' &&
        typeof item.level === 'number' &&
        typeof item.timestamp === 'string' &&
        item.score >= 0 &&
        item.level >= 1 &&
        !isNaN(new Date(item.timestamp).getTime()) // Valid ISO timestamp
      );
    });

    // Sort by score descending (in case stored data wasn't sorted)
    return validScores.sort((a, b) => b.score - a.score);
  } catch (error) {
    // JSON parsing failed, log error and return empty array
    console.warn('Failed to parse saved high scores, using empty array:', error);
    return [...DEFAULT_HIGH_SCORES];
  }
}