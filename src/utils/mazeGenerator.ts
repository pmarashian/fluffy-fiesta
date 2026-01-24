import { MazeData } from '../types/MazeData';

/**
 * Maze tile constants
 */
const WALL = 1;
const FLOOR = 0;

/**
 * Directions for maze generation (up, down, left, right)
 */
const DIRECTIONS = [
  { x: 0, y: -2 }, // Up (move 2 cells to avoid creating loops)
  { x: 0, y: 2 },  // Down
  { x: -2, y: 0 }, // Left
  { x: 2, y: 0 }   // Right
];

/**
 * Generates a solvable maze using recursive backtracking algorithm
 * @param seed Optional seed for reproducible mazes
 * @returns MazeData object with 21x21 grid
 * @throws Error if maze generation fails after 3 attempts
 */
export function generateMaze(seed?: number): MazeData {
  const width = 21;
  const height = 21;
  const maxAttempts = 3;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      // Use provided seed or generate new one for retries
      const currentSeed = seed !== undefined ? seed : Math.floor(Math.random() * 1000000);

      // Initialize grid with walls
      const grid: number[][] = [];
      for (let y = 0; y < height; y++) {
        grid[y] = [];
        for (let x = 0; x < width; x++) {
          grid[y][x] = WALL;
        }
      }

      // Set up seeded random
      let seedValue = currentSeed;
      const randomGenerator = () => {
        seedValue = (seedValue * 9301 + 49297) % 233280;
        return seedValue / 233280;
      };

      // Start position
      const startX = 1;
      const startY = 1;

      // Recursive backtracking function
      function carveMaze(x: number, y: number): void {
        // Mark current cell as floor
        grid[y][x] = FLOOR;

        // Shuffle directions for randomness
        const shuffledDirections = [...DIRECTIONS].sort(() => randomGenerator() - 0.5);

        // Try each direction
        for (const dir of shuffledDirections) {
          const newX = x + dir.x;
          const newY = y + dir.y;

          // Check if new position is valid and is a wall
          if (newX >= 1 && newX < width - 1 && newY >= 1 && newY < height - 1 && grid[newY][newX] === WALL) {
            // Check if there's a wall between current and new position
            const wallX = x + dir.x / 2;
            const wallY = y + dir.y / 2;

            if (grid[wallY][wallX] === WALL) {
              // Remove wall and continue carving
              grid[wallY][wallX] = FLOOR;
              carveMaze(newX, newY);
            }
          }
        }
      }

      // Start carving from start position
      carveMaze(startX, startY);

      // Ensure exit is accessible (carve path if needed)
      const exitX = 19;
      const exitY = 19;
      grid[exitY][exitX] = FLOOR;

      // Validate maze is solvable using flood fill
      if (!isMazeSolvable(grid, startX, startY, exitX, exitY)) {
        // If not solvable, try to connect exit to a nearby floor tile
        connectExitToMaze(grid, exitX, exitY);

        // Check again if solvable after connection attempt
        if (!isMazeSolvable(grid, startX, startY, exitX, exitY)) {
          // Maze is still not solvable, try again with new seed if not the last attempt
          if (attempt < maxAttempts) {
            console.warn('Maze generation retry with new seed.');
            continue; // Try again with new seed
          } else {
            throw new Error('Maze generation failed: Unable to create solvable maze after 3 attempts');
          }
        }
      }

      // Maze is solvable, return it
      const coinPositions: { x: number; y: number; id: string }[] = [];

      return {
        grid,
        width,
        height,
        coin_positions: coinPositions,
        exit_position: { x: exitX, y: exitY },
        start_position: { x: startX, y: startY }
      };

    } catch (error) {
      // If this is the last attempt and we still failed, re-throw the error
      if (attempt === maxAttempts) {
        throw error;
      }
      // Otherwise, continue to next attempt
      console.warn('Maze generation retry with new seed.');
    }
  }

  // This should never be reached, but TypeScript requires it
  throw new Error('Maze generation failed: Unexpected error in generation loop');
}

/**
 * Validates that a path exists from start to exit using flood fill
 */
