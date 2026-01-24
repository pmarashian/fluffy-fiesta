import Phaser from 'phaser';
import { GameState } from '../types/GameState';
import { MazeData } from '../types/MazeData';
import { saveHighScore, getHighScores } from '../utils/highScoreStorage';

export class GameScene extends Phaser.Scene {
  private player?: Phaser.Physics.Arcade.Sprite;
  private walls?: Phaser.Physics.Arcade.StaticGroup;
  private coins?: Phaser.Physics.Arcade.Group;
  private exit?: Phaser.Physics.Arcade.StaticGroup;
  private wasdKeys?: {
    W: Phaser.Input.Keyboard.Key;
    A: Phaser.Input.Keyboard.Key;
    S: Phaser.Input.Keyboard.Key;
    D: Phaser.Input.Keyboard.Key;
  };
  private gameState?: GameState;
  private mazeData?: MazeData;
  private timerAccumulator: number = 0;
  private gameOver: boolean = false;

  constructor() {
    super('GameScene');
  }

  init(data: { gameState: GameState; mazeData: MazeData }): void {
    this.gameState = data.gameState;
    this.mazeData = data.mazeData;
    console.log('GameScene initialized with game state:', this.gameState);
    console.log('Maze data:', this.mazeData);
  }

  preload(): void {
    // Create a simple colored rectangle as a placeholder sprite
    const graphics = this.add.graphics();
    graphics.fillStyle(0xff0000);
    graphics.fillRect(0, 0, 32, 32);
    graphics.generateTexture('player', 32, 32);
    graphics.destroy();

    // Create coin sprites with unique visual identifiers
    this.createCoinSprites();
  }

  /**
   * Creates unique 16x16 pixel coin sprites for different coin types
   */
  private createCoinSprites(): void {
    // Coin type 0: Gold coin (yellow with gold accents)
    this.createCoinSprite('coin_0', 0xffff00, 0xffd700, 0xb8860b);

    // Coin type 1: Silver coin (gray with silver accents)
    this.createCoinSprite('coin_1', 0xc0c0c0, 0xaaaaaa, 0x808080);

    // Coin type 2: Bronze coin (brown with bronze accents)
    this.createCoinSprite('coin_2', 0xcd7f32, 0xb87333, 0xa0522d);

    // Coin type 3+: Copper coin (reddish-brown with copper accents)
    this.createCoinSprite('coin_3', 0xb87333, 0xa0522d, 0x8b4513);
  }

  /**
   * Creates a single 16x16 coin sprite with specified colors
   */
  private createCoinSprite(key: string, primaryColor: number, secondaryColor: number, accentColor: number): void {
    const graphics = this.add.graphics();

    // Clear graphics
    graphics.clear();

    // Draw coin background (circle)
    graphics.fillStyle(primaryColor);
    graphics.fillCircle(8, 8, 7);

    // Draw coin border
    graphics.lineStyle(1, accentColor);
    graphics.strokeCircle(8, 8, 7);

    // Draw inner design (simple cross pattern)
    graphics.lineStyle(2, secondaryColor);
    graphics.beginPath();
    graphics.moveTo(4, 8);
    graphics.lineTo(12, 8);
    graphics.moveTo(8, 4);
    graphics.lineTo(8, 12);
    graphics.strokePath();

    // Generate texture
    graphics.generateTexture(key, 16, 16);
    graphics.destroy();
  }

  create(): void {
    if (!this.gameState || !this.mazeData) {
      console.error('GameScene: Missing game state or maze data');
      return;
    }

    // Create maze visualization
    this.createMaze();

    // Add player sprite at start position
    this.player = this.physics.add.sprite(
      this.gameState.player_position.x,
      this.gameState.player_position.y,
      'player'
    );
    this.player.setCollideWorldBounds(true);

    // Add collision between player and walls
    if (this.walls) {
      this.physics.add.collider(this.player, this.walls);
    }

    // Add overlap detection for coin collection
    if (this.coins) {
      this.physics.add.overlap(this.player, this.coins, (player, coin) => {
        this.collectCoin(player, coin);
      }, undefined, this);
    }

    // Add overlap detection for exit (level completion)
    if (this.exit) {
      this.physics.add.overlap(this.player, this.exit, (player, exit) => {
        this.completeLevel();
      }, undefined, this);
    }

    // Set up WASD input
    if (this.input.keyboard) {
      this.wasdKeys = {
        W: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
        A: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        S: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
        D: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D)
      };

      // Handle unknown input keys
      this.input.keyboard.on('keydown', (event: KeyboardEvent) => {
        const validKeys = ['W', 'A', 'S', 'D', 'w', 'a', 's', 'd'];
        if (!validKeys.includes(event.key)) {
          console.warn(`Unknown input key: ${event.key}`);
        }
      });
    }

    // Create HUD overlay at top of screen
    try {
      this.createHUD();
    } catch (error) {
      console.error('HUD rendering failed.');
      // Continue game without HUD
    }

