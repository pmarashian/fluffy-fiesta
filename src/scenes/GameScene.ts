import Phaser from 'phaser';
import { GameState } from '../types/GameState';
import { generateMaze, MazeData } from '../utils/mazeGenerator';

export class GameScene extends Phaser.Scene {
  private gameState: GameState;
  private timer: Phaser.Time.TimerEvent | null = null;
  private mazeSeed: number;
  private mazeData: MazeData;
  private TILE_SIZE = 16;

  constructor() {
    super({ key: 'GameScene' });
    // Generate random seed for maze
    this.mazeSeed = Math.floor(Math.random() * 1000000);
  }

  preload() {
    console.log('GameScene preload');
    // Load any game assets here if needed
  }

  create(data?: any) {
    console.log('GameScene create');

    // Initialize game state with defaults
    this.gameState = {
      current_level: 1,
      score: 0,
      time_remaining: 60,
      player_position: { x: 0, y: 0 },
      coins_collected: [],
      maze_seed: this.mazeSeed
    };

    // Generate maze with the seed
    this.mazeData = generateMaze(this.mazeSeed);
    console.log('Maze generated with seed:', this.mazeSeed);

    // Render the maze
    this.renderMaze();

    // Set up timer for 60 seconds
    this.setupTimer();

    // Set up test seam for testing
    this.setupTestSeam();

    // Add HUD with game information
    this.createHUD();
  }

  update(time: number, delta: number) {
    // Update timer display if timer is running
    if (this.timer && this.gameState.time_remaining > 0) {
      const centerX = this.cameras.main.width / 2;
      const centerY = this.cameras.main.height / 2;

      // Update time display (this is a simple implementation - in a real game you'd cache the text object)
      // For now, we'll just log the remaining time
      console.log(`Time remaining: ${this.gameState.time_remaining}s`);
    }
  }

  private renderMaze() {
    const graphics = this.add.graphics();

    // Calculate maze offset to center it on screen
    const mazePixelWidth = this.mazeData.width * this.TILE_SIZE;
    const mazePixelHeight = this.mazeData.height * this.TILE_SIZE;
    const offsetX = (this.cameras.main.width - mazePixelWidth) / 2;
    const offsetY = (this.cameras.main.height - mazePixelHeight) / 2;

    // Render each tile
    for (let y = 0; y < this.mazeData.height; y++) {
      for (let x = 0; x < this.mazeData.width; x++) {
        const tileType = this.mazeData.grid[y][x];
        const pixelX = offsetX + x * this.TILE_SIZE;
        const pixelY = offsetY + y * this.TILE_SIZE;

        if (tileType === 0) {
          // Wall tile - solid block
          graphics.fillStyle(0x64748B); // Gray color for walls
          graphics.fillRect(pixelX, pixelY, this.TILE_SIZE, this.TILE_SIZE);
        } else if (tileType === 1) {
          // Floor tile - passable area
          graphics.fillStyle(0x1E293B); // Dark blue for floors
          graphics.fillRect(pixelX, pixelY, this.TILE_SIZE, this.TILE_SIZE);
        }
      }
    }

    // Mark start position with a different color
    const startPixelX = offsetX + this.mazeData.start_position.x * this.TILE_SIZE;
    const startPixelY = offsetY + this.mazeData.start_position.y * this.TILE_SIZE;
    graphics.fillStyle(0x0EA5A4); // Teal color for start position
    graphics.fillRect(startPixelX, startPixelY, this.TILE_SIZE, this.TILE_SIZE);
  }

  private createHUD() {
    const centerX = this.cameras.main.width / 2;
    const centerY = this.cameras.main.height / 2;

    // Add HUD elements positioned above the maze
    const hudY = 30;

    this.add.text(centerX, hudY, 'PixelMaze', {
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontSize: '20px',
      color: '#E6EEF6'
    }).setOrigin(0.5);

    this.add.text(centerX, hudY + 25, `Level: ${this.gameState.current_level}`, {
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontSize: '12px',
      color: '#E6EEF6'
    }).setOrigin(0.5);

    this.add.text(centerX, hudY + 45, `Time: ${this.gameState.time_remaining}s`, {
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontSize: '12px',
      color: '#E6EEF6'
    }).setOrigin(0.5);

    this.add.text(centerX, hudY + 65, `Score: ${this.gameState.score}`, {
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontSize: '12px',
      color: '#E6EEF6'
    }).setOrigin(0.5);
  }

  private setupTimer() {
    // Set up a timer that counts down from 60 seconds
    this.timer = this.time.addEvent({
      delay: 1000, // 1 second
      callback: () => {
        this.gameState.time_remaining--;

        if (this.gameState.time_remaining <= 0) {
          this.gameState.time_remaining = 0;
          // Timer expired - could trigger game over logic here
          console.log('Timer expired!');
          if (this.timer) {
            this.timer.destroy();
            this.timer = null;
          }
        }
      },
      callbackScope: this,
      loop: true
    });
  }

  private setupTestSeam() {
    window.__TEST__ = {
      sceneKey: this.scene.key,
      gameState: () => this.gameState,
      commands: {
        // Test seam commands for testing
        getGameState: () => this.gameState,
        setTimer: (seconds: number) => {
          this.gameState.time_remaining = seconds;
        },
        triggerGameOver: () => {
          this.gameState.time_remaining = 0;
          if (this.timer) {
            this.timer.destroy();
            this.timer = null;
          }
        }
      }
    };
  }

  shutdown() {
    // Clean up timer
    if (this.timer) {
      this.timer.destroy();
      this.timer = null;
    }
  }
}