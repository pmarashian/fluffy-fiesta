import Phaser from 'phaser';
import { GameState } from '../types/GameState';
import { MazeData } from '../types/MazeData';
import { generateMaze, placeCoins } from '../utils/mazeGenerator';

// Extend window interface for test seam
declare global {
  interface Window {
    __TEST__?: any;
  }
}

export default class GameScene extends Phaser.Scene {
  private gameState!: GameState;
  private mazeData!: MazeData;
  private timerText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private readonly TILE_SIZE = 16;

  constructor() {
    super('GameScene');
  }

  init(data: any) {
    // Initialize game state with defaults
    this.gameState = {
      current_level: data.current_level || 1,
      score: data.score || 0,
      time_remaining: data.time_remaining || 60,
      player_position: data.player_position || { x: 1, y: 1 }, // Grid coordinates
      coins_collected: data.coins_collected || [],
      maze_seed: data.maze_seed || Math.floor(Math.random() * 1000000)
    };
  }

  preload() {
    console.log('GameScene: Preload phase');
    // Load assets here in the future
  }

  create() {
    console.log('GameScene: Create phase');

    // Generate maze with random seed
    const mazeData = generateMaze(this.gameState.maze_seed);
    const mazeWithCoins = placeCoins(mazeData, 8); // Place 8 coins

    // Store maze data for later use (we'll need to add this to GameState later)
    this.mazeData = mazeWithCoins;

    // Render the maze
    this.renderMaze();

    // Setup test seam for verification
    if (typeof window !== 'undefined') {
      window.__TEST__ = {
        ready: true,
        sceneKey: 'GameScene',
        gameState: () => ({
          scene: 'GameScene',
          current_level: this.gameState.current_level,
          score: this.gameState.score,
          time_remaining: this.gameState.time_remaining,
          player_position: this.gameState.player_position,
          coins_collected: this.gameState.coins_collected,
          maze_seed: this.gameState.maze_seed,
          maze_rendered: true,
          maze_dimensions: `${this.mazeData.width}x${this.mazeData.height}`
        }),
        commands: {
          // Add commands as needed for testing
        }
      };
    }

    const { width, height } = this.cameras.main;
    const centerX = width / 2;
    const centerY = height / 2;

    // Add game UI elements
    this.scoreText = this.add.text(10, 10, `Score: ${this.gameState.score}`, {
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontSize: '16px',
      color: '#ffffff'
    });

    this.timerText = this.add.text(width - 10, 10, `Time: ${this.gameState.time_remaining}`, {
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontSize: '16px',
      color: '#ffffff'
    });
    this.timerText.setOrigin(1, 0);

    // Add basic visual feedback to show the game is working
    const statusText = this.add.text(centerX, centerY - 50, 'Game Initialized!', {
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontSize: '24px',
      color: '#00ff00',
      align: 'center'
    });
    statusText.setOrigin(0.5, 0.5);

    // Show maze seed for debugging
    const seedText = this.add.text(centerX, centerY, `Maze Seed: ${this.gameState.maze_seed}`, {
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontSize: '12px',
      color: '#ffffff',
      align: 'center'
    });
    seedText.setOrigin(0.5, 0.5);

    // Add a simple rectangle to show Phaser is rendering
    const graphics = this.add.graphics();
    graphics.fillStyle(0x00ff00, 1);
    graphics.fillRect(centerX - 50, centerY + 50, 100, 20);

    // Set up 60-second timer
    this.time.addEvent({
      delay: 1000, // 1 second
      callback: this.updateTimer,
      callbackScope: this,
      loop: true
    });
  }

  /**
   * Renders the 21x21 maze grid with 16x16 pixel tiles
   * Walls are rendered as solid black blocks, floors as gray areas
   * Start position gets a special marker
   */
  private renderMaze(): void {
    const graphics = this.add.graphics();

    // Calculate maze offset to center it on screen
    const mazePixelWidth = this.mazeData.width * this.TILE_SIZE;
    const mazePixelHeight = this.mazeData.height * this.TILE_SIZE;
    const offsetX = (this.cameras.main.width - mazePixelWidth) / 2;
    const offsetY = (this.cameras.main.height - mazePixelHeight) / 2;

    // Render each tile in the maze
    for (let y = 0; y < this.mazeData.height; y++) {
      for (let x = 0; x < this.mazeData.width; x++) {
        const tileValue = this.mazeData.grid[y][x];
        const pixelX = offsetX + x * this.TILE_SIZE;
        const pixelY = offsetY + y * this.TILE_SIZE;

        if (tileValue === 1) {
          // Wall tile - solid black block
          graphics.fillStyle(0x000000, 1);
          graphics.fillRect(pixelX, pixelY, this.TILE_SIZE, this.TILE_SIZE);
        } else {
          // Floor tile - light gray area
          graphics.fillStyle(0xcccccc, 1);
          graphics.fillRect(pixelX, pixelY, this.TILE_SIZE, this.TILE_SIZE);
        }
      }
    }

    // Add special marker for start position
    const startPixelX = offsetX + this.mazeData.start_position.x * this.TILE_SIZE;
    const startPixelY = offsetY + this.mazeData.start_position.y * this.TILE_SIZE;

    // Draw a green border around the start tile
    graphics.lineStyle(2, 0x00ff00, 1);
    graphics.strokeRect(startPixelX, startPixelY, this.TILE_SIZE, this.TILE_SIZE);

    // Add a small green square in the center of the start tile
    graphics.fillStyle(0x00ff00, 1);
    graphics.fillRect(startPixelX + 4, startPixelY + 4, this.TILE_SIZE - 8, this.TILE_SIZE - 8);
  }

  updateTimer() {
    this.gameState.time_remaining--;

    // Update timer display
    this.timerText.setText(`Time: ${this.gameState.time_remaining}`);

    // Check for game over condition
    if (this.gameState.time_remaining <= 0) {
      console.log('Time up! Game over.');
      // TODO: Handle game over
    }
  }

  update() {
    // Game loop logic will go here
  }
}