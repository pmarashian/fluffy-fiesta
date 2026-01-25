import { GameState } from '../types/GameState';
import { generateMaze } from '../utils/mazeGenerator';

// Global type declarations for test seam
declare global {
  interface Window {
    __TEST__?: any;
  }
}

export class GameScene extends Phaser.Scene {
  private gameState!: GameState;
  private timerEvent: Phaser.Time.TimerEvent | null = null;
  private player: Phaser.GameObjects.Rectangle | null = null;
  private cursors: Phaser.Types.Input.Keyboard.CursorKeys | null = null;
  private wasdKeys: { [key: string]: Phaser.Input.Keyboard.Key } | null = null;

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
    this.renderCoins();
    this.createPlayer();
    this.createUI();

    // Set up timer
    this.setupTimer();

    // Set up test seam
    this.setupTestSeam();
  }

  update(_time: number, delta: number) {
    // Game loop
    if (this.player) {
      this.handlePlayerMovement(delta);
    }
    // Update game state, check collisions, etc.
  }

  private createBackground() {
    // Create game background
    const { width, height } = this.cameras.main;
    this.add.rectangle(width / 2, height / 2, width, height, 0x1a1a1a);
  }

  private createPlayer() {
    const mazeData = (this.gameState as any).mazeData;
    if (!mazeData) return;

    const TILE_SIZE = 16;
    const offsetX = (this.cameras.main.width - mazeData.width * TILE_SIZE) / 2;
    const offsetY = (this.cameras.main.height - mazeData.height * TILE_SIZE) / 2;

    // Create player sprite at start position
    const startX = offsetX + mazeData.start_position.x * TILE_SIZE + TILE_SIZE / 2;
    const startY = offsetY + mazeData.start_position.y * TILE_SIZE + TILE_SIZE / 2;

    // Create a simple colored rectangle as player sprite (12x12 to fit within tile)
    this.player = this.add.rectangle(startX, startY, 12, 12, 0xe74c3c);
    this.player.setStrokeStyle(1, 0xc0392b);

    // Update player position in game state
    this.gameState.player_position.x = mazeData.start_position.x;
    this.gameState.player_position.y = mazeData.start_position.y;

    // Set up input
    this.setupInput();
  }

  private setupInput() {
    // Create cursor keys (arrow keys)
    this.cursors = this.input.keyboard!.createCursorKeys();

    // Create WASD keys
    this.wasdKeys = {
      W: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      A: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      S: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      D: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.D)
    };

    // Add global keydown listener for unknown keys
    this.input.keyboard!.on('keydown', (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();

      // Define known movement keys
      const knownKeys = ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'];

      // Check if this is an unknown key
      if (!knownKeys.includes(key)) {
        console.warn(`Unknown input key: ${key}`);
      }
    });
  }

  private handlePlayerMovement(delta: number) {
    if (!this.player || !this.cursors || !this.wasdKeys) return;

    const mazeData = (this.gameState as any).mazeData;
    if (!mazeData) return;

    const TILE_SIZE = 16;
    const PLAYER_SPEED = 100; // pixels per second

    // Get current player position in pixels
    const currentX = this.player.x;
    const currentY = this.player.y;

    // Calculate current grid position
    const offsetX = (this.cameras.main.width - mazeData.width * TILE_SIZE) / 2;
    const offsetY = (this.cameras.main.height - mazeData.height * TILE_SIZE) / 2;
    const gridX = Math.floor((currentX - offsetX) / TILE_SIZE);
    const gridY = Math.floor((currentY - offsetY) / TILE_SIZE);

    // Determine which keys are pressed (support both WASD and arrows)
    const leftPressed = this.cursors.left.isDown || this.wasdKeys.A.isDown;
    const rightPressed = this.cursors.right.isDown || this.wasdKeys.D.isDown;
    const upPressed = this.cursors.up.isDown || this.wasdKeys.W.isDown;
    const downPressed = this.cursors.down.isDown || this.wasdKeys.S.isDown;

    // Calculate movement vector based on priority and validity
    let moveX = 0;
    let moveY = 0;

    // Check horizontal movement first (higher priority)
    if (leftPressed && !rightPressed) {
      if (this.canMoveTo(gridX - 1, gridY, mazeData)) {
        moveX = -PLAYER_SPEED * (delta / 1000);
      }
    } else if (rightPressed && !leftPressed) {
      if (this.canMoveTo(gridX + 1, gridY, mazeData)) {
        moveX = PLAYER_SPEED * (delta / 1000);
      }
    }

    // Check vertical movement
    if (upPressed && !downPressed) {
      if (this.canMoveTo(gridX, gridY - 1, mazeData)) {
        moveY = -PLAYER_SPEED * (delta / 1000);
      }
    } else if (downPressed && !upPressed) {
      if (this.canMoveTo(gridX, gridY + 1, mazeData)) {
        moveY = PLAYER_SPEED * (delta / 1000);
      }
    }

    // Handle diagonal movement (both directions must be valid)
    if (moveX === 0 && moveY === 0) {
      // Try diagonal if both horizontal and vertical keys are pressed
      if ((leftPressed || rightPressed) && (upPressed || downPressed)) {
        const diagX = leftPressed ? -1 : 1;
        const diagY = upPressed ? -1 : 1;

        if (this.canMoveTo(gridX + diagX, gridY, mazeData) &&
            this.canMoveTo(gridX, gridY + diagY, mazeData) &&
            this.canMoveTo(gridX + diagX, gridY + diagY, mazeData)) {
          moveX = (leftPressed ? -1 : 1) * PLAYER_SPEED * (delta / 1000);
          moveY = (upPressed ? -1 : 1) * PLAYER_SPEED * (delta / 1000);
        }
      }
    }

    // Apply movement
    if (moveX !== 0 || moveY !== 0) {
      this.player.x += moveX;
      this.player.y += moveY;

      // Update player position in game state (grid coordinates)
      const newGridX = Math.floor((this.player.x - offsetX) / TILE_SIZE);
      const newGridY = Math.floor((this.player.y - offsetY) / TILE_SIZE);
      this.gameState.player_position.x = newGridX;
      this.gameState.player_position.y = newGridY;

      // Check for coin collection at new position
      this.checkCoinCollection(newGridX, newGridY);

      // Face direction of movement (simple color change for now)
      this.updatePlayerDirection(moveX, moveY);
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

  private checkCoinCollection(gridX: number, gridY: number): void {
    const mazeData = (this.gameState as any).mazeData;
    if (!mazeData || !mazeData.coin_positions) return;

    // Find coin at this position
    const coin = mazeData.coin_positions.find((coin: any) => coin.x === gridX && coin.y === gridY);
    if (coin) {
      this.collectCoin(coin.id);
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

    const TILE_SIZE = 16;
    const offsetX = (this.cameras.main.width - mazeData.width * TILE_SIZE) / 2;
    const offsetY = (this.cameras.main.height - mazeData.height * TILE_SIZE) / 2;

    // Calculate pixel position
    const pixelX = offsetX + coinPosition.x * TILE_SIZE + TILE_SIZE / 2;
    const pixelY = offsetY + coinPosition.y * TILE_SIZE + TILE_SIZE / 2;

    // Find and remove the coin sprite
    const coinSprite = this.children.getAll().find(child =>
      child instanceof Phaser.GameObjects.Rectangle &&
      child.x === pixelX &&
      child.y === pixelY &&
      (child as Phaser.GameObjects.Rectangle).fillColor === 0xf1c40f // gold color
    ) as Phaser.GameObjects.Rectangle;

    if (coinSprite) {
      coinSprite.destroy();
    }
  }

  private updatePlayerDirection(moveX: number, moveY: number) {
    // Simple direction indication with color changes
    // This could be enhanced with actual sprite animations later
    if (!this.player) return;

    // Default color
    let color = 0xe74c3c; // red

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

    this.player.setFillStyle(color);
  }

  private createUI() {
    // Create basic UI elements
    this.add.text(10, 10, `Level: ${this.gameState.current_level}`, {
      fontSize: '16px',
      color: '#ffffff'
    });

    // Format initial time as MM:SS
    const minutes = Math.floor(this.gameState.time_remaining / 60);
    const seconds = this.gameState.time_remaining % 60;
    const formattedTime = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

    this.add.text(10, 30, `Time: ${formattedTime}`, {
      fontSize: '16px',
      color: '#ffffff'
    });

    // Create coin counter on the right side of HUD
    const coinText = this.add.text(this.cameras.main.width - 10, 10, `Coins: ${this.gameState.score}`, {
      fontSize: '16px',
      color: '#FBBF24'
    });
    coinText.setOrigin(1, 0); // Right-align the text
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

  private renderCoins() {
    const mazeData = (this.gameState as any).mazeData;
    if (!mazeData || !mazeData.coin_positions) return;

    const TILE_SIZE = 16; // 16x16 pixels per tile
    const offsetX = (this.cameras.main.width - mazeData.width * TILE_SIZE) / 2;
    const offsetY = (this.cameras.main.height - mazeData.height * TILE_SIZE) / 2;

    // Render each coin
    for (const coin of mazeData.coin_positions) {
      const pixelX = offsetX + coin.x * TILE_SIZE + TILE_SIZE / 2;
      const pixelY = offsetY + coin.y * TILE_SIZE + TILE_SIZE / 2;

      // Create 16x16 coin sprite with gold color
      this.add.rectangle(pixelX, pixelY, TILE_SIZE, TILE_SIZE, 0xf1c40f)
        .setStrokeStyle(1, 0xf39c12);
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
      coinText.setText(`Coins: ${this.gameState.score}`);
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
        canPlayerMoveTo: (gridX: number, gridY: number) => this.canMoveTo(gridX, gridY, mazeData),
        setPlayerPosition: (gridX: number, gridY: number) => {
          if (this.player && this.canMoveTo(gridX, gridY, mazeData)) {
            const TILE_SIZE = 16;
            const offsetX = (this.cameras.main.width - mazeData.width * TILE_SIZE) / 2;
            const offsetY = (this.cameras.main.height - mazeData.height * TILE_SIZE) / 2;
            this.player.x = offsetX + gridX * TILE_SIZE + TILE_SIZE / 2;
            this.player.y = offsetY + gridY * TILE_SIZE + TILE_SIZE / 2;
            this.gameState.player_position.x = gridX;
            this.gameState.player_position.y = gridY;
          }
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
  }
}