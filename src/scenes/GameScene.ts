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

    // Update timer display if timer is running
    if (this.timer && this.gameState.time_remaining > 0) {
      const centerX = this.cameras.main.width / 2;
      const centerY = this.cameras.main.height / 2;

      // Update time display (this is a simple implementation - in a real game you'd cache the text object)
      // For now, we'll just log the remaining time
      console.log(`Time remaining: ${this.gameState.time_remaining}s`);
    }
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
    }
  }

  private isValidPosition(x: number, y: number): boolean {
    // Calculate maze offset to center it on screen
    const mazePixelWidth = this.mazeData.width * this.TILE_SIZE;
    const mazePixelHeight = this.mazeData.height * this.TILE_SIZE;
    const offsetX = (this.cameras.main.width - mazePixelWidth) / 2;
    const offsetY = (this.cameras.main.height - mazePixelHeight) / 2;

    // Convert pixel position to grid coordinates
    const gridX = Math.floor((x - offsetX) / this.TILE_SIZE);
    const gridY = Math.floor((y - offsetY) / this.TILE_SIZE);

    // Check bounds
    if (gridX < 0 || gridX >= this.mazeData.width || gridY < 0 || gridY >= this.mazeData.height) {
      return false;
    }

    // Check if the tile is a wall (0) or floor (1)
    return this.mazeData.grid[gridY][gridX] === 1;
  }

  private createHUD() {
    const centerX = this.cameras.main.width / 2;
    const centerY = this.cameras.main.height / 2;

    // Add HUD elements positioned above the maze
    const hudY = 30;

    this.add.text(centerX, hudY, 'PixelMaze', {
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontSize: '20px',
      color: '#E6EEF6'
    }).setOrigin(0.5);

    this.add.text(centerX, hudY + 25, `Level: ${this.gameState.current_level}`, {
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontSize: '12px',
      color: '#E6EEF6'
    }).setOrigin(0.5);

    this.add.text(centerX, hudY + 45, `Time: ${this.gameState.time_remaining}s`, {
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontSize: '12px',
      color: '#E6EEF6'
    }).setOrigin(0.5);

    this.add.text(centerX, hudY + 65, `Score: ${this.gameState.score}`, {
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontSize: '12px',
      color: '#E6EEF6'
    }).setOrigin(0.5);
  }

  private setupTimer() {
    // Set up a timer that counts down from 60 seconds
    this.timer = this.time.addEvent({
      delay: 1000, // 1 second
      callback: () => {
        this.gameState.time_remaining--;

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

  private setupTestSeam() {
    window.__TEST__ = {
      sceneKey: this.scene.key,
      gameState: () => this.gameState,
      commands: {
        // Test seam commands for testing
        getGameState: () => this.gameState,
        setTimer: (seconds: number) => {
          this.gameState.time_remaining = seconds;
        },
        triggerGameOver: () => {
          this.gameState.time_remaining = 0;
          if (this.timer) {
            this.timer.destroy();
            this.timer = null;
          }
        },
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
          }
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