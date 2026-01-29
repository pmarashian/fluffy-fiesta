import { GameState } from '../types/GameState';
import { generateMaze, generateFallbackMaze } from '../utils/mazeGenerator';
import { saveHighScore, getHighScores } from '../utils/highScoreStorage';
import { loadSettings } from '../utils/settingsStorage';
import { Settings } from '../types/Settings';

// Global type declarations for test seam
declare global {
  interface Window {
    __TEST__?: any;
  }
}

export class GameScene extends Phaser.Scene {
  private readonly TILE_SIZE = 24; // Single constant for all tile size calculations
  private gameState!: GameState;
  private settings!: Settings;
  private timerEvent: Phaser.Time.TimerEvent | null = null;
  private player: Phaser.GameObjects.Sprite | Phaser.GameObjects.Rectangle | null = null;
  private playerGlow: Phaser.GameObjects.Sprite | null = null;
  private cursors: Phaser.Types.Input.Keyboard.CursorKeys | null = null;
  private wasdKeys: { [key: string]: Phaser.Input.Keyboard.Key } | null = null;
  private coinSound: Phaser.Sound.BaseSound | null = null;
  private winSound: Phaser.Sound.BaseSound | null = null;
  private loseSound: Phaser.Sound.BaseSound | null = null;
  private backgroundMusic: Phaser.Sound.BaseSound | null = null;

  constructor() {
    super({ key: 'GameScene' });
  }

  preload() {
    // Load assets
    // this.load.image('key', 'path/to/image.png');
    this.load.audio('coinCollect', 'assets/audio/sfx_A_ple_20260125_175645.mp3');
    this.load.audio('levelWin', 'assets/audio/levelWin.mp3');
    this.load.audio('levelLose', 'assets/audio/levelLose.mp3');
    this.load.audio('backgroundMusic', 'assets/audio/backgroundMusic.mp3');

    // Load player sprite - try to load the generated directional sprites, fallback handled in createPlayer
    try {
      this.load.image('playerSouth', 'assets/sprites/player-south.png');
      this.load.image('playerWest', 'assets/sprites/player-west.png');
      this.load.image('playerEast', 'assets/sprites/player-east.png');
      this.load.image('playerNorth', 'assets/sprites/player-north.png');
    } catch (error) {
      console.warn('Player sprite load failed; will use placeholder rectangle.');
    }

    // Load coin sprite - try to load the generated coin sprite, fallback handled in renderCoins
    try {
      this.load.image('coin', 'assets/sprites/coin.png');
    } catch (error) {
      console.warn('Coin sprite load failed; will use placeholder rectangle.');
    }

    // Load HUD panel sprite
    this.load.image('hudPanel', 'assets/sprites/hud-panel.png');

    // Create custom exit sprite - retro pixel art style exit door
    this.createExitSprite();
  }

  private createExitSprite() {
    // Create a 48x48 retro exit sprite using Phaser graphics
    const graphics = this.add.graphics();

    // Clear any existing content
    graphics.clear();

    // Create a retro exit door design
    // Door frame (dark gray)
    graphics.fillStyle(0x2c3e50);
    graphics.fillRect(4, 4, 40, 40);

    // Door (red with darker red border)
    graphics.fillStyle(0xe74c3c);
    graphics.fillRect(8, 8, 32, 32);

    // Door border
    graphics.lineStyle(2, 0xc0392b);
    graphics.strokeRect(8, 8, 32, 32);

    // Door handle (gold)
    graphics.fillStyle(0xf1c40f);
    graphics.fillCircle(32, 24, 3);

    // Glowing portal effect (blue glow in center)
    graphics.fillStyle(0x3498db);
    graphics.fillRect(18, 18, 12, 12);

    // Portal border (lighter blue)
    graphics.lineStyle(1, 0x5dade2);
    graphics.strokeRect(18, 18, 12, 12);

    // Add some retro pixel details - corner decorations
    graphics.fillStyle(0xf39c12);
    graphics.fillRect(6, 6, 4, 4);  // Top-left corner
    graphics.fillRect(38, 6, 4, 4); // Top-right corner
    graphics.fillRect(6, 38, 4, 4); // Bottom-left corner
    graphics.fillRect(38, 38, 4, 4); // Bottom-right corner

    // Generate texture from graphics
    graphics.generateTexture('exit', 48, 48);

    // Clean up graphics object
    graphics.destroy();
  }

  create(data?: any) {
    // Load settings
    this.settings = loadSettings();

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
      try {
        const mazeData = generateMaze(this.gameState.maze_seed);
        (this.gameState as any).mazeData = mazeData;
      } catch (error) {
        console.error('Critical maze generation failure:', error);
        // Generate a basic fallback maze to prevent game crash
        const fallbackMazeData = generateFallbackMaze();
        (this.gameState as any).mazeData = fallbackMazeData;
        // Reset seed to avoid future issues
        this.gameState.maze_seed = Math.floor(Math.random() * 1000000);
      }
    }

    // Initialize audio
    this.coinSound = this.sound.add('coinCollect');
    this.winSound = this.sound.add('levelWin');
    this.loseSound = this.sound.add('levelLose');

    // Initialize background music
    this.backgroundMusic = this.sound.add('backgroundMusic', {
      loop: true,
      volume: this.settings.music_volume
    });

    // Start background music if volume > 0
    if (this.settings.music_volume > 0) {
      this.backgroundMusic.play();
    }

    // Initialize scene elements
    this.createBackground();
    this.createUI();  // Create UI first to set hudHeight
    this.renderMaze();
    this.renderCoins();
    this.createPlayer();

    // Set up timer
    this.setupTimer();

    // Set up test seam
    this.setupTestSeam();

    // Set up resize handling for responsive HUD
    this.setupResizeHandling();

