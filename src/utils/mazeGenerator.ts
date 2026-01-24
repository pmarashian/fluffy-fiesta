import { MazeData } from '../types/MazeData';

/**
 * Maze generation utility using recursive backtracking algorithm
 * Creates a solvable 21x21 maze with guaranteed path from start to exit
 */

/**
 * Directions for maze generation (up, right, down, left)
 */
const DIRECTIONS = [
  [0, -1], // Up
  [1, 0],  // Right
  [0, 1],  // Down
  [-1, 0]  // Left
];

/**
 * Generates a procedural maze using recursive backtracking algorithm
 * @param seed Optional seed for reproducible maze generation
 * @returns MazeData object with grid, dimensions, and positions
 */
export function generateMaze(seed?: number): MazeData {
  const MAZE_SIZE = 21;

  // Initialize grid with all walls (1 = wall, 0 = floor)
  const grid: number[][] = [];
  for (let y = 0; y < MAZE_SIZE; y++) {
    grid[y] = [];
    for (let x = 0; x < MAZE_SIZE; x++) {
      grid[y][x] = 1; // Wall
    }
  }

  // Set up random number generator with optional seed
  const random = seed !== undefined ? new Phaser.Math.RandomDataGenerator([seed.toString()]) : new Phaser.Math.RandomDataGenerator();

  // Recursive backtracking maze generation
  const stack: Array<[number, number]> = [];
  const visited: boolean[][] = [];

  // Initialize visited array
  for (let y = 0; y < MAZE_SIZE; y++) {
    visited[y] = [];
    for (let x = 0; x < MAZE_SIZE; x++) {
      visited[y][x] = false;
    }
  }

  // Start from top-left area (but ensure it's odd coordinates for proper maze structure)
  const startX = 1;
  const startY = 1;

  // Mark start position as visited and floor
  visited[startY][startX] = true;
  grid[startY][startX] = 0;
  stack.push([startX, startY]);

  // Recursive backtracking algorithm
  while (stack.length > 0) {
    const [currentX, currentY] = stack[stack.length - 1];
    const neighbors = getUnvisitedNeighbors(currentX, currentY, visited, MAZE_SIZE);

    if (neighbors.length > 0) {
      // Choose random neighbor
      const [nextX, nextY] = random.pick(neighbors);

      // Mark as visited and create path
      visited[nextY][nextX] = true;
      grid[nextY][nextX] = 0;

      // Remove wall between current cell and chosen neighbor
      const wallX = currentX + (nextX - currentX) / 2;
      const wallY = currentY + (nextY - currentY) / 2;
      grid[wallY][wallX] = 0;

      // Push new cell to stack
      stack.push([nextX, nextY]);
    } else {
      // Backtrack
      stack.pop();
    }
  }

  // Ensure exit position is a floor tile
  const exitX = 19;
  const exitY = 19;
  grid[exitY][exitX] = 0;

  // Validate that maze is solvable using BFS pathfinding
  if (!isMazeSolvable(grid, startX, startY, exitX, exitY)) {
    // If not solvable, regenerate (should be extremely rare with this algorithm)
    return generateMaze(seed);
  }

  // Generate coin positions (random floor tiles, avoiding start and exit)
  const coinPositions = generateCoinPositions(grid, startX, startY, exitX, exitY, random);

  return {
    grid,
    width: MAZE_SIZE,
    height: MAZE_SIZE,
    coin_positions: coinPositions,
    exit_position: { x: exitX, y: exitY },
    start_position: { x: startX, y: startY }
  };
}

/**
 * Gets unvisited neighbors for maze generation
 * Only considers cells that are 2 steps away (with wall in between)
 */
function getUnvisitedNeighbors(x: number, y: number, visited: boolean[][], size: number): Array<[number, number]> {
  const neighbors: Array<[number, number]> = [];

  for (const [dx, dy] of DIRECTIONS) {
    const nx = x + dx * 2;
    const ny = y + dy * 2;

    if (nx >= 0 && nx < size && ny >= 0 && ny < size && !visited[ny][nx]) {
      neighbors.push([nx, ny]);
    }
  }

  return neighbors;
}

/**
 * Validates that the maze has a solvable path from start to exit using BFS
 */
