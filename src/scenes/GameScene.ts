import Phaser from 'phaser';
import { GameState } from '../types/GameState';
import { generateMaze, MazeData } from '../utils/mazeGenerator';
import { saveHighScore, getHighScores } from '../utils/highScoreStorage';
import { loadSettings, Settings } from '../utils/settingsStorage';
import { audioManager } from '../utils/audioManager';

// Extend Window interface for test seam
declare global {
  interface Window {
    __TEST__?: any;
  }
}

export class GameScene extends Phaser.Scene {
  private gameState!: GameState;
  private timer: Phaser.Time.TimerEvent | null = null;
  private mazeSeed: number;
  private mazeData!: MazeData;
  private TILE_SIZE = 16;
  private player!: Phaser.GameObjects.Rectangle;
  private coins: Phaser.GameObjects.Rectangle[] = [];
  private timerText!: Phaser.GameObjects.Text;
  private coinCounterText!: Phaser.GameObjects.Text;
  private isGameOver: boolean = false;
  private controlScheme: 'wasd' | 'arrows' = 'wasd';

  // Audio system
  private backgroundMusic!: Phaser.Sound.BaseSound;
  private coinSfx!: Phaser.Sound.BaseSound;
  private winSfx!: Phaser.Sound.BaseSound;
  private loseSfx!: Phaser.Sound.BaseSound;

  constructor() {
    super({ key: 'GameScene' });
    // Generate random seed for maze
    this.mazeSeed = Math.floor(Math.random() * 1000000);
  }

  preload() {
    console.log('GameScene preload');
    // Load any game assets here if needed

    // Load background music
    this.load.audio('background-music', 'assets/audio/sfx_Creat_20260124_220935.mp3');

    // Load coin collection sound effect
    this.load.audio('coin-sfx', 'assets/audio/sfx_A_bri_20260124_220500.mp3');

    // Load win sound effect for level completion
    this.load.audio('win-sfx', 'assets/audio/win-sfx.mp3');

    // Load lose sound effect for game over
    this.load.audio('lose-sfx', 'assets/audio/lose-sfx.mp3');
  }

  create(data?: any) {
    console.log('GameScene create');

    // Load settings and set control scheme
    const settings = loadSettings();
    this.controlScheme = settings.control_scheme;

    // Always generate a fresh maze seed for new games
    this.mazeSeed = Math.floor(Math.random() * 1000000);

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
    try {
      // Check for test mode maze failure injection
      if ((window as any).__TEST_MAZE_FAILURE__) {
        throw new Error('Test mode: Forced maze generation failure');
      }
      this.mazeData = generateMaze(this.mazeSeed);
      console.log('Maze generated with seed:', this.mazeSeed);
    } catch (error) {
      console.error('Maze generation failed:', error);
      // Create a simple fallback maze - a straight path from start to exit
      this.mazeData = this.createFallbackMaze();
      console.log('Using fallback maze due to generation failure');
    }

    // Set up camera to show full maze
    this.setupCamera();

    // Render the maze
    this.renderMaze();

    // Create player sprite at start position
    this.createPlayer();

    // Set up input handlers for movement
    this.setupInput();

    // Set up timer for 60 seconds
    this.setupTimer();

    // Add HUD with game information
    this.createHUD();

    // Initialize audio system
    this.setupAudio();

    // Start background music if volume > 0
    const musicVolume = audioManager.getMusicVolume();
    if (musicVolume > 0 && this.backgroundMusic) {
      this.backgroundMusic.play({
        volume: musicVolume,
        loop: true
      });
    }

    // Set up test seam for testing
    this.setupTestSeam();
  }

  update(time: number, delta: number) {
    // Stop all game updates if game is over
    if (this.isGameOver) {
      return;
    }

    // Handle player movement
    this.handlePlayerMovement(delta);

    // Update timer display continuously for smooth updates
    this.updateTimerDisplay();

    // Update coin counter display
    this.updateCoinCounterDisplay();
  }

