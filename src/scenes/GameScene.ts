import { GameState } from '../types/GameState';
import { generateMaze } from '../utils/mazeGenerator';

export class GameScene extends Phaser.Scene {
  private gameState: GameState;
  private timerEvent: Phaser.Time.TimerEvent | null = null;

  constructor() {
    super({ key: 'GameScene' });
  }

  preload() {
    // Load assets
    // this.load.image('key', 'path/to/image.png');
    // this.load.audio('key', 'path/to/audio.mp3');
  }

  create(data?: any) {
    // Initialize game state with defaults if not provided
    this.gameState = data?.gameState || {
      current_level: 1,
      score: 0,
      time_remaining: 60,
      player_position: { x: 1, y: 1 },
      coins_collected: [],
      maze_seed: Math.floor(Math.random() * 1000000)
    };

    // Store maze data if provided, otherwise generate it
    if (data?.mazeData) {
      (this.gameState as any).mazeData = data.mazeData;
    } else {
      const mazeData = generateMaze(this.gameState.maze_seed);
      (this.gameState as any).mazeData = mazeData;
    }

    // Initialize scene elements
    this.createBackground();
    this.renderMaze();
    this.createUI();

    // Set up timer
    this.setupTimer();

    // Set up test seam
    this.setupTestSeam();
  }

  update() {
    // Game loop
    // Update game state, check collisions, etc.
  }

  private createBackground() {
    // Create game background
    const { width, height } = this.cameras.main;
    this.add.rectangle(width / 2, height / 2, width, height, 0x1a1a1a);
  }

  private createUI() {
    // Create basic UI elements
    this.add.text(10, 10, `Level: ${this.gameState.current_level}`, {
      fontSize: '16px',
      color: '#ffffff'
    });

    this.add.text(10, 30, `Score: ${this.gameState.score}`, {
      fontSize: '16px',
      color: '#ffffff'
    });

    this.add.text(10, 50, `Time: ${this.gameState.time_remaining}`, {
      fontSize: '16px',
      color: '#ffffff'
    });
  }

  private renderMaze() {
    const mazeData = (this.gameState as any).mazeData;
    if (!mazeData) return;

    const TILE_SIZE = 16; // 16x16 pixels per tile
    const { grid, width, height, start_position } = mazeData;

    // Calculate offset to center the maze in the game area
    const mazePixelWidth = width * TILE_SIZE;
    const mazePixelHeight = height * TILE_SIZE;
    const offsetX = (this.cameras.main.width - mazePixelWidth) / 2;
    const offsetY = (this.cameras.main.height - mazePixelHeight) / 2;

    // Render each tile
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const tileValue = grid[y][x];
        const pixelX = offsetX + x * TILE_SIZE + TILE_SIZE / 2;
        const pixelY = offsetY + y * TILE_SIZE + TILE_SIZE / 2;

        if (tileValue === 1) {
          // Wall tile - solid block
          this.add.rectangle(pixelX, pixelY, TILE_SIZE, TILE_SIZE, 0x34495e)
            .setStrokeStyle(1, 0x2c3e50);
        } else {
          // Floor tile - passable area
          this.add.rectangle(pixelX, pixelY, TILE_SIZE, TILE_SIZE, 0x95a5a6)
            .setStrokeStyle(1, 0x7f8c8d);
        }
      }
    }

    // Mark start position with different color
    const startPixelX = offsetX + start_position.x * TILE_SIZE + TILE_SIZE / 2;
    const startPixelY = offsetY + start_position.y * TILE_SIZE + TILE_SIZE / 2;
    this.add.rectangle(startPixelX, startPixelY, TILE_SIZE, TILE_SIZE, 0x27ae60)
      .setStrokeStyle(2, 0x229954);
  }

  private setupTimer() {
    // Create countdown timer
    this.timerEvent = this.time.addEvent({
      delay: 1000, // 1 second
      callback: this.updateTimer,
      callbackScope: this,
      loop: true
    });
  }

  private updateTimer() {
    this.gameState.time_remaining--;
    if (this.gameState.time_remaining <= 0) {
      // Time's up - handle game over
      this.timerEvent?.destroy();
      this.gameState.time_remaining = 0;
    }
    // Update UI
    this.updateTimerDisplay();
  }

  private updateTimerDisplay() {
    // Find and update timer text
    const timerText = this.children.getAll().find(child =>
      child instanceof Phaser.GameObjects.Text &&
      (child as Phaser.GameObjects.Text).text.startsWith('Time:')
    ) as Phaser.GameObjects.Text;

    if (timerText) {
      timerText.setText(`Time: ${this.gameState.time_remaining}`);
    }
  }

  private setupTestSeam() {
    const mazeData = (this.gameState as any).mazeData;

    window.__TEST__ = {
      sceneKey: this.scene.key,
      gameState: () => this.gameState,
      commands: {
        getGameState: () => this.gameState,
        getCurrentLevel: () => this.gameState.current_level,
        getScore: () => this.gameState.score,
        getTimeRemaining: () => this.gameState.time_remaining,
        getCoinsCollected: () => this.gameState.coins_collected,
        getMazeSeed: () => this.gameState.maze_seed,
        getMazeData: () => mazeData,
        setTimer: (seconds: number) => {
          this.gameState.time_remaining = seconds;
          this.updateTimerDisplay();
        },
        getMazeDimensions: () => ({
          width: mazeData?.width || 0,
          height: mazeData?.height || 0,
          tileSize: 16
        }),
        getTileAt: (x: number, y: number) => {
          if (!mazeData || x < 0 || x >= mazeData.width || y < 0 || y >= mazeData.height) {
            return null;
          }
          return mazeData.grid[y][x]; // 0 = floor, 1 = wall
        },
        getStartPosition: () => mazeData?.start_position || null,
        getExitPosition: () => mazeData?.exit_position || null,
        getCoinPositions: () => mazeData?.coin_positions || []
      }
    };
  }

  shutdown() {
    // Clean up resources
    if (this.timerEvent) {
      this.timerEvent.destroy();
      this.timerEvent = null;
    }
  }
}