function isMazeSolvable(grid: number[][], startX: number, startY: number, exitX: number, exitY: number): boolean {
  const size = grid.length;
  const visited: boolean[][] = [];

  // Initialize visited array
  for (let y = 0; y < size; y++) {
    visited[y] = [];
    for (let x = 0; x < size; x++) {
      visited[y][x] = false;
    }
  }

  // BFS queue
  const queue: Array<[number, number]> = [];
  queue.push([startX, startY]);
  visited[startY][startX] = true;

  while (queue.length > 0) {
    const [currentX, currentY] = queue.shift()!;

    // Check if we reached the exit
    if (currentX === exitX && currentY === exitY) {
      return true;
    }

    // Check all 4 directions
    for (const [dx, dy] of DIRECTIONS) {
      const nx = currentX + dx;
      const ny = currentY + dy;

      if (nx >= 0 && nx < size && ny >= 0 && ny < size &&
          grid[ny][nx] === 0 && !visited[ny][nx]) {
        visited[ny][nx] = true;
        queue.push([nx, ny]);
      }
    }
  }

  return false;
}

/**
 * Generates random coin positions on floor tiles, avoiding start and exit
 */
function generateCoinPositions(
  grid: number[][],
  startX: number,
  startY: number,
  exitX: number,
  exitY: number,
  random: Phaser.Math.RandomDataGenerator
): Array<{x: number, y: number, id: string}> {
  const coinPositions: Array<{x: number, y: number, id: string}> = [];
  const floorTiles: Array<[number, number]> = [];

  // Collect all floor tiles except start and exit
  for (let y = 0; y < grid.length; y++) {
    for (let x = 0; x < grid[y].length; x++) {
      if (grid[y][x] === 0 && !(x === startX && y === startY) && !(x === exitX && y === exitY)) {
        floorTiles.push([x, y]);
      }
    }
  }

  // Place coins on ~10% of available floor tiles
  const numCoins = Math.max(1, Math.floor(floorTiles.length * 0.1));

  // Shuffle and pick random positions
  const shuffledTiles = random.shuffle(floorTiles);

  for (let i = 0; i < Math.min(numCoins, shuffledTiles.length); i++) {
    const [x, y] = shuffledTiles[i];
    coinPositions.push({
      x,
      y,
      id: `coin-${i}`
    });
  }

  return coinPositions;
}

/**
 * Places coins randomly on floor tiles in existing maze data
 * @param mazeData The maze data to modify
 * @param count The number of coins to place (will be clamped to 5-10)
 */
export function placeCoins(mazeData: MazeData, count: number): void {
  // Clamp count to valid range (5-10)
  const clampedCount = Math.max(5, Math.min(10, count));

  // Collect all available floor tiles (excluding start and exit positions)
  const availableTiles: Array<[number, number]> = [];
  for (let y = 0; y < mazeData.grid.length; y++) {
    for (let x = 0; x < mazeData.grid[y].length; x++) {
      if (
        mazeData.grid[y][x] === 0 && // Is floor tile
        !(x === mazeData.start_position.x && y === mazeData.start_position.y) && // Not start position
        !(x === mazeData.exit_position.x && y === mazeData.exit_position.y) // Not exit position
      ) {
        availableTiles.push([x, y]);
      }
    }
  }

  // Clear existing coin positions
  mazeData.coin_positions = [];

  // Check if we have enough tiles
  if (availableTiles.length < clampedCount) {
    // Place minimum 5 coins and log message
    const coinsToPlace = Math.min(5, availableTiles.length);
    console.info('Coin placement limited by available tiles.');

    // Place all available tiles as coins (up to 5)
    for (let i = 0; i < coinsToPlace; i++) {
      const [x, y] = availableTiles[i];
      mazeData.coin_positions.push({
        x,
        y,
        id: `coin_${i}`
      });
    }
  } else {
    // Shuffle available tiles and place the requested number of coins
    const shuffledTiles = Phaser.Math.RND.shuffle(availableTiles);

    for (let i = 0; i < clampedCount; i++) {
      const [x, y] = shuffledTiles[i];
      mazeData.coin_positions.push({
        x,
        y,
        id: `coin_${i}`
      });
    }
  }
}