  private renderMaze() {
    const graphics = this.add.graphics();

    // Render each tile at absolute positions (0, 0 to 336, 336)
    for (let y = 0; y < this.mazeData.height; y++) {
      for (let x = 0; x < this.mazeData.width; x++) {
        const tileType = this.mazeData.grid[y][x];
        const pixelX = x * this.TILE_SIZE;
        const pixelY = y * this.TILE_SIZE;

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
    const startPixelX = this.mazeData.start_position.x * this.TILE_SIZE;
    const startPixelY = this.mazeData.start_position.y * this.TILE_SIZE;
    graphics.fillStyle(0x0EA5A4); // Teal color for start position
    graphics.fillRect(startPixelX, startPixelY, this.TILE_SIZE, this.TILE_SIZE);

    // Mark exit position with a different color
    const exitPixelX = this.mazeData.exit_position.x * this.TILE_SIZE;
    const exitPixelY = this.mazeData.exit_position.y * this.TILE_SIZE;
    graphics.fillStyle(0x16A34A); // Green color for exit position
    graphics.fillRect(exitPixelX, exitPixelY, this.TILE_SIZE, this.TILE_SIZE);

    // Render coins on floor tiles
    this.renderCoins();
  }

  private renderCoins() {
    // Clear any existing coins
    this.coins.forEach(coin => coin.destroy());
    this.coins = [];

    // Render each coin at absolute positions
    for (const coinPosition of this.mazeData.coin_positions) {
      const { x: gridX, y: gridY, id } = coinPosition;

      // Only render coins on floor tiles (value 1), and not on start or exit positions
      if (this.mazeData.grid[gridY][gridX] === 1 &&
          !(gridX === this.mazeData.start_position.x && gridY === this.mazeData.start_position.y) &&
          !(gridX === this.mazeData.exit_position.x && gridY === this.mazeData.exit_position.y)) {

        // Center the coin in the tile
        const coinX = gridX * this.TILE_SIZE + this.TILE_SIZE / 2;
        const coinY = gridY * this.TILE_SIZE + this.TILE_SIZE / 2;

        // Create 16x16 coin sprite (using rectangle for now)
        const coin = this.add.rectangle(coinX, coinY, 16, 16, 0xF59E0B); // Yellow color for coins
        coin.setData('coinId', id);
        coin.setData('gridX', gridX);
        coin.setData('gridY', gridY);

        this.coins.push(coin);
      }
    }
  }

  private createPlayer() {
    // Position player at start position (center of tile) in absolute coordinates
    const playerX = this.mazeData.start_position.x * this.TILE_SIZE + this.TILE_SIZE / 2;
    const playerY = this.mazeData.start_position.y * this.TILE_SIZE + this.TILE_SIZE / 2;

    // Create player as a colored rectangle
    this.player = this.add.rectangle(playerX, playerY, 12, 12, 0xF59E0B); // Orange color

    // Update game state with initial player position
    this.gameState.player_position = { x: playerX, y: playerY };
  }

  private setupInput() {
    // Always create both sets of keys so we can dynamically switch
    this.input.keyboard!.createCursorKeys();
    this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.W);
    this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.A);
    this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.S);
    this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.D);

    // Handle unknown input keys with warning based on current control scheme
    this.input.keyboard!.on('keydown', (event: KeyboardEvent) => {
      let validKeys: number[];

      if (this.controlScheme === 'wasd') {
        validKeys = [
          Phaser.Input.Keyboard.KeyCodes.W,
          Phaser.Input.Keyboard.KeyCodes.A,
          Phaser.Input.Keyboard.KeyCodes.S,
          Phaser.Input.Keyboard.KeyCodes.D
        ];
      } else { // arrows
        validKeys = [
          Phaser.Input.Keyboard.KeyCodes.UP,
          Phaser.Input.Keyboard.KeyCodes.DOWN,
          Phaser.Input.Keyboard.KeyCodes.LEFT,
          Phaser.Input.Keyboard.KeyCodes.RIGHT
        ];
      }

      // Check if the pressed key is not one of the valid movement keys for current scheme
      if (!validKeys.includes(event.keyCode)) {
        console.warn(`Unknown input key for ${this.controlScheme} scheme: ${event.key}`);
      }
    });
  }

  private handlePlayerMovement(delta: number) {
    // Get appropriate keys based on control scheme
    let leftKey: Phaser.Input.Keyboard.Key;
    let rightKey: Phaser.Input.Keyboard.Key;
    let upKey: Phaser.Input.Keyboard.Key;
    let downKey: Phaser.Input.Keyboard.Key;

    if (this.controlScheme === 'wasd') {
      leftKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.A);
      rightKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.D);
      upKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.W);
      downKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.S);
    } else { // arrows
      leftKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT);
      rightKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT);
      upKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.UP);
      downKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN);
    }

    // Movement speed: 100 pixels per second
    const speed = 100;
    const moveDistance = (speed * delta) / 1000; // Convert to pixels per frame

    let newX = this.player.x;
    let newY = this.player.y;
    let moved = false;

    // Handle horizontal movement
    if (leftKey.isDown && !rightKey.isDown) {
      newX = this.player.x - moveDistance;
      this.player.rotation = Math.PI; // Face left
      moved = true;
    } else if (rightKey.isDown && !leftKey.isDown) {
      newX = this.player.x + moveDistance;
      this.player.rotation = 0; // Face right
      moved = true;
    }

    // Handle vertical movement
    if (upKey.isDown && !downKey.isDown) {
      newY = this.player.y - moveDistance;
      this.player.rotation = -Math.PI / 2; // Face up
      moved = true;
    } else if (downKey.isDown && !upKey.isDown) {
      newY = this.player.y + moveDistance;
      this.player.rotation = Math.PI / 2; // Face down
      moved = true;
    }

    // Check collision with walls before moving
    if (moved && this.isValidPosition(newX, newY)) {
      this.player.x = newX;
      this.player.y = newY;

      // Update game state with new position
      this.gameState.player_position = { x: this.player.x, y: this.player.y };

      // Check for coin collection after movement
      this.checkCoinCollection();

      // Check for exit tile collision after movement
      this.checkExitCollision();
    }
  }

  private isValidPosition(x: number, y: number): boolean {
    // Player bounds: 12x12 pixels, so half-size is 6
    const playerHalfWidth = 6;
    const playerHalfHeight = 6;

    // Check all four corners of the player's bounding box
    const corners = [
      { x: x - playerHalfWidth, y: y - playerHalfHeight }, // Top-left
      { x: x + playerHalfWidth, y: y - playerHalfHeight }, // Top-right
      { x: x - playerHalfWidth, y: y + playerHalfHeight }, // Bottom-left
      { x: x + playerHalfWidth, y: y + playerHalfHeight }  // Bottom-right
    ];

    // Check each corner
    for (const corner of corners) {
      // Convert pixel position to grid coordinates (no offset needed)
      const gridX = Math.floor(corner.x / this.TILE_SIZE);
      const gridY = Math.floor(corner.y / this.TILE_SIZE);

      // Check bounds
      if (gridX < 0 || gridX >= this.mazeData.width || gridY < 0 || gridY >= this.mazeData.height) {
        return false;
      }

      // Check if the tile is a wall (0) - if any corner is in a wall, position is invalid
      if (this.mazeData.grid[gridY][gridX] === 0) {
        return false;
      }
    }

    // All corners are in valid floor tiles
    return true;
  }

  private checkCoinCollection() {
    // Get player's bounding box (12x12 pixels)
    const playerHalfWidth = 6;
    const playerHalfHeight = 6;
    const playerBounds = {
      left: this.player.x - playerHalfWidth,
      right: this.player.x + playerHalfWidth,
      top: this.player.y - playerHalfHeight,
      bottom: this.player.y + playerHalfHeight
    };

    // Check each coin for overlap with player
    for (let i = this.coins.length - 1; i >= 0; i--) {
      const coin = this.coins[i];
      const coinId = coin.getData('coinId');

      // Skip if coin already collected
      if (this.gameState.coins_collected.includes(coinId)) {
        console.warn(`Coin ${coinId} already collected.`);
        continue;
      }

      // Get coin bounds (16x16 pixels centered on coin position)
      const coinBounds = {
        left: coin.x - 8,
        right: coin.x + 8,
        top: coin.y - 8,
        bottom: coin.y + 8
      };

      // Check for overlap between player and coin bounding boxes
      const overlaps = !(playerBounds.right < coinBounds.left ||
                        playerBounds.left > coinBounds.right ||
                        playerBounds.bottom < coinBounds.top ||
                        playerBounds.top > coinBounds.bottom);

      if (overlaps) {
        // Collect the coin
        this.collectCoin(coinId);
      }
    }
  }

  private checkExitCollision() {
    // Get player's current grid position (no offset needed)
    const gridX = Math.floor(this.player.x / this.TILE_SIZE);
    const gridY = Math.floor(this.player.y / this.TILE_SIZE);

    // Check if player is on the exit tile
    if (gridX === this.mazeData.exit_position.x && gridY === this.mazeData.exit_position.y) {
      this.completeLevel();
    }
  }

  private collectCoin(coinId: string) {
    // Find the coin in the array
    const coinIndex = this.coins.findIndex(coin => coin.getData('coinId') === coinId);

    if (coinIndex !== -1) {
      // Remove coin from display
      this.coins[coinIndex].destroy();
      this.coins.splice(coinIndex, 1);

      // Update game state
      this.gameState.coins_collected.push(coinId);
      this.gameState.score += 1; // Increment score by 1

      // Update coin counter display immediately
      this.updateCoinCounterDisplay();

      // Play coin collection sound effect
      const sfxVolume = audioManager.getSfxVolume();
      if (sfxVolume > 0) {
        this.coinSfx.play({ volume: sfxVolume });
      }

      console.log(`Coin ${coinId} collected! Score: ${this.gameState.score}`);
    }
  }

  private completeLevel() {
    console.log('Level completed! Score:', this.gameState.score);

    // Check if this is a new high score
    this.checkAndSaveHighScore();

    // Stop the timer
    if (this.timer) {
      this.timer.destroy();
      this.timer = null;
    }

    // Play win sound effect
    const sfxVolume = audioManager.getSfxVolume();
    if (sfxVolume > 0) {
      this.winSfx.play({ volume: sfxVolume });
    }

    // Create level complete overlay
    this.createLevelCompleteScreen();
  }

  private checkAndSaveHighScore() {
    try {
      // Get current high scores
      const highScores = getHighScores();

      // Check if current score qualifies as a high score
      const isNewHighScore = highScores.length < 10 ||
        this.gameState.score > (highScores[highScores.length - 1]?.score || 0);

      if (isNewHighScore) {
        console.log(`New high score achieved: ${this.gameState.score} on level ${this.gameState.current_level}`);
        saveHighScore(this.gameState.score, this.gameState.current_level);
      } else {
        console.log(`Score ${this.gameState.score} did not qualify as a new high score`);
      }
    } catch (error) {
      console.error('Failed to check/save high score:', error);
    }
  }

  private triggerGameOver() {
    console.log('Game over! Time\'s up!');

    // Set game over flag to stop updates
    this.isGameOver = true;

    // Stop the timer
    if (this.timer) {
      this.timer.destroy();
      this.timer = null;
    }

    // Play lose sound effect
    const sfxVolume = audioManager.getSfxVolume();
    if (sfxVolume > 0) {
      this.loseSfx.play({ volume: sfxVolume });
    }

    // Create game over overlay
    this.createGameOverScreen();
  }

  private createHUD() {
    try {
      // HUD dimensions and positioning
      const hudHeight = 32;
      const hudY = 8;
      const padding = 8;
      const hudWidth = this.cameras.main.width - 16; // Full width minus margins

      // Create HUD background with required styling
      const hudBg = this.add.graphics();
      hudBg.fillStyle(0x1E293B, 0.8); // #1E293B with 80% opacity
      hudBg.fillRoundedRect(8, hudY, hudWidth, hudHeight, 4); // 4px rounded corners
      hudBg.setDepth(100);

      // Timer display on the left
      const leftX = 8 + padding; // Left margin + padding
      this.timerText = this.add.text(leftX, hudY + padding, `Time: ${this.formatTime(this.gameState.time_remaining)}`, {
        fontFamily: '"Press Start 2P", "Courier New", monospace',
        fontSize: '12px',
        color: '#E6EEF6'
      }).setOrigin(0, 0);
      this.timerText.setDepth(101);

      // Coin counter on the right
      const rightX = this.cameras.main.width - 8 - padding; // Right margin - padding
      this.coinCounterText = this.add.text(rightX, hudY + padding, `Coins: ${this.gameState.coins_collected.length}`, {
        fontFamily: '"Press Start 2P", "Courier New", monospace',
        fontSize: '12px',
        color: '#FBBF24' // Gold color
      }).setOrigin(1, 0); // Align to right edge
      this.coinCounterText.setDepth(101);

    } catch (error) {
      console.error('HUD rendering failed.');
      // Continue game execution even if HUD fails
    }
  }

  private createLevelCompleteScreen() {
    // Create semi-transparent overlay background
    const overlay = this.add.graphics();
    overlay.fillStyle(0x000000, 0.7);
    overlay.fillRect(0, 0, this.cameras.main.width, this.cameras.main.height);
    overlay.setDepth(200);

    // Calculate panel dimensions and position
    const panelWidth = 300;
    const panelHeight = 200;
    const panelX = (this.cameras.main.width - panelWidth) / 2;
    const panelY = (this.cameras.main.height - panelHeight) / 2;

    // Create panel background
    const panelBg = this.add.graphics();
    panelBg.fillStyle(0x1E293B, 0.9); // Dark blue background
    panelBg.fillRoundedRect(panelX, panelY, panelWidth, panelHeight, 8);
    panelBg.setDepth(201);

    // "Level Complete" title
    const titleText = this.add.text(
      this.cameras.main.width / 2,
      panelY + 30,
      'Level Complete',
      {
        fontFamily: '"Press Start 2P", "Courier New", monospace',
        fontSize: '16px',
        color: '#16A34A' // Green color
      }
    ).setOrigin(0.5, 0);
    titleText.setDepth(202);

    // Score display
    const scoreText = this.add.text(
      this.cameras.main.width / 2,
      panelY + 70,
      `Score: ${this.gameState.score}`,
      {
        fontFamily: '"Press Start 2P", "Courier New", monospace',
        fontSize: '14px',
        color: '#E6EEF6' // Light color
      }
    ).setOrigin(0.5, 0);
    scoreText.setDepth(202);

    // Play Again button
    const playAgainButton = this.add.text(
      this.cameras.main.width / 2 - 60,
      panelY + 120,
      'Play Again',
      {
        fontFamily: '"Press Start 2P", "Courier New", monospace',
        fontSize: '12px',
        color: '#0EA5A4' // Teal color
      }
    ).setOrigin(0.5, 0);
    playAgainButton.setDepth(202);
    playAgainButton.setInteractive();
    playAgainButton.on('pointerdown', () => this.restartGame());

    // Main Menu button
    const mainMenuButton = this.add.text(
      this.cameras.main.width / 2 + 60,
      panelY + 120,
      'Main Menu',
      {
        fontFamily: '"Press Start 2P", "Courier New", monospace',
        fontSize: '12px',
        color: '#64748B' // Slate color
      }
    ).setOrigin(0.5, 0);
    mainMenuButton.setDepth(202);
    mainMenuButton.setInteractive();
    mainMenuButton.on('pointerdown', () => this.returnToMenu());
  }

  private createGameOverScreen() {
    // Create semi-transparent overlay background
    const overlay = this.add.graphics();
    overlay.fillStyle(0x000000, 0.7);
    overlay.fillRect(0, 0, this.cameras.main.width, this.cameras.main.height);
    overlay.setDepth(200);

    // Calculate panel dimensions and position
    const panelWidth = 300;
    const panelHeight = 200;
    const panelX = (this.cameras.main.width - panelWidth) / 2;
    const panelY = (this.cameras.main.height - panelHeight) / 2;

    // Create panel background
    const panelBg = this.add.graphics();
    panelBg.fillStyle(0x1E293B, 0.9); // Dark blue background
    panelBg.fillRoundedRect(panelX, panelY, panelWidth, panelHeight, 8);
    panelBg.setDepth(201);

    // "Game Over" title in red color
    const titleText = this.add.text(
      this.cameras.main.width / 2,
      panelY + 30,
      'Game Over',
      {
        fontFamily: '"Press Start 2P", "Courier New", monospace',
        fontSize: '16px',
        color: '#EF4444' // Red color
      }
    ).setOrigin(0.5, 0);
    titleText.setDepth(202);

    // "Time's up!" message in light color
    const messageText = this.add.text(
      this.cameras.main.width / 2,
      panelY + 70,
      "Time's up!",
      {
        fontFamily: '"Press Start 2P", "Courier New", monospace',
        fontSize: '14px',
        color: '#E6EEF6' // Light color
      }
    ).setOrigin(0.5, 0);
    messageText.setDepth(202);

    // Play Again button
    const playAgainButton = this.add.text(
      this.cameras.main.width / 2 - 60,
      panelY + 120,
      'Play Again',
      {
        fontFamily: '"Press Start 2P", "Courier New", monospace',
        fontSize: '12px',
        color: '#0EA5A4' // Teal color
      }
    ).setOrigin(0.5, 0);
    playAgainButton.setDepth(202);
    playAgainButton.setInteractive();
    playAgainButton.on('pointerdown', () => this.restartGame());

    // Main Menu button
    const mainMenuButton = this.add.text(
      this.cameras.main.width / 2 + 60,
      panelY + 120,
      'Main Menu',
      {
        fontFamily: '"Press Start 2P", "Courier New", monospace',
        fontSize: '12px',
        color: '#64748B' // Slate color
      }
    ).setOrigin(0.5, 0);
    mainMenuButton.setDepth(202);
    mainMenuButton.setInteractive();
    mainMenuButton.on('pointerdown', () => this.returnToMenu());
  }

  private restartGame() {
    // Reset game over flag
    this.isGameOver = false;

    // Reset game state to initial values
    this.gameState = {
      current_level: 1,
      score: 0,
      time_remaining: 60,
      player_position: { x: 0, y: 0 },
      coins_collected: [],
      maze_seed: Math.floor(Math.random() * 1000000) // Generate new random seed
    };

    // Update maze seed for new maze generation
    this.mazeSeed = this.gameState.maze_seed;

    // Restart the current scene with reset state
    this.scene.restart();
  }

  private returnToMenu() {
    // Return to main menu
    this.scene.start('MainMenu');
  }

  private setupTimer() {
    // Set up a timer that counts down from 60 seconds
    this.timer = this.time.addEvent({
      delay: 1000, // 1 second
      callback: () => {
        this.gameState.time_remaining--;

        // Update timer display immediately
        this.updateTimerDisplay();

        if (this.gameState.time_remaining <= 0) {
          this.gameState.time_remaining = 0;
          // Timer expired - trigger game over
          this.triggerGameOver();
        }
      },
      callbackScope: this,
      loop: true
    });
  }

  private formatTime(seconds: number): string {
    try {
      // Ensure seconds is a valid number
      if (typeof seconds !== 'number' || isNaN(seconds) || seconds < 0) {
        console.error('Timer initialization failed; using default 60s.');
        seconds = 60;
      }

      const minutes = Math.floor(seconds / 60);
      const remainingSeconds = seconds % 60;
      return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
    } catch (error) {
      console.error('Timer initialization failed; using default 60s.');
      return '01:00'; // Default 60 seconds in MM:SS format
    }
  }

  private updateTimerDisplay() {
    if (this.timerText) {
      this.timerText.setText(`Time: ${this.formatTime(this.gameState.time_remaining)}`);

      // Change color to red when less than 10 seconds remaining
      if (this.gameState.time_remaining < 10) {
        this.timerText.setColor('#EF4444'); // Red color
      } else {
        this.timerText.setColor('#E6EEF6'); // White color
      }
    }
  }

  private updateCoinCounterDisplay() {
    if (this.coinCounterText) {
      this.coinCounterText.setText(`Coins: ${this.gameState.coins_collected.length}`);
    }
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
          this.updateTimerDisplay();
        },
        triggerGameOver: () => {
          // Manually trigger game over logic
          this.isGameOver = true;
          if (this.timer) {
            this.timer.destroy();
            this.timer = null;
          }
          this.createGameOverScreen();
        },
        getTimerDisplay: () => this.timerText ? this.timerText.text : null,
        getTimerColor: () => this.timerText ? this.timerText.style.color : null,
        getCoinCountDisplay: () => this.coinCounterText ? this.coinCounterText.text : null,
        getCoinCountColor: () => this.coinCounterText ? this.coinCounterText.style.color : null,
        // Player-related commands
        getPlayerPosition: () => ({
          x: this.player.x,
          y: this.player.y,
          gridX: Math.floor(this.player.x / this.TILE_SIZE),
          gridY: Math.floor(this.player.y / this.TILE_SIZE)
        }),
        movePlayerTo: (x: number, y: number) => {
          if (this.isValidPosition(x, y)) {
            this.player.x = x;
            this.player.y = y;
            this.gameState.player_position = { x, y };
            // Check for coin collection after moving
            this.checkCoinCollection();
          }
        },
        // Coin-related commands
        getCoinCount: () => this.coins.length,
        getCoinPositions: () => this.coins.map(coin => ({
          x: coin.getData('gridX'),
          y: coin.getData('gridY'),
          id: coin.getData('coinId')
        })),
        collectCoin: (id: string) => {
          this.collectCoin(id);
        },
        // Audio-related commands
        playCoinSfx: () => {
          const sfxVolume = audioManager.getSfxVolume();
          if (sfxVolume > 0 && this.coinSfx) {
            this.coinSfx.play({ volume: sfxVolume });
          }
        },
        playWinSfx: () => {
          const sfxVolume = audioManager.getSfxVolume();
          if (sfxVolume > 0 && this.winSfx) {
            this.winSfx.play({ volume: sfxVolume });
          }
        },
        playLoseSfx: () => {
          const sfxVolume = audioManager.getSfxVolume();
          if (sfxVolume > 0 && this.loseSfx) {
            this.loseSfx.play({ volume: sfxVolume });
          }
        },
        getSfxVolume: () => audioManager.getSfxVolume(),
        getCoinSfxLoaded: () => !!this.coinSfx,
        getWinSfxLoaded: () => !!this.winSfx,
        getLoseSfxLoaded: () => !!this.loseSfx,
        // Background music commands
        playBackgroundMusic: () => {
          const musicVolume = audioManager.getMusicVolume();
          if (musicVolume > 0 && this.backgroundMusic) {
            this.backgroundMusic.play({ volume: musicVolume, loop: true });
          }
        },
        stopBackgroundMusic: () => {
          if (this.backgroundMusic && this.backgroundMusic.isPlaying) {
            this.backgroundMusic.stop();
          }
        },
        getMusicVolume: () => audioManager.getMusicVolume(),
        getBackgroundMusicLoaded: () => !!this.backgroundMusic,
        getBackgroundMusicPlaying: () => this.backgroundMusic ? this.backgroundMusic.isPlaying : false,
        // Level completion commands
        movePlayerToExit: () => {
          const exitX = this.mazeData.exit_position.x * this.TILE_SIZE + this.TILE_SIZE / 2;
          const exitY = this.mazeData.exit_position.y * this.TILE_SIZE + this.TILE_SIZE / 2;

          this.player.x = exitX;
          this.player.y = exitY;
          this.gameState.player_position = { x: exitX, y: exitY };
          this.checkExitCollision();
        },
        triggerLevelComplete: () => {
          this.completeLevel();
        },
        clickPlayAgain: () => {
          // Find and click the Play Again button if it exists
          const playAgainButton = this.children.list.find(child =>
            child instanceof Phaser.GameObjects.Text && child.text === 'Play Again'
          );
          if (playAgainButton) {
            playAgainButton.emit('pointerdown');
          }
        },
        clickMainMenu: () => {
          // Find and click the Main Menu button if it exists
          const mainMenuButton = this.children.list.find(child =>
            child instanceof Phaser.GameObjects.Text && child.text === 'Main Menu'
          );
          if (mainMenuButton) {
            mainMenuButton.emit('pointerdown');
          }
        },
        getLevelCompleteElements: () => {
          const elements = {
            title: null as string | null,
            score: null as string | null,
            playAgainButton: null as string | null,
            mainMenuButton: null as string | null
          };

          this.children.list.forEach(child => {
            if (child instanceof Phaser.GameObjects.Text) {
              if (child.text === 'Level Complete') {
                elements.title = child.text;
              } else if (child.text.startsWith('Score: ')) {
                elements.score = child.text;
              } else if (child.text === 'Play Again') {
                elements.playAgainButton = child.text;
              } else if (child.text === 'Main Menu') {
                elements.mainMenuButton = child.text;
              }
            }
          });

          return elements;
        },
        getGameOverElements: () => {
          const elements = {
            title: null as string | null,
            message: null as string | null,
            playAgainButton: null as string | null,
            mainMenuButton: null as string | null
          };

          this.children.list.forEach(child => {
            if (child instanceof Phaser.GameObjects.Text) {
              if (child.text === 'Game Over') {
                elements.title = child.text;
              } else if (child.text === "Time's up!") {
                elements.message = child.text;
              } else if (child.text === 'Play Again') {
                elements.playAgainButton = child.text;
              } else if (child.text === 'Main Menu') {
                elements.mainMenuButton = child.text;
              }
            }
          });

          return elements;
        },
        // Control scheme commands
        getCurrentControlScheme: () => {
          console.log('Test seam: getting current control scheme from GameScene');
          return this.controlScheme;
        },
        // High score commands
        checkHighScore: (score: number) => {
          // Validate input same as saveHighScore function
          if (typeof score !== 'number' || score < 0) {
            return false;
          }
          const highScores = getHighScores();
          return highScores.length < 10 || score > (highScores[highScores.length - 1]?.score || 0);
        },
        saveHighScore: (score: number, level: number) => {
          saveHighScore(score, level);
        },
        getHighScores: () => {
          return getHighScores();
        },
        clearHighScores: () => {
          try {
            localStorage.removeItem('pixel-game-high-scores');
            return true;
          } catch (error) {
            console.error('Failed to clear high scores:', error);
            return false;
          }
        },
        clickPlayAgainFromGameOver: () => {
          // Find and click the Play Again button from game over screen
          const playAgainButton = this.children.list.find(child =>
            child instanceof Phaser.GameObjects.Text && child.text === 'Play Again'
          );
          if (playAgainButton) {
            playAgainButton.emit('pointerdown');
          }
        },
        clickMainMenuFromGameOver: () => {
          // Find and click the Main Menu button from game over screen
          const mainMenuButton = this.children.list.find(child =>
            child instanceof Phaser.GameObjects.Text && child.text === 'Main Menu'
          );
          if (mainMenuButton) {
            mainMenuButton.emit('pointerdown');
          }
        },
        // Level Complete screen Play Again functionality
        clickPlayAgainFromLevelComplete: () => {
          // Find and click the Play Again button from level complete screen
          const playAgainButton = this.children.list.find(child =>
            child instanceof Phaser.GameObjects.Text && child.text === 'Play Again'
          );
          if (playAgainButton) {
            playAgainButton.emit('pointerdown');
          }
        },
        getGameStateAfterRestart: () => {
          // Return game state after restart to verify reset
          return {
            score: this.gameState.score,
            time_remaining: this.gameState.time_remaining,
            coins_collected: this.gameState.coins_collected.length,
            maze_seed: this.gameState.maze_seed,
            current_level: this.gameState.current_level
          };
        },
        // Maze generation testing commands
        forceMazeGenerationFailure: (enabled: boolean) => {
          // Set a global flag to force maze generation failures for testing
          (window as any).__TEST_MAZE_FAILURE__ = enabled;
        },
        getMazeGenerationFailureMode: () => {
          return !!(window as any).__TEST_MAZE_FAILURE__;
        },
        regenerateMaze: () => {
          // Force regeneration of maze with current seed
          try {
            // Check for test mode maze failure injection
            if ((window as any).__TEST_MAZE_FAILURE__) {
              throw new Error('Test mode: Forced maze regeneration failure');
            }
            this.mazeData = generateMaze(this.mazeSeed);
            this.renderMaze();
            console.log('Maze regenerated with seed:', this.mazeSeed);
          } catch (error) {
            console.error('Maze regeneration failed:', error);
            this.mazeData = this.createFallbackMaze();
            this.renderMaze();
            console.log('Using fallback maze after regeneration failure');
          }
        },
        verifyNewMazeGenerated: () => {
          // Check if maze data exists and has different seed
          return {
            hasMazeData: !!this.mazeData,
            mazeSeed: this.mazeSeed,
            mazeDimensions: this.mazeData ? { width: this.mazeData.width, height: this.mazeData.height } : null
          };
        }
      }
    };
  }

  private createFallbackMaze(): MazeData {
    const MAZE_SIZE = 21;
    const WALL = 0;
    const FLOOR = 1;

    // Create a grid with all walls
    const grid: number[][] = Array(MAZE_SIZE).fill(null).map(() =>
      Array(MAZE_SIZE).fill(WALL)
    );

    // Create a simple straight path from start to exit
    const startX = 1;
    const startY = 1;
    const exitX = MAZE_SIZE - 2;
    const exitY = MAZE_SIZE - 2;

    // Create a straight horizontal path
    for (let x = startX; x <= exitX; x++) {
      grid[startY][x] = FLOOR;
    }

    // Create a vertical path to exit
    for (let y = startY; y <= exitY; y++) {
      grid[y][exitX] = FLOOR;
    }

    // Add some basic walls around the path for maze-like appearance
    // Add walls above and below the horizontal path
    if (startY > 0) {
      for (let x = startX; x <= exitX; x++) {
        grid[startY - 1][x] = WALL;
      }
    }
    if (startY < MAZE_SIZE - 1) {
      for (let x = startX; x <= exitX; x++) {
        grid[startY + 1][x] = FLOOR; // Add some floor tiles for variety
      }
    }

    // Place minimal coins - just a few along the path
    const coinPositions = [
      { x: startX + 2, y: startY, id: 'fallback_coin_0' },
      { x: startX + 5, y: startY, id: 'fallback_coin_1' },
      { x: exitX, y: startY + 2, id: 'fallback_coin_2' }
    ];

    return {
      grid,
      width: MAZE_SIZE,
      height: MAZE_SIZE,
      coin_positions: coinPositions,
      exit_position: { x: exitX, y: exitY },
      start_position: { x: startX, y: startY }
    };
  }

  private setupCamera() {
    // Calculate maze dimensions in pixels
    const mazeWidth = this.mazeData.width * this.TILE_SIZE; // 21 * 16 = 336
    const mazeHeight = this.mazeData.height * this.TILE_SIZE; // 21 * 16 = 336

    // Set camera bounds to the full maze area (0, 0, 336, 336)
    this.cameras.main.setBounds(0, 0, mazeWidth, mazeHeight);

    // Center the camera on the maze
    this.cameras.main.centerOn(mazeWidth / 2, mazeHeight / 2);

    // Check if viewport is too small and needs scaling
    const viewportWidth = this.cameras.main.width;
    const viewportHeight = this.cameras.main.height;

    // Calculate scale factors to fit maze in viewport
    const scaleX = viewportWidth / mazeWidth;
    const scaleY = viewportHeight / mazeHeight;
    const scale = Math.min(scaleX, scaleY); // Use smaller scale to maintain aspect ratio

    // If scale is less than 1, viewport is too small - apply scaling
    if (scale < 1) {
      this.cameras.main.setZoom(scale);
      console.warn('Viewport too small; scaling maze to fit.');
    }
  }

  private setupAudio() {
    try {
      // Register this scene with the audio manager
      audioManager.registerGameScene(this);

      // Create background music
      this.backgroundMusic = this.sound.add('background-music');

      // Create coin collection sound effect
      this.coinSfx = this.sound.add('coin-sfx');

      // Create win sound effect for level completion
      this.winSfx = this.sound.add('win-sfx');

      // Create lose sound effect for game over
      this.loseSfx = this.sound.add('lose-sfx');

      console.log('Audio system initialized with background music, coin, win, and lose SFX');
    } catch (error) {
      console.warn('Audio system initialization failed:', error);
    }
  }

  /**
   * Update music volume (called when settings change)
   */
  updateMusicVolume(volume: number) {
    // Update volume on background music if it exists
    if (this.backgroundMusic) {
      this.backgroundMusic.setVolume(volume);

      // Start playing if volume > 0 and not already playing
      if (volume > 0 && !this.backgroundMusic.isPlaying) {
        this.backgroundMusic.play({ volume: volume, loop: true });
      }
      // Stop playing if volume is 0
      else if (volume === 0 && this.backgroundMusic.isPlaying) {
        this.backgroundMusic.stop();
      }
    }
    console.log(`Music volume updated to: ${volume}`);
  }

  /**
   * Update SFX volume (called when settings change)
   */
  updateSfxVolume(volume: number) {
    // Update volume on existing sound objects
    if (this.coinSfx) {
      this.coinSfx.setVolume(volume);
    }
    if (this.winSfx) {
      this.winSfx.setVolume(volume);
    }
    if (this.loseSfx) {
      this.loseSfx.setVolume(volume);
    }
    console.log(`SFX volume updated to: ${volume}`);
  }

  shutdown() {
    // Clean up timer
    if (this.timer) {
      this.timer.destroy();
      this.timer = null;
    }

    // Unregister from audio manager
    audioManager.unregisterGameScene();
  }
}