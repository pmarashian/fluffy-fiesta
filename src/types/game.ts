/**
 * Core data model types and interfaces for PixelMaze game
 */

// Cell types for maze representation
export type MazeCell = 0 | 1; // 0 = empty/path, 1 = wall

// Position interface for coordinates
export interface Position {
  x: number;
  y: number;
}

// Coin data structure for maze generation
export interface Coin {
  id: string;
  position: Position;
}

/**
 * MazeData represents the structure and configuration of a maze level
 */
export interface MazeData {
  /** Unique identifier for the maze */
  id: string;

  /** Maze name/title */
  name: string;

  /** 2D grid representing the maze (0 = path, 1 = wall) */
  grid: MazeCell[][];

  /** Maze dimensions */
  width: number;
  height: number;

  /** Starting position for the player */
  startPosition: Position;

  /** End/goal position */
  endPosition: Position;

  /** Coin positions for collection */
  coinPositions: Coin[];

  /** Difficulty level (affects scoring, time limits, etc.) */
  difficulty: 'easy' | 'medium' | 'hard';

  /** Optional hint or description */
  hint?: string;
}

/**
 * Game settings that persist across sessions
 */
export interface Settings {
  /** Audio settings */
  audio: {
    masterVolume: number; // 0-1
    musicVolume: number;  // 0-1
    sfxVolume: number;    // 0-1
    musicEnabled: boolean;
    sfxEnabled: boolean;
  };

  /** Visual settings */
  graphics: {
    fullscreen: boolean;
    showMinimap: boolean;
    particleEffects: boolean;
    screenShake: boolean;
  };

  /** Control settings */
  controls: {
    keyBindings: {
      up: string;
      down: string;
      left: string;
      right: string;
      pause: string;
      restart: string;
    };
    mouseSensitivity: number; // 0.1-2.0
    invertYAxis: boolean;
  };

  /** Gameplay settings */
  gameplay: {
    autoSave: boolean;
    showTimer: boolean;
    showHints: boolean;
    difficulty: 'easy' | 'medium' | 'hard';
  };
}

/**
 * Individual high score entry
 */
export interface HighScoreEntry {
  /** Player name/initials */
  playerName: string;

  /** Score achieved */
  score: number;

  /** Time taken to complete (in milliseconds) */
  timeMs: number;

  /** Maze that was completed */
  mazeId: string;

  /** Difficulty level */
  difficulty: 'easy' | 'medium' | 'hard';

  /** When the score was achieved */
  dateAchieved: Date;

  /** Optional player avatar or icon */
  avatar?: string;
}

/**
 * High score data structure
 */
export interface HighScore {
  /** Array of high score entries, sorted by score descending */
  entries: HighScoreEntry[];

  /** Maximum number of entries to keep */
  maxEntries: number;

  /** Filter settings */
  filterByDifficulty?: 'easy' | 'medium' | 'hard';
  filterByMaze?: string; // mazeId
}

/**
 * Current game state during gameplay
 */
export interface GameState {
  /** Current maze being played */
  mazeData: MazeData;

  /** Current game settings */
  settings: Settings;

  /** Current player position */
  playerPosition: Position;

  /** Game status */
  status: 'menu' | 'playing' | 'paused' | 'completed' | 'game-over';

  /** Score tracking */
  score: {
    current: number;
    multiplier: number;
    bonuses: number;
    penalties: number;
  };

  /** Timer tracking */
  timer: {
    startTime: number;     // timestamp when game started
    elapsedMs: number;     // current elapsed time
    pausedMs: number;      // total time spent paused
    isRunning: boolean;
  };

  /** Player stats for current game */
  playerStats: {
    moves: number;
    deaths: number;
    hintsUsed: number;
    powerUpsCollected: number;
  };

  /** Game progress */
  progress: {
    cellsVisited: Set<string>; // Set of "x,y" coordinates visited
    completionPercentage: number; // 0-100
    checkpointsReached: Position[];
  };

  /** Coins collected this level (array of coin IDs) */
  coinsCollected: string[];

