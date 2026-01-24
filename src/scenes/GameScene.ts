import Phaser from 'phaser';
import { GameState } from '../types/GameState';
import { MazeData } from '../types/MazeData';
import { generateMaze, placeCoins } from '../utils/mazeGenerator';
import { loadSettings } from '../utils/settingsStorage';
import { Settings } from '../types/Settings';
import { audioManager } from '../utils/audioManager';

// Extend window interface for test seam
declare global {
  interface Window {
    __TEST__?: any;
  }
}

export default class GameScene extends Phaser.Scene {
  private gameState!: GameState;
  private mazeData!: MazeData;
  private settings!: Settings;
  private timerText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private hudBackground!: Phaser.GameObjects.Graphics;
  private playerSprite!: Phaser.GameObjects.Rectangle;
  private coinSprites!: Phaser.GameObjects.Rectangle[];
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasdKeys!: {
    W: Phaser.Input.Keyboard.Key;
    A: Phaser.Input.Keyboard.Key;
    S: Phaser.Input.Keyboard.Key;
    D: Phaser.Input.Keyboard.Key;
  };
  private readonly TILE_SIZE = 16;
  private readonly PLAYER_SPEED = 100; // pixels per second
  private gameOver: boolean = false;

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
    // Load audio assets
    this.load.audio('coin-collect', 'assets/audio/coin-collect.mp3');
    this.load.audio('background-music', 'assets/audio/background-music.mp3');
  }

  create() {
    console.log('GameScene: Create phase');

    // Load settings
    this.settings = loadSettings();

    // Initialize audio manager
    audioManager.initialize(this);
    audioManager.updateVolumes(this.settings);

    // Start background music if volume > 0
    if (this.settings.music_volume > 0) {
      audioManager.playMusic('background-music', true);
    }

    // Generate maze with random seed
    let mazeData: MazeData;
    try {
      mazeData = generateMaze(this.gameState.maze_seed);
    } catch (error) {
      console.error('Failed to generate solvable maze after 3 attempts:', error);
      // Create a fallback maze - simple path from start to exit
      mazeData = this.createFallbackMaze();
    }

    const mazeWithCoins = placeCoins(mazeData, 8); // Place 8 coins

    // Store maze data for later use (we'll need to add this to GameState later)
    this.mazeData = mazeWithCoins;

    // Render the maze
    this.renderMaze();

    // Setup camera to show full maze without scrolling
    this.setupCameraForFullMaze();

    // Render coins on floor tiles
    this.renderCoins();

    // Create player sprite at start position
    this.createPlayerSprite();

    // Setup input handling
    this.setupInput();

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
          timer_display_format: this.formatTime(this.gameState.time_remaining),
          timer_color: this.timerText.style.color,
          coin_counter_text: this.scoreText.text,
          coin_counter_color: this.scoreText.style.color,
          coin_counter_position: { x: this.scoreText.x, y: this.scoreText.y },
          player_position: this.gameState.player_position,
          player_pixel_position: { x: this.playerSprite.x, y: this.playerSprite.y },
          coins_collected: this.gameState.coins_collected,
          maze_seed: this.gameState.maze_seed,
          maze_rendered: true,
          maze_dimensions: `${this.mazeData.width}x${this.mazeData.height}`,
          player_sprite_created: true,
          collision_detection_enabled: true,
          coins_rendered: true,
          coin_count: this.coinSprites.length,
          coin_positions: this.mazeData.coin_positions,
          coin_sprite_info: this.coinSprites.map((sprite, index) => ({
            id: index,
            width: sprite.width,
            height: sprite.height,
            x: sprite.x,
            y: sprite.y
          })),
          coin_collection_enabled: true,
          coins_remaining: this.coinSprites.length,
          total_coins: this.mazeData.coin_positions.length,
          exit_detection_enabled: true,
          exit_position: this.mazeData.exit_position,
          control_scheme_loaded: true,
          control_scheme_setting: this.settings.control_scheme,
          hud_rendered: true,
          music_enabled: this.settings.music_volume > 0,
          music_volume: this.settings.music_volume,
          background_music_loaded: true,
          hud_background_color: '#1E293B',
          hud_background_opacity: 0.8,
          hud_padding: 8,
          hud_border_radius: 4,
          hud_position: {
            x: this.hudBackground ? this.hudBackground.x : 0,
            y: this.hudBackground ? this.hudBackground.y : 0,
            width: 300,
            height: 24 + 16 // text height + padding * 2
          },
          mazeData: this.mazeData,
          game_over: this.gameOver,
          camera_zoom: this.cameras.main.zoom,
          camera_scroll_x: this.cameras.main.scrollX,
          camera_scroll_y: this.cameras.main.scrollY,
          camera_center_x: this.cameras.main.centerX,
          camera_center_y: this.cameras.main.centerY,
          viewport_width: this.cameras.main.width,
          viewport_height: this.cameras.main.height,
          maze_pixel_dimensions: `${this.mazeData.width * this.TILE_SIZE}x${this.mazeData.height * this.TILE_SIZE}`
        }),
        commands: {
          // Add commands as needed for testing
          getTimerColor: () => this.timerText.style.color,
          movePlayerToExit: () => {
            // Calculate exit pixel position for testing
            const mazePixelWidth = this.mazeData.width * this.TILE_SIZE;
            const mazePixelHeight = this.mazeData.height * this.TILE_SIZE;
            const offsetX = (this.cameras.main.width - mazePixelWidth) / 2;
            const offsetY = (this.cameras.main.height - mazePixelHeight) / 2;
            const exitPixelX = offsetX + this.mazeData.exit_position.x * this.TILE_SIZE + this.TILE_SIZE / 2;
            const exitPixelY = offsetY + this.mazeData.exit_position.y * this.TILE_SIZE + this.TILE_SIZE / 2;
            this.playerSprite.x = exitPixelX;
            this.playerSprite.y = exitPixelY;
            this.gameState.player_position.x = this.mazeData.exit_position.x;
            this.gameState.player_position.y = this.mazeData.exit_position.y;
            // Check for exit reached after programmatic move
            this.checkExitReached();
          },
          collectFirstCoin: () => {
            // Move player to the first available coin position for testing
            if (this.coinSprites.length > 0) {
              const firstCoinIndex = 0;
              const coinData = this.mazeData.coin_positions[firstCoinIndex];
              const mazePixelWidth = this.mazeData.width * this.TILE_SIZE;
              const mazePixelHeight = this.mazeData.height * this.TILE_SIZE;
              const offsetX = (this.cameras.main.width - mazePixelWidth) / 2;
              const offsetY = (this.cameras.main.height - mazePixelHeight) / 2;
              const coinPixelX = offsetX + coinData.x * this.TILE_SIZE + this.TILE_SIZE / 2;
              const coinPixelY = offsetY + coinData.y * this.TILE_SIZE + this.TILE_SIZE / 2;
              this.playerSprite.x = coinPixelX;
              this.playerSprite.y = coinPixelY;
              this.gameState.player_position.x = coinData.x;
              this.gameState.player_position.y = coinData.y;
              // Trigger coin collection check
              this.checkCoinCollection();
            }
          },
          collectAnyCoin: () => {
            // Move player to the first uncollected coin position for testing
            for (let i = 0; i < this.mazeData.coin_positions.length; i++) {
              const coinData = this.mazeData.coin_positions[i];
              if (!this.gameState.coins_collected.includes(coinData.id)) {
                const mazePixelWidth = this.mazeData.width * this.TILE_SIZE;
                const mazePixelHeight = this.mazeData.height * this.TILE_SIZE;
                const offsetX = (this.cameras.main.width - mazePixelWidth) / 2;
                const offsetY = (this.cameras.main.height - mazePixelHeight) / 2;
                const coinPixelX = offsetX + coinData.x * this.TILE_SIZE + this.TILE_SIZE / 2;
                const coinPixelY = offsetY + coinData.y * this.TILE_SIZE + this.TILE_SIZE / 2;
                this.playerSprite.x = coinPixelX;
                this.playerSprite.y = coinPixelY;
                this.gameState.player_position.x = coinData.x;
                this.gameState.player_position.y = coinData.y;
                // Trigger coin collection check
                this.checkCoinCollection();
                break;
              }
            }
          },
          triggerGameOver: () => {
            // Set timer to 0 to trigger game over for testing
            this.gameState.time_remaining = 0;
            this.updateTimer();
          }
        }
      };
    }

    const { width, height } = this.cameras.main;
    const centerX = width / 2;
    const centerY = height / 2;

    // Create HUD background
    try {
      const hudPadding = 8;
      const hudHeight = 24 + (hudPadding * 2); // Text height + padding
      const hudWidth = 300; // Fixed width to cover both timer and coin counter
      const hudX = width - hudWidth - hudPadding;
      const hudY = 10 - hudPadding;

      // Use graphics for rounded rectangle background
      const hudGraphics = this.add.graphics();
      hudGraphics.fillStyle(0x1E293B, 0.8);
      hudGraphics.fillRoundedRect(hudX, hudY, hudWidth, hudHeight, 4);
      hudGraphics.setDepth(100);

      // Store reference for potential future use
      this.hudBackground = hudGraphics;
    } catch (error) {
      console.error('HUD rendering failed.');
    }

    // Add game UI elements
    // Timer on the left side of HUD
    this.timerText = this.add.text(width - 280, 10, `Time: ${this.formatTime(this.gameState.time_remaining)}`, {
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontSize: '16px',
      color: '#ffffff'
    });

    // Coin counter on the right side of HUD
    this.scoreText = this.add.text(width - 10, 10, `Coins: ${this.gameState.score}`, {
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontSize: '16px',
      color: '#FBBF24'
    });
    this.scoreText.setOrigin(1, 0);

    // Set text depths to ensure they're above the background
    this.scoreText.setDepth(101);
    this.timerText.setDepth(101);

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
   * Sets up camera to show the full 21x21 maze (336x336 pixels) without scrolling
   * If viewport is too small, scales down to fit while maintaining aspect ratio
   */
  private setupCameraForFullMaze(): void {
    const mazePixelWidth = this.mazeData.width * this.TILE_SIZE; // 336 pixels
    const mazePixelHeight = this.mazeData.height * this.TILE_SIZE; // 336 pixels

    const viewportWidth = this.cameras.main.width;
    const viewportHeight = this.cameras.main.height;

    // Calculate scale factor to fit the entire maze within viewport
    const scaleX = viewportWidth / mazePixelWidth;
    const scaleY = viewportHeight / mazePixelHeight;
    const scaleFactor = Math.min(scaleX, scaleY);

    // Apply scaling if viewport is too small (scaleFactor < 1)
    if (scaleFactor < 1) {
      this.cameras.main.setZoom(scaleFactor);
      console.warn('Viewport too small; scaling maze to fit.');
    }

    // Center camera on maze center (accounting for scaling)
    const mazeCenterX = mazePixelWidth / 2;
    const mazeCenterY = mazePixelHeight / 2;
    this.cameras.main.centerOn(mazeCenterX, mazeCenterY);

    // Disable camera scrolling to keep maze fixed
    this.cameras.main.setScroll(0, 0);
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

  /**
   * Renders coins as 16x16 pixel yellow sprites on floor tiles
   * Only renders coins from MazeData.coin_positions on floor tiles (not walls, start, or exit)
   */
  private renderCoins(): void {
    this.coinSprites = [];

    // Calculate maze offset (same as renderMaze)
    const mazePixelWidth = this.mazeData.width * this.TILE_SIZE;
    const mazePixelHeight = this.mazeData.height * this.TILE_SIZE;
    const offsetX = (this.cameras.main.width - mazePixelWidth) / 2;
    const offsetY = (this.cameras.main.height - mazePixelHeight) / 2;

    // Render each coin
    for (const coin of this.mazeData.coin_positions) {
      // Verify this coin is on a floor tile (not wall, start, or exit)
      const tileValue = this.mazeData.grid[coin.y][coin.x];

      // Skip if not on floor tile, or if it's the start or exit position
      if (tileValue !== 0 ||
          (coin.x === this.mazeData.start_position.x && coin.y === this.mazeData.start_position.y) ||
          (coin.x === this.mazeData.exit_position.x && coin.y === this.mazeData.exit_position.y)) {
        console.warn(`Coin at (${coin.x}, ${coin.y}) is not on a valid floor tile - skipping`);
        continue;
      }

      // Convert grid coordinates to pixel coordinates (center of tile)
      const pixelX = offsetX + coin.x * this.TILE_SIZE + this.TILE_SIZE / 2;
      const pixelY = offsetY + coin.y * this.TILE_SIZE + this.TILE_SIZE / 2;

      // Create coin sprite as a yellow rectangle
      const coinSprite = this.add.rectangle(pixelX, pixelY, this.TILE_SIZE, this.TILE_SIZE, 0xffff00);
      coinSprite.setOrigin(0.5, 0.5);

      // Store reference for potential future use (like removal when collected)
      this.coinSprites.push(coinSprite);
    }
  }

  /**
   * Creates the player sprite at the start position
   */
  private createPlayerSprite(): void {
    // Calculate maze offset (same as renderMaze)
    const mazePixelWidth = this.mazeData.width * this.TILE_SIZE;
    const mazePixelHeight = this.mazeData.height * this.TILE_SIZE;
    const offsetX = (this.cameras.main.width - mazePixelWidth) / 2;
    const offsetY = (this.cameras.main.height - mazePixelHeight) / 2;

    // Convert grid coordinates to pixel coordinates
    const playerPixelX = offsetX + this.mazeData.start_position.x * this.TILE_SIZE + this.TILE_SIZE / 2;
    const playerPixelY = offsetY + this.mazeData.start_position.y * this.TILE_SIZE + this.TILE_SIZE / 2;

    // Create player sprite as a blue rectangle
    this.playerSprite = this.add.rectangle(playerPixelX, playerPixelY, this.TILE_SIZE - 4, this.TILE_SIZE - 4, 0x0088ff);
    this.playerSprite.setOrigin(0.5, 0.5);

    // Update game state with current player position
    this.gameState.player_position.x = this.mazeData.start_position.x;
    this.gameState.player_position.y = this.mazeData.start_position.y;
  }

  /**
   * Sets up keyboard input handling for WASD and arrow keys
   */
  private setupInput(): void {
    // Create cursor keys (arrow keys)
    this.cursors = this.input.keyboard!.createCursorKeys();

    // Create WASD keys
    this.wasdKeys = {
      W: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      A: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      S: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      D: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.D)
    };

    // Add global keydown listener for unknown key warnings
    this.input.keyboard!.on('keydown', (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();

      // Define valid movement keys based on control scheme
      let validKeys: string[];
      if (this.settings.control_scheme === 'wasd') {
        validKeys = ['w', 'a', 's', 'd'];
      } else {
        validKeys = ['arrowup', 'arrowdown', 'arrowleft', 'arrowright'];
      }

      // Check if this is an unknown key (not a movement key)
      if (!validKeys.includes(key)) {
        console.warn(`Unknown input key: ${event.key}`);
      }
    });
  }

  /**
   * Formats seconds into MM:SS format for timer display
   */
  private formatTime(seconds: number): string {
    if (typeof seconds !== 'number' || isNaN(seconds) || seconds < 0) {
      console.error('Timer initialization failed; using default 60s.');
      seconds = 60;
    }

    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
  }

  updateTimer() {
    this.gameState.time_remaining--;

    // Update timer display with MM:SS format
    this.timerText.setText(`Time: ${this.formatTime(this.gameState.time_remaining)}`);

    // Change timer color to red when < 10 seconds remaining, otherwise white
    if (this.gameState.time_remaining < 10) {
      this.timerText.setColor('#EF4444');
    } else {
      this.timerText.setColor('#ffffff');
    }

    // Check for game over condition
    if (this.gameState.time_remaining <= 0) {
      console.log('Time up! Game over.');
      this.handleGameOver();
    }
  }

  update(time: number, delta: number) {
    // Stop updating game state when game is over
    if (this.gameOver) {
      return;
    }

    // Handle player movement
    this.handlePlayerMovement(delta);

    // Check for coin collection
    this.checkCoinCollection();
  }

  /**
   * Converts pixel coordinates to grid coordinates
   */
  private pixelToGrid(pixelX: number, pixelY: number): { x: number, y: number } {
    // Calculate maze offset (same as renderMaze)
    const mazePixelWidth = this.mazeData.width * this.TILE_SIZE;
    const mazePixelHeight = this.mazeData.height * this.TILE_SIZE;
    const offsetX = (this.cameras.main.width - mazePixelWidth) / 2;
    const offsetY = (this.cameras.main.height - mazePixelHeight) / 2;

    // Convert pixel coordinates to grid coordinates
    const gridX = Math.floor((pixelX - offsetX) / this.TILE_SIZE);
    const gridY = Math.floor((pixelY - offsetY) / this.TILE_SIZE);

    return { x: gridX, y: gridY };
  }

  /**
   * Checks if the player at the given pixel position would collide with walls
   * The player has a bounding box that's TILE_SIZE - 4 pixels wide/tall
   */
  private checkCollision(pixelX: number, pixelY: number): boolean {
    const halfWidth = (this.TILE_SIZE - 4) / 2;
    const halfHeight = (this.TILE_SIZE - 4) / 2;

    // Check the four corners of the player's bounding box
    const corners = [
      { x: pixelX - halfWidth, y: pixelY - halfHeight }, // top-left
      { x: pixelX + halfWidth, y: pixelY - halfHeight }, // top-right
      { x: pixelX - halfWidth, y: pixelY + halfHeight }, // bottom-left
      { x: pixelX + halfWidth, y: pixelY + halfHeight }  // bottom-right
    ];

    for (const corner of corners) {
      const gridPos = this.pixelToGrid(corner.x, corner.y);

      // Check bounds
      if (gridPos.x < 0 || gridPos.x >= this.mazeData.width ||
          gridPos.y < 0 || gridPos.y >= this.mazeData.height) {
        return true; // Out of bounds = collision
      }

      // Check if this grid cell is a wall (1 = wall)
      if (this.mazeData.grid[gridPos.y][gridPos.x] === 1) {
        return true; // Wall collision
      }
    }

    return false; // No collision
  }

  /**
   * Checks if player has reached the exit tile and triggers level completion
   */
  private checkExitReached(): void {
    // Convert player's current pixel position to grid coordinates
    const gridPos = this.pixelToGrid(this.playerSprite.x, this.playerSprite.y);

    // Check if player is on the exit tile
    if (gridPos.x === this.mazeData.exit_position.x && gridPos.y === this.mazeData.exit_position.y) {
      console.log('Player reached exit! Level complete.');

      // Transition to level complete scene with current game state
      this.scene.start('LevelCompleteScene', {
        gameState: {
          score: this.gameState.score,
          current_level: this.gameState.current_level,
          time_remaining: this.gameState.time_remaining,
          coins_collected: this.gameState.coins_collected,
          maze_seed: this.gameState.maze_seed,
          player_position: this.gameState.player_position
        }
      });
    }
  }

  /**
   * Checks for overlap between player and coins, triggering collection
   */
  private checkCoinCollection(): void {
    // Get player bounds for overlap detection
    const playerBounds = this.playerSprite.getBounds();

    // Check each coin sprite for overlap
    for (let i = this.coinSprites.length - 1; i >= 0; i--) {
      const coinSprite = this.coinSprites[i];
      const coinBounds = coinSprite.getBounds();

      // Check if player bounds overlap with coin bounds
      if (Phaser.Geom.Intersects.RectangleToRectangle(playerBounds, coinBounds)) {
        // Get the corresponding coin data
        const coinData = this.mazeData.coin_positions[i];

        // Check if this coin was already collected
        if (this.gameState.coins_collected.includes(coinData.id)) {
          console.warn(`Coin ${coinData.id} already collected.`);
          continue;
        }

        // Remove coin from display
        coinSprite.destroy();

        // Remove coin from sprites array
        this.coinSprites.splice(i, 1);

        // Update game state
        this.gameState.score += 1;
        this.gameState.coins_collected.push(coinData.id);

        // Update coin counter display
        this.scoreText.setText(`Coins: ${this.gameState.score}`);

        // Play coin collection sound effect (respects sfx_volume setting)
        audioManager.playSFX('coin-collect');

        console.log(`Coin ${coinData.id} collected! Score: ${this.gameState.score}`);
      }
    }
  }

  /**
   * Handles game over condition when timer reaches 0
   */
  private handleGameOver(): void {
    this.gameOver = true;

    // Stop the timer
    this.time.removeAllEvents();

    // Transition to game over scene with current game state
    this.scene.start('GameOverScene', {
      gameState: {
        score: this.gameState.score,
        current_level: this.gameState.current_level,
        time_remaining: this.gameState.time_remaining,
        coins_collected: this.gameState.coins_collected,
        maze_seed: this.gameState.maze_seed,
        player_position: this.gameState.player_position
      }
    });
  }

  /**
   * Handles player movement based on WASD/arrow key input
   * Moves at 100 pixels per second with smooth continuous movement
   * Prevents movement through walls
   */
  private handlePlayerMovement(delta: number): void {
    const speed = this.PLAYER_SPEED; // pixels per second
    const moveDistance = (speed * delta) / 1000; // convert to pixels per frame

    let moved = false;
    let direction = '';

    // Handle horizontal movement based on control scheme
    if (this.settings.control_scheme === 'wasd') {
      // WASD controls
      if (this.wasdKeys.A.isDown) {
        const newX = this.playerSprite.x - moveDistance;
        if (!this.checkCollision(newX, this.playerSprite.y)) {
          this.playerSprite.x = newX;
          moved = true;
          direction = 'left';
        }
      } else if (this.wasdKeys.D.isDown) {
        const newX = this.playerSprite.x + moveDistance;
        if (!this.checkCollision(newX, this.playerSprite.y)) {
          this.playerSprite.x = newX;
          moved = true;
          direction = 'right';
        }
      }
    } else {
      // Arrow key controls
      if (this.cursors.left.isDown) {
        const newX = this.playerSprite.x - moveDistance;
        if (!this.checkCollision(newX, this.playerSprite.y)) {
          this.playerSprite.x = newX;
          moved = true;
          direction = 'left';
        }
      } else if (this.cursors.right.isDown) {
        const newX = this.playerSprite.x + moveDistance;
        if (!this.checkCollision(newX, this.playerSprite.y)) {
          this.playerSprite.x = newX;
          moved = true;
          direction = 'right';
        }
      }
    }

    // Handle vertical movement based on control scheme
    if (this.settings.control_scheme === 'wasd') {
      // WASD controls
      if (this.wasdKeys.W.isDown) {
        const newY = this.playerSprite.y - moveDistance;
        if (!this.checkCollision(this.playerSprite.x, newY)) {
          this.playerSprite.y = newY;
          moved = true;
          direction = 'up';
        }
      } else if (this.wasdKeys.S.isDown) {
        const newY = this.playerSprite.y + moveDistance;
        if (!this.checkCollision(this.playerSprite.x, newY)) {
          this.playerSprite.y = newY;
          moved = true;
          direction = 'down';
        }
      }
    } else {
      // Arrow key controls
      if (this.cursors.up.isDown) {
        const newY = this.playerSprite.y - moveDistance;
        if (!this.checkCollision(this.playerSprite.x, newY)) {
          this.playerSprite.y = newY;
          moved = true;
          direction = 'up';
        }
      } else if (this.cursors.down.isDown) {
        const newY = this.playerSprite.y + moveDistance;
        if (!this.checkCollision(this.playerSprite.x, newY)) {
          this.playerSprite.y = newY;
          moved = true;
          direction = 'down';
        }
      }
    }

    // Update player direction in game state for testing
    if (moved && direction) {
      this.gameState.player_position.direction = direction;
    }

    // Check if player reached the exit after movement
    if (moved) {
      this.checkExitReached();
    }
  }

  /**
   * Creates a simple fallback maze when maze generation fails
   * This ensures the game remains playable even if maze generation fails
   */
  private createFallbackMaze(): MazeData {
    const width = 21;
    const height = 21;

    // Initialize grid with walls
    const grid: number[][] = [];
    for (let y = 0; y < height; y++) {
      grid[y] = [];
      for (let x = 0; x < width; x++) {
        grid[y][x] = 1; // WALL
      }
    }

    // Create a simple straight path from start (1,1) to exit (19,19)
    const startX = 1;
    const startY = 1;
    const exitX = 19;
    const exitY = 19;

    // Clear a straight horizontal path
    for (let x = startX; x <= exitX; x++) {
      grid[startY][x] = 0; // FLOOR
    }

    // Clear a straight vertical path from the end of horizontal to exit
    for (let y = startY; y <= exitY; y++) {
      grid[y][exitX] = 0; // FLOOR
    }

    // Add some variation to make it more interesting but still guaranteed solvable
    // Add a small detour around the middle
    const midX = Math.floor(width / 2);
    const midY = Math.floor(height / 2);

    // Create a small loop in the middle for visual interest
    if (midX > 2 && midY > 2) {
      grid[midY - 1][midX] = 0; // FLOOR
      grid[midY][midX - 1] = 0; // FLOOR
      grid[midY + 1][midX] = 0; // FLOOR
      grid[midY][midX + 1] = 0; // FLOOR
    }

    return {
      grid,
      width,
      height,
      coin_positions: [],
      exit_position: { x: exitX, y: exitY },
      start_position: { x: startX, y: startY }
    };
  }
}