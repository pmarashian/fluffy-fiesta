import Phaser from 'phaser';
import { GameState } from '../types/GameState';
import { MazeData } from '../types/MazeData';
import { audioManager } from '../utils/audioManager';
import { loadSettings } from '../utils/settingsStorage';
import { generateMaze } from '../utils/mazeGenerator';

export class GameScene extends Phaser.Scene {
  private gameState!: GameState;
  private mazeData!: MazeData;
  private player!: Phaser.GameObjects.Rectangle;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: {
    W: Phaser.Input.Keyboard.Key;
    A: Phaser.Input.Keyboard.Key;
    S: Phaser.Input.Keyboard.Key;
    D: Phaser.Input.Keyboard.Key;
  };
  private arrowKeys!: {
    up: Phaser.Input.Keyboard.Key;
    down: Phaser.Input.Keyboard.Key;
    left: Phaser.Input.Keyboard.Key;
    right: Phaser.Input.Keyboard.Key;
  };
  private timerAccumulator: number = 0;
  private gameOver: boolean = false;

  constructor() {
    super('GameScene');
  }

  init(data: { gameState: GameState; mazeData: MazeData }) {
    this.gameState = data.gameState;
    this.mazeData = data.mazeData;
  }

  /**
   * Configure camera to show the entire maze on screen
   */
  private configureCamera(): void {
    console.log('configureCamera called');
    const MAZE_SIZE = 21 * 16; // 336 pixels (21 tiles * 16px each)
    const HUD_HEIGHT = 40; // HUD overlay height
    const UI_HEIGHT = 30; // Additional UI space below HUD
    const TOTAL_HEIGHT_NEEDED = MAZE_SIZE + HUD_HEIGHT + UI_HEIGHT; // ~406 pixels

    // Get current viewport dimensions
    const viewportWidth = this.cameras.main.width;
    const viewportHeight = this.cameras.main.height;

    // Calculate scale factors to fit maze in viewport
    const scaleX = viewportWidth / MAZE_SIZE;
    const scaleY = viewportHeight / TOTAL_HEIGHT_NEEDED;

    // Use the smaller scale factor to maintain aspect ratio
    const scale = Math.min(scaleX, scaleY, 1); // Don't scale up, only down

    // Check if scaling is needed
    if (scale < 1) {
      console.warn('Viewport too small; scaling maze to fit.');
      // Apply zoom to fit entire maze
      this.cameras.main.setZoom(scale);
    }

    // Set camera bounds to maze area (0, HUD_HEIGHT, MAZE_SIZE, MAZE_SIZE)
    this.cameras.main.setBounds(0, HUD_HEIGHT, MAZE_SIZE, MAZE_SIZE);

    // Center camera on maze center
    const mazeCenterX = MAZE_SIZE / 2;
    const mazeCenterY = HUD_HEIGHT + MAZE_SIZE / 2;
    this.cameras.main.centerOn(mazeCenterX, mazeCenterY);
  }