function isMazeSolvable(grid: number[][], startX: number, startY: number, exitX: number, exitY: number): boolean {
  const width = grid[0].length;
  const height = grid.length;
  const visited: boolean[][] = [];

  // Initialize visited array
  for (let y = 0; y < height; y++) {
    visited[y] = new Array(width).fill(false);
  }

  // Flood fill from start position
  function floodFill(x: number, y: number): boolean {
    // Check bounds and walls
    if (x < 0 || x >= width || y < 0 || y >= height || grid[y][x] === WALL || visited[y][x]) {
      return false;
    }

    // Check if we reached the exit
    if (x === exitX && y === exitY) {
      return true;
    }

    visited[y][x] = true;

    // Try all four directions
    const directions = [
      { x: 0, y: -1 }, // Up
      { x: 0, y: 1 },  // Down
      { x: -1, y: 0 }, // Left
      { x: 1, y: 0 }   // Right
    ];

    for (const dir of directions) {
      if (floodFill(x + dir.x, y + dir.y)) {
        return true;
      }
    }

    return false;
  }

  return floodFill(startX, startY);
}

/**
 * Connects the exit to the nearest floor tile if it's isolated
 */
function connectExitToMaze(grid: number[][], exitX: number, exitY: number): void {
  const directions = [
    { x: 0, y: -1 }, // Up
    { x: 0, y: 1 },  // Down
    { x: -1, y: 0 }, // Left
    { x: 1, y: 0 }   // Right
  ];

  // Try to connect to adjacent floor tiles
  for (const dir of directions) {
    const checkX = exitX + dir.x;
    const checkY = exitY + dir.y;

    if (checkX >= 0 && checkX < grid[0].length && checkY >= 0 && checkY < grid.length && grid[checkY][checkX] === FLOOR) {
      // Found a floor tile adjacent to exit, ensure it's connected
      grid[exitY][exitX] = FLOOR;
      return;
    }
  }

  // If no adjacent floor tiles, connect to the tile above (should be safe)
  if (exitY > 1) {
    grid[exitY - 1][exitX] = FLOOR;
  }
}

/**
 * Places coins randomly on floor tiles, excluding start and exit positions
 * @param mazeData The maze data to place coins in
 * @param count The number of coins to place (will be clamped to 5-10 range)
 * @returns Updated MazeData with coins placed
 */
export function placeCoins(mazeData: MazeData, count: number): MazeData {
  // Clamp count to valid range
  const actualCount = Math.max(5, Math.min(10, count));

  // Create list of available floor tiles (excluding start and exit positions)
  const availableTiles: { x: number; y: number }[] = [];

  for (let y = 0; y < mazeData.height; y++) {
    for (let x = 0; x < mazeData.width; x++) {
      // Check if it's a floor tile and not start or exit position
      if (
        mazeData.grid[y][x] === FLOOR &&
        !(x === mazeData.start_position.x && y === mazeData.start_position.y) &&
        !(x === mazeData.exit_position.x && y === mazeData.exit_position.y)
      ) {
        availableTiles.push({ x, y });
      }
    }
  }

  // Check if we have enough available tiles
  if (availableTiles.length < actualCount) {
    console.info('Coin placement limited by available tiles.');
    // Place as many as possible, minimum 5
    const coinsToPlace = Math.max(5, Math.min(actualCount, availableTiles.length));

    // Shuffle available tiles and take the first coinsToPlace
    const shuffledTiles = [...availableTiles].sort(() => Math.random() - 0.5);
    const selectedTiles = shuffledTiles.slice(0, coinsToPlace);

    // Create coin positions with unique IDs
    mazeData.coin_positions = selectedTiles.map((tile, index) => ({
      x: tile.x,
      y: tile.y,
      id: `coin_${index}`
    }));
  } else {
    // We have enough tiles, place the requested number
    // Shuffle available tiles and take the first actualCount
    const shuffledTiles = [...availableTiles].sort(() => Math.random() - 0.5);
    const selectedTiles = shuffledTiles.slice(0, actualCount);

    // Create coin positions with unique IDs
    mazeData.coin_positions = selectedTiles.map((tile, index) => ({
      x: tile.x,
      y: tile.y,
      id: `coin_${index}`
    }));
  }

  return mazeData;
}