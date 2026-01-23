import Phaser from 'phaser';
import { generateMaze } from '../maze/generator';
import { MazeData, Position, Coin, createNewGameState, GameState, createDefaultSettings } from '../types/game';

export class GameScene extends Phaser.Scene {
  private timeRemaining: number = 60; // 60 seconds for demo
  private score: number = 0;
  private timerText: Phaser.GameObjects.Text | null = null;
  private scoreText: Phaser.GameObjects.Text | null = null;
  private gameTimer: Phaser.Time.TimerEvent | null = null;

  // Maze rendering properties
  private TILE_SIZE = 32;
  private mazeData: MazeData | null = null;
  private gameState: GameState | null = null;

  // Sprite groups for maze entities
  private wallSprites: Phaser.GameObjects.Group | null = null;
  private floorSprites: Phaser.GameObjects.Group | null = null;
  private coinSprites: Phaser.GameObjects.Group | null = null;
  private playerSprite: Phaser.GameObjects.Sprite | null = null;
  private exitSprite: Phaser.GameObjects.Sprite | null = null;

  constructor() {
    super({ key: 'GameScene' });
  }

  preload() {
    // Load maze assets
    this.load.image('wall', 'assets/wall.png');
    this.load.image('floor', 'assets/floor.png');
    this.load.image('coin', 'assets/coin.png');
    this.load.image('exit', 'assets/exit.png');
    this.load.image('player', 'assets/rotations/south.png');
  }

  create() {
    // Set background color for game scene
    this.cameras.main.setBackgroundColor('#0F172A');

    const centerX = this.cameras.main.width / 2;
    const centerY = this.cameras.main.height / 2;

    // HUD Background
    const hudBg = this.add.rectangle(0, 0, this.cameras.main.width, 40, 0x1E293B, 0.8);
    hudBg.setOrigin(0, 0);

    // HUD - Timer (top left with background)
    const timerBg = this.add.rectangle(8, 8, 120, 24, 0x1E293B, 0.8);
    timerBg.setOrigin(0, 0);
    timerBg.setStrokeStyle(1, 0x1E293B, 0.8);

    this.timerText = this.add.text(16, 16, 'Time: 60.00', {
      fontSize: '14px',
      color: '#E6EEF6',
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontStyle: 'bold'
    });

    // HUD - Score (top right with background)
    const scoreBg = this.add.rectangle(this.cameras.main.width - 128, 8, 120, 24, 0x1E293B, 0.8);
    scoreBg.setOrigin(0, 0);
    scoreBg.setStrokeStyle(1, 0x1E293B, 0.8);

    this.scoreText = this.add.text(this.cameras.main.width - 16, 16, 'Coins: 0', {
      fontSize: '14px',
      color: '#FBBF24',
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontStyle: 'bold'
    }).setOrigin(1, 0);

    // Initialize maze data
    this.initializeMaze();

    // Set up input for testing scene transitions
    this.input.keyboard!.on('keydown-SPACE', () => {
      // Simulate winning the game
      this.scene.start('LevelCompleteScene', { score: this.score, isNewHighScore: false });
    });

    this.input.keyboard!.on('keydown-ESC', () => {
      // Simulate losing the game
      this.scene.start('GameOverScene');
    });

    // Start the game timer
    this.startGameTimer();
  }