    // Verify canvas centering
    this.verifyCanvasCentering();
  }

  update(_time: number, delta: number) {
    // Game loop - only update if input is not disabled (game over state)
    if (this.player && !this.isInputDisabled()) {
      this.handlePlayerMovement(delta);
    }
    // Update game state, check collisions, etc.
  }

  private isInputDisabled(): boolean {
    // Check if cursors are disabled
    if ((this.cursors as any)?.disabled === true) {
      return true;
    }

    // Check if WASD keys are disabled
    if (this.wasdKeys) {
      for (const key of Object.values(this.wasdKeys)) {
        if ((key as any).disabled === true) {
          return true;
        }
      }
    }

    return false;
  }

  private verifyCanvasCentering(): void {
    try {
      // Get the game canvas element
      const canvas = this.game.canvas as HTMLCanvasElement;
      if (!canvas) return;

      // Get viewport dimensions
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;

      // Get canvas bounding rectangle
      const rect = canvas.getBoundingClientRect();

      // For centering verification with flexbox:
      // - When canvas fits: should be centered in viewport
      // - When canvas is larger: flexbox centers as much as possible (may be at viewport edges)
      // We consider centering successful if the canvas is positioned reasonably within the viewport
      const tolerance = 10; // pixels - more lenient for flexbox behavior

      const canvasFitsHorizontally = rect.width <= viewportWidth;
      const canvasFitsVertically = rect.height <= viewportHeight;

      let centeringFailed = false;

      // Check horizontal positioning
      if (canvasFitsHorizontally) {
        // Should be centered horizontally
        const expectedLeft = (viewportWidth - rect.width) / 2;
        if (Math.abs(rect.left - expectedLeft) > tolerance) {
          centeringFailed = true;
        }
      } else {
        // Canvas wider than viewport - flexbox will position it to show as much as possible
        // This is acceptable centering behavior
      }

      // Check vertical positioning
      if (canvasFitsVertically) {
        // Should be centered vertically
        const expectedTop = (viewportHeight - rect.height) / 2;
        if (Math.abs(rect.top - expectedTop) > tolerance) {
          centeringFailed = true;
        }
      } else {
        // Canvas taller than viewport - flexbox will position it to show as much as possible
        // This is acceptable centering behavior
      }

      // Additional check: canvas should not be completely outside viewport bounds
      if (rect.right < -tolerance || rect.left > viewportWidth + tolerance ||
          rect.bottom < -tolerance || rect.top > viewportHeight + tolerance) {
        centeringFailed = true;
      }

      if (centeringFailed) {
        console.warn('Game canvas centering failed; using default positioning.');
      }
    } catch (error) {
      console.warn('Game canvas centering failed; using default positioning.');
    }
  }

  private createBackground() {
    // Create game background that covers entire world space beyond camera viewport
    // Use a very large rectangle (10000x10000) centered at (0,0) to ensure
    // background is always visible regardless of camera zoom or position
    this.add.rectangle(0, 0, 10000, 10000, 0x1a1a1a).setDepth(0);
  }

  private createPlayer() {
    const mazeData = (this.gameState as any).mazeData;
    if (!mazeData) return;

    const { offsetX, offsetY } = this.getMazeOffsets(mazeData);

    // Create player sprite at start position
    const startX = offsetX + mazeData.start_position.x * this.TILE_SIZE + this.TILE_SIZE / 2;
    const startY = offsetY + mazeData.start_position.y * this.TILE_SIZE + this.TILE_SIZE / 2;

    // Try to use sprite, fallback to rectangle if sprite not available
    try {
      // Check if directional sprites were loaded successfully
      if (this.textures.exists('playerSouth')) {
        // Use sprite with directional textures
        const playerSprite = this.add.sprite(startX, startY, 'playerSouth');
        // Scale sprite to fit within tile (32px sprite -> 24px display for better visibility)
        playerSprite.setScale(24/32);
        // Set origin to center the sprite on the tile (24x24 area centered within 48x48 sprite)
        // Origin at (24, 24) within 48x48 sprite = (0.5, 0.5) as fraction
        playerSprite.setOrigin(0.5, 0.5);
        // Set depth above maze tiles (0) but below HUD elements (100+)
        playerSprite.setDepth(50);

        // Add visual indicator: bright blue tint for high contrast against maze
        playerSprite.setTint(0x00aaff); // Bright blue tint for high contrast
        // Add a subtle glow by creating a duplicate sprite behind with lower opacity
        const glowSprite = this.add.sprite(startX, startY, 'playerSouth');
        glowSprite.setScale(26/32); // Slightly larger for glow effect, proportionally increased
        glowSprite.setOrigin(0.5, 0.5); // Match main sprite origin
        glowSprite.setTint(0x00aaff); // Matching bright blue tint
        glowSprite.setAlpha(0.4); // Slightly more opaque for better visibility
        glowSprite.setDepth(49); // Behind the main sprite

        this.player = playerSprite;
        this.playerGlow = glowSprite;
      } else {
        throw new Error('Sprites not loaded');
      }
    } catch (error) {
      console.warn('Player sprite generation failed; using placeholder.');
      // Fallback: Create a simple colored rectangle as player sprite (14x14 for visual distinction)
      const playerRect = this.add.rectangle(startX, startY, 14, 14, 0x00aaff);
      playerRect.setStrokeStyle(2, 0x0088dd);
      // Set depth above maze tiles (0) but below HUD elements (100+)
      playerRect.setDepth(50);
      this.player = playerRect;
    }

    // Update player position in game state
    this.gameState.player_position.x = mazeData.start_position.x;
    this.gameState.player_position.y = mazeData.start_position.y;

    // Set up input
    this.setupInput();
  }

  private setupInput() {
    // Ensure keyboard input is enabled
    if (this.input.keyboard) {
      this.input.keyboard.enabled = true;
    }

    // Create cursor keys (arrow keys)
    this.cursors = this.input.keyboard!.createCursorKeys();

    // Create WASD keys
    this.wasdKeys = {
      W: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      A: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      S: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      D: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.D)
    };

    // Create R key for restart
    const rKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.R);
    rKey.on('down', () => {
      this.restartLevel();
    });

    // Create M key for main menu
    const mKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.M);
    mKey.on('down', () => {
      this.returnToMainMenu();
    });

    // Add global keydown listener for unknown keys
    this.input.keyboard!.on('keydown', (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();

      // Define known movement keys, restart key, and main menu key
      const knownKeys = ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'r', 'm'];

      // Check if this is an unknown key
      if (!knownKeys.includes(key)) {
        console.warn(`Unknown input key: ${key}`);
      }
    });
  }

  private handlePlayerMovement(delta: number) {
    if (!this.player || !this.cursors || !this.wasdKeys) {
      console.log('handlePlayerMovement: missing player or input objects');
      return;
    }

    const mazeData = (this.gameState as any).mazeData;
    if (!mazeData) {
      console.log('handlePlayerMovement: no maze data');
      return;
    }

    const PLAYER_SPEED = 120; // pixels per second
    const { offsetX, offsetY } = this.getMazeOffsets(mazeData);

    // Determine which keys are pressed based on control scheme setting
    let leftPressed = false;
    let rightPressed = false;
    let upPressed = false;
    let downPressed = false;

    if (this.settings.control_scheme === 'wasd') {
      // Only use WASD keys
      leftPressed = this.wasdKeys.A.isDown;
      rightPressed = this.wasdKeys.D.isDown;
      upPressed = this.wasdKeys.W.isDown;
      downPressed = this.wasdKeys.S.isDown;
    } else {
      // Only use arrow keys
      leftPressed = this.cursors.left.isDown;
      rightPressed = this.cursors.right.isDown;
      upPressed = this.cursors.up.isDown;
      downPressed = this.cursors.down.isDown;
    }

    // Calculate movement vector based on currently pressed keys
    let moveX = 0;
    let moveY = 0;

    if (leftPressed && !rightPressed) {
      moveX = -1;
    } else if (rightPressed && !leftPressed) {
      moveX = 1;
    }

    if (upPressed && !downPressed) {
      moveY = -1;
    } else if (downPressed && !upPressed) {
      moveY = 1;
    }

    // Normalize diagonal movement
    if (moveX !== 0 && moveY !== 0) {
      moveX *= 0.707; // 1/sqrt(2) to maintain consistent speed
      moveY *= 0.707;
    }

    // Only move if keys are pressed
    if (moveX !== 0 || moveY !== 0) {
      // Calculate movement distance for this frame
      const moveDistance = PLAYER_SPEED * (delta / 1000);
      const actualMoveX = moveX * moveDistance;
      const actualMoveY = moveY * moveDistance;

      // Calculate new position
      let newX = this.player.x + actualMoveX;
      let newY = this.player.y + actualMoveY;

      // Prevent player from moving into HUD area
      const hudHeight = (this as any).hudHeight || 0;
      if (newY - 6 < hudHeight) { // Player sprite is 12px tall, check center point
        // Only allow horizontal movement if vertical would overlap HUD
        newX = this.player.x + actualMoveX;
        newY = this.player.y;
      }

      // Check collision at new position
      if (this.canMoveToPixel(newX, newY, mazeData)) {
        // Movement is valid, update player position
        this.player.x = newX;
        this.player.y = newY;
        if (this.playerGlow) {
          this.playerGlow.x = newX;
          this.playerGlow.y = newY;
        }

        // Update grid position based on new pixel position
        const newGridX = Math.round((newX - offsetX - this.TILE_SIZE / 2) / this.TILE_SIZE);
        const newGridY = Math.round((newY - offsetY - this.TILE_SIZE / 2) / this.TILE_SIZE);

        // Only update game state if grid position actually changed
        if (newGridX !== this.gameState.player_position.x || newGridY !== this.gameState.player_position.y) {
          // Clamp to valid bounds
          const clampedGridX = Math.max(0, Math.min(newGridX, mazeData.width - 1));
          const clampedGridY = Math.max(0, Math.min(newGridY, mazeData.height - 1));

          this.gameState.player_position.x = clampedGridX;
          this.gameState.player_position.y = clampedGridY;

          // Check for coin collection and exit (only when entering a new tile)
          this.checkCoinCollection(clampedGridX, clampedGridY);
          this.checkExitReached(clampedGridX, clampedGridY);

          // Update direction indicator
          const dirX = newGridX - Math.round((this.player.x - actualMoveX - offsetX - this.TILE_SIZE / 2) / this.TILE_SIZE);
          const dirY = newGridY - Math.round((this.player.y - actualMoveY - offsetY - this.TILE_SIZE / 2) / this.TILE_SIZE);
          this.updatePlayerDirection(dirX, dirY);
        }
      } else {
        // Hit a wall - try sliding along the wall
        // First try horizontal-only movement
        if (moveX !== 0 && this.canMoveToPixel(this.player.x + actualMoveX, this.player.y, mazeData)) {
          this.player.x += actualMoveX;
          if (this.playerGlow) {
            this.playerGlow.x = this.player.x;
          }
        }
        // Then try vertical-only movement
        else if (moveY !== 0 && this.canMoveToPixel(this.player.x, this.player.y + actualMoveY, mazeData)) {
          this.player.y += actualMoveY;
          if (this.playerGlow) {
            this.playerGlow.y = this.player.y;
          }
        }
        // If neither works, player is stuck - no movement
      }
    }
  }


  private canMoveTo(gridX: number, gridY: number, mazeData: any): boolean {
    // Check bounds
    if (gridX < 0 || gridX >= mazeData.width || gridY < 0 || gridY >= mazeData.height) {
      return false;
    }

    // Check if tile is a wall (1 = wall, 0 = floor)
    return mazeData.grid[gridY][gridX] === 0;
  }

  private canMoveToPixel(pixelX: number, pixelY: number, mazeData: any): boolean {
    const { offsetX, offsetY } = this.getMazeOffsets(mazeData);

    // Player sprite is 24px wide, so collision bounds extend 12px from center
    const playerHalfWidth = 12; // 24px sprite / 2
    const playerHalfHeight = 12; // 24px sprite / 2

    // Check all four corners of the player bounding box
    const corners = [
      { x: pixelX - playerHalfWidth, y: pixelY - playerHalfHeight }, // top-left
      { x: pixelX + playerHalfWidth, y: pixelY - playerHalfHeight }, // top-right
      { x: pixelX - playerHalfWidth, y: pixelY + playerHalfHeight }, // bottom-left
      { x: pixelX + playerHalfWidth, y: pixelY + playerHalfHeight }  // bottom-right
    ];

    // Check if all corners are within floor tiles
    for (const corner of corners) {
      // Convert corner position to grid position
      const gridX = Math.floor((corner.x - offsetX) / this.TILE_SIZE);
      const gridY = Math.floor((corner.y - offsetY) / this.TILE_SIZE);

      // Check bounds
      if (gridX < 0 || gridX >= mazeData.width || gridY < 0 || gridY >= mazeData.height) {
        return false;
      }

      // Check if tile is a wall (1 = wall, 0 = floor)
      if (mazeData.grid[gridY][gridX] !== 0) {
        return false;
      }
    }

    return true;
  }

  private checkCoinCollection(gridX: number, gridY: number): void {
    const mazeData = (this.gameState as any).mazeData;
    if (!mazeData || !mazeData.coin_positions) return;

    // Find coin at this position
    const coin = mazeData.coin_positions.find((coin: any) => coin.x === gridX && coin.y === gridY);
    if (coin) {
      this.collectCoin(coin.id);
    }
  }

  private checkExitReached(gridX: number, gridY: number): void {
    const mazeData = (this.gameState as any).mazeData;
    if (!mazeData || !mazeData.exit_position) return;

    // Check if player reached the exit position
    if (gridX === mazeData.exit_position.x && gridY === mazeData.exit_position.y) {
      // Player can complete level regardless of coins collected
      this.completeLevel();
    }
  }


  private areAllCoinsCollected(): boolean {
    const mazeData = (this.gameState as any).mazeData;
    const totalCoins = mazeData?.coin_positions?.length || 0;
    const collectedCoins = this.gameState.coins_collected.length;
    return collectedCoins >= totalCoins;
  }

  private restartLevel(): void {
    try {
      // Reset game state (keep current_level unchanged)
      this.gameState.score = 0;
      this.gameState.time_remaining = 60;
      this.gameState.coins_collected = [];

      // Generate new maze with random seed
      this.gameState.maze_seed = Math.floor(Math.random() * 1000000);
      try {
        const mazeData = generateMaze(this.gameState.maze_seed);
        (this.gameState as any).mazeData = mazeData;
      } catch (error) {
        console.error('Maze generation failed during restart:', error);
        // Generate fallback maze
        const fallbackMazeData = generateFallbackMaze();
        (this.gameState as any).mazeData = fallbackMazeData;
        // Reset seed to avoid future issues
        this.gameState.maze_seed = Math.floor(Math.random() * 1000000);
      }

      // Clear existing game objects
      this.children.removeAll();

      // Reinitialize scene elements
      this.createBackground();
      this.renderMaze();
      this.renderCoins();
      this.createPlayer();
      this.createUI();

      // Reset sprite references (already handled by children.removeAll())

      // Reset and restart timer
      if (this.timerEvent) {
        this.timerEvent.destroy();
        this.timerEvent = null;
      }
      this.setupTimer();

      // Reinitialize audio (stop and restart background music if needed)
      if (this.backgroundMusic && this.backgroundMusic.isPlaying && this.settings.music_volume > 0) {
        this.backgroundMusic.stop();
        this.backgroundMusic.play();
      }

      // Reinitialize test seam
      this.setupTestSeam();

      // Reverify canvas centering
      this.verifyCanvasCentering();

      // Enable input (in case it was disabled)
      this.enableInput();

    } catch (error) {
      console.error('Level restart failed; game state may be inconsistent.');
      console.error('Restart error details:', error);
    }
  }

  private returnToMainMenu(): void {
    try {
      // Stop and clear the timer
      if (this.timerEvent) {
        this.timerEvent.destroy();
        this.timerEvent = null;
      }

      // Stop background music if playing
      if (this.backgroundMusic && this.backgroundMusic.isPlaying) {
        this.backgroundMusic.stop();
      }

      // Clear all game objects and sprites
      this.children.removeAll();

      // Disable input to prevent any further game state updates
      this.disableInput();

      // Transition to MainMenu scene
      this.scene.start('MainMenu');

    } catch (error) {
      console.warn('Return to main menu failed; attempting fallback.');
      console.error('Main menu transition error details:', error);

      // Fallback: Force transition even if cleanup failed
      try {
        this.scene.start('MainMenu');
      } catch (fallbackError) {
        console.error('Fallback main menu transition also failed:', fallbackError);
      }
    }
  }

  private enableInput(): void {
    // Re-enable cursors and WASD keys
    if (this.cursors) {
      (this.cursors as any).disabled = false;
    }
    if (this.wasdKeys) {
      Object.values(this.wasdKeys).forEach((key: Phaser.Input.Keyboard.Key) => {
        (key as any).disabled = false;
      });
    }

    // Ensure keyboard input is enabled
    if (this.input.keyboard) {
      this.input.keyboard.enabled = true;
    }
  }

  private completeLevel(): void {
    // Stop the timer
    if (this.timerEvent) {
      this.timerEvent.destroy();
      this.timerEvent = null;
    }

    // Play win sound effect (only if sfx_volume > 0)
    if (this.winSound && this.settings.sfx_volume > 0) {
      this.winSound.play({
        volume: this.settings.sfx_volume
      });
    }

    // Check if this is a new high score
    const existingHighScores = getHighScores();
    const isNewHighScore = existingHighScores.length === 0 ||
      this.gameState.score > existingHighScores[0].score;

    // If it's a new high score, save it to localStorage
    if (isNewHighScore) {
      saveHighScore(this.gameState.score, this.gameState.current_level);
    }

    // Transition to LevelComplete scene with final score
    this.scene.start('LevelComplete', {
      score: this.gameState.score
    });
  }

  private gameOver(): void {
    // Stop the timer
    if (this.timerEvent) {
      this.timerEvent.destroy();
      this.timerEvent = null;
    }

    // Play lose sound effect (only if sfx_volume > 0)
    if (this.loseSound && this.settings.sfx_volume > 0) {
      this.loseSound.play({
        volume: this.settings.sfx_volume
      });
    }

    // Disable input to stop game state updates
    this.disableInput();

    // Transition to GameOver scene with final score
    this.scene.start('GameOver', {
      score: this.gameState.score
    });
  }

  private disableInput(): void {
    // Disable cursors and WASD keys to stop player movement
    if (this.cursors) {
      // Phaser doesn't have a direct disable method, so we'll set a flag
      (this.cursors as any).disabled = true;
    }
    if (this.wasdKeys) {
      Object.values(this.wasdKeys).forEach((key: Phaser.Input.Keyboard.Key) => {
        (key as any).disabled = true;
      });
    }

    // Disable keyboard input
    if (this.input.keyboard) {
      this.input.keyboard.enabled = false;
    }
  }

  private collectCoin(coinId: string): void {
    // Check if coin has already been collected
    if (this.gameState.coins_collected.includes(coinId)) {
      console.warn(`Coin ${coinId} already collected.`);
      return;
    }

    // Add coin to collected array
    this.gameState.coins_collected.push(coinId);

    // Increment score
    this.gameState.score += 1;

    // Play coin collection sound effect (only if sfx_volume > 0)
    if (this.coinSound && this.settings.sfx_volume > 0) {
      this.coinSound.play({
        volume: this.settings.sfx_volume
      });
    }

    // Remove coin from visual display
    this.removeCoinFromDisplay(coinId);

    // Update UI to reflect new score
    this.updateScoreDisplay();
  }

  private removeCoinFromDisplay(coinId: string): void {
    const mazeData = (this.gameState as any).mazeData;
    if (!mazeData || !mazeData.coin_positions) return;

    // Find the coin position
    const coinPosition = mazeData.coin_positions.find((coin: any) => coin.id === coinId);
    if (!coinPosition) return;

    const { offsetX, offsetY } = this.getMazeOffsets(mazeData);

    // Calculate pixel position
    const pixelX = offsetX + coinPosition.x * this.TILE_SIZE + this.TILE_SIZE / 2;
    const pixelY = offsetY + coinPosition.y * this.TILE_SIZE + this.TILE_SIZE / 2;

    // Find the coin sprite (could be either sprite or rectangle)
    const coinObject = this.children.getAll().find(child => {
      // Check if it's a sprite with coin texture
      if (child instanceof Phaser.GameObjects.Sprite && child.texture.key === 'coin') {
        return child.x === pixelX && child.y === pixelY;
      }
      // Check if it's a rectangle with gold color (fallback)
      if (child instanceof Phaser.GameObjects.Rectangle) {
        return child.x === pixelX &&
               child.y === pixelY &&
               (child as Phaser.GameObjects.Rectangle).fillColor === 0xf1c40f; // gold color
      }
      return false;
    });

    if (coinObject) {
      // Add collection animation: fade out and scale down over 300ms
      this.tweens.add({
        targets: coinObject,
        alpha: 0,        // Fade to transparent
        scale: 0.5,      // Scale down to 50%
        duration: 300,   // 300ms animation
        ease: 'Power2',  // Smooth easing
        onComplete: () => {
          // Destroy the coin after animation completes
          coinObject.destroy();
        }
      });
    }
  }

  private updatePlayerDirection(moveX: number, moveY: number) {
    if (!this.player) return;

    // Check if player is a sprite (has directional textures) or rectangle (fallback)
    if (this.player instanceof Phaser.GameObjects.Sprite) {
      // Use directional sprite textures
      let textureKey = 'playerSouth'; // default: south

      if (moveX < 0) {
        textureKey = 'playerWest'; // west
      } else if (moveX > 0) {
        textureKey = 'playerEast'; // east
      } else if (moveY < 0) {
        textureKey = 'playerNorth'; // north
      } else if (moveY > 0) {
        textureKey = 'playerSouth'; // south
      }

      // For diagonal movement, prioritize horizontal direction
      if (moveX !== 0 && moveY !== 0) {
        textureKey = moveX < 0 ? 'playerWest' : 'playerEast'; // west or east for diagonal
      }

      this.player.setTexture(textureKey);
      // Update glow sprite texture too
      if (this.playerGlow) {
        this.playerGlow.setTexture(textureKey);
      }
    } else {
      // Fallback: Simple direction indication with color changes for rectangle
      // Default color - green for clear distinction from orange collectibles
      let color = 0x27ae60; // green

      if (moveX < 0) {
        color = 0x3498db; // blue for left
      } else if (moveX > 0) {
        color = 0xe67e22; // orange for right
      } else if (moveY < 0) {
        color = 0x9b59b6; // purple for up
      } else if (moveY > 0) {
        color = 0x2ecc71; // green for down
      }

      // For diagonal, use a different shade
      if (moveX !== 0 && moveY !== 0) {
        color = 0xf39c12; // yellow for diagonal
      }

      (this.player as Phaser.GameObjects.Rectangle).setFillStyle(color);
    }
  }

  private createUI() {
    console.log('createUI called');
    try {
      // HUD configuration
      const HUD_Y = 8;
      const HUD_HEIGHT = 32;
      const HUD_PADDING = 12; // Increased padding for better spacing
      const HUD_WIDTH = this.scale.displaySize.width;
      console.log('HUD positioning debug:', {
        displaySize: this.scale.displaySize,
        displaySizeWidth: this.scale.displaySize?.width,
        displaySizeHeight: this.scale.displaySize?.height,
        cameraWidth: this.cameras.main.width,
        cameraHeight: this.cameras.main.height,
        HUD_WIDTH,
        innerWidth: window.innerWidth,
        innerHeight: window.innerHeight
      });

      // Create HUD background with retro pixel art graphic
      let hudBackground: Phaser.GameObjects.Sprite | Phaser.GameObjects.Graphics;

      // Try to use the generated retro HUD panel sprite
      if (this.textures.exists('hudPanel')) {
        // Use retro pixel art HUD panel
        hudBackground = this.add.sprite(HUD_WIDTH / 2, HUD_Y + HUD_HEIGHT / 2, 'hudPanel');
        // Scale the sprite to fit the HUD dimensions
        const scaleX = HUD_WIDTH / hudBackground.width;
        const scaleY = HUD_HEIGHT / hudBackground.height;
        hudBackground.setScale(scaleX, scaleY);
      } else {
        // Fallback to graphics if sprite not available
        console.warn('HUD panel sprite not available; using fallback graphics.');
        const graphics = this.add.graphics();
        graphics.fillStyle(0x1E293B, 0.85);
        graphics.fillRoundedRect(0, HUD_Y, HUD_WIDTH, HUD_HEIGHT, 6);
        hudBackground = graphics;
      }

      hudBackground.setDepth(100); // Above game elements
      hudBackground.setScrollFactor(0, 0); // Fixed to camera viewport (camera space)

      // Add decorative border to HUD
      const borderGraphics = this.add.graphics();
      borderGraphics.lineStyle(2, 0xF8FAFC, 0.8); // Light border
      borderGraphics.strokeRoundedRect(0, HUD_Y, HUD_WIDTH, HUD_HEIGHT, 6);
      borderGraphics.setDepth(99); // Behind HUD background but above game
      borderGraphics.setScrollFactor(0, 0);

      // Format initial time as MM:SS
      const minutes = Math.floor(this.gameState.time_remaining / 60);
      const seconds = this.gameState.time_remaining % 60;
      const formattedTime = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

      // Create timer text on the left side within HUD
      const timerText = this.add.text(HUD_PADDING, HUD_Y + HUD_PADDING, `Time: ${formattedTime}`, {
        fontSize: '16px',
        color: '#F8FAFC',
        fontFamily: '"Press Start 2P", "Courier New", monospace'
      });
      timerText.setDepth(101); // Above HUD background
      timerText.setScrollFactor(0, 0); // Fixed to camera viewport (camera space)

      // Add visual separator between timer and coins
      const separator1 = this.add.graphics();
      separator1.lineStyle(1, 0x475569, 0.5); // Light gray vertical line
      separator1.moveTo(HUD_PADDING + 120, HUD_Y + HUD_PADDING - 2);
      separator1.lineTo(HUD_PADDING + 120, HUD_Y + HUD_HEIGHT - HUD_PADDING + 2);
      separator1.setDepth(100);
      separator1.setScrollFactor(0, 0);

      // Create coin counter in the middle within HUD (showing progress format)
      const mazeData = (this.gameState as any).mazeData;
      const totalCoins = mazeData?.coin_positions?.length || 0;
      const coinText = this.add.text(HUD_WIDTH / 2, HUD_Y + HUD_PADDING, `Coins: ${this.gameState.score}/${totalCoins}`, {
        fontSize: '16px',
        color: '#FFFFFF', // White for high contrast against dark blue background
        fontFamily: '"Press Start 2P", "Courier New", monospace'
      });
      coinText.setOrigin(0.5, 0); // Center-align the text
      coinText.setDepth(101); // Above HUD background
      coinText.setScrollFactor(0, 0); // Fixed to camera viewport (camera space)

      // Add visual separator between coins and buttons
      const separator2 = this.add.graphics();
      separator2.lineStyle(1, 0x475569, 0.5); // Light gray vertical line
      separator2.moveTo(HUD_WIDTH - 160, HUD_Y + HUD_PADDING - 2);
      separator2.lineTo(HUD_WIDTH - 160, HUD_Y + HUD_HEIGHT - HUD_PADDING + 2);
      separator2.setDepth(100);
      separator2.setScrollFactor(0, 0);

      // Calculate responsive button positions based on available viewport width
      const buttonSpacing = 20; // Space between buttons
      const restartButtonBgWidth = 90; // Width of restart button background
      const mainMenuButtonWidth = 120; // Width of main menu button background

      // Calculate minimum required space for buttons (with some buffer)
      const minButtonSpace = restartButtonBgWidth + mainMenuButtonWidth + buttonSpacing + HUD_PADDING * 2;

      // Calculate available space after accounting for timer, coin text, and separators
      const timerSectionWidth = 120; // Timer text + separator
      const coinSectionWidth = 140; // Coin text (centered, so account for half on each side)
      const usedSpace = timerSectionWidth + coinSectionWidth + HUD_PADDING * 2;
      const availableButtonSpace = HUD_WIDTH - usedSpace;

      let restartButtonX: number;
      let mainMenuButtonX: number;
      let buttonsStacked = false;

      // Responsive positioning logic based on available space
      if (availableButtonSpace >= minButtonSpace) {
        // Wide viewport: Full spacing between buttons
        restartButtonX = HUD_WIDTH - HUD_PADDING - 4;
        mainMenuButtonX = restartButtonX - restartButtonBgWidth - buttonSpacing;
      } else if (availableButtonSpace >= minButtonSpace * 0.75) {
        // Medium viewport: Reduced spacing
        const reducedSpacing = Math.max(5, buttonSpacing * 0.5);
        restartButtonX = HUD_WIDTH - HUD_PADDING - 4;
        mainMenuButtonX = restartButtonX - restartButtonBgWidth - reducedSpacing;
      } else {
        // Narrow viewport: Stack buttons vertically or reduce button text
        buttonsStacked = true;
        // Position both buttons on the right, but with main menu below restart
        restartButtonX = HUD_WIDTH - HUD_PADDING - 4;
        // For stacked layout, we'll position main menu button below restart button
        // This will be handled in the button creation section
        mainMenuButtonX = restartButtonX; // Same X position for stacking
      }

      // Create restart button with background panel
      const restartButtonHeight = 20;
      let restartButtonY = HUD_Y + HUD_PADDING;

      // Adjust Y position for stacked layout
      if (buttonsStacked) {
        // Move restart button up slightly in stacked layout to make room for main menu below
        restartButtonY = HUD_Y + HUD_PADDING - 2;
      }

      const restartButtonBg = this.add.graphics();
      restartButtonBg.fillStyle(0x1E293B, 0.9); // Dark background
      restartButtonBg.lineStyle(2, 0x93C5FD, 1); // Blue border
      restartButtonBg.fillRoundedRect(restartButtonX - restartButtonBgWidth - 4, restartButtonY - 2, restartButtonBgWidth + 8, restartButtonHeight + 4, 4);
      restartButtonBg.strokeRoundedRect(restartButtonX - restartButtonBgWidth - 4, restartButtonY - 2, restartButtonBgWidth + 8, restartButtonHeight + 4, 4);
      restartButtonBg.setDepth(100); // Behind text
      restartButtonBg.setScrollFactor(0, 0);

      // Use shorter text for narrow viewports
      const restartButtonText = buttonsStacked ? 'Restart' : 'Restart (R)';
      const restartButton = this.add.text(restartButtonX - 4, restartButtonY, restartButtonText, {
        fontSize: '12px',
        color: '#93C5FD',
        fontFamily: '"Press Start 2P", "Courier New", monospace'
      });
      restartButton.setOrigin(1, 0); // Right-align the text
      restartButton.setDepth(101); // Above HUD background
      restartButton.setScrollFactor(0, 0); // Fixed to camera viewport (camera space)
      restartButton.setInteractive({ useHandCursor: true });

      // Add hover effects to restart button
      restartButton.on('pointerover', () => {
        restartButton.setColor('#DBEAFE'); // Lighter blue on hover
        // Redraw background with hover color
        restartButtonBg.clear();
        restartButtonBg.fillStyle(0x1E293B, 0.9);
        restartButtonBg.lineStyle(2, 0xDBEAFE, 1); // Lighter border on hover
        restartButtonBg.fillRoundedRect(restartButtonX - restartButtonBgWidth - 4, restartButtonY - 2, restartButtonBgWidth + 8, restartButtonHeight + 4, 4);
        restartButtonBg.strokeRoundedRect(restartButtonX - restartButtonBgWidth - 4, restartButtonY - 2, restartButtonBgWidth + 8, restartButtonHeight + 4, 4);
      });
      restartButton.on('pointerout', () => {
        restartButton.setColor('#93C5FD'); // Back to original blue
        // Redraw background with original color
        restartButtonBg.clear();
        restartButtonBg.fillStyle(0x1E293B, 0.9);
        restartButtonBg.lineStyle(2, 0x93C5FD, 1); // Back to original border
        restartButtonBg.fillRoundedRect(restartButtonX - restartButtonBgWidth - 4, restartButtonY - 2, restartButtonBgWidth + 8, restartButtonHeight + 4, 4);
        restartButtonBg.strokeRoundedRect(restartButtonX - restartButtonBgWidth - 4, restartButtonY - 2, restartButtonBgWidth + 8, restartButtonHeight + 4, 4);
      });
      restartButton.on('pointerdown', () => {
        this.restartLevel();
      });

      // Create main menu button with background panel
      const mainMenuButtonHeight = 20;
      let mainMenuButtonY = HUD_Y + HUD_PADDING;

      // Position main menu button below restart button in stacked layout
      if (buttonsStacked) {
        mainMenuButtonY = restartButtonY + restartButtonHeight + 4; // Below restart button with small gap
      }

      const mainMenuButtonBg = this.add.graphics();
      mainMenuButtonBg.fillStyle(0x1E293B, 0.9); // Dark background
      mainMenuButtonBg.lineStyle(2, 0x34D399, 1); // Green border

      if (buttonsStacked) {
        // In stacked layout, center the main menu button horizontally with the restart button
        const mainMenuButtonXCenter = restartButtonX - restartButtonBgWidth / 2;
        mainMenuButtonBg.fillRoundedRect(mainMenuButtonXCenter - mainMenuButtonWidth / 2 - 4, mainMenuButtonY - 2, mainMenuButtonWidth + 8, mainMenuButtonHeight + 4, 4);
        mainMenuButtonBg.strokeRoundedRect(mainMenuButtonXCenter - mainMenuButtonWidth / 2 - 4, mainMenuButtonY - 2, mainMenuButtonWidth + 8, mainMenuButtonHeight + 4, 4);
      } else {
        // Normal horizontal layout
        mainMenuButtonBg.fillRoundedRect(mainMenuButtonX - mainMenuButtonWidth - 4, mainMenuButtonY - 2, mainMenuButtonWidth + 8, mainMenuButtonHeight + 4, 4);
        mainMenuButtonBg.strokeRoundedRect(mainMenuButtonX - mainMenuButtonWidth - 4, mainMenuButtonY - 2, mainMenuButtonWidth + 8, mainMenuButtonHeight + 4, 4);
      }

      mainMenuButtonBg.setDepth(100); // Behind text
      mainMenuButtonBg.setScrollFactor(0, 0);

      // Use shorter text for narrow viewports
      const mainMenuButtonText = buttonsStacked ? 'Menu' : 'Main Menu (M)';
      let mainMenuButtonXPos = mainMenuButtonX - 4;

      if (buttonsStacked) {
        // Center the text horizontally with the background in stacked layout
        const mainMenuButtonXCenter = restartButtonX - restartButtonBgWidth / 2;
        mainMenuButtonXPos = mainMenuButtonXCenter;
      }

      const mainMenuButton = this.add.text(mainMenuButtonXPos, mainMenuButtonY, mainMenuButtonText, {
        fontSize: '12px',
        color: '#34D399',
        fontFamily: '"Press Start 2P", "Courier New", monospace'
      });

      if (buttonsStacked) {
        mainMenuButton.setOrigin(0.5, 0); // Center-align the text for stacked layout
      } else {
        mainMenuButton.setOrigin(1, 0); // Right-align the text for horizontal layout
      }

      mainMenuButton.setDepth(101); // Above HUD background
      mainMenuButton.setScrollFactor(0, 0); // Fixed to camera viewport (camera space)
      mainMenuButton.setInteractive({ useHandCursor: true });

      // Add hover effects to main menu button
      mainMenuButton.on('pointerover', () => {
        mainMenuButton.setColor('#6EE7B7'); // Lighter green on hover
        // Redraw background with hover color
        mainMenuButtonBg.clear();
        mainMenuButtonBg.fillStyle(0x1E293B, 0.9);
        mainMenuButtonBg.lineStyle(2, 0x6EE7B7, 1); // Lighter border on hover
        if (buttonsStacked) {
          const mainMenuButtonXCenter = restartButtonX - restartButtonBgWidth / 2;
          mainMenuButtonBg.fillRoundedRect(mainMenuButtonXCenter - mainMenuButtonWidth / 2 - 4, mainMenuButtonY - 2, mainMenuButtonWidth + 8, mainMenuButtonHeight + 4, 4);
          mainMenuButtonBg.strokeRoundedRect(mainMenuButtonXCenter - mainMenuButtonWidth / 2 - 4, mainMenuButtonY - 2, mainMenuButtonWidth + 8, mainMenuButtonHeight + 4, 4);
        } else {
          mainMenuButtonBg.fillRoundedRect(mainMenuButtonX - mainMenuButtonWidth - 4, mainMenuButtonY - 2, mainMenuButtonWidth + 8, mainMenuButtonHeight + 4, 4);
          mainMenuButtonBg.strokeRoundedRect(mainMenuButtonX - mainMenuButtonWidth - 4, mainMenuButtonY - 2, mainMenuButtonWidth + 8, mainMenuButtonHeight + 4, 4);
        }
      });
      mainMenuButton.on('pointerout', () => {
        mainMenuButton.setColor('#34D399'); // Back to original green
        // Redraw background with original color
        mainMenuButtonBg.clear();
        mainMenuButtonBg.fillStyle(0x1E293B, 0.9);
        mainMenuButtonBg.lineStyle(2, 0x34D399, 1); // Back to original border
        if (buttonsStacked) {
          const mainMenuButtonXCenter = restartButtonX - restartButtonBgWidth / 2;
          mainMenuButtonBg.fillRoundedRect(mainMenuButtonXCenter - mainMenuButtonWidth / 2 - 4, mainMenuButtonY - 2, mainMenuButtonWidth + 8, mainMenuButtonHeight + 4, 4);
          mainMenuButtonBg.strokeRoundedRect(mainMenuButtonXCenter - mainMenuButtonWidth / 2 - 4, mainMenuButtonY - 2, mainMenuButtonWidth + 8, mainMenuButtonHeight + 4, 4);
        } else {
          mainMenuButtonBg.fillRoundedRect(mainMenuButtonX - mainMenuButtonWidth - 4, mainMenuButtonY - 2, mainMenuButtonWidth + 8, mainMenuButtonHeight + 4, 4);
          mainMenuButtonBg.strokeRoundedRect(mainMenuButtonX - mainMenuButtonWidth - 4, mainMenuButtonY - 2, mainMenuButtonWidth + 8, mainMenuButtonHeight + 4, 4);
        }
      });
      mainMenuButton.on('pointerdown', () => {
        this.returnToMainMenu();
      });

      // Create objective display below the HUD
      const objectiveText = this.add.text(HUD_WIDTH / 2, HUD_Y + HUD_HEIGHT + 10, 'Collect all coins and reach the exit to win', {
        fontSize: '13px',
        color: '#CBD5E1',
        fontFamily: '"Press Start 2P", "Courier New", monospace'
      });
      objectiveText.setOrigin(0.5, 0); // Center-align the text
      objectiveText.setDepth(101); // Above HUD background
      objectiveText.setScrollFactor(0, 0); // Fixed to camera viewport (camera space)

      // Store HUD height for maze positioning (include objective text and stacked buttons height)
      let totalHudHeight = HUD_HEIGHT + HUD_Y + 24; // Base height + objective text space

      // Add extra height for stacked buttons
      if (buttonsStacked) {
        totalHudHeight += restartButtonHeight + 4; // Add height for the second stacked button
      }

      (this as any).hudHeight = totalHudHeight;
    } catch (error) {
      console.error('HUD rendering failed.');
      // Continue game without HUD
      (this as any).hudHeight = 0; // Default to no HUD offset
    }
  }

  private getMazeOffsets(mazeData: any): { offsetX: number; offsetY: number; zoom: number } {
    const mazePixelWidth = mazeData.width * this.TILE_SIZE; // 504 pixels
    const mazePixelHeight = mazeData.height * this.TILE_SIZE; // 336 pixels

    // Get HUD height in pixels (scaled with the game)
    const hudHeight = (this as any).hudHeight || 0;

    // Calculate available viewport space for the maze (below HUD)
    const availableViewportHeight = window.innerHeight - hudHeight;
    const availableViewportWidth = window.innerWidth;

    // Calculate zoom factors to fit maze in available space
    // Use smaller zoom factor to ensure entire maze is visible
    const zoomHeight = availableViewportHeight / mazePixelHeight;
    const zoomWidth = availableViewportWidth / mazePixelWidth;
    const zoom = Math.min(zoomHeight, zoomWidth, 1.0); // Cap at 1.0 to prevent upscaling

    // Position maze below HUD in world coordinates
    const offsetX = 0;
    const offsetY = hudHeight;

    return { offsetX, offsetY, zoom };
  }

  private setupCameraAndMaze(mazeData: any): void {
    const { offsetX, offsetY, zoom } = this.getMazeOffsets(mazeData);

    // Center the camera on the maze area initially
    const mazePixelWidth = mazeData.width * this.TILE_SIZE;
    const mazePixelHeight = mazeData.height * this.TILE_SIZE;
    const mazeCenterX = offsetX + mazePixelWidth / 2;
    const mazeCenterY = offsetY + mazePixelHeight / 2;
    this.cameras.main.centerOn(mazeCenterX, mazeCenterY);

    // Apply calculated zoom to ensure maze fits in available viewport space
    this.cameras.main.setZoom(zoom);
  }

  private renderMaze() {
    const mazeData = (this.gameState as any).mazeData;
    if (!mazeData) return;

    const { grid, width, height, start_position } = mazeData;

    // Setup camera and get maze offsets accounting for HUD space and camera zoom
    this.setupCameraAndMaze(mazeData);
    const { offsetX, offsetY } = this.getMazeOffsets(mazeData);

    // Render each tile
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const tileValue = grid[y][x];
        const pixelX = offsetX + x * this.TILE_SIZE + this.TILE_SIZE / 2;
        const pixelY = offsetY + y * this.TILE_SIZE + this.TILE_SIZE / 2;

        // Ensure maze tiles do not render in HUD area (y < hudHeight)
        if (pixelY - this.TILE_SIZE / 2 < (this as any).hudHeight) {
          continue; // Skip rendering this tile
        }

        if (tileValue === 1) {
          // Wall tile - solid block
          this.add.rectangle(pixelX, pixelY, this.TILE_SIZE, this.TILE_SIZE, 0x34495e)
            .setStrokeStyle(1, 0x2c3e50)
            .setDepth(0); // Explicit depth below HUD elements (100+)
        } else {
          // Floor tile - passable area
          this.add.rectangle(pixelX, pixelY, this.TILE_SIZE, this.TILE_SIZE, 0x95a5a6)
            .setStrokeStyle(1, 0x7f8c8d)
            .setDepth(0); // Explicit depth below HUD elements (100+)
        }
      }
    }

    // Mark start position with different color
    const startPixelX = offsetX + start_position.x * this.TILE_SIZE + this.TILE_SIZE / 2;
    const startPixelY = offsetY + start_position.y * this.TILE_SIZE + this.TILE_SIZE / 2;
    this.add.rectangle(startPixelX, startPixelY, this.TILE_SIZE, this.TILE_SIZE, 0x27ae60)
      .setStrokeStyle(2, 0x229954);

    // Mark exit position with custom retro exit sprite
    const exitPixelX = offsetX + mazeData.exit_position.x * this.TILE_SIZE + this.TILE_SIZE / 2;
    const exitPixelY = offsetY + mazeData.exit_position.y * this.TILE_SIZE + this.TILE_SIZE / 2;

    // Try to use exit sprite, fallback to rectangle if not available
    try {
      if (this.textures.exists('exit')) {
        // Use custom retro exit sprite
        this.add.sprite(exitPixelX, exitPixelY, 'exit')
          .setDepth(1); // Above floor tiles (0) but below player (50)
      } else {
        throw new Error('Exit sprite not loaded');
      }
    } catch (error) {
      // Fallback: Use yellow rectangle if sprite not available
      console.warn('Exit sprite generation failed; using placeholder rectangle.');
      this.add.rectangle(exitPixelX, exitPixelY, this.TILE_SIZE, this.TILE_SIZE, 0xf1c40f)
        .setStrokeStyle(2, 0xe67e22)
        .setDepth(1);
    }
  }

  private renderCoins() {
    const mazeData = (this.gameState as any).mazeData;
    if (!mazeData || !mazeData.coin_positions) return;

    const { offsetX, offsetY } = this.getMazeOffsets(mazeData);

    // Render each coin
    for (const coin of mazeData.coin_positions) {
      const pixelX = offsetX + coin.x * this.TILE_SIZE + this.TILE_SIZE / 2;
      const pixelY = offsetY + coin.y * this.TILE_SIZE + this.TILE_SIZE / 2;

      // Try to use coin sprite, fallback to rectangle if sprite not available
      try {
        // Check if coin sprite was loaded successfully
        if (this.textures.exists('coin')) {
          // Use coin sprite
          this.add.sprite(pixelX, pixelY, 'coin');
        } else {
          throw new Error('Coin sprite not loaded');
        }
      } catch (error) {
        // Fallback: Create a bright cyan rectangle as coin sprite (16x16 to match tile size)
        console.warn('Coin sprite generation failed; using placeholder.');
        this.add.rectangle(pixelX, pixelY, this.TILE_SIZE, this.TILE_SIZE, 0x00ffff)
          .setStrokeStyle(1, 0x00dddd);
      }
    }
  }

  private setupTimer() {
    try {
      // Create countdown timer
      this.timerEvent = this.time.addEvent({
        delay: 1000, // 1 second
        callback: this.updateTimer,
        callbackScope: this,
        loop: true
      });
    } catch (error) {
      console.error('Timer initialization failed; using default 60s.');
      this.gameState.time_remaining = 60;
      this.updateTimerDisplay();
    }
  }

  private updateTimer() {
    this.gameState.time_remaining--;
    if (this.gameState.time_remaining <= 0) {
      // Time's up - trigger game over
      this.timerEvent?.destroy();
      this.gameState.time_remaining = 0;
      this.gameOver();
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
      // Format time as MM:SS
      const minutes = Math.floor(this.gameState.time_remaining / 60);
      const seconds = this.gameState.time_remaining % 60;
      const formattedTime = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

      // Change color to red when less than 10 seconds remaining, otherwise white
      const color = this.gameState.time_remaining < 10 ? '#EF4444' : '#ffffff';
      timerText.setColor(color);

      timerText.setText(`Time: ${formattedTime}`);
    }
  }

  private updateScoreDisplay() {
    // Find and update coin counter text
    const coinText = this.children.getAll().find(child =>
      child instanceof Phaser.GameObjects.Text &&
      (child as Phaser.GameObjects.Text).text.startsWith('Coins:')
    ) as Phaser.GameObjects.Text;

    if (coinText) {
      const mazeData = (this.gameState as any).mazeData;
      const totalCoins = mazeData?.coin_positions?.length || 0;
      coinText.setText(`Coins: ${this.gameState.score}/${totalCoins}`);
    }
  }

  private setupResizeHandling() {
    // Listen for scale manager resize events
    this.scale.on('resize', () => {
      // Rebuild UI when viewport changes
      this.children.removeAll();
      this.createBackground();
      this.createUI();
      this.renderCoins();
      this.createPlayer();
    });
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
        getTimerColor: () => {
          const timerText = this.children.getAll().find(child =>
            child instanceof Phaser.GameObjects.Text &&
            (child as Phaser.GameObjects.Text).text.startsWith('Time:')
          ) as Phaser.GameObjects.Text;
          return timerText ? timerText.style.color : null;
        },
        getTimerText: () => {
          const timerText = this.children.getAll().find(child =>
            child instanceof Phaser.GameObjects.Text &&
            (child as Phaser.GameObjects.Text).text.startsWith('Time:')
          ) as Phaser.GameObjects.Text;
          return timerText ? timerText.text : null;
        },
        getCoinsCollected: () => this.gameState.coins_collected,
        getCoinCount: () => this.gameState.score,
        getCoinDisplayText: () => {
          const coinText = this.children.getAll().find(child =>
            child instanceof Phaser.GameObjects.Text &&
            (child as Phaser.GameObjects.Text).text.startsWith('Coins:')
          ) as Phaser.GameObjects.Text;
          return coinText ? coinText.text : null;
        },
        getCoinDisplayColor: () => {
          const coinText = this.children.getAll().find(child =>
            child instanceof Phaser.GameObjects.Text &&
            (child as Phaser.GameObjects.Text).text.startsWith('Coins:')
          ) as Phaser.GameObjects.Text;
          return coinText ? coinText.style.color : null;
        },

        // Objective display test commands
        getObjectiveText: () => {
          const objectiveText = this.children.getAll().find(child =>
            child instanceof Phaser.GameObjects.Text &&
            (child as Phaser.GameObjects.Text).text.includes('Collect all coins')
          ) as Phaser.GameObjects.Text;
          return objectiveText ? objectiveText.text : null;
        },

        getObjectiveTextColor: () => {
          const objectiveText = this.children.getAll().find(child =>
            child instanceof Phaser.GameObjects.Text &&
            (child as Phaser.GameObjects.Text).text.startsWith('Objective:')
          ) as Phaser.GameObjects.Text;
          return objectiveText ? objectiveText.style.color : null;
        },

        getProgressText: () => {
          const coinText = this.children.getAll().find(child =>
            child instanceof Phaser.GameObjects.Text &&
            (child as Phaser.GameObjects.Text).text.startsWith('Coins:')
          ) as Phaser.GameObjects.Text;
          return coinText ? coinText.text : null;
        },

        // Main menu button test commands
        getMainMenuButtonText: () => {
          const mainMenuButton = this.children.getAll().find(child =>
            child instanceof Phaser.GameObjects.Text &&
            (child as Phaser.GameObjects.Text).text.includes('Main Menu')
          ) as Phaser.GameObjects.Text;
          return mainMenuButton ? mainMenuButton.text : null;
        },

        getMainMenuButtonColor: () => {
          const mainMenuButton = this.children.getAll().find(child =>
            child instanceof Phaser.GameObjects.Text &&
            (child as Phaser.GameObjects.Text).text.includes('Main Menu')
          ) as Phaser.GameObjects.Text;
          return mainMenuButton ? mainMenuButton.style.color : null;
        },

        clickMainMenu: () => {
          this.returnToMainMenu();
          return true;
        },

        returnToMainMenu: () => {
          this.returnToMainMenu();
          return true;
        },

        isMainMenuTransitionPending: () => {
          // Check if we're in the process of transitioning to main menu
          return this.scene.key !== 'GameScene';
        },
        getMazeSeed: () => this.gameState.maze_seed,

        // HUD button positioning test commands
        getButtonLayout: () => {
          const HUD_WIDTH = this.scale.displaySize.width;
          const timerSectionWidth = 120;
          const coinSectionWidth = 140;
          const usedSpace = timerSectionWidth + coinSectionWidth + 12 * 2; // padding
          const availableButtonSpace = HUD_WIDTH - usedSpace;
          const minButtonSpace = 90 + 120 + 20; // restart + main menu + spacing

          return {
            viewportWidth: window.innerWidth,
            hudWidth: HUD_WIDTH,
            usedSpace,
            availableButtonSpace,
            minButtonSpace,
            buttonsStacked: availableButtonSpace < minButtonSpace,
            layoutMode: availableButtonSpace >= minButtonSpace ? 'horizontal' : 'stacked'
          };
        },

        getRestartButtonPosition: () => {
          const children = this.children.getAll();
          const restartButton = children.find(child =>
            child instanceof Phaser.GameObjects.Text &&
            (child as Phaser.GameObjects.Text).text.includes('Restart')
          ) as Phaser.GameObjects.Text;

          if (restartButton) {
            return {
              x: restartButton.x,
              y: restartButton.y,
              text: restartButton.text,
              visible: restartButton.visible
            };
          }
          return null;
        },

        getMainMenuButtonPosition: () => {
          const children = this.children.getAll();
          const mainMenuButton = children.find(child =>
            child instanceof Phaser.GameObjects.Text &&
            (child as Phaser.GameObjects.Text).text.includes('Main Menu') ||
            (child as Phaser.GameObjects.Text).text.includes('Menu')
          ) as Phaser.GameObjects.Text;

          if (mainMenuButton) {
            return {
              x: mainMenuButton.x,
              y: mainMenuButton.y,
              text: mainMenuButton.text,
              visible: mainMenuButton.visible
            };
          }
          return null;
        },
        getMazeData: () => mazeData,
        setTimer: (seconds: number) => {
          this.gameState.time_remaining = seconds;
          this.updateTimerDisplay();
        },
        getMazeDimensions: () => ({
          width: mazeData?.width || 0,
          height: mazeData?.height || 0,
          tileSize: this.TILE_SIZE,
          pixelWidth: (mazeData?.width || 0) * this.TILE_SIZE,
          pixelHeight: (mazeData?.height || 0) * this.TILE_SIZE
        }),
        getCameraInfo: () => ({
          zoom: this.cameras.main.zoom,
          scrollX: this.cameras.main.scrollX,
          scrollY: this.cameras.main.scrollY,
          width: this.cameras.main.width,
          height: this.cameras.main.height,
          viewportWidth: this.cameras.main.displayWidth,
          viewportHeight: this.cameras.main.displayHeight
        }),
        getExpectedCameraZoom: () => {
          const mazeData = (this.gameState as any).mazeData;
          if (!mazeData) return null;

          const mazePixelWidth = mazeData.width * this.TILE_SIZE;
          const mazePixelHeight = mazeData.height * this.TILE_SIZE;
          const hudHeight = (this as any).hudHeight || 0;

          const availableViewportHeight = window.innerHeight - hudHeight;
          const availableViewportWidth = window.innerWidth;

          const zoomHeight = availableViewportHeight / mazePixelHeight;
          const zoomWidth = availableViewportWidth / mazePixelWidth;
          const expectedZoom = Math.min(zoomHeight, zoomWidth, 1.0);

          return {
            mazePixelWidth,
            mazePixelHeight,
            hudHeight,
            availableViewportHeight,
            availableViewportWidth,
            zoomHeight,
            zoomWidth,
            expectedZoom
          };
        },
        getTileAt: (x: number, y: number) => {
          if (!mazeData || x < 0 || x >= mazeData.width || y < 0 || y >= mazeData.height) {
            return null;
          }
          return mazeData.grid[y][x]; // 0 = floor, 1 = wall
        },
        getStartPosition: () => mazeData?.start_position || null,
        getExitPosition: () => mazeData?.exit_position || null,
        getCoinPositions: () => mazeData?.coin_positions || [],
        isCoinAt: (gridX: number, gridY: number) => {
          return mazeData?.coin_positions?.some((coin: any) => coin.x === gridX && coin.y === gridY) || false;
        },
        collectCoinAt: (gridX: number, gridY: number) => {
          const coin = mazeData?.coin_positions?.find((coin: any) => coin.x === gridX && coin.y === gridY);
          if (coin) {
            this.collectCoin(coin.id);
            return true;
          }
          return false;
        },
        hasCoinBeenCollected: (coinId: string) => {
          return this.gameState.coins_collected.includes(coinId);
        },
        // Player-specific commands
        getPlayerPosition: () => this.gameState.player_position,
        getPlayerPixelPosition: () => ({
          x: this.player?.x || 0,
          y: this.player?.y || 0
        }),
        getPlayerColor: () => {
          if (!this.player) return null;
          if (this.player instanceof Phaser.GameObjects.Sprite) {
            return 'sprite'; // Using directional sprites
          } else if (this.player instanceof Phaser.GameObjects.Rectangle) {
            return (this.player as Phaser.GameObjects.Rectangle).fillColor;
          }
          return null;
        },
        getPlayerSize: () => {
          if (!this.player) return null;
          if (this.player instanceof Phaser.GameObjects.Sprite) {
            return { width: this.player.width, height: this.player.height };
          } else if (this.player instanceof Phaser.GameObjects.Rectangle) {
            return {
              width: (this.player as Phaser.GameObjects.Rectangle).width,
              height: (this.player as Phaser.GameObjects.Rectangle).height
            };
          }
          return null;
        },
        getPlayerStrokeStyle: () => {
          if (!this.player) return null;
          if (this.player instanceof Phaser.GameObjects.Rectangle) {
            const rect = this.player as Phaser.GameObjects.Rectangle;
            return {
              lineWidth: rect.lineWidth,
              color: rect.strokeColor
            };
          }
          return null;
        },
        canPlayerMoveTo: (gridX: number, gridY: number) => this.canMoveTo(gridX, gridY, mazeData),
        setPlayerPosition: (gridX: number, gridY: number) => {
          if (this.player && this.canMoveTo(gridX, gridY, mazeData)) {
            const { offsetX, offsetY } = this.getMazeOffsets(mazeData);
            this.player.x = offsetX + gridX * this.TILE_SIZE + this.TILE_SIZE / 2;
            this.player.y = offsetY + gridY * this.TILE_SIZE + this.TILE_SIZE / 2;
            if (this.playerGlow) {
              this.playerGlow.x = this.player.x;
              this.playerGlow.y = this.player.y;
            }
            this.gameState.player_position.x = gridX;
            this.gameState.player_position.y = gridY;
          }
        },

        // Level restart commands
        restartLevel: () => {
          this.restartLevel();
          return true;
        },

        // Level completion commands
        movePlayerToExit: () => {
          if (mazeData?.exit_position) {
            const { x, y } = mazeData.exit_position;
            // Use the public setPlayerPosition command
            if (this.player && this.canMoveTo(x, y, mazeData)) {
              const { offsetX, offsetY } = this.getMazeOffsets(mazeData);
              this.player.x = offsetX + x * this.TILE_SIZE + this.TILE_SIZE / 2;
              this.player.y = offsetY + y * this.TILE_SIZE + this.TILE_SIZE / 2;
              if (this.playerGlow) {
                this.playerGlow.x = this.player.x;
                this.playerGlow.y = this.player.y;
              }
              this.gameState.player_position.x = x;
              this.gameState.player_position.y = y;
              // Manually trigger exit check since movement doesn't call checkExitReached
              this.checkExitReached(x, y);
            }
          }
        },
        triggerLevelComplete: () => {
          this.completeLevel();
        },
        isLevelCompleted: () => {
          // Check if we're currently transitioning to level complete
          return this.scene.key !== 'GameScene';
        },

        // Win condition testing commands
        areAllCoinsCollected: () => {
          return this.areAllCoinsCollected();
        },

        getRemainingCoins: () => {
          const mazeData = (this.gameState as any).mazeData;
          const totalCoins = mazeData?.coin_positions?.length || 0;
          const collectedCoins = this.gameState.coins_collected.length;
          return Math.max(0, totalCoins - collectedCoins);
        },

        canExitBeReached: () => {
          return this.areAllCoinsCollected();
        },

        // Game over commands
        triggerGameOver: () => {
          this.gameOver();
        },

        isGameOver: () => {
          // Check if game over has been triggered (input disabled)
          return this.isInputDisabled();
        },

        getGameOverTriggered: () => {
          // Check if we're currently transitioning to game over
          return this.scene.key !== 'GameScene';
        },

        // Control scheme commands
        getControlScheme: () => {
          return this.settings.control_scheme;
        },

        isInputDisabled: () => {
          return this.isInputDisabled();
        },

        debugMovement: () => {
          const mazeData = (this.gameState as any).mazeData;
          if (!mazeData) return 'No maze data';

          const leftPressed = this.settings.control_scheme === 'wasd' ? this.wasdKeys?.A.isDown : this.cursors?.left.isDown;
          const rightPressed = this.settings.control_scheme === 'wasd' ? this.wasdKeys?.D.isDown : this.cursors?.right.isDown;
          const upPressed = this.settings.control_scheme === 'wasd' ? this.wasdKeys?.W.isDown : this.cursors?.up.isDown;
          const downPressed = this.settings.control_scheme === 'wasd' ? this.wasdKeys?.S.isDown : this.cursors?.down.isDown;

          return {
            playerExists: !!this.player,
            inputDisabled: this.isInputDisabled(),
            controlScheme: this.settings.control_scheme,
            keyboardEnabled: this.input.keyboard?.enabled,
            cursorsExist: !!this.cursors,
            wasdKeysExist: !!this.wasdKeys,
            keys: {
              left: leftPressed,
              right: rightPressed,
              up: upPressed,
              down: downPressed,
              rawW: this.wasdKeys?.W?.isDown,
              rawA: this.wasdKeys?.A?.isDown,
              rawS: this.wasdKeys?.S?.isDown,
              rawD: this.wasdKeys?.D?.isDown,
              rawUp: this.cursors?.up?.isDown,
              rawDown: this.cursors?.down?.isDown,
              rawLeft: this.cursors?.left?.isDown,
              rawRight: this.cursors?.right?.isDown
            },
            playerPos: this.gameState.player_position
          };
        },

        // Test movement with specific key presses
        testKeyPress: (keyName: string) => {
          let isPressed = false;

          switch (keyName.toLowerCase()) {
            case 'w':
              isPressed = this.wasdKeys?.W.isDown || false;
              break;
            case 'a':
              isPressed = this.wasdKeys?.A.isDown || false;
              break;
            case 's':
              isPressed = this.wasdKeys?.S.isDown || false;
              break;
            case 'd':
              isPressed = this.wasdKeys?.D.isDown || false;
              break;
            case 'arrowup':
            case 'uparrow':
              isPressed = this.cursors?.up.isDown || false;
              break;
            case 'arrowdown':
            case 'downarrow':
              isPressed = this.cursors?.down.isDown || false;
              break;
            case 'arrowleft':
            case 'leftarrow':
              isPressed = this.cursors?.left.isDown || false;
              break;
            case 'arrowright':
            case 'rightarrow':
              isPressed = this.cursors?.right.isDown || false;
              break;
          }

          return isPressed;
        },

        // Simulate movement for testing (directly trigger movement)
        simulateMovement: (direction: string, duration: number = 1) => {
          if (!this.player) return false;

          const mazeData = (this.gameState as any).mazeData;
          if (!mazeData) return false;

          // Simulate the movement by directly calling movement logic with simulated key states
          const PLAYER_SPEED = 120; // pixels per second
          const { offsetX, offsetY } = this.getMazeOffsets(mazeData);

          // Create simulated key states
          const simulatedKeys = {
            left: direction === 'left',
            right: direction === 'right',
            up: direction === 'up',
            down: direction === 'down'
          };

          // Run movement updates for the specified duration
          const delta = 16.67; // ~60fps
          const steps = Math.ceil((duration * 1000) / delta);

          for (let i = 0; i < steps; i++) {
            // Calculate movement vector based on simulated keys
            let moveX = 0;
            let moveY = 0;

            if (simulatedKeys.left) {
              moveX = -1;
            } else if (simulatedKeys.right) {
              moveX = 1;
            }

            if (simulatedKeys.up) {
              moveY = -1;
            } else if (simulatedKeys.down) {
              moveY = 1;
            }

            console.log(`Simulate step ${i}:`, { moveX, moveY, direction, playerPos: { x: this.player.x, y: this.player.y } });

            // Normalize diagonal movement (though we're only doing cardinal directions)
            if (moveX !== 0 && moveY !== 0) {
              moveX *= 0.707;
              moveY *= 0.707;
            }

            // Only move if keys are pressed
            if (moveX !== 0 || moveY !== 0) {
              // Calculate movement distance for this frame
              const moveDistance = PLAYER_SPEED * (delta / 1000);
              const actualMoveX = moveX * moveDistance;
              const actualMoveY = moveY * moveDistance;

              // Calculate new position
              let newX = this.player.x + actualMoveX;
              let newY = this.player.y + actualMoveY;

              // Prevent player from moving into HUD area
              const hudHeight = (this as any).hudHeight || 0;
              if (newY - 6 < hudHeight) {
                newX = this.player.x + actualMoveX;
                newY = this.player.y;
              }

              // Check collision at new position
              if (this.canMoveToPixel(newX, newY, mazeData)) {
                // Movement is valid, update player position
                this.player.x = newX;
                this.player.y = newY;
                if (this.playerGlow) {
                  this.playerGlow.x = newX;
                  this.playerGlow.y = newY;
                }

                // Update grid position based on new pixel position
                const newGridX = Math.round((newX - offsetX - this.TILE_SIZE / 2) / this.TILE_SIZE);
                const newGridY = Math.round((newY - offsetY - this.TILE_SIZE / 2) / this.TILE_SIZE);

                // Only update game state if grid position actually changed
                if (newGridX !== this.gameState.player_position.x || newGridY !== this.gameState.player_position.y) {
                  // Clamp to valid bounds
                  const clampedGridX = Math.max(0, Math.min(newGridX, mazeData.width - 1));
                  const clampedGridY = Math.max(0, Math.min(newGridY, mazeData.height - 1));

                  this.gameState.player_position.x = clampedGridX;
                  this.gameState.player_position.y = clampedGridY;

                  // Check for coin collection and exit (only when entering a new tile)
                  this.checkCoinCollection(clampedGridX, clampedGridY);
                  this.checkExitReached(clampedGridX, clampedGridY);

                  // Update direction indicator
                  const dirX = newGridX - Math.round((this.player.x - actualMoveX - offsetX - this.TILE_SIZE / 2) / this.TILE_SIZE);
                  const dirY = newGridY - Math.round((this.player.y - actualMoveY - offsetY - this.TILE_SIZE / 2) / this.TILE_SIZE);
                  this.updatePlayerDirection(dirX, dirY);
                }
              } else {
                // Hit a wall - try sliding along the wall
                if (moveX !== 0 && this.canMoveToPixel(this.player.x + actualMoveX, this.player.y, mazeData)) {
                  this.player.x += actualMoveX;
                  if (this.playerGlow) {
                    this.playerGlow.x = this.player.x;
                  }
                } else if (moveY !== 0 && this.canMoveToPixel(this.player.x, this.player.y + actualMoveY, mazeData)) {
                  this.player.y += actualMoveY;
                  if (this.playerGlow) {
                    this.playerGlow.y = this.player.y;
                  }
                }
                // If neither works, player is stuck
              }
            }
          }

          return true;
        },

        // Simulate key press for testing (programmatically trigger movement)
        simulateKeyPress: (keyName: string) => {
          if (!this.player) return false;

          const originalPosition = { x: this.gameState.player_position.x, y: this.gameState.player_position.y };
          const mazeData = (this.gameState as any).mazeData;

          if (!mazeData) return false;

          let targetX = originalPosition.x;
          let targetY = originalPosition.y;

          // Determine movement based on key and control scheme
          if (this.settings.control_scheme === 'wasd') {
            switch (keyName.toLowerCase()) {
              case 'w': targetY = originalPosition.y - 1; break;
              case 's': targetY = originalPosition.y + 1; break;
              case 'a': targetX = originalPosition.x - 1; break;
              case 'd': targetX = originalPosition.x + 1; break;
            }
          } else { // arrows
            switch (keyName.toLowerCase()) {
              case 'arrowup':
              case 'uparrow':
                targetY = originalPosition.y - 1; break;
              case 'arrowdown':
              case 'downarrow':
                targetY = originalPosition.y + 1; break;
              case 'arrowleft':
              case 'leftarrow':
                targetX = originalPosition.x - 1; break;
              case 'arrowright':
              case 'rightarrow':
                targetX = originalPosition.x + 1; break;
            }
          }

          // Check if movement is valid
          if (this.canMoveTo(targetX, targetY, mazeData)) {
            // Apply movement
            const { offsetX, offsetY } = this.getMazeOffsets(mazeData);
            this.player.x = offsetX + targetX * this.TILE_SIZE + this.TILE_SIZE / 2;
            this.player.y = offsetY + targetY * this.TILE_SIZE + this.TILE_SIZE / 2;
            if (this.playerGlow) {
              this.playerGlow.x = this.player.x;
              this.playerGlow.y = this.player.y;
            }
            this.gameState.player_position.x = targetX;
            this.gameState.player_position.y = targetY;

            // Check for coin collection and exit
            this.checkCoinCollection(targetX, targetY);
            this.checkExitReached(targetX, targetY);

            // Update direction indicator
            const moveX = targetX - originalPosition.x;
            const moveY = targetY - originalPosition.y;
            this.updatePlayerDirection(moveX, moveY);

            return true; // Movement successful
          }

          return false; // Movement blocked
        },

        // Audio test commands
        playCoinSound: () => {
          if (this.coinSound && this.settings.sfx_volume > 0) {
            this.coinSound.play({
              volume: this.settings.sfx_volume
            });
            return true;
          }
          return false;
        },

        playWinSound: () => {
          if (this.winSound && this.settings.sfx_volume > 0) {
            this.winSound.play({
              volume: this.settings.sfx_volume
            });
            return true;
          }
          return false;
        },

        playLoseSound: () => {
          if (this.loseSound && this.settings.sfx_volume > 0) {
            this.loseSound.play({
              volume: this.settings.sfx_volume
            });
            return true;
          }
          return false;
        },

        getSfxVolume: () => {
          return this.settings.sfx_volume;
        },

        setSfxVolume: (volume: number) => {
          this.settings.sfx_volume = Math.max(0, Math.min(1, volume));
        },

        isCoinSoundLoaded: () => {
          return this.coinSound !== null;
        },

        isWinSoundLoaded: () => {
          return this.winSound !== null;
        },

        isLoseSoundLoaded: () => {
          return this.loseSound !== null;
        },

        getCoinSoundState: () => {
          if (!this.coinSound) return null;
          return {
            isPlaying: this.coinSound.isPlaying,
            volume: (this.coinSound as any).volume,
            key: this.coinSound.key
          };
        },

        getWinSoundState: () => {
          if (!this.winSound) return null;
          return {
            isPlaying: this.winSound.isPlaying,
            volume: (this.winSound as any).volume,
            key: this.winSound.key
          };
        },

        getLoseSoundState: () => {
          if (!this.loseSound) return null;
          return {
            isPlaying: this.loseSound.isPlaying,
            volume: (this.loseSound as any).volume,
            key: this.loseSound.key
          };
        },

        triggerCoinCollection: (coinId?: string) => {
          // Use a default coin ID if not provided
          const testCoinId = coinId || 'test-coin-0';
          this.collectCoin(testCoinId);
          return true;
        },

        // Coin animation test commands
        isCoinAnimating: (gridX: number, gridY: number) => {
          // Check if a coin at the given position is currently animating
          const coinObject = this.children.getAll().find(child => {
            if (!child || !(child as any).x || !(child as any).y) return false;

            const { offsetX, offsetY } = this.getMazeOffsets(mazeData);
            const expectedX = offsetX + gridX * this.TILE_SIZE + this.TILE_SIZE / 2;
            const expectedY = offsetY + gridY * this.TILE_SIZE + this.TILE_SIZE / 2;

            // Check if it's a coin sprite or rectangle at this position
            if (child instanceof Phaser.GameObjects.Sprite && child.texture.key === 'coin') {
              return Math.abs(child.x - expectedX) < 1 && Math.abs(child.y - expectedY) < 1;
            }
            if (child instanceof Phaser.GameObjects.Rectangle) {
              const rect = child as Phaser.GameObjects.Rectangle;
              return Math.abs(rect.x - expectedX) < 1 && Math.abs(rect.y - expectedY) < 1 &&
                     rect.fillColor === 0xf1c40f; // gold color
            }
            return false;
          });

          if (!coinObject) return false;

          // Check if this object has any active tweens (animations)
          return this.tweens.getTweensOf(coinObject).length > 0;
        },

        getCoinAnimationState: (gridX: number, gridY: number) => {
          // Get detailed animation state for a coin at the given position
          const coinObject = this.children.getAll().find(child => {
            if (!child || !(child as any).x || !(child as any).y) return false;

            const { offsetX, offsetY } = this.getMazeOffsets(mazeData);
            const expectedX = offsetX + gridX * this.TILE_SIZE + this.TILE_SIZE / 2;
            const expectedY = offsetY + gridY * this.TILE_SIZE + this.TILE_SIZE / 2;

            // Check if it's a coin sprite or rectangle at this position
            if (child instanceof Phaser.GameObjects.Sprite && child.texture.key === 'coin') {
              return Math.abs(child.x - expectedX) < 1 && Math.abs(child.y - expectedY) < 1;
            }
            if (child instanceof Phaser.GameObjects.Rectangle) {
              const rect = child as Phaser.GameObjects.Rectangle;
              return Math.abs(rect.x - expectedX) < 1 && Math.abs(rect.y - expectedY) < 1 &&
                     rect.fillColor === 0xf1c40f; // gold color
            }
            return false;
          });

          if (!coinObject) return null;

          const activeTweens = this.tweens.getTweensOf(coinObject);
          if (activeTweens.length === 0) return null;

          const tween = activeTweens[0];
          return {
            isAnimating: true,
            progress: tween.progress,
            alpha: (coinObject as any).alpha,
            scale: (coinObject as any).scale,
            duration: tween.duration,
            elapsed: tween.elapsed,
            remaining: tween.duration - tween.elapsed
          };
        },

        collectCoin: (gridX: number, gridY: number) => {
          // Collect coin at specific grid position (convenience method)
          const mazeData = (this.gameState as any).mazeData;
          if (!mazeData || !mazeData.coin_positions) return false;

          const coin = mazeData.coin_positions.find((coin: any) => coin.x === gridX && coin.y === gridY);
          if (coin) {
            this.collectCoin(coin.id);
            return true;
          }
          return false;
        },

        collectAllCoins: () => {
          // Collect all remaining coins for testing multiple animations
          const coinsCollected = [];
          const mazeData = (this.gameState as any).mazeData;
          const coinPositions = mazeData?.coin_positions || [];

          for (const coin of coinPositions) {
            if (!this.gameState.coins_collected.includes(coin.id)) {
              this.collectCoin(coin.id);
              coinsCollected.push(coin);
            }
          }

          return {
            collectedCount: coinsCollected.length,
            totalCoins: coinPositions.length
          };
        },

        // Maze generation error testing commands
        forceMazeFailure: () => {
          // Temporarily replace generateMaze to force failures for testing
          if (!(window as any).originalGenerateMaze) {
            (window as any).originalGenerateMaze = generateMaze;
          }

          // Replace with a function that always returns unsolvable maze
          (window as any).generateMaze = () => {
            const WIDTH = 21;
            const HEIGHT = 21;
            const grid: number[][] = [];
            for (let y = 0; y < HEIGHT; y++) {
              grid[y] = new Array(WIDTH).fill(1); // All walls - unsolvable
            }
            return {
              grid,
              width: WIDTH,
              height: HEIGHT,
              coin_positions: [],
              exit_position: { x: 19, y: 19 },
              start_position: { x: 1, y: 1 }
            };
          };
          return true;
        },

        restoreMazeGeneration: () => {
          // Restore original maze generation
          if ((window as any).originalGenerateMaze) {
            (window as any).generateMaze = (window as any).originalGenerateMaze;
            (window as any).originalGenerateMaze = null;
          }
          return true;
        },

        // Background music test commands
        playBackgroundMusic: () => {
          if (this.backgroundMusic && this.settings.music_volume > 0) {
            this.backgroundMusic.play();
            return true;
          }
          return false;
        },

        stopBackgroundMusic: () => {
          if (this.backgroundMusic) {
            this.backgroundMusic.stop();
            return true;
          }
          return false;
        },

        getMusicVolume: () => {
          return this.settings.music_volume;
        },

        setMusicVolume: (volume: number) => {
          this.settings.music_volume = Math.max(0, Math.min(1, volume));
          if (this.backgroundMusic) {
            (this.backgroundMusic as any).volume = this.settings.music_volume;
          }
        },

        isBackgroundMusicLoaded: () => {
          return this.backgroundMusic !== null;
        },

        isBackgroundMusicPlaying: () => {
          return this.backgroundMusic?.isPlaying || false;
        },

        getBackgroundMusicState: () => {
          if (!this.backgroundMusic) return null;
          return {
            isPlaying: this.backgroundMusic.isPlaying,
            volume: (this.backgroundMusic as any).volume,
            key: this.backgroundMusic.key,
            loop: (this.backgroundMusic as any).loop
          };
        }
      }
    };
  }

  shutdown() {
    // Clean up resources
    if (this.timerEvent) {
      this.timerEvent.destroy();
      this.timerEvent = null;
    }

    // Stop background music when leaving the scene
    if (this.backgroundMusic && this.backgroundMusic.isPlaying) {
      this.backgroundMusic.stop();
    }
  }
}