/**
 * Maze generation utilities for PixelMaze
 */

import { MazeData, MazeCell, Position, Coin } from '../types/game';

/**
 * Directions for maze generation (up, right, down, left)
 */
const DIRECTIONS = [
  { dx: 0, dy: -1 }, // Up
  { dx: 1, dy: 0 },  // Right
  { dx: 0, dy: 1 },  // Down
  { dx: -1, dy: 0 }  // Left
];

/**
 * Shuffles an array in place using Fisher-Yates algorithm
 */
function shuffleArray<T>(array: T[]): T[] {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

/**
 * Generates a 21x21 maze using recursive backtracking algorithm
 */
export function generateMaze(seed?: number): MazeData {
  // Set random seed if provided for reproducible results
  if (seed !== undefined) {
    Math.random = () => {
      // Simple seeded random implementation
      seed = (seed! * 9301 + 49297) % 233280;
      return seed! / 233280;
    };
  }

  const MAZE_SIZE = 21;
  const grid: MazeCell[][] = [];

  // Initialize grid with walls (1 = wall)
  for (let y = 0; y < MAZE_SIZE; y++) {
    grid[y] = [];
    for (let x = 0; x < MAZE_SIZE; x++) {
      grid[y][x] = 1; // Start with all walls
    }
  }

  // Generate maze using recursive backtracking
  recursiveBacktrack(grid, 1, 1);

  // Set start and exit positions
  const startPosition: Position = { x: 1, y: 1 };
  const endPosition: Position = { x: MAZE_SIZE - 2, y: MAZE_SIZE - 2 };

  // Ensure start and exit are clear paths
  grid[startPosition.y][startPosition.x] = 0;
  grid[endPosition.y][endPosition.x] = 0;

  // Generate coin positions
  const coinPositions = placeCoins(grid, startPosition, endPosition);

  // Validate maze solvability
  if (!isMazeSolvable(grid, startPosition, endPosition)) {
    console.warn('Maze generation retry with new seed.');
    // Retry with new random seed
    return generateMaze();
  }

  return {
    id: `maze-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
    name: 'Generated Maze',
    grid,
    width: MAZE_SIZE,
    height: MAZE_SIZE,
    startPosition,
    endPosition,
    coinPositions,
    difficulty: 'medium',
    hint: 'Navigate to the exit while collecting coins!'
  };
}

/**
 * Recursive backtracking algorithm for maze generation
 */
function recursiveBacktrack(grid: MazeCell[][], x: number, y: number): void {
  // Mark current cell as visited (path)
  grid[y][x] = 0;

  // Get shuffled directions to ensure randomness
  const directions = shuffleArray([...DIRECTIONS]);

  for (const dir of directions) {
    const nx = x + dir.dx * 2; // Move 2 cells to create walls between
    const ny = y + dir.dy * 2;

    // Check if neighbor is within bounds and unvisited
    if (nx >= 1 && nx < grid[0].length - 1 && ny >= 1 && ny < grid.length - 1 && grid[ny][nx] === 1) {
      // Remove wall between current cell and neighbor
      grid[y + dir.dy][x + dir.dx] = 0;

      // Recursively visit neighbor
      recursiveBacktrack(grid, nx, ny);
    }
  }
}

/**
 * Places 5-10 coins randomly on floor tiles, excluding start and exit positions
 */
function placeCoins(grid: MazeCell[][], startPos: Position, endPos: Position): Coin[] {
  const coins: Coin[] = [];
  const floorTiles: Position[] = [];

  // Collect all floor tiles (excluding start and exit)
  for (let y = 0; y < grid.length; y++) {
    for (let x = 0; x < grid[y].length; x++) {
      if (grid[y][x] === 0 && // Is floor
          !(x === startPos.x && y === startPos.y) && // Not start
          !(x === endPos.x && y === endPos.y)) { // Not exit
        floorTiles.push({ x, y });
      }
    }
  }

  // Determine number of coins (5-10)
  const numCoins = Math.floor(Math.random() * 6) + 5; // 5 to 10 inclusive
  const actualCoins = Math.min(numCoins, floorTiles.length);

  // If not enough tiles, place as many as possible
  if (actualCoins < 5) {
    console.info('Coin placement limited by available tiles.');
  }

  // Shuffle and select coin positions
  const selectedTiles = shuffleArray(floorTiles).slice(0, actualCoins);

  // Create coin objects
  for (let i = 0; i < selectedTiles.length; i++) {
    coins.push({
      id: `coin_${i}`,
      position: selectedTiles[i]
    });
  }

  return coins;
}

/**
 * Validates that a path exists from start to exit using flood fill algorithm
 */
function isMazeSolvable(grid: MazeCell[][], start: Position, end: Position): boolean {
  const visited: boolean[][] = [];
  const queue: Position[] = [];

  // Initialize visited array
  for (let y = 0; y < grid.length; y++) {
    visited[y] = new Array(grid[y].length).fill(false);
  }

  // Start flood fill from start position
  queue.push(start);
  visited[start.y][start.x] = true;

  while (queue.length > 0) {
    const current = queue.shift()!;

    // Check if we reached the exit
    if (current.x === end.x && current.y === end.y) {
      return true;
    }

    // Explore neighbors (4-directional)
    for (const dir of DIRECTIONS) {
      const nx = current.x + dir.dx;
      const ny = current.y + dir.dy;

      // Check bounds, not visited, and is floor
      if (nx >= 0 && nx < grid[0].length &&
          ny >= 0 && ny < grid.length &&
          !visited[ny][nx] &&
          grid[ny][nx] === 0) {
        visited[ny][nx] = true;
        queue.push({ x: nx, y: ny });
      }
    }
  }

  return false;
}