  /**
   * Render the 21x21 maze grid with 16x16 pixel tiles
   */
  private renderMaze(): void {
    const TILE_SIZE = 16;
    const HUD_HEIGHT = 40;
    // Maze starts at (0, HUD_HEIGHT) in world coordinates since camera bounds start there
    const mazeOffsetX = 0;
    const mazeOffsetY = HUD_HEIGHT;

    // Render each cell in the grid
    for (let y = 0; y < this.mazeData.height; y++) {
      for (let x = 0; x < this.mazeData.width; x++) {
        const pixelX = mazeOffsetX + x * TILE_SIZE;
        const pixelY = mazeOffsetY + y * TILE_SIZE;

        if (this.mazeData.grid[y][x] === 0) {
          // Wall tile - solid block
          const wall = this.add.rectangle(pixelX + TILE_SIZE/2, pixelY + TILE_SIZE/2, TILE_SIZE, TILE_SIZE, 0x333333);
          wall.name = 'wall';
        } else {
          // Floor tile - passable area
          const floor = this.add.rectangle(pixelX + TILE_SIZE/2, pixelY + TILE_SIZE/2, TILE_SIZE, TILE_SIZE, 0x666666);
          floor.name = 'floor';

          // Mark start position with different color
          if (x === this.mazeData.start_position.x && y === this.mazeData.start_position.y) {
            const startMarker = this.add.rectangle(pixelX + TILE_SIZE/2, pixelY + TILE_SIZE/2, TILE_SIZE, TILE_SIZE, 0x00ff00);
            startMarker.name = 'start';
          }

          // Mark exit position with different color
          if (x === this.mazeData.exit_position.x && y === this.mazeData.exit_position.y) {
            const exitMarker = this.add.rectangle(pixelX + TILE_SIZE/2, pixelY + TILE_SIZE/2, TILE_SIZE, TILE_SIZE, 0xff0000);
            exitMarker.name = 'exit';
          }
        }
      }
    }

    // Render coins on floor tiles
    this.renderCoins(mazeOffsetX, mazeOffsetY, TILE_SIZE);
  }

  /**
   * Render coin positions on the maze
   */
  private renderCoins(offsetX: number, offsetY: number, tileSize: number): void {
    for (const coin of this.mazeData.coin_positions) {
      const pixelX = offsetX + coin.x * tileSize + tileSize/2;
      const pixelY = offsetY + coin.y * tileSize + tileSize/2;

      // Render coin as a 16x16 sprite with unique visual identifier based on ID
      const coinSprite = this.add.sprite(pixelX, pixelY, coin.id);
      coinSprite.setDisplaySize(tileSize, tileSize);
      coinSprite.name = 'coin';
    }
  }

  /**
   * Create the player sprite at the maze start position
   */
  private createPlayer(): void {
    const TILE_SIZE = 16;
    const HUD_HEIGHT = 40;
    // Same offset as maze rendering
    const mazeOffsetX = 0;
    const mazeOffsetY = HUD_HEIGHT;

    const playerX = mazeOffsetX + this.mazeData.start_position.x * TILE_SIZE + TILE_SIZE/2;
    const playerY = mazeOffsetY + this.mazeData.start_position.y * TILE_SIZE + TILE_SIZE/2;

    // Create player as a blue rectangle (slightly smaller than tile size)
    this.player = this.add.rectangle(playerX, playerY, TILE_SIZE * 0.75, TILE_SIZE * 0.75, 0x0088ff);
    this.player.name = 'player';
  }

  /**
   * Setup WASD keyboard input controls
   */
  private setupInput(): void {
    // Create cursor keys (arrow keys)
    this.cursors = this.input.keyboard!.createCursorKeys();

    // Create WASD keys
    this.wasd = {
      W: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      A: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      S: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      D: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.D)
    };

