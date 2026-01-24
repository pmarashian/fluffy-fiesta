import Phaser from 'phaser';
import { GameState } from '../types/GameState';
import { MazeData } from '../types/MazeData';

export class GameScene extends Phaser.Scene {
  private player?: Phaser.Physics.Arcade.Sprite;
  private walls?: Phaser.Physics.Arcade.StaticGroup;
  private wasdKeys?: {
    W: Phaser.Input.Keyboard.Key;
    A: Phaser.Input.Keyboard.Key;
    S: Phaser.Input.Keyboard.Key;
    D: Phaser.Input.Keyboard.Key;
  };
  private gameState?: GameState;
  private mazeData?: MazeData;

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

    // Add game UI
    const scoreText = this.add.text(16, 16, `Score: ${this.gameState.score}`, {
      fontSize: '24px',
      color: '#ffffff'
    });

    const timeText = this.add.text(16, 48, `Time: ${this.gameState.time_remaining}`, {
      fontSize: '24px',
      color: '#ffffff'
    });

    const levelText = this.add.text(16, 80, `Level: ${this.gameState.current_level}`, {
      fontSize: '24px',
      color: '#ffffff'
    });

    // Store UI references for updates
    this.data.set('scoreText', scoreText);
    this.data.set('timeText', timeText);
    this.data.set('levelText', levelText);
  }

  private createMaze(): void {
    if (!this.mazeData) return;

    const tileSize = 16;

    // Create walls physics group
    this.walls = this.physics.add.staticGroup();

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

    // Add coin sprites
    this.mazeData.coin_positions.forEach(coin => {
      const coinSprite = this.add.circle(
        coin.x * tileSize + tileSize / 2,
        coin.y * tileSize + tileSize / 2,
        8,
        0xffff00 // Yellow coins
      );
      this.physics.add.existing(coinSprite, true); // true = static body
    });

    // Mark exit position (make it green)
    const exitRect = this.add.rectangle(
      this.mazeData.exit_position.x * tileSize + tileSize / 2,
      this.mazeData.exit_position.y * tileSize + tileSize / 2,
      tileSize,
      tileSize,
      0x00ff00 // Green exit
    );
  }

  update(): void {
    if (!this.player || !this.wasdKeys) return;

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
}