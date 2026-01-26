import { MazeData } from '../types/MazeData';

export function generateMaze(seed?: number): MazeData {
  // Set seed if provided for reproducible mazes
  if (seed !== undefined) {
    Phaser.Math.RND.sow([seed.toString()]);
  }

  const WIDTH = 21;
  const HEIGHT = 21;

  // Initialize grid with walls (1 = wall, 0 = floor)
  const grid: number[][] = [];
  for (let y = 0; y < HEIGHT; y++) {
    grid[y] = [];
    for (let x = 0; x < WIDTH; x++) {
      grid[y][x] = 1; // Wall
    }
  }

  // Recursive backtracking maze generation
  function carveMaze(x: number, y: number) {
    // Mark current cell as floor
    grid[y][x] = 0;

    // Define directions: up, right, down, left
    const directions = [
      { dx: 0, dy: -2 }, // Up
      { dx: 2, dy: 0 },  // Right
      { dx: 0, dy: 2 },  // Down
      { dx: -2, dy: 0 }  // Left
    ];

    // Shuffle directions for random maze
    Phaser.Utils.Array.Shuffle(directions);

    // Try each direction
    for (const dir of directions) {
      const nx = x + dir.dx;
      const ny = y + dir.dy;

      // Check bounds and ensure target is a wall
      if (nx >= 0 && nx < WIDTH && ny >= 0 && ny < HEIGHT && grid[ny][nx] === 1) {
        // Carve path to neighbor (remove wall between current and neighbor)
        grid[y + dir.dy / 2][x + dir.dx / 2] = 0;
        // Recurse to neighbor
        carveMaze(nx, ny);
      }
    }
  }

  // Start carving from center-ish position (odd coordinates for proper maze structure)
  const startX = 1; // Must be odd for proper maze generation
  const startY = 1; // Must be odd for proper maze generation
  carveMaze(startX, startY);

  // Ensure start and exit positions are floors
  grid[1][1] = 0; // Start position
  grid[19][19] = 0; // Exit position

  // Validate maze is solvable using flood fill
  const isSolvable = validateSolvablePath(grid, { x: 1, y: 1 }, { x: 19, y: 19 });
  if (!isSolvable) {
    // If maze isn't solvable, regenerate with new seed (up to 3 attempts)
    return generateMazeWithRetry(seed, 1);
  }

  // Generate coin positions (randomly place on floor tiles)
  const coinPositions = generateCoinPositions(grid, 10); // 10 coins

  return {
    grid,
    width: WIDTH,
    height: HEIGHT,
    coin_positions: coinPositions,
    exit_position: { x: 19, y: 19 },
    start_position: { x: 1, y: 1 }
  };
}

// Retry maze generation with new seeds up to 3 times
function generateMazeWithRetry(originalSeed?: number, attempt: number = 1): MazeData {
  // Limit to 3 attempts maximum
  if (attempt > 3) {
    console.warn('Maze generation failed after 3 attempts; using fallback maze.');
    return generateFallbackMaze();
  }

  // Generate new random seed for retry
  const newSeed = Math.floor(Math.random() * 1000000);
  console.warn('Maze generation retry with new seed.');

  try {
    // Try generating maze with new seed
    const mazeData = generateMaze(newSeed);

    // Validate the new maze
    const isSolvable = validateSolvablePath(mazeData.grid, { x: 1, y: 1 }, { x: 19, y: 19 });
    if (isSolvable) {
      return mazeData;
    }

    // If still not solvable, retry
    return generateMazeWithRetry(originalSeed, attempt + 1);
  } catch (error) {
    console.warn(`Maze generation error on attempt ${attempt}:`, error);
    return generateMazeWithRetry(originalSeed, attempt + 1);
  }
}

// Generate a simple fallback maze that's guaranteed to be solvable
export function generateFallbackMaze(): MazeData {
  const WIDTH = 21;
  const HEIGHT = 21;

  // Create a simple maze with a straight path from start to exit
  const grid: number[][] = [];
  for (let y = 0; y < HEIGHT; y++) {
    grid[y] = [];
    for (let x = 0; x < WIDTH; x++) {
      // Create walls everywhere except a simple path
      grid[y][x] = 1; // Wall by default
    }
  }

  // Create a simple solvable path: right across top, down at end
  for (let x = 1; x < 19; x++) {
    grid[1][x] = 0; // Horizontal path
  }
  for (let y = 1; y < 19; y++) {
    grid[y][19] = 0; // Vertical path at end
  }

  // Ensure start and exit are clear
  grid[1][1] = 0; // Start position
  grid[19][19] = 0; // Exit position

  // Generate simple coin positions along the path
  const coinPositions = [
    { x: 5, y: 1, id: 'coin_0' },
    { x: 10, y: 1, id: 'coin_1' },
    { x: 15, y: 1, id: 'coin_2' },
    { x: 19, y: 5, id: 'coin_3' },
    { x: 19, y: 10, id: 'coin_4' },
    { x: 19, y: 15, id: 'coin_5' }
  ];

  return {
    grid,
    width: WIDTH,
    height: HEIGHT,
    coin_positions: coinPositions,
    exit_position: { x: 19, y: 19 },
    start_position: { x: 1, y: 1 }
  };
}

