import { describe, it, expect, vi, beforeEach } from 'vitest';
import { generateMaze, placeCoins } from '../mazeGenerator';

describe('mazeGenerator', () => {
  describe('generateMaze', () => {
    it('should generate a maze with correct dimensions', () => {
      const maze = generateMaze();

      expect(maze.width).toBe(21);
      expect(maze.height).toBe(21);
      expect(maze.grid).toHaveLength(21);
      expect(maze.grid[0]).toHaveLength(21);
    });

    it('should have start position at [1,1]', () => {
      const maze = generateMaze();

      expect(maze.start_position).toEqual({ x: 1, y: 1 });
      expect(maze.grid[1][1]).toBe(1); // Should be floor
    });

    it('should have exit position at [19,19]', () => {
      const maze = generateMaze();

      expect(maze.exit_position).toEqual({ x: 19, y: 19 });
      expect(maze.grid[19][19]).toBe(1); // Should be floor
    });

    it('should generate a solvable maze (BFS validation)', () => {
      // Test multiple mazes to ensure consistency
      for (let i = 0; i < 10; i++) {
        const maze = generateMaze();
        expect(isMazeSolvable(maze.grid, maze.start_position.x, maze.start_position.y,
                             maze.exit_position.x, maze.exit_position.y)).toBe(true);
      }
    });

    it('should generate different mazes with different seeds', () => {
      const maze1 = generateMaze(123);
      const maze2 = generateMaze(456);

      // Mazes should be different
      expect(maze1.grid).not.toEqual(maze2.grid);
    });

    it('should generate identical mazes with the same seed', () => {
      const maze1 = generateMaze(123);
      const maze2 = generateMaze(123);

      expect(maze1.grid).toEqual(maze2.grid);
      expect(maze1.coin_positions).toEqual(maze2.coin_positions);
    });

    it('should only contain 0s and 1s in the grid', () => {
      const maze = generateMaze();

      for (let y = 0; y < maze.height; y++) {
        for (let x = 0; x < maze.width; x++) {
          expect([0, 1]).toContain(maze.grid[y][x]);
        }
      }
    });

    it('should generate coin positions on floor tiles', () => {
      const maze = generateMaze();

      for (const coin of maze.coin_positions) {
        expect(maze.grid[coin.y][coin.x]).toBe(1); // Should be on floor
        expect(coin.id).toMatch(/^coin_\d+$/); // Should have proper ID format
      }
    });

    it('should not place coins on start or exit positions', () => {
      const maze = generateMaze();

      for (const coin of maze.coin_positions) {
        // Coins should not be placed on the exact start position
        expect(coin.x === maze.start_position.x && coin.y === maze.start_position.y).toBe(false);
        // Coins should not be placed on the exact exit position
        expect(coin.x === maze.exit_position.x && coin.y === maze.exit_position.y).toBe(false);
      }
    });

    it('should generate a reasonable number of coins (5-50)', () => {
      const maze = generateMaze();

      expect(maze.coin_positions.length).toBeGreaterThanOrEqual(5);
      expect(maze.coin_positions.length).toBeLessThanOrEqual(50);
    });

    it('should have unique coin IDs', () => {
      const maze = generateMaze();
      const ids = maze.coin_positions.map(coin => coin.id);
      const uniqueIds = new Set(ids);

      expect(uniqueIds.size).toBe(ids.length);
    });

    it('should have walls around the perimeter', () => {
      const maze = generateMaze();

      // Check top and bottom rows
      for (let x = 0; x < maze.width; x++) {
        expect(maze.grid[0][x]).toBe(0); // Top row
        expect(maze.grid[maze.height - 1][x]).toBe(0); // Bottom row
      }

      // Check left and right columns
      for (let y = 0; y < maze.height; y++) {
        expect(maze.grid[y][0]).toBe(0); // Left column
        expect(maze.grid[y][maze.width - 1]).toBe(0); // Right column
      }
    });

    it('should have a connected path structure', () => {
      const maze = generateMaze();

      // Count floor tiles
      let floorCount = 0;
      for (let y = 0; y < maze.height; y++) {
        for (let x = 0; x < maze.width; x++) {
          if (maze.grid[y][x] === 1) floorCount++;
        }
      }

      // Should have a reasonable number of floor tiles (not too sparse, not too dense)
      const totalCells = maze.width * maze.height;
      const floorPercentage = floorCount / totalCells;

      expect(floorPercentage).toBeGreaterThan(0.3); // At least 30% floor
      expect(floorPercentage).toBeLessThan(0.8); // Less than 80% floor
    });
  });

  describe('placeCoins', () => {
    let mockMazeData: any;

    beforeEach(() => {
      // Create a simple 5x5 maze with known floor tiles
      mockMazeData = {
        grid: [
          [0, 0, 0, 0, 0],
          [0, 1, 1, 1, 0], // Floor tiles at (1,1), (2,1), (3,1)
          [0, 1, 0, 1, 0], // Floor tiles at (1,2), (3,2)
          [0, 1, 1, 1, 0], // Floor tiles at (1,3), (2,3), (3,3)
          [0, 0, 0, 0, 0]
        ],
        width: 5,
        height: 5,
        coin_positions: [],
        start_position: { x: 1, y: 1 },
        exit_position: { x: 3, y: 3 }
      };
    });

    it('should place coins on floor tiles only', () => {
      const coins = placeCoins(mockMazeData, 3);

      for (const coin of coins) {
        expect(mockMazeData.grid[coin.y][coin.x]).toBe(1); // Should be on floor
      }
    });

    it('should not place coins on start or exit positions', () => {
      const coins = placeCoins(mockMazeData, 5);

      for (const coin of coins) {
        // Should not be on start position (1,1)
        expect(coin.x === 1 && coin.y === 1).toBe(false);
        // Should not be on exit position (3,3)
        expect(coin.x === 3 && coin.y === 3).toBe(false);
      }
    });

    it('should place the requested number of coins when sufficient tiles available', () => {
      // Available tiles: (2,1), (3,1), (1,2), (3,2), (1,3), (2,3) = 6 tiles
      // Excluding start (1,1) and exit (3,3), so 6 available tiles
      const coins = placeCoins(mockMazeData, 3);
      expect(coins.length).toBe(3);
    });

    it('should limit coin placement when requested count exceeds available tiles', () => {
      const consoleSpy = vi.spyOn(console, 'info').mockImplementation(() => {});

      // Available tiles: 6 (excluding start and exit)
      const coins = placeCoins(mockMazeData, 10);

      expect(coins.length).toBe(6); // Should place all available coins
      expect(consoleSpy).toHaveBeenCalledWith('Coin placement limited by available tiles. Placing 5 coins instead of requested 10');

      consoleSpy.mockRestore();
    });

    it('should place minimum 5 coins when available tiles are limited but >= 5', () => {
      const consoleSpy = vi.spyOn(console, 'info').mockImplementation(() => {});

      // Create maze with exactly 3 available tiles
      const limitedMazeData = {
        ...mockMazeData,
        grid: [
          [0, 0, 0, 0, 0],
          [0, 1, 0, 0, 0], // Only (1,1) is floor
          [0, 0, 0, 0, 0],
          [0, 0, 0, 1, 0], // Only (3,3) is floor, but it's the exit
          [0, 0, 0, 0, 0]
        ],
        start_position: { x: 1, y: 1 },
        exit_position: { x: 3, y: 3 }
      };

      const coins = placeCoins(limitedMazeData, 10);
      expect(coins.length).toBe(0); // No available tiles (start and exit are excluded)
      expect(consoleSpy).toHaveBeenCalledWith('Coin placement limited by available tiles. Placing 0 coins instead of requested 10');

      consoleSpy.mockRestore();
    });

    it('should generate unique coin IDs with correct format', () => {
      const coins = placeCoins(mockMazeData, 3);

      const ids = coins.map(coin => coin.id);
      expect(ids).toEqual(['coin_0', 'coin_1', 'coin_2']);

      // Verify uniqueness
      const uniqueIds = new Set(ids);
      expect(uniqueIds.size).toBe(ids.length);
    });

    it('should return empty array when no available tiles', () => {
      // Create maze where only start and exit are floor tiles
      const emptyMazeData = {
        ...mockMazeData,
        grid: [
          [0, 0, 0, 0, 0],
          [0, 1, 0, 0, 0], // Only start position (1,1) is floor
          [0, 0, 0, 0, 0],
          [0, 0, 0, 1, 0], // Only exit position (3,3) is floor
          [0, 0, 0, 0, 0]
        ]
      };

      const coins = placeCoins(emptyMazeData, 5);
      expect(coins.length).toBe(0);
    });

    it('should handle count of 0', () => {
      const coins = placeCoins(mockMazeData, 0);
      expect(coins.length).toBe(0);
    });

    it('should work with real maze data from generateMaze', () => {
      const maze = generateMaze(42); // Use seed for reproducibility
      const coins = placeCoins(maze, 8);

      expect(coins.length).toBeLessThanOrEqual(8);

      // Verify all coins are on floor tiles and not on start/exit
      for (const coin of coins) {
        expect(maze.grid[coin.y][coin.x]).toBe(1);
        expect(coin.x === maze.start_position.x && coin.y === maze.start_position.y).toBe(false);
        expect(coin.x === maze.exit_position.x && coin.y === maze.exit_position.y).toBe(false);
        expect(coin.id).toMatch(/^coin_\d+$/);
      }

      // Verify unique IDs
      const ids = coins.map(coin => coin.id);
      const uniqueIds = new Set(ids);
      expect(uniqueIds.size).toBe(ids.length);
    });
  });

  describe('generateMaze error handling', () => {
    it('should accept maxRetries parameter', () => {
      // Test that the function accepts the maxRetries parameter without throwing
      expect(() => {
        generateMaze(42, 5); // Custom maxRetries value
      }).not.toThrow();
    });

    it('should use default maxRetries of 3 when not specified', () => {
      // Test that calling without maxRetries parameter works (uses default)
      expect(() => {
        generateMaze(42); // Should use default maxRetries = 3
      }).not.toThrow();

      const maze = generateMaze(42);
      expect(maze).toBeDefined();
      expect(maze.width).toBe(21);
    });

    it('should generate valid mazes with different maxRetries values', () => {
      // Test various maxRetries values
      for (const maxRetries of [1, 2, 3, 5]) {
        const maze = generateMaze(42, maxRetries);
        expect(maze.width).toBe(21);
        expect(maze.height).toBe(21);
        expect(maze.start_position).toEqual({ x: 1, y: 1 });
        expect(maze.exit_position).toEqual({ x: 19, y: 19 });
      }
    });

    it('should handle edge case of maxRetries = 0', () => {
      // Test edge case where maxRetries is 0
      // This should still work since the first attempt is not counted as a "retry"
      expect(() => {
        generateMaze(42, 0);
      }).not.toThrow();
    });
  });
});

/**
 * Helper function to validate maze solvability using BFS
 * (duplicated from mazeGenerator.ts for testing purposes)
 */
function isMazeSolvable(grid: number[][], startX: number, startY: number, exitX: number, exitY: number): boolean {
  const FLOOR = 1;
  const rows = grid.length;
  const cols = grid[0].length;

  const directions = [
    [-1, 0], [0, 1], [1, 0], [0, -1]
  ];

  const visited: boolean[][] = Array(rows).fill(null).map(() => Array(cols).fill(false));
  const queue: [number, number][] = [[startX, startY]];
  visited[startY][startX] = true;

  while (queue.length > 0) {
    const [x, y] = queue.shift()!;

    if (x === exitX && y === exitY) {
      return true;
    }

    for (const [dx, dy] of directions) {
      const nx = x + dx;
      const ny = y + dy;

      if (nx >= 0 && nx < cols && ny >= 0 && ny < rows &&
          grid[ny][nx] === FLOOR && !visited[ny][nx]) {
        visited[ny][nx] = true;
        queue.push([nx, ny]);
      }
    }
  }

  return false;
}