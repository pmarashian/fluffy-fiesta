import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { saveHighScore, getHighScores } from '../highScoreStorage';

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

describe('highScoreStorage', () => {
  beforeEach(() => {
    // Reset all mocks before each test
    vi.clearAllMocks();
    // Reset localStorage mock
    localStorageMock.getItem.mockClear();
    localStorageMock.setItem.mockClear();
  });

  describe('getHighScores', () => {
    it('returns empty array when localStorage is available but no saved high scores exist', () => {
      localStorageMock.getItem.mockReturnValue(null);

      const highScores = getHighScores();

      expect(highScores).toEqual([]);
      expect(localStorageMock.getItem).toHaveBeenCalledWith('pixel-game-high-scores');
    });

    it('loads and returns saved high scores when available', () => {
      const savedHighScores = [
        {
          score: 1000,
          level: 3,
          timestamp: '2024-01-01T12:00:00.000Z'
        },
        {
          score: 800,
          level: 2,
          timestamp: '2024-01-01T11:00:00.000Z'
        }
      ];
      localStorageMock.getItem.mockReturnValue(JSON.stringify(savedHighScores));

      const highScores = getHighScores();

      expect(highScores).toEqual(savedHighScores);
      expect(localStorageMock.getItem).toHaveBeenCalledWith('pixel-game-high-scores');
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

      const highScores = getHighScores();

      expect(highScores).toEqual([]);
      expect(consoleSpy).toHaveBeenCalledWith('localStorage not available; high scores will not persist.');

      consoleSpy.mockRestore();
    });

    it('handles JSON parsing errors gracefully', () => {
      localStorageMock.getItem.mockReturnValue('invalid json');

      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

      const highScores = getHighScores();

      expect(highScores).toEqual([]);
      expect(consoleSpy).toHaveBeenCalledWith('Failed to parse saved high scores, using empty array:', expect.any(Error));

      consoleSpy.mockRestore();
    });

    it('filters out invalid high score entries', () => {
      const mixedData = [
        {
          score: 1000,
          level: 3,
          timestamp: '2024-01-01T12:00:00.000Z'
        },
        {
          score: 'invalid',
          level: 2,
          timestamp: '2024-01-01T11:00:00.000Z'
        },
        {
          score: 800,
          level: 'invalid',
          timestamp: '2024-01-01T10:00:00.000Z'
        },
        {
          score: 600,
          level: 1,
          timestamp: 'invalid-timestamp'
        }
      ];
      localStorageMock.getItem.mockReturnValue(JSON.stringify(mixedData));

      const highScores = getHighScores();

      expect(highScores).toEqual([
        {
          score: 1000,
          level: 3,
          timestamp: '2024-01-01T12:00:00.000Z'
        }
      ]);
    });

    it('returns sorted high scores even if stored data is unsorted', () => {
      const unsortedScores = [
        {
          score: 500,
          level: 1,
          timestamp: '2024-01-01T10:00:00.000Z'
        },
        {
          score: 1000,
          level: 3,
          timestamp: '2024-01-01T12:00:00.000Z'
        },
        {
          score: 800,
          level: 2,
          timestamp: '2024-01-01T11:00:00.000Z'
        }
      ];
      localStorageMock.getItem.mockReturnValue(JSON.stringify(unsortedScores));

      const highScores = getHighScores();

      expect(highScores).toEqual([
        {
          score: 1000,
          level: 3,
          timestamp: '2024-01-01T12:00:00.000Z'
        },
        {
          score: 800,
          level: 2,
          timestamp: '2024-01-01T11:00:00.000Z'
        },
        {
          score: 500,
          level: 1,
          timestamp: '2024-01-01T10:00:00.000Z'
        }
      ]);
    });
  });

  describe('saveHighScore', () => {
    it('saves a valid high score to localStorage', () => {
      const mockDate = '2024-01-01T12:00:00.000Z';
      vi.useFakeTimers();
      vi.setSystemTime(new Date(mockDate));

      localStorageMock.getItem.mockReturnValue(JSON.stringify([]));

      saveHighScore(1000, 3);

      expect(localStorageMock.setItem).toHaveBeenCalledWith(
        'pixel-game-high-scores',
        JSON.stringify([
          {
            score: 1000,
            level: 3,
            timestamp: mockDate
          }
        ])
      );

      vi.useRealTimers();
    });

    it('adds new score to existing scores and keeps top 10', () => {
      const mockDate = '2024-01-01T12:00:00.000Z';
      vi.useFakeTimers();
      vi.setSystemTime(new Date(mockDate));

      const existingScores = [
        { score: 900, level: 2, timestamp: '2024-01-01T11:00:00.000Z' },
        { score: 800, level: 2, timestamp: '2024-01-01T10:00:00.000Z' }
      ];
      localStorageMock.getItem.mockReturnValue(JSON.stringify(existingScores));

      saveHighScore(1000, 3);

      expect(localStorageMock.setItem).toHaveBeenCalledWith(
        'pixel-game-high-scores',
        JSON.stringify([
          {
            score: 1000,
            level: 3,
            timestamp: mockDate
          },
          {
            score: 900,
            level: 2,
            timestamp: '2024-01-01T11:00:00.000Z'
          },
          {
            score: 800,
            level: 2,
            timestamp: '2024-01-01T10:00:00.000Z'
          }
        ])
      );

      vi.useRealTimers();
    });

    it('limits to top 10 scores when more than 10 exist', () => {
      const mockDate = '2024-01-01T12:00:00.000Z';
      vi.useFakeTimers();
      vi.setSystemTime(new Date(mockDate));

      // Create 10 existing scores
      const existingScores = Array.from({ length: 10 }, (_, i) => ({
        score: (10 - i) * 100, // 1000, 900, 800, ..., 100
        level: 1,
        timestamp: `2024-01-01T${String(10 - i).padStart(2, '0')}:00:00.000Z`
      }));
      localStorageMock.getItem.mockReturnValue(JSON.stringify(existingScores));

      // Add a score that should be 11th
      saveHighScore(50, 1);

      // Calls: 1. saveHighScore availability check, 2. loadHighScores availability check, 3. actual save
      expect(localStorageMock.setItem).toHaveBeenCalledTimes(3);
      const savedData = JSON.parse(localStorageMock.setItem.mock.calls[2][1]);
      expect(savedData).toHaveLength(10);
      expect(savedData[9].score).toBe(100); // Lowest score should still be there
      expect(savedData.find((s: any) => s.score === 50)).toBeUndefined(); // New low score should be dropped

      vi.useRealTimers();
    });

    it('handles localStorage unavailability gracefully', () => {
      localStorageMock.setItem.mockImplementation(() => {
        throw new Error('localStorage not available');
      });
      localStorageMock.getItem.mockImplementation(() => {
        throw new Error('localStorage not available');
      });

      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

      saveHighScore(1000, 3);

      expect(consoleSpy).toHaveBeenCalledWith('localStorage not available; high scores will not persist.');

      consoleSpy.mockRestore();
    });

    it('rejects invalid score (negative)', () => {
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

      saveHighScore(-100, 3);

      // Only the availability check should call setItem, not the actual save
      expect(localStorageMock.setItem).toHaveBeenCalledTimes(1); // availability check
      expect(localStorageMock.setItem).toHaveBeenCalledWith('__localStorage_test__', 'test');
      expect(consoleSpy).toHaveBeenCalledWith('Invalid score or level provided, not saving:', { score: -100, level: 3 });

      consoleSpy.mockRestore();
    });

    it('rejects invalid level (zero)', () => {
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

      saveHighScore(1000, 0);

      // Only the availability check should call setItem, not the actual save
      expect(localStorageMock.setItem).toHaveBeenCalledTimes(1); // availability check
      expect(localStorageMock.setItem).toHaveBeenCalledWith('__localStorage_test__', 'test');
      expect(consoleSpy).toHaveBeenCalledWith('Invalid score or level provided, not saving:', { score: 1000, level: 0 });

      consoleSpy.mockRestore();
    });

    it('rejects invalid level (negative)', () => {
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

      saveHighScore(1000, -1);

      // Only the availability check should call setItem, not the actual save
      expect(localStorageMock.setItem).toHaveBeenCalledTimes(1); // availability check
      expect(localStorageMock.setItem).toHaveBeenCalledWith('__localStorage_test__', 'test');
      expect(consoleSpy).toHaveBeenCalledWith('Invalid score or level provided, not saving:', { score: 1000, level: -1 });

      consoleSpy.mockRestore();
    });

    it('rejects non-numeric score', () => {
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

      saveHighScore('1000' as any, 3);

      // Only the availability check should call setItem, not the actual save
      expect(localStorageMock.setItem).toHaveBeenCalledTimes(1); // availability check
      expect(localStorageMock.setItem).toHaveBeenCalledWith('__localStorage_test__', 'test');
      expect(consoleSpy).toHaveBeenCalledWith('Invalid score or level provided, not saving:', { score: '1000', level: 3 });

      consoleSpy.mockRestore();
    });

    it('rejects non-numeric level', () => {
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

      saveHighScore(1000, '3' as any);

      // Only the availability check should call setItem, not the actual save
      expect(localStorageMock.setItem).toHaveBeenCalledTimes(1); // availability check
      expect(localStorageMock.setItem).toHaveBeenCalledWith('__localStorage_test__', 'test');
      expect(consoleSpy).toHaveBeenCalledWith('Invalid score or level provided, not saving:', { score: 1000, level: '3' });

      consoleSpy.mockRestore();
    });
  });
});