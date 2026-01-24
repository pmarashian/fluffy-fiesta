import { MazeData } from '../types/MazeData';

/**
 * Generates a solvable maze using recursive backtracking algorithm
 * @param seed Optional seed for reproducible mazes
 * @returns MazeData with 21x21 grid, guaranteed solvable path from start to exit
 * @throws Error if maze generation fails after 3 attempts
 */
export function generateMaze(seed?: number): MazeData {
  const maxAttempts = 3;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      // Use different seed for each attempt to avoid repeating the same failure
      const attemptSeed = seed !== undefined ? seed + attempt : undefined;

      const width = 21;
      const height = 21;

      // Initialize grid with all walls (0 = wall, 1 = floor)
      const grid: number[][] = [];
      for (let y = 0; y < height; y++) {
        grid[y] = [];
        for (let x = 0; x < width; x++) {
          grid[y][x] = 0; // All walls initially
        }
      }

      // Set up random number generator for reproducible results
      let random: Phaser.Math.RandomDataGenerator;
      if (attemptSeed !== undefined) {
        try {
          random = new Phaser.Math.RandomDataGenerator([attemptSeed.toString()]);
        } catch (e) {
          // Fallback to Math.random for browser compatibility
          random = {
            between: (min: number, max: number) => Math.floor(Math.random() * (max - min)) + min
          } as any;
        }
      } else {
        try {
          random = Phaser.Math.RND;
        } catch (e) {
          // Fallback to Math.random
          random = {
            between: (min: number, max: number) => Math.floor(Math.random() * (max - min)) + min
          } as any;
        }
      }

      // Start position (top-left area)
      const startX = 1;
      const startY = 1;

      // Exit position (bottom-right area)
      const exitX = 19;
      const exitY = 19;

      // Generate maze using recursive backtracking
      carveMaze(grid, startX, startY, random);

      // Ensure start and exit positions are on floor tiles
      grid[startY][startX] = 1;
      grid[exitY][exitX] = 1;

      // Validate that the maze is solvable
      if (!isMazeSolvable(grid, startX, startY, exitX, exitY)) {
        throw new Error('Generated maze is not solvable');
      }

      // Generate coin positions (for now, just a few random valid positions)
      const coinPositions = generateCoinPositions(grid, 5, random);

      return {
        grid,
        width,
        height,
        coin_positions: coinPositions,
        exit_position: { x: exitX, y: exitY },
        start_position: { x: startX, y: startY }
      };
    } catch (error) {
      if (attempt < maxAttempts - 1) {
        console.warn('Maze generation retry with new seed.');
      } else {
        // Final attempt failed
        throw new Error(`Maze generation failed after ${maxAttempts} attempts: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }
  }

  // This should never be reached, but TypeScript needs it
  throw new Error('Maze generation failed: unexpected error');
}

/**
 * Recursive backtracking maze generation
 */
function carveMaze(grid: number[][], x: number, y: number, random: Phaser.Math.RandomDataGenerator): void {
  // Mark current cell as floor
  grid[y][x] = 1;

  // Get shuffled directions
  const directions = shuffleDirections(random);

  // Try each direction
  for (const [dx, dy] of directions) {
    const nx = x + dx * 2; // Move 2 steps in direction
    const ny = y + dy * 2;

    // Check if neighbor is valid and unvisited
    if (isValidCell(grid, nx, ny) && grid[ny][nx] === 0) {
      // Carve path to neighbor
      grid[y + dy][x + dx] = 1; // Remove wall between current and neighbor
      grid[ny][nx] = 1; // Mark neighbor as visited/floor

      // Recursively carve from neighbor
      carveMaze(grid, nx, ny, random);
    }
  }
}

/**
 * Check if cell coordinates are valid and within bounds
 */
function isValidCell(grid: number[][], x: number, y: number): boolean {
  return x >= 0 && x < grid[0].length && y >= 0 && y < grid.length;
}

/**
 * Shuffle directions for random maze generation
 */
function shuffleDirections(random: Phaser.Math.RandomDataGenerator): number[][] {
  const directions = [
    [0, -1], // North
    [1, 0],  // East
    [0, 1],  // South
    [-1, 0]  // West
  ];

  // Simple shuffle using sort with random comparator
  return directions.sort(() => random.between(0, 2) - 1);
}

/**
 * Check if maze is solvable using BFS pathfinding
 */
function isMazeSolvable(grid: number[][], startX: number, startY: number, exitX: number, exitY: number): boolean {
  const width = grid[0].length;
  const height = grid.length;
  const visited: boolean[][] = [];

  // Initialize visited array
  for (let y = 0; y < height; y++) {
    visited[y] = new Array(width).fill(false);
  }

  // BFS queue with positions
  const queue: number[][] = [[startX, startY]];
  visited[startY][startX] = true;

  const directions = [
    [0, -1], [1, 0], [0, 1], [-1, 0] // N, E, S, W
  ];

  while (queue.length > 0) {
    const [x, y] = queue.shift()!;

    // Check if we reached the exit
    if (x === exitX && y === exitY) {
      return true;
    }

    // Explore neighbors
    for (const [dx, dy] of directions) {
      const nx = x + dx;
      const ny = y + dy;

      if (isValidCell(grid, nx, ny) && grid[ny][nx] === 1 && !visited[ny][nx]) {
        visited[ny][nx] = true;
        queue.push([nx, ny]);
      }
    }
  }

  return false;
}

/**
 * Place coins randomly on floor tiles in the maze
 * @param mazeData The maze data to update with coin positions
 * @param count Number of coins to place (will be clamped to available floor tiles)
 */
export function placeCoins(mazeData: MazeData, count: number): void {
  const floorCells: number[][] = [];

  // Collect all floor cells
  for (let y = 0; y < mazeData.grid.length; y++) {
    for (let x = 0; x < mazeData.grid[y].length; x++) {
      if (mazeData.grid[y][x] === 1) {
        floorCells.push([x, y]);
      }
    }
  }

  // Filter available cells (exclude start and exit positions/areas)
  const availableCells = floorCells.filter(([x, y]) =>
    !(x === mazeData.start_position.x && y === mazeData.start_position.y) && // Avoid start position
    !(x === mazeData.exit_position.x && y === mazeData.exit_position.y) && // Avoid exit position
    !(x >= mazeData.exit_position.x - 2 && y >= mazeData.exit_position.y - 2) // Avoid exit area
  );

  // Determine actual number of coins to place
  let actualCount = count;
  if (availableCells.length < count) {
    actualCount = Math.max(5, availableCells.length); // Minimum 5 coins or all available
    if (availableCells.length < count) {
      console.info('Coin placement limited by available tiles.');
    }
  }

  // Shuffle available cells using Fisher-Yates shuffle
  for (let i = availableCells.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [availableCells[i], availableCells[j]] = [availableCells[j], availableCells[i]];
  }

  // Create coin positions
  mazeData.coin_positions = [];
  for (let i = 0; i < actualCount; i++) {
    const [x, y] = availableCells[i];
    mazeData.coin_positions.push({
      x,
      y,
      id: `coin_${i}`
    });
  }
}

/**
 * Generate random coin positions on floor tiles
 */
function generateCoinPositions(
  grid: number[][],
  count: number,
  random: Phaser.Math.RandomDataGenerator
): { x: number; y: number; id: string }[] {
  const positions: { x: number; y: number; id: string }[] = [];
  const floorCells: number[][] = [];

  // Collect all floor cells
  for (let y = 0; y < grid.length; y++) {
    for (let x = 0; x < grid[y].length; x++) {
      if (grid[y][x] === 1) {
        floorCells.push([x, y]);
      }
    }
  }

  // Randomly select coin positions (avoid start and exit areas)
  const availableCells = floorCells.filter(([x, y]) =>
    !(x === 1 && y === 1) && // Avoid start position
    !(x === 19 && y === 19) && // Avoid exit position
    !(x >= 17 && y >= 17) // Avoid exit area
  );

  // Shuffle available cells
  for (let i = availableCells.length - 1; i > 0; i--) {
    const j = Math.floor(random.between(0, i + 1));
    [availableCells[i], availableCells[j]] = [availableCells[j], availableCells[i]];
  }

  // Take the first 'count' positions
  for (let i = 0; i < Math.min(count, availableCells.length); i++) {
    const [x, y] = availableCells[i];
    positions.push({
      x,
      y,
      id: `coin_${i}`
    });
  }

  return positions;
}