    // Add remaining game UI (score and level)
    const scoreText = this.add.text(16, 80, `Score: ${this.gameState.score}`, {
      fontSize: '24px',
      color: '#ffffff'
    });

    const levelText = this.add.text(16, 112, `Level: ${this.gameState.current_level}`, {
      fontSize: '24px',
      color: '#ffffff'
    });

    // Store UI references for updates
    this.data.set('scoreText', scoreText);
    this.data.set('levelText', levelText);
  }

  private createMaze(): void {
    if (!this.mazeData) return;

    const tileSize = 16;

    // Create walls physics group
    this.walls = this.physics.add.staticGroup();

    // Create coins physics group
    this.coins = this.physics.add.group();

    // Create exit physics group
    this.exit = this.physics.add.staticGroup();

    // Create maze walls and floors
    for (let y = 0; y < this.mazeData.height; y++) {
      for (let x = 0; x < this.mazeData.width; x++) {
        const tileType = this.mazeData.grid[y][x];

        // Check if this is the start position
        const isStartPosition = x === this.mazeData.start_position.x && y === this.mazeData.start_position.y;

        // Determine color based on tile type and start position
        let color;
        if (tileType === 1) {
          color = 0x666666; // Wall - lighter gray
        } else if (isStartPosition) {
          color = 0x0088ff; // Start position - blue
        } else {
          color = 0x444444; // Floor - dark gray
        }

        const rect = this.add.rectangle(
          x * tileSize + tileSize / 2,
          y * tileSize + tileSize / 2,
          tileSize,
          tileSize,
          color
        );

        // Add physics body for walls (not for start position even if it's a floor tile)
        if (tileType === 1) { // Wall
          this.walls.add(rect);
        }
      }
    }

    // Add coin sprites (16x16 pixels with unique visual identifiers)
    this.mazeData.coin_positions.forEach(coin => {
      // Extract coin index from ID (e.g., "coin_0" -> 0, "coin-0" -> 0)
      const coinIndex = parseInt(coin.id.split('_').pop() || coin.id.split('-').pop() || '0', 10);
      const coinType = Math.min(coinIndex, 3); // Limit to 4 coin types (0-3)
      const spriteKey = `coin_${coinType}`;

      const coinSprite = this.physics.add.sprite(
        coin.x * tileSize + tileSize / 2,
        coin.y * tileSize + tileSize / 2,
        spriteKey
      );
      coinSprite.setImmovable(true); // Make coin static (can't be pushed)
      coinSprite.setData('coinId', coin.id); // Store coin ID for collection
      this.coins!.add(coinSprite);
    });

    // Mark exit position (make it green)
    const exitRect = this.add.rectangle(
      this.mazeData.exit_position.x * tileSize + tileSize / 2,
      this.mazeData.exit_position.y * tileSize + tileSize / 2,
      tileSize,
      tileSize,
      0x00ff00 // Green exit
    );
    this.exit!.add(exitRect);
  }

  /**
   * Creates the HUD overlay at the top of the screen
   */
  private createHUD(): void {
    if (!this.gameState) {
      throw new Error('Game state not available for HUD creation');
    }

    const cameraWidth = this.cameras.main.width;
    const hudHeight = 40;
    const padding = 8;

    // Create HUD background rectangle
    const hudBackground = this.add.rectangle(
      cameraWidth / 2, // Center horizontally
      hudHeight / 2,   // Center vertically at top
      cameraWidth,     // Full width
      hudHeight,       // Fixed height
      0x1E293B         // Background color #1E293B
    );
    hudBackground.setAlpha(0.8); // 80% opacity

    // Add rounded corners by creating a graphics object
    const graphics = this.add.graphics();
    graphics.fillStyle(0x1E293B, 0.8);
    graphics.fillRoundedRect(0, 0, cameraWidth, hudHeight, 4); // 4px rounded corners
    graphics.generateTexture('hud-background', cameraWidth, hudHeight);
    graphics.destroy();

    // Replace rectangle with rounded texture
    hudBackground.destroy();
    const hudSprite = this.add.sprite(cameraWidth / 2, hudHeight / 2, 'hud-background');

    // Create timer text on the left side (with padding)
    const timeText = this.add.text(
      padding,
      hudHeight / 2,
      `Time: ${this.formatTime(this.gameState.time_remaining)}`,
      {
        fontSize: '20px',
        color: '#ffffff'
      }
    ).setOrigin(0, 0.5); // Left-align, center vertically

    // Create coin counter on the right side (with padding)
    const coinText = this.add.text(
      cameraWidth - padding,
      hudHeight / 2,
      `Coins: ${this.gameState.coins_collected.length}`,
      {
        fontSize: '20px',
        color: '#FBBF24'
      }
    ).setOrigin(1, 0.5); // Right-align, center vertically

    // Store HUD references for updates
    this.data.set('hudBackground', hudSprite);
    this.data.set('timeText', timeText);
    this.data.set('coinText', coinText);
  }

  /**
   * Handles coin collection when player overlaps with a coin
   */
  private collectCoin(player: any, coin: any): void {
    if (!this.gameState) return;

    const coinSprite = coin as Phaser.Physics.Arcade.Sprite;
    const coinId = coinSprite.getData('coinId');

    // Check for duplicate collection
    if (this.gameState.coins_collected.includes(coinId)) {
      console.warn(`Coin ${coinId} already collected.`);
      return;
    }

    // Remove coin from map
    coinSprite.destroy();

    // Update game state
    this.gameState.score += 1;
    this.gameState.coins_collected.push(coinId);

    // Update UI
    const scoreText = this.data.get('scoreText') as Phaser.GameObjects.Text;
    if (scoreText) {
      scoreText.setText(`Score: ${this.gameState.score}`);
    }

    // Update HUD coin counter
    const hudCoinText = this.data.get('coinText') as Phaser.GameObjects.Text;
    if (hudCoinText) {
      hudCoinText.setText(`Coins: ${this.gameState.coins_collected.length}`);
    }

    console.log(`Coin ${coinId} collected! Score: ${this.gameState.score}, Coins: ${this.gameState.coins_collected.length}`);
  }

  /**
   * Handles level completion when player reaches the exit
   */
  private completeLevel(): void {
    if (!this.gameState) return;

    console.log('Level completed! Final score:', this.gameState.score);

    // Check if score is a new high score
    const currentHighScores = getHighScores();
    const isNewHighScore = currentHighScores.length < 10 ||
                           this.gameState.score > (currentHighScores[currentHighScores.length - 1]?.score || 0);

    if (isNewHighScore) {
      console.log('New high score achieved! Saving to localStorage.');
      saveHighScore(this.gameState.score, this.gameState.current_level);
    }

    // Transition to LevelCompleteScene with final score
    this.scene.start('LevelCompleteScene', {
      finalScore: this.gameState.score
    });
  }

  /**
   * Handles game over when timer reaches 0
   */
  private handleGameOver(): void {
    if (!this.gameState) return;

    console.log('Time\'s up! Game over. Final score:', this.gameState.score);

    // Set game over flag to stop updates
    this.gameOver = true;

    // Transition to GameOverScene with final score
    this.scene.start('GameOverScene', {
      finalScore: this.gameState.score
    });
  }

  update(time: number, delta: number): void {
    if (!this.player || !this.wasdKeys) return;

    // Stop updating if game is over
    if (this.gameOver) return;

    // Update timer every second using delta accumulation
    this.updateTimer(delta);

    // Handle player movement at 100 px/s
    const speed = 100;
    let velocityX = 0;
    let velocityY = 0;

    // WASD movement
    if (this.wasdKeys.A.isDown) {
      velocityX = -speed;
    } else if (this.wasdKeys.D.isDown) {
      velocityX = speed;
    }

    if (this.wasdKeys.W.isDown) {
      velocityY = -speed;
    } else if (this.wasdKeys.S.isDown) {
      velocityY = speed;
    }

    this.player.setVelocity(velocityX, velocityY);

    // Face direction of movement
    if (velocityX !== 0 || velocityY !== 0) {
      // Calculate angle in degrees (Phaser uses radians, but we can work with degrees)
      const angle = Phaser.Math.RadToDeg(Math.atan2(velocityY, velocityX));
      this.player.setAngle(angle);
    }
  }

  /**
   * Updates the game timer using frame delta accumulation
   */
  private updateTimer(delta: number): void {
    if (!this.gameState) return;

    try {
      // Accumulate delta time
      this.timerAccumulator += delta;

      // Update timer every second (1000ms)
      if (this.timerAccumulator >= 1000) {
        this.timerAccumulator -= 1000;

        // Decrement timer if not already at 0
        if (this.gameState.time_remaining > 0) {
          this.gameState.time_remaining -= 1;
          this.updateTimerDisplay();

          // Check if timer reached 0
          if (this.gameState.time_remaining === 0) {
            this.handleGameOver();
          }
        }
      }
    } catch (error) {
      console.error('Timer initialization failed; using default 60s.');
      this.gameState.time_remaining = 60;
      this.updateTimerDisplay();
    }
  }

  /**
   * Updates the timer display in MM:SS format
   */
  private updateTimerDisplay(): void {
    if (!this.gameState) return;

    try {
      const timeText = this.data.get('timeText') as Phaser.GameObjects.Text;
      if (timeText) {
        const formattedTime = this.formatTime(this.gameState.time_remaining);
        timeText.setText(`Time: ${formattedTime}`);

        // Change color to red when time is running out (< 10 seconds)
        if (this.gameState.time_remaining < 10) {
          timeText.setColor('#EF4444');
        } else {
          timeText.setColor('#ffffff');
        }
      }
    } catch (error) {
      console.error('Timer display update failed:', error);
    }
  }

  /**
   * Formats seconds into MM:SS format
   */
  private formatTime(seconds: number): string {
    try {
      const minutes = Math.floor(seconds / 60);
      const remainingSeconds = seconds % 60;
      return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
    } catch (error) {
      console.error('Time formatting failed:', error);
      return '00:00';
    }
  }
}