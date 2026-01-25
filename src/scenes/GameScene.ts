import Phaser from 'phaser';
import { GameState } from '../types/GameState';
import { generateMaze, MazeData } from '../utils/mazeGenerator';

export class GameScene extends Phaser.Scene {
  private gameState: GameState;
  private timer: Phaser.Time.TimerEvent | null = null;
  private mazeSeed: number;
  private mazeData: MazeData;
  private TILE_SIZE = 16;
  private player: Phaser.GameObjects.Rectangle;
  private coins: Phaser.GameObjects.Rectangle[] = [];
  private timerText: Phaser.GameObjects.Text;
  private coinCounterText: Phaser.GameObjects.Text;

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

    // Create player sprite at start position
    this.createPlayer();

    // Set up input handlers for movement
    this.setupInput();

    // Set up timer for 60 seconds
    this.setupTimer();

    // Set up test seam for testing
    this.setupTestSeam();

    // Add HUD with game information
    this.createHUD();
  }

  update(time: number, delta: number) {
    // Handle player movement
    this.handlePlayerMovement(delta);

    // Update timer display continuously for smooth updates
    this.updateTimerDisplay();

    // Update coin counter display
    this.updateCoinCounterDisplay();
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

    // Render coins on floor tiles
    this.renderCoins();
  }

  private renderCoins() {
    // Calculate maze offset to center it on screen
    const mazePixelWidth = this.mazeData.width * this.TILE_SIZE;
    const mazePixelHeight = this.mazeData.height * this.TILE_SIZE;
    const offsetX = (this.cameras.main.width - mazePixelWidth) / 2;
    const offsetY = (this.cameras.main.height - mazePixelHeight) / 2;

    // Clear any existing coins
    this.coins.forEach(coin => coin.destroy());
    this.coins = [];

    // Render each coin
    for (const coinPosition of this.mazeData.coin_positions) {
      const { x: gridX, y: gridY, id } = coinPosition;

      // Only render coins on floor tiles (value 1), and not on start or exit positions
      if (this.mazeData.grid[gridY][gridX] === 1 &&
          !(gridX === this.mazeData.start_position.x && gridY === this.mazeData.start_position.y) &&
          !(gridX === this.mazeData.exit_position.x && gridY === this.mazeData.exit_position.y)) {

        // Center the coin in the tile
        const coinX = offsetX + gridX * this.TILE_SIZE + this.TILE_SIZE / 2;
        const coinY = offsetY + gridY * this.TILE_SIZE + this.TILE_SIZE / 2;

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
    // Calculate maze offset to center it on screen
    const mazePixelWidth = this.mazeData.width * this.TILE_SIZE;
    const mazePixelHeight = this.mazeData.height * this.TILE_SIZE;
    const offsetX = (this.cameras.main.width - mazePixelWidth) / 2;
    const offsetY = (this.cameras.main.height - mazePixelHeight) / 2;

    // Position player at start position (center of tile)
    const playerX = offsetX + this.mazeData.start_position.x * this.TILE_SIZE + this.TILE_SIZE / 2;
    const playerY = offsetY + this.mazeData.start_position.y * this.TILE_SIZE + this.TILE_SIZE / 2;

    // Create player as a colored rectangle
    this.player = this.add.rectangle(playerX, playerY, 12, 12, 0xF59E0B); // Orange color

    // Update game state with initial player position
    this.gameState.player_position = { x: playerX, y: playerY };
  }

  private setupInput() {
    // Create cursor keys for arrow key movement
    this.input.keyboard.createCursorKeys();

    // Create WASD keys for alternative movement
    this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W);
    this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
    this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S);
    this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);

    // Handle unknown input keys with warning
    this.input.keyboard.on('keydown', (event: KeyboardEvent) => {
      const validKeys = [
        Phaser.Input.Keyboard.KeyCodes.W,
        Phaser.Input.Keyboard.KeyCodes.A,
        Phaser.Input.Keyboard.KeyCodes.S,
        Phaser.Input.Keyboard.KeyCodes.D,
        Phaser.Input.Keyboard.KeyCodes.UP,
        Phaser.Input.Keyboard.KeyCodes.DOWN,
        Phaser.Input.Keyboard.KeyCodes.LEFT,
        Phaser.Input.Keyboard.KeyCodes.RIGHT
      ];

      // Check if the pressed key is not one of the valid movement keys
      if (!validKeys.includes(event.keyCode)) {
        console.warn(`Unknown input key: ${event.key}`);
      }
    });
  }

  private handlePlayerMovement(delta: number) {
    const cursors = this.input.keyboard.createCursorKeys();
    const wKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W);
    const aKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
    const sKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S);
    const dKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);

    // Movement speed: 100 pixels per second
    const speed = 100;
    const moveDistance = (speed * delta) / 1000; // Convert to pixels per frame

    let newX = this.player.x;
    let newY = this.player.y;
    let moved = false;

    // Handle horizontal movement (A/D or Left/Right)
    if ((cursors.left.isDown || aKey.isDown) && !(cursors.right.isDown || dKey.isDown)) {
      newX = this.player.x - moveDistance;
      this.player.rotation = Math.PI; // Face left
      moved = true;
    } else if ((cursors.right.isDown || dKey.isDown) && !(cursors.left.isDown || aKey.isDown)) {
      newX = this.player.x + moveDistance;
      this.player.rotation = 0; // Face right
      moved = true;
    }

    // Handle vertical movement (W/S or Up/Down)
    if ((cursors.up.isDown || wKey.isDown) && !(cursors.down.isDown || sKey.isDown)) {
      newY = this.player.y - moveDistance;
      this.player.rotation = -Math.PI / 2; // Face up
      moved = true;
    } else if ((cursors.down.isDown || sKey.isDown) && !(cursors.up.isDown || wKey.isDown)) {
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
    }
  }

  private isValidPosition(x: number, y: number): boolean {
    // Calculate maze offset to center it on screen
    const mazePixelWidth = this.mazeData.width * this.TILE_SIZE;
    const mazePixelHeight = this.mazeData.height * this.TILE_SIZE;
    const offsetX = (this.cameras.main.width - mazePixelWidth) / 2;
    const offsetY = (this.cameras.main.height - mazePixelHeight) / 2;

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
      // Convert pixel position to grid coordinates
      const gridX = Math.floor((corner.x - offsetX) / this.TILE_SIZE);
      const gridY = Math.floor((corner.y - offsetY) / this.TILE_SIZE);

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

      console.log(`Coin ${coinId} collected! Score: ${this.gameState.score}`);
    }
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
          this.gameState.time_remaining = 0;
          this.updateTimerDisplay();
          if (this.timer) {
            this.timer.destroy();
            this.timer = null;
          }
        },
        getTimerDisplay: () => this.timerText ? this.timerText.text : null,
        getTimerColor: () => this.timerText ? this.timerText.style.color : null,
        getCoinCountDisplay: () => this.coinCounterText ? this.coinCounterText.text : null,
        getCoinCountColor: () => this.coinCounterText ? this.coinCounterText.style.color : null,
        // Player-related commands
        getPlayerPosition: () => ({
          x: this.player.x,
          y: this.player.y,
          gridX: Math.floor((this.player.x - ((this.cameras.main.width - this.mazeData.width * this.TILE_SIZE) / 2)) / this.TILE_SIZE),
          gridY: Math.floor((this.player.y - ((this.cameras.main.height - this.mazeData.height * this.TILE_SIZE) / 2)) / this.TILE_SIZE)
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