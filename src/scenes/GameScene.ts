import Phaser from 'phaser';
import { generateMaze } from '../maze/generator';
import { MazeData, Position, Coin, createNewGameState, GameState, createDefaultSettings } from '../types/game';
import { PersistenceService } from '../utils/persistence';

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

  // Camera configuration
  private cameraMode: 'fixed' | 'follow' = 'fixed'; // Future-proof for follow mode
  private cameraFollowLerp: number = 0.1; // Smooth following lerp factor

  // Sprite groups for maze entities
  private wallSprites: Phaser.GameObjects.Group | null = null;
  private floorSprites: Phaser.GameObjects.Group | null = null;
  private coinSprites: Phaser.GameObjects.Group | null = null;
  private playerSprite: Phaser.Physics.Arcade.Sprite | null = null;
  private exitSprite: Phaser.GameObjects.Sprite | null = null;

  // Input and movement properties
  private cursors: Phaser.Types.Input.Keyboard.CursorKeys | null = null;
  private wasdKeys: { W?: Phaser.Input.Keyboard.Key, A?: Phaser.Input.Keyboard.Key, S?: Phaser.Input.Keyboard.Key, D?: Phaser.Input.Keyboard.Key } = {};
  private playerSpeed: number = 80; // pixels per second
  private canMove: boolean = true; // For disabling input during win/lose transitions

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

    // Set up input handling
    this.setupInput();

    const centerX = this.cameras.main.width / 2;
    const centerY = this.cameras.main.height / 2;

    // HUD creation with error handling
    try {
      // HUD Background with rounded corners
      const hudGraphics = this.add.graphics();
      hudGraphics.fillStyle(0x1E293B, 0.8);
      hudGraphics.fillRoundedRect(0, 0, this.cameras.main.width, 40, 4); // 4px rounded corners

      // HUD - Timer (top left with 8px padding)
      this.timerText = this.add.text(8, 8, 'Time: 60.00', {
        fontSize: '14px',
        color: '#E6EEF6',
        fontFamily: '"Press Start 2P", "Courier New", monospace',
        fontStyle: 'bold'
      });

      // HUD - Score (top right with 8px padding)
      this.scoreText = this.add.text(this.cameras.main.width - 8, 8, `Coins: ${this.score}`, {
        fontSize: '14px',
        color: '#FBBF24',
        fontFamily: '"Press Start 2P", "Courier New", monospace',
        fontStyle: 'bold'
      }).setOrigin(1, 0);
    } catch (error) {
      console.error('HUD rendering failed.');
      // Continue without HUD - game is still playable
    }

    // Initialize maze data
    this.initializeMaze();

    // Configure camera for maze framing and bounds
    this.setupCamera();

    // Set up coin collection physics overlap
    this.setupCoinCollection();

    // Set up exit detection physics overlap
    this.setupExitDetection();

    // Start the game timer
    this.startGameTimer();
  }

  /**
   * Set up keyboard input handling
   */
  private setupInput() {
    // Create cursor keys (arrow keys)
    this.cursors = this.input.keyboard!.createCursorKeys();

    // Create WASD keys for movement (main controls per PRD)
    this.wasdKeys.W = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.W);
    this.wasdKeys.A = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.A);
    this.wasdKeys.S = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.S);
    this.wasdKeys.D = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.D);

    // Add general key input listener for unrecognized keys
    this.input.keyboard!.on('keydown', (event: KeyboardEvent) => {
      // Check if this is a movement key we recognize
      const isRecognizedKey =
        event.key === 'w' || event.key === 'W' ||
        event.key === 'a' || event.key === 'A' ||
        event.key === 's' || event.key === 'S' ||
        event.key === 'd' || event.key === 'D' ||
        event.key === 'ArrowUp' || event.key === 'ArrowDown' ||
        event.key === 'ArrowLeft' || event.key === 'ArrowRight';

      // If not recognized and not a system key, log warning
      if (!isRecognizedKey && !event.ctrlKey && !event.altKey && !event.metaKey && !event.shiftKey) {
        console.warn(`Unknown input key: ${event.key}`);
      }
    });
  }

  /**
   * Configure camera for maze framing and bounds
   */
  private setupCamera() {
    if (!this.mazeData) return;

    // Calculate maze dimensions
    const mazePixelWidth = this.mazeData.width * this.TILE_SIZE;
    const mazePixelHeight = this.mazeData.height * this.TILE_SIZE;

    // Check if viewport is too small to display full maze
    const viewportWidth = this.cameras.main.width;
    const viewportHeight = this.cameras.main.height - 40; // Account for HUD height

    if (viewportWidth < mazePixelWidth || viewportHeight < mazePixelHeight) {
      console.warn('Viewport too small; scaling maze to fit.');
      // Calculate scale factor to fit maze in viewport while maintaining aspect ratio
      const scaleX = viewportWidth / mazePixelWidth;
      const scaleY = viewportHeight / mazePixelHeight;
      const scale = Math.min(scaleX, scaleY);

      // Apply scaling to the entire scene
      this.cameras.main.setZoom(scale);
    }

    // Set camera bounds to prevent showing outside the maze world
    // Camera bounds are set to the maze dimensions, preventing camera from showing beyond maze edges
    this.cameras.main.setBounds(0, 0, mazePixelWidth, mazePixelHeight);

    // Enable Arcade physics with maze-based bounds
    this.physics.world.setBounds(0, 0, mazePixelWidth, mazePixelHeight);

    // Initialize camera mode (fixed by default per PRD)
    this.setCameraMode('fixed');
  }

  /**
   * Set camera mode (fixed or follow)
   * Future-proof for when larger mazes require camera following
   */
  private setCameraMode(mode: 'fixed' | 'follow') {
    this.cameraMode = mode;

    if (mode === 'fixed') {
      this.setFixedCamera();
    } else if (mode === 'follow') {
      this.setFollowCamera();
    }
  }

  /**
   * Configure camera for fixed mode (shows entire maze)
   */
  private setFixedCamera() {
    if (!this.mazeData) return;

    const mazePixelWidth = this.mazeData.width * this.TILE_SIZE;
    const mazePixelHeight = this.mazeData.height * this.TILE_SIZE;

    // Center camera on the maze
    const cameraCenterX = mazePixelWidth / 2;
    const cameraCenterY = mazePixelHeight / 2;
    this.cameras.main.centerOn(cameraCenterX, cameraCenterY);

    // Stop following if active
    this.cameras.main.stopFollow();
  }

  /**
   * Configure camera for follow mode (follows player)
   * Future-proof for larger mazes that don't fit on screen
   */
  private setFollowCamera() {
    if (!this.playerSprite) return;

    // Start following the player with smooth lerping
    this.cameras.main.startFollow(this.playerSprite, true, this.cameraFollowLerp, this.cameraFollowLerp);
  }

  /**
   * Update camera behavior (called in update loop)
   * Handles smooth following and other camera logic
   */
  private updateCamera() {
    // Currently no special camera updates needed for fixed mode
    // Future follow mode updates would go here if needed
  }

  /**
   * Set up physics overlap detection for coin collection
   */
  private setupCoinCollection() {
    if (!this.playerSprite || !this.coinSprites) return;

    // Set up overlap detection between player and coins
    this.physics.add.overlap(this.playerSprite, this.coinSprites, this.collectCoin, undefined, this);
  }

  /**
   * Set up physics overlap detection for reaching the exit
   */
  private setupExitDetection() {
    if (!this.playerSprite || !this.exitSprite) return;

    // Set up overlap detection between player and exit
    this.physics.add.overlap(this.playerSprite, this.exitSprite, this.reachExit, undefined, this);
  }

  /**
   * Handle reaching the exit when player overlaps with exit sprite
   */
  private reachExit(player: Phaser.Types.Physics.Arcade.GameObjectWithBody | Phaser.Tilemaps.Tile, exit: Phaser.Types.Physics.Arcade.GameObjectWithBody | Phaser.Tilemaps.Tile) {
    // Trigger level complete
    this.levelComplete();
  }

  /**
   * Handle coin collection when player overlaps with a coin
   */
  private collectCoin(player: Phaser.Types.Physics.Arcade.GameObjectWithBody | Phaser.Tilemaps.Tile, coin: Phaser.Types.Physics.Arcade.GameObjectWithBody | Phaser.Tilemaps.Tile) {
    if (!this.mazeData || !this.gameState) return;

    // Get the coin sprite
    const coinSprite = coin as Phaser.GameObjects.Image;

    // Find the coin data by position
    const coinX = coinSprite.x;
    const coinY = coinSprite.y;

    // Maze is rendered at world coordinates (0,0) - no offset needed
    const offsetX = 0;
    const offsetY = 0;

    const gridX = Math.floor((coinX - offsetX - this.TILE_SIZE / 2) / this.TILE_SIZE);
    const gridY = Math.floor((coinY - offsetY - this.TILE_SIZE / 2) / this.TILE_SIZE);

    // Find the coin in maze data
    const coinData = this.mazeData.coinPositions.find(coin =>
      coin.position.x === gridX && coin.position.y === gridY
    );

    if (!coinData) {
      console.warn(`Coin not found in maze data at position (${gridX}, ${gridY})`);
      return;
    }

    // Check if coin was already collected
    if (this.gameState.coinsCollected.includes(coinData.id)) {
      console.warn(`Coin ${coinData.id} already collected.`);
      return;
    }

    // Collect the coin
    this.gameState.coinsCollected.push(coinData.id);
    this.score += 1;

    // Remove the coin sprite from the game
    coinSprite.destroy();

    // Update HUD display
    this.updateHUD();

    console.log(`Coin ${coinData.id} collected. Score: ${this.score}`);
  }

  /**
   * Update HUD display with current values
   */
  private updateHUD() {
    if (this.scoreText) {
      this.scoreText.setText(`Coins: ${this.score}`);
    }
  }

  /**
   * Handle smooth player movement with collision detection
   */
  private handlePlayerMovement() {
    if (!this.playerSprite || !this.canMove || !this.mazeData || !this.gameState) return;

    let velocityX = 0;
    let velocityY = 0;

    // Handle WASD input (primary controls per PRD)
    if (this.wasdKeys.W?.isDown || this.cursors?.up.isDown) {
      velocityY = -this.playerSpeed;
    } else if (this.wasdKeys.S?.isDown || this.cursors?.down.isDown) {
      velocityY = this.playerSpeed;
    }

    if (this.wasdKeys.A?.isDown || this.cursors?.left.isDown) {
      velocityX = -this.playerSpeed;
    } else if (this.wasdKeys.D?.isDown || this.cursors?.right.isDown) {
      velocityX = this.playerSpeed;
    }

    // Apply velocity to player sprite
    this.playerSprite.setVelocity(velocityX, velocityY);

    // Check for collisions with walls and constrain movement
    this.handleWallCollisions();

    // Update game state with current grid position
    this.updatePlayerGridPosition();
  }

  /**
   * Handle collision detection and movement constraints with walls
   */
  private handleWallCollisions() {
    if (!this.playerSprite || !this.mazeData) return;

    const playerX = this.playerSprite.x;
    const playerY = this.playerSprite.y;

    // Maze is rendered at world coordinates (0,0) - no offset needed
    const offsetX = 0;
    const offsetY = 0;

    // Calculate player's grid position
    const gridX = Math.floor((playerX - offsetX) / this.TILE_SIZE);
    const gridY = Math.floor((playerY - offsetY) / this.TILE_SIZE);

    // Check adjacent cells for walls and constrain movement
    const playerSize = 12; // Half of display size (24/2)

    // Check all four directions for potential wall collisions
    const directions = [
      { dx: 0, dy: -1, checkX: playerX, checkY: playerY - playerSize }, // Up
      { dx: 0, dy: 1, checkX: playerX, checkY: playerY + playerSize },  // Down
      { dx: -1, dy: 0, checkX: playerX - playerSize, checkY: playerY }, // Left
      { dx: 1, dy: 0, checkX: playerX + playerSize, checkY: playerY }   // Right
    ];

    for (const dir of directions) {
      const checkGridX = Math.floor((dir.checkX - offsetX) / this.TILE_SIZE);
      const checkGridY = Math.floor((dir.checkY - offsetY) / this.TILE_SIZE);

      // If this position would be in a wall, stop movement in that direction
      if (this.isWallAt(checkGridX, checkGridY)) {
        if (dir.dx !== 0) {
          // Horizontal collision - stop X velocity
          this.playerSprite.setVelocityX(0);
          // Snap to grid boundary
          const snapX = offsetX + (gridX + (dir.dx > 0 ? 0.5 : 1.5)) * this.TILE_SIZE;
          this.playerSprite.x = snapX;
        } else if (dir.dy !== 0) {
          // Vertical collision - stop Y velocity
          this.playerSprite.setVelocityY(0);
          // Snap to grid boundary
          const snapY = offsetY + (gridY + (dir.dy > 0 ? 0.5 : 1.5)) * this.TILE_SIZE;
          this.playerSprite.y = snapY;
        }
      }
    }

    // Ensure player stays within maze bounds
    const minX = offsetX + this.TILE_SIZE / 2;
    const maxX = offsetX + (this.mazeData.width - 1) * this.TILE_SIZE + this.TILE_SIZE / 2;
    const minY = offsetY + this.TILE_SIZE / 2;
    const maxY = offsetY + (this.mazeData.height - 1) * this.TILE_SIZE + this.TILE_SIZE / 2;

    this.playerSprite.x = Phaser.Math.Clamp(this.playerSprite.x, minX, maxX);
    this.playerSprite.y = Phaser.Math.Clamp(this.playerSprite.y, minY, maxY);
  }

  /**
   * Check if there's a wall at the given grid coordinates
   */
  private isWallAt(gridX: number, gridY: number): boolean {
    if (!this.mazeData) return true; // Default to wall if no maze data

    // Check bounds
    if (gridX < 0 || gridX >= this.mazeData.width || gridY < 0 || gridY >= this.mazeData.height) {
      return true; // Out of bounds is treated as wall
    }

    return this.mazeData.grid[gridY][gridX] === 1;
  }

  /**
   * Update the game state with the player's current grid position
   */
  private updatePlayerGridPosition() {
    if (!this.playerSprite || !this.mazeData || !this.gameState) return;

    // Maze is rendered at world coordinates (0,0) - no offset needed
    const offsetX = 0;
    const offsetY = 0;

    // Calculate grid position from pixel position
    const gridX = Math.round((this.playerSprite.x - offsetX - this.TILE_SIZE / 2) / this.TILE_SIZE);
    const gridY = Math.round((this.playerSprite.y - offsetY - this.TILE_SIZE / 2) / this.TILE_SIZE);

    // Update game state if position changed
    if (this.gameState.playerPosition.x !== gridX || this.gameState.playerPosition.y !== gridY) {
      this.gameState.playerPosition.x = gridX;
      this.gameState.playerPosition.y = gridY;

      // Track visited cells for progress
      const cellKey = `${gridX},${gridY}`;
      if (!this.gameState.progress.cellsVisited.has(cellKey)) {
        this.gameState.progress.cellsVisited.add(cellKey);
      }
    }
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

    // Handle player movement
    this.handlePlayerMovement();

    // Update camera behavior
    this.updateCamera();

    // Check for game end conditions
    if (this.timeRemaining <= 0) {
      this.gameOver();
    }
  }

  private startGameTimer() {
    try {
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
    } catch (error) {
      console.error('Timer initialization failed; using default 60s.');
      // Fallback to default 60 second timer
      this.timeRemaining = 60;
      // Try to set up a basic timer using setTimeout as fallback
      setTimeout(() => this.gameOver(), 60000);
    }
  }

  private gameOver() {
    // Disable input during game over transition
    this.canMove = false;

    // Stop player movement
    if (this.playerSprite) {
      this.playerSprite.setVelocity(0, 0);
    }

    // Stop the timer
    if (this.gameTimer) {
      this.gameTimer.destroy();
      this.gameTimer = null;
    }

    // Transition to game over scene
    this.scene.start('GameOverScene');
  }

  /**
   * Check if the given score is a new high score
   */
  private isNewHighScore(score: number): boolean {
    return PersistenceService.isHighScore(score);
  }

  /**
   * Save a high score to localStorage
   */
  private saveHighScore(score: number) {
    // Use current maze data for the score entry
    const mazeId = this.mazeData?.id || 'default-maze';
    const difficulty = this.mazeData?.difficulty || 'easy';
    const timeMs = Math.floor((Date.now() - (this.gameState?.timer.startTime || Date.now())));

    PersistenceService.addHighScoreEntry('Player', score, timeMs, mazeId, difficulty);
  }

  private levelComplete() {
    // Disable input during level complete transition
    this.canMove = false;

    // Stop player movement
    if (this.playerSprite) {
      this.playerSprite.setVelocity(0, 0);
    }

    // Stop the timer
    if (this.gameTimer) {
      this.gameTimer.destroy();
      this.gameTimer = null;
    }

    // Check if this is a new high score
    const isNewHighScore = this.isNewHighScore(this.score);

    // If it's a new high score, save it to localStorage
    if (isNewHighScore) {
      this.saveHighScore(this.score);
    }

    // Transition to level complete scene
    this.scene.start('LevelCompleteScene', { score: this.score, isNewHighScore });
  }

  /**
   * Initialize maze data and game state
   */
  private initializeMaze() {
    // Generate maze
    this.mazeData = generateMaze();

    // Load settings from persistence and create game state
    const settings = PersistenceService.loadSettings();
    this.gameState = createNewGameState(this.mazeData, settings);

    // Initialize sprite groups
    this.wallSprites = this.add.group();
    this.floorSprites = this.add.group();
    this.coinSprites = this.add.group();

    // Load and render maze
    this.loadMazeAssets();
    this.renderMaze();

    // Configure camera after maze is rendered
    this.setupCamera();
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

    // Render maze at world coordinates (0,0) - camera will handle centering
    const offsetX = 0;
    const offsetY = 0;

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

      // Create coin sprite with physics body for overlap detection
      const coinSprite = this.physics.add.staticSprite(pixelX, pixelY, 'coin');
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
   * Render player sprite with physics
   */
  private renderPlayer(offsetX: number, offsetY: number) {
    if (!this.gameState) return;

    const pixelX = offsetX + this.gameState.playerPosition.x * this.TILE_SIZE + this.TILE_SIZE / 2;
    const pixelY = offsetY + this.gameState.playerPosition.y * this.TILE_SIZE + this.TILE_SIZE / 2;

    // Create player sprite with physics
    this.playerSprite = this.physics.add.sprite(pixelX, pixelY, 'player');
    this.playerSprite.setOrigin(0.5, 0.5);
    this.playerSprite.setDisplaySize(24, 24); // Slightly smaller than tile size

    // Configure physics body
    this.playerSprite.setCollideWorldBounds(false); // We'll handle maze boundaries manually
    this.playerSprite.setDrag(800, 800); // Add drag for smoother movement
    this.playerSprite.setMaxVelocity(120, 120); // Cap maximum speed
  }

}