  update(time: number, delta: number) {
    // Update timer display
    if (this.timerText) {
      const seconds = Math.max(0, this.timeRemaining);
      const minutes = Math.floor(seconds / 60);
      const remainingSeconds = Math.floor(seconds % 60);
      const displayTime = `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
      const color = seconds < 10 ? '#EF4444' : '#E6EEF6'; // Red when < 10 seconds

      this.timerText.setText(`Time: ${displayTime}`);
      this.timerText.setColor(color);
    }

    // TODO: Update player movement, collision detection, coin collection
    // This will be implemented in later tasks

    // Check for game end conditions
    if (this.timeRemaining <= 0) {
      this.gameOver();
    }
  }

  private startGameTimer() {
    this.gameTimer = this.time.addEvent({
      delay: 100, // Update every 100ms for smooth countdown
      callback: () => {
        this.timeRemaining -= 0.1;
        if (this.timeRemaining <= 0) {
          this.timeRemaining = 0;
          if (this.gameTimer) {
            this.gameTimer.destroy();
          }
          this.gameOver();
        }
      },
      callbackScope: this,
      loop: true
    });
  }

  private gameOver() {
    // Stop the timer
    if (this.gameTimer) {
      this.gameTimer.destroy();
      this.gameTimer = null;
    }

    // Transition to game over scene
    this.scene.start('GameOverScene');
  }

  private levelComplete() {
    // Stop the timer
    if (this.gameTimer) {
      this.gameTimer.destroy();
      this.gameTimer = null;
    }

    // Transition to level complete scene
    this.scene.start('LevelCompleteScene', { score: this.score, isNewHighScore: false });
  }

  /**
   * Initialize maze data and game state
   */
  private initializeMaze() {
    // Generate maze
    this.mazeData = generateMaze();

    // Create game state
    this.gameState = createNewGameState(this.mazeData, createDefaultSettings());

    // Initialize sprite groups
    this.wallSprites = this.add.group();
    this.floorSprites = this.add.group();
    this.coinSprites = this.add.group();

    // Load and render maze
    this.loadMazeAssets();
    this.renderMaze();
  }

  /**
   * Load maze assets
   */
  private loadMazeAssets() {
    // Assets are already loaded in public/assets/ folder
    // In a real game, you'd load them here using this.load.image()
  }

  /**
   * Render the complete maze grid and entities
   */
  private renderMaze() {
    if (!this.mazeData || !this.gameState) return;

    // Calculate maze rendering offset to center it
    const mazePixelWidth = this.mazeData.width * this.TILE_SIZE;
    const mazePixelHeight = this.mazeData.height * this.TILE_SIZE;
    const offsetX = (this.cameras.main.width - mazePixelWidth) / 2;
    const offsetY = (this.cameras.main.height - mazePixelHeight) / 2 + 40; // +40 for HUD

    // Render floor and walls
    this.renderGrid(offsetX, offsetY);

    // Render entities
    this.renderEntities(offsetX, offsetY);
  }

  /**
   * Render the maze grid (walls and floors)
   */
  private renderGrid(offsetX: number, offsetY: number) {
    if (!this.mazeData) return;

    for (let y = 0; y < this.mazeData.height; y++) {
      for (let x = 0; x < this.mazeData.width; x++) {
        const pixelX = offsetX + x * this.TILE_SIZE;
        const pixelY = offsetY + y * this.TILE_SIZE;
        const cell = this.mazeData.grid[y][x];

        if (cell === 1) {
          // Wall
          const wallSprite = this.add.image(pixelX, pixelY, 'wall');
          wallSprite.setOrigin(0, 0);
          wallSprite.setDisplaySize(this.TILE_SIZE, this.TILE_SIZE);
          this.wallSprites!.add(wallSprite);
        } else {
          // Floor
          const floorSprite = this.add.image(pixelX, pixelY, 'floor');
          floorSprite.setOrigin(0, 0);
          floorSprite.setDisplaySize(this.TILE_SIZE, this.TILE_SIZE);
          this.floorSprites!.add(floorSprite);
        }
      }
    }
  }

  /**
   * Render maze entities (player, coins, exit)
   */
  private renderEntities(offsetX: number, offsetY: number) {
    if (!this.mazeData || !this.gameState) return;

    // Render coins
    this.renderCoins(offsetX, offsetY);

    // Render exit
    this.renderExit(offsetX, offsetY);

    // Render player
    this.renderPlayer(offsetX, offsetY);
  }

  /**
   * Render coin sprites
   */
  private renderCoins(offsetX: number, offsetY: number) {
    if (!this.mazeData) return;

    this.mazeData.coinPositions.forEach((coin: Coin) => {
      const pixelX = offsetX + coin.position.x * this.TILE_SIZE + this.TILE_SIZE / 2;
      const pixelY = offsetY + coin.position.y * this.TILE_SIZE + this.TILE_SIZE / 2;

      const coinSprite = this.add.image(pixelX, pixelY, 'coin');
      coinSprite.setOrigin(0.5, 0.5);
      coinSprite.setDisplaySize(16, 16); // Smaller coin size
      this.coinSprites!.add(coinSprite);
    });
  }

  /**
   * Render exit sprite
   */
  private renderExit(offsetX: number, offsetY: number) {
    if (!this.mazeData) return;

    const pixelX = offsetX + this.mazeData.endPosition.x * this.TILE_SIZE + this.TILE_SIZE / 2;
    const pixelY = offsetY + this.mazeData.endPosition.y * this.TILE_SIZE + this.TILE_SIZE / 2;

    this.exitSprite = this.add.sprite(pixelX, pixelY, 'exit');
    this.exitSprite.setOrigin(0.5, 0.5);
    this.exitSprite.setDisplaySize(this.TILE_SIZE, this.TILE_SIZE);
  }

  /**
   * Render player sprite
   */
  private renderPlayer(offsetX: number, offsetY: number) {
    if (!this.gameState) return;

    const pixelX = offsetX + this.gameState.playerPosition.x * this.TILE_SIZE + this.TILE_SIZE / 2;
    const pixelY = offsetY + this.gameState.playerPosition.y * this.TILE_SIZE + this.TILE_SIZE / 2;

    // Create player sprite
    this.playerSprite = this.add.sprite(pixelX, pixelY, 'player');
    this.playerSprite.setOrigin(0.5, 0.5);
    this.playerSprite.setDisplaySize(24, 24); // Slightly smaller than tile size
  }

}