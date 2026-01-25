export interface MazeData {
  grid: number[][];
  width: number;
  height: number;
  coin_positions: { x: number; y: number; id: string }[];
  exit_position: { x: number; y: number };
  start_position: { x: number; y: number };
}

/**
 * Generates a solvable maze using recursive backtracking algorithm
 * @param seed Optional seed for reproducible maze generation
 * @returns MazeData object with 21x21 grid, guaranteed solvable path from start to exit
 */
export function generateMaze(seed?: number): MazeData {
  const MAZE_SIZE = 21;
  const WALL = 0;
  const FLOOR = 1;

  // Initialize grid with all walls
  const grid: number[][] = Array(MAZE_SIZE).fill(null).map(() =>
    Array(MAZE_SIZE).fill(WALL)
  );

  // Set up random number generator with seed
  let rng: () => number;
  if (seed !== undefined) {
    // Simple seeded random number generator
    let x = Math.sin(seed) * 10000;
    rng = () => {
      x = Math.sin(x) * 10000;
      return x - Math.floor(x);
    };
  } else {
    rng = Math.random;
  }

  // Directions: up, right, down, left
  const directions = [
    [-1, 0], // up
    [0, 1],  // right
    [1, 0],  // down
    [0, -1]  // left
  ];

  /**
   * Recursive backtracking maze generation
   */
  function carveMaze(x: number, y: number): void {
    grid[y][x] = FLOOR;

    // Shuffle directions for randomness
    const shuffledDirections = [...directions].sort(() => rng() - 0.5);

    for (const [dy, dx] of shuffledDirections) {
      const nx = x + dx * 2;
      const ny = y + dy * 2;

      // Check bounds and if neighbor is a wall
      if (nx >= 0 && nx < MAZE_SIZE && ny >= 0 && ny < MAZE_SIZE && grid[ny][nx] === WALL) {
        // Carve the wall between current cell and neighbor
        grid[y + dy][x + dx] = FLOOR;
        carveMaze(nx, ny);
      }
    }
  }

  // Start generation from top-left (but we'll set start position later)
  // Use an odd coordinate to ensure proper maze structure
  carveMaze(1, 1);

  // Ensure start and exit positions are floor tiles
  const startX = 1;
  const startY = 1;
  const exitX = MAZE_SIZE - 2;
  const exitY = MAZE_SIZE - 2;

  grid[startY][startX] = FLOOR;
  grid[exitY][exitX] = FLOOR;

  // Pathfinding validation using BFS
  if (!isMazeSolvable(grid, startX, startY, exitX, exitY)) {
    // If maze is not solvable, regenerate (this is rare but can happen)
    return generateMaze(seed ? seed + 1 : undefined);
  }

  // Count available floor tiles (excluding start and exit) to determine coin count
  let availableTiles = 0;
  for (let y = 0; y < MAZE_SIZE; y++) {
    for (let x = 0; x < MAZE_SIZE; x++) {
      if (grid[y][x] === FLOOR && !(x === startX && y === startY) && !(x === exitX && y === exitY)) {
        availableTiles++;
      }
    }
  }

  // Place coins on approximately 10% of valid positions, minimum 5 coins
  const coinCount = Math.max(5, Math.floor(availableTiles * 0.1));
  const coinPositions = placeCoins({
    grid,
    width: MAZE_SIZE,
    height: MAZE_SIZE,
    coin_positions: [],
    exit_position: { x: exitX, y: exitY },
    start_position: { x: startX, y: startY }
  }, coinCount, rng);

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
 * Validates that a path exists from start to exit using BFS
 */
function isMazeSolvable(grid: number[][], startX: number, startY: number, exitX: number, exitY: number): boolean {
  const FLOOR = 1;
  const rows = grid.length;
  const cols = grid[0].length;

  // Directions for BFS: up, right, down, left
  const directions = [
    [-1, 0], [0, 1], [1, 0], [0, -1]
  ];

  // Visited matrix
  const visited: boolean[][] = Array(rows).fill(null).map(() => Array(cols).fill(false));

  // BFS queue: [x, y]
  const queue: [number, number][] = [[startX, startY]];
  visited[startY][startX] = true;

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

      // Check bounds, floor tile, and not visited
      if (nx >= 0 && nx < cols && ny >= 0 && ny < rows &&
          grid[ny][nx] === FLOOR && !visited[ny][nx]) {
        visited[ny][nx] = true;
        queue.push([nx, ny]);
      }
    }
  }

  return false;
}

