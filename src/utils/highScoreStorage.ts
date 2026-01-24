import { HighScore } from '../types/HighScore';

const HIGH_SCORES_KEY = 'pixel-maze-high-scores';

/**
 * Saves a high score to localStorage
 * @param score The score to save
 * @param level The level achieved
 */
export function saveHighScore(score: number, level: number): void {
  try {
    // Check if localStorage is available
    if (typeof Storage === 'undefined') {
      console.warn('localStorage not available; high scores will not persist.');
      return;
    }

    // Create the high score object with current timestamp
    const highScore: HighScore = {
      score,
      level,
      timestamp: new Date().toISOString()
    };

    // Load existing high scores
    const existingScores = getHighScores();

    // Add the new score to the list
    existingScores.push(highScore);

    // Sort by score descending and keep only top 10
    const topScores = existingScores
      .sort((a, b) => b.score - a.score)
      .slice(0, 10);

    // Save only the top 10 scores
    localStorage.setItem(HIGH_SCORES_KEY, JSON.stringify(topScores));
  } catch (error) {
    console.warn('Failed to save high score to localStorage:', error);
  }
}

/**
 * Checks if a score qualifies as a new high score
 * @param score The score to check
 * @returns true if the score would make it into the top 10 high scores
 */
export function isNewHighScore(score: number): boolean {
  const highScores = getHighScores();

  // If no high scores exist, any score qualifies
  if (highScores.length === 0) {
    return true;
  }

  // If we have fewer than 10 high scores, check if this score is higher than the lowest
  // (since we want to keep the best scores)
  if (highScores.length < 10) {
    const lowestHighScore = highScores[highScores.length - 1];
    return score >= lowestHighScore.score;
  }

  // If we have exactly 10 high scores, check if this score beats the lowest one
  const lowestHighScore = highScores[9]; // 0-indexed, so index 9 is the 10th item
  return score > lowestHighScore.score;
}

/**
 * Retrieves the top 10 high scores from localStorage, sorted by score descending
 * @returns Array of HighScore objects (maximum 10, sorted by score descending)
 */
export function getHighScores(): HighScore[] {
  try {
    // Check if localStorage is available
    if (typeof Storage === 'undefined') {
      console.warn('localStorage not available; returning empty high scores.');
      return [];
    }

    const stored = localStorage.getItem(HIGH_SCORES_KEY);
    if (!stored) {
      return [];
    }

    const parsed = JSON.parse(stored);

    // Validate the parsed data structure
    if (!Array.isArray(parsed)) {
      console.warn('Invalid high scores data structure, returning empty array');
      return [];
    }

    // Filter and validate each high score object
    const validScores: HighScore[] = parsed
      .filter((item): item is HighScore => {
        return (
          typeof item === 'object' &&
          item !== null &&
          typeof item.score === 'number' &&
          typeof item.level === 'number' &&
          typeof item.timestamp === 'string'
        );
      })
      .sort((a, b) => b.score - a.score) // Sort by score descending
      .slice(0, 10); // Take top 10

    return validScores;
  } catch (error) {
    console.warn('Failed to load high scores from localStorage, returning empty array:', error);
    return [];
  }
}