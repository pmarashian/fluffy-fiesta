import { HighScore } from '../types/HighScore';

// localStorage key for high scores
const HIGH_SCORES_STORAGE_KEY = 'pixel-game-high-scores';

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
 * Saves a high score to localStorage
 */
export function saveHighScore(score: number, level: number): void {
  if (!isLocalStorageAvailable()) {
    console.warn('localStorage not available; high scores will not persist.');
    return;
  }

  try {
    // Get existing high scores
    const existingScores = getHighScores();

    // Create new high score entry with current timestamp
    const newHighScore: HighScore = {
      score,
      level,
      timestamp: new Date().toISOString()
    };

    // Add new score to the list
    existingScores.push(newHighScore);

    // Sort by score descending and keep only top 10
    existingScores.sort((a, b) => b.score - a.score);
    const topScores = existingScores.slice(0, 10);

    // Save back to localStorage
    localStorage.setItem(HIGH_SCORES_STORAGE_KEY, JSON.stringify(topScores));
  } catch (error) {
    console.warn('Failed to save high score to localStorage:', error);
  }
}

/**
 * Retrieves the top 10 high scores from localStorage, sorted by score descending
 */
export function getHighScores(): HighScore[] {
  if (!isLocalStorageAvailable()) {
    console.warn('localStorage not available; high scores will not persist.');
    return [];
  }

  try {
    const storedScores = localStorage.getItem(HIGH_SCORES_STORAGE_KEY);
    if (storedScores) {
      const parsedScores = JSON.parse(storedScores) as HighScore[];
      // Ensure we have valid HighScore objects and sort by score descending
      return parsedScores
        .filter(score => score && typeof score.score === 'number' && typeof score.level === 'number' && score.timestamp)
        .sort((a, b) => b.score - a.score)
        .slice(0, 10);
    }
  } catch (error) {
    console.warn('Failed to parse high scores from localStorage, returning empty array:', error);
  }

  return [];
}