/**
 * Places coins randomly on floor tiles in the maze
 * @param mazeData The maze data containing grid and positions
 * @param count The number of coins to place (will be clamped to available tiles)
 * @param rng Optional random number generator function for deterministic behavior
 * @returns Array of coin positions with unique IDs
 */
export function placeCoins(mazeData: MazeData, count: number, rng?: () => number): { x: number; y: number; id: string }[] {
  const FLOOR = 1;
  const coinPositions: { x: number; y: number; id: string }[] = [];
  const { grid, start_position, exit_position } = mazeData;
  const rows = grid.length;
  const cols = grid[0].length;
  const randomFunc = rng || Math.random;

  // Collect all valid floor positions (excluding start and exit)
  const validPositions: [number, number][] = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (grid[y][x] === FLOOR &&
          !(x === start_position.x && y === start_position.y) &&
          !(x === exit_position.x && y === exit_position.y)) {
        validPositions.push([x, y]);
      }
    }
  }

  // Determine number of coins to place (clamp to available positions)
  const availableTiles = validPositions.length;
  const numCoins = Math.min(count, availableTiles);

  // If we can't place the requested number of coins, place minimum 5 and log info
  if (numCoins < count && availableTiles >= 5) {
    console.info('Coin placement limited by available tiles. Placing 5 coins instead of requested ' + count);
    // Place minimum 5 coins as fallback
  } else if (availableTiles < 5) {
    console.info('Coin placement limited by available tiles. Placing ' + availableTiles + ' coins instead of requested ' + count);
  }

  // Shuffle positions and take first numCoins
  const shuffledPositions = [...validPositions].sort(() => randomFunc() - 0.5);
  const selectedPositions = shuffledPositions.slice(0, numCoins);

  // Convert to coin position format with unique IDs
  for (let i = 0; i < selectedPositions.length; i++) {
    const [x, y] = selectedPositions[i];
    coinPositions.push({
      x,
      y,
      id: `coin_${i}`
    });
  }

  return coinPositions;
}

/**
 * Generates coin positions throughout the maze (legacy function)
 */
function generateCoinPositions(
  grid: number[][],
  startX: number,
  startY: number,
  exitX: number,
  exitY: number,
  rng: () => number
): { x: number; y: number; id: string }[] {
  const FLOOR = 1;
  const coinPositions: { x: number; y: number; id: string }[] = [];
  const rows = grid.length;
  const cols = grid[0].length;

  // Collect all valid floor positions (excluding start and exit)
  const validPositions: [number, number][] = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (grid[y][x] === FLOOR && !(x === startX && y === startY) && !(x === exitX && y === exitY)) {
        validPositions.push([x, y]);
      }
    }
  }

  // Place coins on approximately 10% of valid positions, minimum 5 coins
  const numCoins = Math.max(5, Math.floor(validPositions.length * 0.1));

  // Shuffle positions and take first numCoins
  const shuffledPositions = [...validPositions].sort(() => rng() - 0.5);
  const selectedPositions = shuffledPositions.slice(0, numCoins);

  // Convert to coin position format
  for (let i = 0; i < selectedPositions.length; i++) {
    const [x, y] = selectedPositions[i];
    coinPositions.push({
      x,
      y,
      id: `coin-${i + 1}`
    });
  }

  return coinPositions;
}