// Validate maze has a path from start to exit using flood fill
function validateSolvablePath(grid: number[][], start: { x: number; y: number }, exit: { x: number; y: number }): boolean {
  const width = grid[0].length;
  const height = grid.length;

  // Create visited grid
  const visited: boolean[][] = [];
  for (let y = 0; y < height; y++) {
    visited[y] = new Array(width).fill(false);
  }

  // Flood fill from start
  function floodFill(x: number, y: number): boolean {
    // Check bounds
    if (x < 0 || x >= width || y < 0 || y >= height) {
      return false;
    }

    // Check if wall or already visited
    if (grid[y][x] === 1 || visited[y][x]) {
      return false;
    }

    // Mark as visited
    visited[y][x] = true;

    // Check if we reached exit
    if (x === exit.x && y === exit.y) {
      return true;
    }

    // Try all 4 directions
    const directions = [
      { dx: 0, dy: -1 }, // Up
      { dx: 1, dy: 0 },  // Right
      { dx: 0, dy: 1 },  // Down
      { dx: -1, dy: 0 }  // Left
    ];

    for (const dir of directions) {
      if (floodFill(x + dir.dx, y + dir.dy)) {
        return true;
      }
    }

    return false;
  }

  return floodFill(start.x, start.y);
}

export function placeCoins(mazeData: MazeData, count: number): void {
  // Clamp count to 5-10 range
  const clampedCount = Math.max(5, Math.min(10, count));

  const { grid, start_position, exit_position } = mazeData;
  const width = grid[0].length;
  const height = grid.length;
  const floorPositions: { x: number; y: number }[] = [];

  // Collect all floor positions excluding start and exit
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (grid[y][x] === 0) { // Floor tile
        // Exclude start and exit positions
        if ((x === start_position.x && y === start_position.y) ||
            (x === exit_position.x && y === exit_position.y)) {
          continue;
        }
        floorPositions.push({ x, y });
      }
    }
  }

  // Shuffle floor positions for random selection
  Phaser.Utils.Array.Shuffle(floorPositions);

  const coins: { x: number; y: number; id: string }[] = [];
  const maxCoins = Math.min(clampedCount, floorPositions.length);

  // Place coins on available floor positions
  for (let i = 0; i < maxCoins; i++) {
    const pos = floorPositions[i];
    coins.push({
      x: pos.x,
      y: pos.y,
      id: `coin_${i}`
    });
  }

  // Handle case where we couldn't place the requested number of coins
  if (maxCoins < clampedCount) {
    console.info('Coin placement limited by available tiles.');
  }

  // Update maze data with new coin positions
  mazeData.coin_positions = coins;
}

// Generate random coin positions on floor tiles
function generateCoinPositions(grid: number[][], count: number): { x: number; y: number; id: string }[] {
  const width = grid[0].length;
  const height = grid.length;
  const floorPositions: { x: number; y: number }[] = [];

  // Collect all floor positions
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (grid[y][x] === 0) { // Floor tile
        floorPositions.push({ x, y });
      }
    }
  }

  // Shuffle and take first 'count' positions (avoiding start and exit areas)
  Phaser.Utils.Array.Shuffle(floorPositions);

  const coins: { x: number; y: number; id: string }[] = [];
  let coinCount = 0;

  for (const pos of floorPositions) {
    // Avoid placing coins too close to start (within 3 tiles) or exit (within 2 tiles)
    const distanceFromStart = Math.abs(pos.x - 1) + Math.abs(pos.y - 1);
    const distanceFromExit = Math.abs(pos.x - 19) + Math.abs(pos.y - 19);

    if (distanceFromStart > 3 && distanceFromExit > 2 && coinCount < count) {
      coins.push({
        x: pos.x,
        y: pos.y,
        id: `coin_${coinCount}`
      });
      coinCount++;
    }

    if (coinCount >= count) break;
  }

  return coins;
}