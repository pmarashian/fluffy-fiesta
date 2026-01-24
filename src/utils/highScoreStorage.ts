import { HighScore } from '../types/HighScore';

const HIGH_SCORES_KEY = 'pixelGameHighScores';
const MAX_HIGH_SCORES = 10;

/**
 * Saves a high score to localStorage
 * @param score The score to save
 * @param level The level achieved
 */
export function saveHighScore(score: number, level: number): void {
  // Check if localStorage is available
  if (typeof Storage === 'undefined') {
    console.warn('localStorage not available; high scores will not persist.');
    return;
  }

  try {
    // Create new high score entry
    const newHighScore: HighScore = {
      score,
      level,
      timestamp: new Date().toISOString() // ISO 8601 format
    };

    // Get existing high scores
    const existingScores = loadHighScores();

    // Add new score and sort by score descending (highest first)
    const allScores = [...existingScores, newHighScore];
    allScores.sort((a, b) => b.score - a.score);

    // Keep only top 10 scores
    const topScores = allScores.slice(0, MAX_HIGH_SCORES);

    // Save to localStorage
    localStorage.setItem(HIGH_SCORES_KEY, JSON.stringify(topScores));
  } catch (error) {
    console.warn('Error saving high score to localStorage:', error);
  }
}

/**
 * Loads high scores from localStorage
 * @returns Array of top 10 high scores sorted by score descending
 */
export function getHighScores(): HighScore[] {
  return loadHighScores();
}

/**
 * Internal function to load and validate high scores from localStorage
 * @returns Array of validated high scores, empty array if none or invalid
 */
function loadHighScores(): HighScore[] {
  // Check if localStorage is available
  if (typeof Storage === 'undefined') {
    console.warn('localStorage not available; high scores will not persist.');
    return [];
  }

  try {
    const storedScores = localStorage.getItem(HIGH_SCORES_KEY);

    if (storedScores) {
      const parsedScores = JSON.parse(storedScores);

      // Validate that parsed scores are an array and each item has correct structure
      if (
        Array.isArray(parsedScores) &&
        parsedScores.every(score =>
          typeof score === 'object' &&
          score !== null &&
          typeof score.score === 'number' &&
          typeof score.level === 'number' &&
          typeof score.timestamp === 'string'
        )
      ) {
        return parsedScores as HighScore[];
      } else {
        console.warn('Invalid high scores format in localStorage, returning empty array');
        return [];
      }
    }
  } catch (error) {
    console.warn('Error parsing high scores from localStorage, returning empty array:', error);
  }

  return [];
}