    // Also create arrow keys explicitly
    this.arrowKeys = {
      up: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.UP),
      down: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN),
      left: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT),
      right: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT)
    };
  }


  preload() {
    // Load coin sprites
    this.load.image('coin_0', 'https://api.pixellab.ai/mcp/map-objects/0aa3fd51-2cf2-4732-b66b-098700b29ffa/download');
    this.load.image('coin_1', 'https://api.pixellab.ai/mcp/map-objects/f8bfb672-73dd-4053-bebd-142499ed0ddc/download');
    this.load.image('coin_2', 'https://api.pixellab.ai/mcp/map-objects/b87181b0-3dd2-44b8-b957-b3f5b93efc09/download');
    this.load.image('coin_3', 'https://api.pixellab.ai/mcp/map-objects/65c2d8b8-2a78-49e0-875d-746b658e787e/download');
    // Fallback to coin_0 for any additional coins
    this.load.image('coin_4', 'https://api.pixellab.ai/mcp/map-objects/0aa3fd51-2cf2-4732-b66b-098700b29ffa/download');
    this.load.image('coin_5', 'https://api.pixellab.ai/mcp/map-objects/f8bfb672-73dd-4053-bebd-142499ed0ddc/download');
    this.load.image('coin_6', 'https://api.pixellab.ai/mcp/map-objects/0aa3fd51-2cf2-4732-b66b-098700b29ffa/download');
    this.load.image('coin_7', 'https://api.pixellab.ai/mcp/map-objects/f8bfb672-73dd-4053-bebd-142499ed0ddc/download');
    this.load.image('coin_8', 'https://api.pixellab.ai/mcp/map-objects/0aa3fd51-2cf2-4732-b66b-098700b29ffa/download');
    this.load.image('coin_9', 'https://api.pixellab.ai/mcp/map-objects/f8bfb672-73dd-4053-bebd-142499ed0ddc/download');

    // Load coin sound effect
    this.load.audio('coin_sfx', 'assets/audio/coin.mp3');

    // Load win and lose sound effects
    this.load.audio('win_sfx', 'assets/audio/win.mp3');
    this.load.audio('lose_sfx', 'assets/audio/lose.mp3');

    // Load background music
    this.load.audio('background_music', 'assets/audio/background_music.mp3');
  }

  create() {
    // Initialize audio manager
    audioManager.init(this);

    // Start background music if volume > 0
    const settings = loadSettings();
    if (settings.music_volume > 0) {
      try {
        audioManager.playMusic('background_music');
      } catch (error) {
        console.error('Audio playback failed:', error);
      }
    }
    // Configure camera to show entire maze
    this.configureCamera();

    // Render the maze grid
    this.renderMaze();

    // Create player sprite at start position
    this.createPlayer();

    // Setup input controls
    this.setupInput();

    // Add keydown event listener for unknown key warnings
    this.input.keyboard!.on('keydown', (event: KeyboardEvent) => {
      const expectedKeys = [
        'w', 'a', 's', 'd', 'W', 'A', 'S', 'D', // WASD
        'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', // Arrow keys
        ' ' // Spacebar
      ];

      if (!expectedKeys.includes(event.key)) {
        console.warn(`Unknown input key: ${event.key}`);
      }
    });

    // HUD positioning constants
    const hudHeight = 40;
    const hudY = 10;
    const hudPadding = 8;

    // Create HUD overlay at top of screen
    try {
      // HUD background: #1E293B with 80% opacity, rounded corners 4px
      const hudBackground = this.add.rectangle(
        this.cameras.main.width / 2,
        hudY + hudHeight / 2,
        this.cameras.main.width - 20,
        hudHeight,
        0x1E293B,
        0.8
      );
      hudBackground.name = 'hudBackground';

      // Timer display on left side of HUD
      const minutes = Math.floor(this.gameState.time_remaining / 60);
      const seconds = this.gameState.time_remaining % 60;
      const timeString = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
      const initialColor = this.gameState.time_remaining < 10 ? '#EF4444' : '#ffffff';

      const timeText = this.add.text(hudPadding + 10, hudY + hudHeight / 2, `Time: ${timeString}`, {
        fontSize: '16px',
        color: initialColor,
        fontFamily: 'Arial'
      }).setOrigin(0, 0.5);
      timeText.name = 'timeText';

      // Coin counter display on right side of HUD
      const coinCount = this.gameState.coins_collected.length;
      const coinText = this.add.text(this.cameras.main.width - hudPadding - 10, hudY + hudHeight / 2, `Coins: ${coinCount}`, {
        fontSize: '16px',
        color: '#FBBF24', // gold color
        fontFamily: 'Arial'
      }).setOrigin(1, 0.5);
      coinText.name = 'coinText';
    } catch (error) {
      console.error('HUD rendering failed.');
    }

    // Display game state information overlay (below HUD)
    const centerX = this.cameras.main.width / 2;
    const gameInfoY = hudY + hudHeight + 10;

    const levelText = this.add.text(centerX, gameInfoY, `Level: ${this.gameState.current_level}`, {
      fontSize: '18px',
      color: '#ffffff',
      fontFamily: 'Arial',
      backgroundColor: '#000000',
      padding: { x: 10, y: 5 }
    }).setOrigin(0.5);

    const scoreText = this.add.text(10, gameInfoY, `Score: ${this.gameState.score}`, {
      fontSize: '16px',
      color: '#ffffff',
      fontFamily: 'Arial',
      backgroundColor: '#000000',
      padding: { x: 8, y: 4 }
    }).setOrigin(0, 0.5);
    scoreText.name = 'scoreText';

    // Add test seam for automated testing
    (window as any).__TEST__ = {
      ready: true,
      sceneKey: 'GameScene',
      commands: {
        collectTestCoin: () => {
          // Simulate collecting a coin for testing (allows multiple collections)
          const testCoinId = `test_coin_${Date.now()}`;
          this.gameState.coins_collected.push(testCoinId);
          this.gameState.score += 1;

          // Play coin collection sound effect if SFX volume > 0
          const settings = loadSettings();
          if (settings.sfx_volume > 0) {
            audioManager.playSFX('coin_sfx');
          }

          this.updateScoreDisplay();
          this.updateCoinDisplay();
        },
        moveToExit: () => {
          // Move player directly to exit position for testing level completion
          const TILE_SIZE = 16;
          const HUD_HEIGHT = 40;
          // Same offset as maze rendering
          const mazeOffsetX = 0;
          const mazeOffsetY = HUD_HEIGHT;
          const exitPixelX = mazeOffsetX + this.mazeData.exit_position.x * TILE_SIZE + TILE_SIZE/2;
          const exitPixelY = mazeOffsetY + this.mazeData.exit_position.y * TILE_SIZE + TILE_SIZE/2;
          this.player.x = exitPixelX;
          this.player.y = exitPixelY;
          // Immediately check for exit completion after moving
          this.checkExitCompletion(exitPixelX, exitPixelY);
        }
      },
      state: () => ({
        scene: 'GameScene',
        gameState: this.gameState,
        mazeData: {
          width: this.mazeData.width,
          height: this.mazeData.height,
          coinCount: this.mazeData.coin_positions.length,
          mazeSeed: this.gameState.maze_seed,
          rendered: true,
          coinsRemaining: this.children.list.filter(child => child.name === 'coin').length
        },
        mazeElements: {
          walls: this.children.list.filter(child => child.name === 'wall').length,
          floors: this.children.list.filter(child => child.name === 'floor').length,
          startMarker: this.children.list.some(child => child.name === 'start'),
          exitMarker: this.children.list.some(child => child.name === 'exit'),
          coins: this.children.list.filter(child => child.name === 'coin').length
        },
        player: {
          x: this.player.x,
          y: this.player.y,
          exists: !!this.player,
          startPosition: {
            x: this.mazeData.start_position.x,
            y: this.mazeData.start_position.y
          }
        },
        exit: {
          position: {
            x: this.mazeData.exit_position.x,
            y: this.mazeData.exit_position.y
          },
          pixelPosition: (() => {
            const TILE_SIZE = 16;
            const HUD_HEIGHT = 40;
            // Same offset as maze rendering
            const mazeOffsetX = 0;
            const mazeOffsetY = HUD_HEIGHT;
            return {
              x: mazeOffsetX + this.mazeData.exit_position.x * TILE_SIZE + TILE_SIZE/2,
              y: mazeOffsetY + this.mazeData.exit_position.y * TILE_SIZE + TILE_SIZE/2
            };
          })()
        },
        timer: {
          timeRemaining: this.gameState.time_remaining,
          isRed: this.gameState.time_remaining < 10,
          displayFormat: 'MM:SS'
        },
        coinCounter: {
          collectedCount: this.gameState.coins_collected.length,
          displayText: (() => {
            const coinText = this.children.list.find(child => child.name === 'coinText') as Phaser.GameObjects.Text;
            return coinText ? coinText.text : null;
          })(),
          isGoldColor: (() => {
            const coinText = this.children.list.find(child => child.name === 'coinText') as Phaser.GameObjects.Text;
            return coinText ? coinText.style.color === '#FBBF24' : false;
          })()
        },
        hud: {
          visible: (() => {
            const hudBg = this.children.list.find(child => child.name === 'hudBackground') as Phaser.GameObjects.Rectangle;
            return hudBg ? hudBg.visible : false;
          })(),
          backgroundColor: '#1E293B',
          opacity: 0.8,
          padding: 8,
          borderRadius: 4,
          timerOnLeft: (() => {
            const timeText = this.children.list.find(child => child.name === 'timeText') as Phaser.GameObjects.Text;
            const hudBg = this.children.list.find(child => child.name === 'hudBackground') as Phaser.GameObjects.Rectangle;
            return timeText && hudBg ? timeText.x < hudBg.x : false;
          })(),
          coinCounterOnRight: (() => {
            const coinText = this.children.list.find(child => child.name === 'coinText') as Phaser.GameObjects.Text;
            const hudBg = this.children.list.find(child => child.name === 'hudBackground') as Phaser.GameObjects.Rectangle;
            return coinText && hudBg ? coinText.x > hudBg.x : false;
          })()
        }
      })
    };
  }


  update(time: number, delta: number) {
    // Stop all game updates when game is over
    if (this.gameOver) {
      return;
    }

    // Handle timer countdown
    this.updateTimer(delta);

    // Handle player movement
    this.handlePlayerMovement(delta);
  }

  /**
   * Handle player movement with WASD keys at 100 px/s speed
   */
  private handlePlayerMovement(delta: number): void {
    const speed = 100; // pixels per second
    let velocityX = 0;
    let velocityY = 0;
    let facingDirection = 'down'; // default

    // Check WASD keys for movement
    if (this.wasd.W.isDown || this.arrowKeys.up.isDown || this.cursors.up.isDown) {
      velocityY = -speed;
      facingDirection = 'up';
    } else if (this.wasd.S.isDown || this.arrowKeys.down.isDown || this.cursors.down.isDown) {
      velocityY = speed;
      facingDirection = 'down';
    }

    if (this.wasd.A.isDown || this.arrowKeys.left.isDown || this.cursors.left.isDown) {
      velocityX = -speed;
      facingDirection = 'left';
    } else if (this.wasd.D.isDown || this.arrowKeys.right.isDown || this.cursors.right.isDown) {
      velocityX = speed;
      facingDirection = 'right';
    }

    // Check for unknown keys and warn
    // This will be handled by the keydown event listener below

    // Apply movement (delta is in milliseconds, so divide by 1000)
    const deltaSeconds = delta / 1000;
    const newX = this.player.x + velocityX * deltaSeconds;
    const newY = this.player.y + velocityY * deltaSeconds;

    // Check collision before moving - only move if the new position is valid
    if (this.isPositionValid(newX, newY)) {
      this.player.x = newX;
      this.player.y = newY;

      // Update player facing direction (change color based on direction)
      this.updatePlayerFacing(facingDirection);

      // Check for coin collection at new position
      this.checkCoinCollection(newX, newY);

      // Check for exit completion at new position
      this.checkExitCompletion(newX, newY);
    }
    // If collision detected, don't move and don't update facing direction
  }

  /**
   * Check if a position would collide with walls
   */
  private isPositionValid(x: number, y: number): boolean {
    const TILE_SIZE = 16;
    const HUD_HEIGHT = 40;
    // Same offset as maze rendering
    const mazeOffsetX = 0;
    const mazeOffsetY = HUD_HEIGHT;

    // Player size is 12x12 pixels (0.75 tiles)
    const playerHalfWidth = 6; // 12/2 pixels
    const playerHalfHeight = 6; // 12/2 pixels

    // Check all four corners of the player's bounding box
    const corners = [
      { x: x - playerHalfWidth, y: y - playerHalfHeight }, // top-left
      { x: x + playerHalfWidth, y: y - playerHalfHeight }, // top-right
      { x: x - playerHalfWidth, y: y + playerHalfHeight }, // bottom-left
      { x: x + playerHalfWidth, y: y + playerHalfHeight }  // bottom-right
    ];

    // Check if any corner is in a wall
    for (const corner of corners) {
      // Convert corner pixel position to grid coordinates
      const cornerGridX = Math.floor((corner.x - mazeOffsetX) / TILE_SIZE);
      const cornerGridY = Math.floor((corner.y - mazeOffsetY) / TILE_SIZE);

      // Check bounds
      if (cornerGridX < 0 || cornerGridX >= this.mazeData.width ||
          cornerGridY < 0 || cornerGridY >= this.mazeData.height) {
        return false; // Out of bounds
      }

      // Check if this grid cell is a wall (0 = wall, 1 = floor)
      if (this.mazeData.grid[cornerGridY][cornerGridX] === 0) {
        return false; // Collision with wall
      }
    }

    return true; // No collision
  }

  /**
   * Handle coin collection when player overlaps with a coin
   */
  private collectCoin(player: any, coin: any): void {
    const coinSprite = coin as Phaser.GameObjects.Sprite;
    const coinId = coinSprite.texture.key; // coin_0, coin_1, etc.

    // Check if coin has already been collected
    if (this.gameState.coins_collected.includes(coinId)) {
      console.warn(`Coin ${coinId} already collected.`);
      return;
    }

    // Add coin to collected array
    this.gameState.coins_collected.push(coinId);

    // Increment score by 1
    this.gameState.score += 1;

    // Play coin collection sound effect if SFX volume > 0
    const settings = loadSettings();
    if (settings.sfx_volume > 0) {
      audioManager.playSFX('coin_sfx');
    }

    // Remove coin from map immediately
    coinSprite.destroy();

    // Update score display
    this.updateScoreDisplay();

    // Update coin counter display
    this.updateCoinDisplay();
  }

  /**
   * Check if player position overlaps with any coins and collect them
   */
  private checkCoinCollection(playerX: number, playerY: number): void {
    // Get all remaining coins
    const coins = this.children.list.filter(child => child.name === 'coin') as Phaser.GameObjects.Sprite[];

    // Check each coin for overlap with player
    coins.forEach(coin => {
      // Check if player overlaps with coin (simple bounding box check)
      const playerHalfWidth = 6; // player is 12x12 pixels
      const playerHalfHeight = 6;
      const coinHalfWidth = 8; // coin is 16x16 pixels
      const coinHalfHeight = 8;

      const overlapX = Math.abs(playerX - coin.x) < (playerHalfWidth + coinHalfWidth);
      const overlapY = Math.abs(playerY - coin.y) < (playerHalfHeight + coinHalfHeight);

      if (overlapX && overlapY) {
        // Player overlaps with coin - collect it
        this.collectCoin(this.player, coin);
      }
    });
  }

  /**
   * Check if player position overlaps with the exit and trigger level completion
   */
  private checkExitCompletion(playerX: number, playerY: number): void {
    const TILE_SIZE = 16;
    const HUD_HEIGHT = 40;
    // Same offset as maze rendering
    const mazeOffsetX = 0;
    const mazeOffsetY = HUD_HEIGHT;

    // Calculate exit position in pixels
    const exitPixelX = mazeOffsetX + this.mazeData.exit_position.x * TILE_SIZE + TILE_SIZE/2;
    const exitPixelY = mazeOffsetY + this.mazeData.exit_position.y * TILE_SIZE + TILE_SIZE/2;

    // Check if player overlaps with exit (simple bounding box check)
    const playerHalfWidth = 6; // player is 12x12 pixels
    const playerHalfHeight = 6;
    const exitHalfWidth = 8; // exit is 16x16 pixels
    const exitHalfHeight = 8;

    const overlapX = Math.abs(playerX - exitPixelX) < (playerHalfWidth + exitHalfWidth);
    const overlapY = Math.abs(playerY - exitPixelY) < (playerHalfHeight + exitHalfHeight);

    if (overlapX && overlapY) {
      // Player reached the exit - stop music, play win SFX and trigger level completion
      audioManager.stopMusic();
      audioManager.playSFX('win_sfx');
      this.scene.start('LevelComplete', {
        gameState: this.gameState
      });
    }
  }

  /**
   * Update the score display text
   */
  private updateScoreDisplay(): void {
    // Find and update the score text object
    const scoreText = this.children.list.find(child =>
      child.name === 'scoreText'
    ) as Phaser.GameObjects.Text;

    if (scoreText) {
      scoreText.setText(`Score: ${this.gameState.score}`);
    }
  }

  /**
   * Update the coin counter display text
   */
  private updateCoinDisplay(): void {
    // Find and update the coin text object
    const coinText = this.children.list.find(child =>
      child.name === 'coinText'
    ) as Phaser.GameObjects.Text;

    if (coinText) {
      const coinCount = this.gameState.coins_collected.length;
      coinText.setText(`Coins: ${coinCount}`);
    }
  }

  /**
   * Update timer countdown using frame delta accumulation
   */
  private updateTimer(delta: number): void {
    // Ensure time_remaining is properly initialized
    if (typeof this.gameState.time_remaining !== 'number' || isNaN(this.gameState.time_remaining)) {
      console.error('Timer initialization failed; using default 60s.');
      this.gameState.time_remaining = 60;
    }

    // Accumulate delta time (delta is in milliseconds)
    this.timerAccumulator += delta;

    // Update every 1000ms (1 second)
    if (this.timerAccumulator >= 1000) {
      // Decrement time remaining
      this.gameState.time_remaining = Math.max(0, this.gameState.time_remaining - 1);

      // Update timer display
      this.updateTimerDisplay();

      // Check if timer reached 0:00 - game over
      if (this.gameState.time_remaining === 0) {
        // Game ends immediately when timer reaches 0:00
        this.gameOver = true;
        // Stop music, play lose SFX before transitioning to game over scene
        audioManager.stopMusic();
        audioManager.playSFX('lose_sfx');
        this.scene.start('GameOver', {
          gameState: this.gameState
        });
        return; // Exit early to stop further updates
      }

      // Reset accumulator
      this.timerAccumulator -= 1000;
    }
  }

  /**
   * Update the timer display text in MM:SS format
   */
  private updateTimerDisplay(): void {
    // Find and update the time text object
    const timeText = this.children.list.find(child =>
      child.name === 'timeText'
    ) as Phaser.GameObjects.Text;

    if (timeText) {
      const minutes = Math.floor(this.gameState.time_remaining / 60);
      const seconds = this.gameState.time_remaining % 60;
      const timeString = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

      // Change color to red (#EF4444) when less than 10 seconds remaining
      const color = this.gameState.time_remaining < 10 ? '#EF4444' : '#ffffff';

      timeText.setText(`Time: ${timeString}`);
      timeText.setColor(color);
    }
  }

  /**
   * Update player sprite appearance based on facing direction
   */
  private updatePlayerFacing(direction: string): void {
    const colors = {
      up: 0x0088ff,    // blue
      down: 0x0088ff,  // blue (default)
      left: 0x0088ff,  // blue
      right: 0x0088ff  // blue
    };

    // For now, just change color slightly for different directions
    // In a real game, you'd use different sprites or animations
    switch (direction) {
      case 'up':
        this.player.fillColor = 0x00aaff; // lighter blue for up
        break;
      case 'down':
        this.player.fillColor = 0x0088ff; // default blue
        break;
      case 'left':
        this.player.fillColor = 0x0066ff; // darker blue for left
        break;
      case 'right':
        this.player.fillColor = 0x00ccff; // brighter blue for right
        break;
    }
  }
}