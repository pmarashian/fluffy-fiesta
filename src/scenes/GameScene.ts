import Phaser from 'phaser';
import { GameState } from '../types/GameState';
import { MazeData } from '../types/MazeData';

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

  constructor() {
    super('GameScene');
  }

  init(data: { gameState: GameState; mazeData: MazeData }) {
    this.gameState = data.gameState;
    this.mazeData = data.mazeData;
  }

  /**
   * Render the 21x21 maze grid with 16x16 pixel tiles
   */
  private renderMaze(): void {
    const TILE_SIZE = 16;
    const mazeOffsetX = (this.cameras.main.width - this.mazeData.width * TILE_SIZE) / 2;
    const mazeOffsetY = (this.cameras.main.height - this.mazeData.height * TILE_SIZE) / 2 + 40; // +40 for UI space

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

      // Render coin as a yellow circle
      const coinSprite = this.add.circle(pixelX, pixelY, tileSize/4, 0xffff00);
      coinSprite.name = 'coin';
    }
  }

  /**
   * Create the player sprite at the maze start position
   */
  private createPlayer(): void {
    const TILE_SIZE = 16;
    const mazeOffsetX = (this.cameras.main.width - this.mazeData.width * TILE_SIZE) / 2;
    const mazeOffsetY = (this.cameras.main.height - this.mazeData.height * TILE_SIZE) / 2 + 40; // +40 for UI space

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
  }

  preload() {
    // Load game assets here
  }

  create() {
    // Render the maze grid
    this.renderMaze();

    // Create player sprite at start position
    this.createPlayer();

    // Setup input controls
    this.setupInput();

    // Display game state information overlay
    const centerX = this.cameras.main.width / 2;
    const topY = 20;

    const levelText = this.add.text(centerX, topY, `Level: ${this.gameState.current_level}`, {
      fontSize: '18px',
      color: '#ffffff',
      fontFamily: 'Arial',
      backgroundColor: '#000000',
      padding: { x: 10, y: 5 }
    }).setOrigin(0.5);

    const scoreText = this.add.text(10, topY, `Score: ${this.gameState.score}`, {
      fontSize: '16px',
      color: '#ffffff',
      fontFamily: 'Arial',
      backgroundColor: '#000000',
      padding: { x: 8, y: 4 }
    }).setOrigin(0, 0.5);

    const timeText = this.add.text(this.cameras.main.width - 10, topY, `Time: ${this.gameState.time_remaining}s`, {
      fontSize: '16px',
      color: '#ffffff',
      fontFamily: 'Arial',
      backgroundColor: '#000000',
      padding: { x: 8, y: 4 }
    }).setOrigin(1, 0.5);

    // Add test seam for automated testing
    (window as any).__TEST__ = {
      ready: true,
      sceneKey: 'GameScene',
      state: () => ({
        scene: 'GameScene',
        gameState: this.gameState,
        mazeData: {
          width: this.mazeData.width,
          height: this.mazeData.height,
          coinCount: this.mazeData.coin_positions.length,
          mazeSeed: this.gameState.maze_seed,
          rendered: true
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
        }
      })
    };
  }


  update(time: number, delta: number) {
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
    if (this.wasd.W.isDown) {
      velocityY = -speed;
      facingDirection = 'up';
    } else if (this.wasd.S.isDown) {
      velocityY = speed;
      facingDirection = 'down';
    }

    if (this.wasd.A.isDown) {
      velocityX = -speed;
      facingDirection = 'left';
    } else if (this.wasd.D.isDown) {
      velocityX = speed;
      facingDirection = 'right';
    }

    // Apply movement (delta is in milliseconds, so divide by 1000)
    const deltaSeconds = delta / 1000;
    this.player.x += velocityX * deltaSeconds;
    this.player.y += velocityY * deltaSeconds;

    // Update player facing direction (change color based on direction)
    this.updatePlayerFacing(facingDirection);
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