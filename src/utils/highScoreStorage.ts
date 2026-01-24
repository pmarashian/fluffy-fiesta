import { HighScore } from '../types/HighScore';

// Default empty high scores array
const DEFAULT_HIGH_SCORES: HighScore[] = [];

// Key for localStorage
const HIGH_SCORES_KEY = 'pixel-game-high-scores';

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
 * Validate that an object matches the HighScore interface
 */
function isValidHighScore(obj: any): obj is HighScore {
  return (
    typeof obj === 'object' &&
    obj !== null &&
    typeof obj.score === 'number' &&
    typeof obj.timestamp === 'string' &&
    typeof obj.level === 'number'
  );
}

/**
 * Save a high score to localStorage
 */
export function saveHighScore(score: number, level: number): void {
  if (!isLocalStorageAvailable()) {
    console.warn('localStorage not available; high scores will not persist.');
    return;
  }

  try {
    // Create new high score with current timestamp
    const newHighScore: HighScore = {
      score,
      level,
      timestamp: new Date().toISOString()
    };

    // Get existing high scores
    const existingScores = getHighScores();

    // Add new score to the array
    const allScores = [...existingScores, newHighScore];

    // Sort by score descending and keep only top 10
    const topScores = allScores
      .sort((a, b) => b.score - a.score)
      .slice(0, 10);

    // Save to localStorage
    localStorage.setItem(HIGH_SCORES_KEY, JSON.stringify(topScores));
  } catch (error) {
    console.warn('Failed to save high score to localStorage:', error);
  }
}

/**
 * Get high scores from localStorage, returning top 10 sorted by score descending
 */
export function getHighScores(): HighScore[] {
  if (!isLocalStorageAvailable()) {
    console.warn('localStorage not available; high scores will not persist.');
    return [...DEFAULT_HIGH_SCORES];
  }

  try {
    const stored = localStorage.getItem(HIGH_SCORES_KEY);
    if (!stored) {
      return [...DEFAULT_HIGH_SCORES];
    }

    const parsed = JSON.parse(stored);

    // Validate that we have an array of valid HighScore objects
    if (Array.isArray(parsed)) {
      const validScores = parsed.filter(isValidHighScore);
      // Sort by score descending and return top 10
      return validScores
        .sort((a, b) => b.score - a.score)
        .slice(0, 10);
    }

    // If parsing succeeded but structure is invalid, return defaults
    return [...DEFAULT_HIGH_SCORES];
  } catch (error) {
    console.warn('Failed to parse high scores from localStorage:', error);
    return [...DEFAULT_HIGH_SCORES];
  }
}