  /** Power-ups and special abilities */
  powerUps: {
    speedBoost: {
      active: boolean;
      durationMs: number;
      remainingMs: number;
    };
    invisibility: {
      active: boolean;
      durationMs: number;
      remainingMs: number;
    };
    hint: {
      available: boolean;
      used: boolean;
    };
  };
}

/**
 * Default factory functions for creating valid instances of game data types
 */

/**
 * Creates a default maze data structure
 */
export function createDefaultMazeData(): MazeData {
  // Create a simple 10x10 maze with walls around the border
  const width = 10;
  const height = 10;
  const grid: MazeCell[][] = [];

  for (let y = 0; y < height; y++) {
    grid[y] = [];
    for (let x = 0; x < width; x++) {
      // Create walls around the border
      if (x === 0 || x === width - 1 || y === 0 || y === height - 1) {
        grid[y][x] = 1; // wall
      } else {
        grid[y][x] = 0; // path
      }
    }
  }

  return {
    id: 'default-maze',
    name: 'Default Maze',
    grid,
    width,
    height,
    startPosition: { x: 1, y: 1 },
    endPosition: { x: width - 2, y: height - 2 },
    coinPositions: [],
    difficulty: 'easy',
    hint: 'Find your way to the exit!'
  };
}

/**
 * Creates default game settings
 */
export function createDefaultSettings(): Settings {
  return {
    audio: {
      masterVolume: 0.8,
      musicVolume: 0.6,
      sfxVolume: 0.7,
      musicEnabled: true,
      sfxEnabled: true
    },
    graphics: {
      fullscreen: false,
      showMinimap: true,
      particleEffects: true,
      screenShake: true
    },
    controls: {
      keyBindings: {
        up: 'ArrowUp',
        down: 'ArrowDown',
        left: 'ArrowLeft',
        right: 'ArrowRight',
        pause: 'Escape',
        restart: 'KeyR'
      },
      mouseSensitivity: 1.0,
      invertYAxis: false
    },
    gameplay: {
      autoSave: true,
      showTimer: true,
      showHints: true,
      difficulty: 'medium'
    }
  };
}

/**
 * Creates an empty high score structure
 */
export function createDefaultHighScore(): HighScore {
  return {
    entries: [],
    maxEntries: 10
  };
}

/**
 * Creates a default high score entry
 */
export function createHighScoreEntry(
  playerName: string,
  score: number,
  timeMs: number,
  mazeId: string,
  difficulty: 'easy' | 'medium' | 'hard' = 'easy'
): HighScoreEntry {
  return {
    playerName,
    score,
    timeMs,
    mazeId,
    difficulty,
    dateAchieved: new Date()
  };
}

/**
 * Creates a default game state
 */
export function createDefaultGameState(mazeData?: MazeData, settings?: Settings): GameState {
  const defaultMaze = mazeData || createDefaultMazeData();
  const defaultSettings = settings || createDefaultSettings();

  return {
    mazeData: defaultMaze,
    settings: defaultSettings,
    playerPosition: { ...defaultMaze.startPosition },
    status: 'menu',
    score: {
      current: 0,
      multiplier: 1.0,
      bonuses: 0,
      penalties: 0
    },
    timer: {
      startTime: 0,
      elapsedMs: 0,
      pausedMs: 0,
      isRunning: false
    },
    playerStats: {
      moves: 0,
      deaths: 0,
      hintsUsed: 0,
      powerUpsCollected: 0
    },
    progress: {
      cellsVisited: new Set<string>(),
      completionPercentage: 0,
      checkpointsReached: []
    },
    powerUps: {
      speedBoost: {
        active: false,
        durationMs: 5000,
        remainingMs: 0
      },
      invisibility: {
        active: false,
        durationMs: 3000,
        remainingMs: 0
      },
      hint: {
        available: true,
        used: false
      }
    },
    coinsCollected: []
  };
}

/**
 * Creates a new game state for starting gameplay
 */
export function createNewGameState(mazeData: MazeData, settings: Settings): GameState {
  const gameState = createDefaultGameState(mazeData, settings);
  gameState.status = 'playing';
  gameState.timer.startTime = Date.now();
  gameState.timer.isRunning = true;
  gameState.progress.cellsVisited.add(`${mazeData.startPosition.x},${mazeData.startPosition.y}`);

  return gameState;
}