import Phaser from 'phaser';
import { GameState } from '../types/GameState';
import { generateMaze } from '../utils/mazeGenerator';

export class GameScene extends Phaser.Scene {
  private gameState: GameState;
  private timer: Phaser.Time.TimerEvent | null = null;
  private mazeSeed: number;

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
    const mazeData = generateMaze(this.mazeSeed);
    console.log('Maze generated with seed:', this.mazeSeed);

    // Set up timer for 60 seconds
    this.setupTimer();

    // Set up test seam for testing
    this.setupTestSeam();

    // Add some basic visual feedback that we're in the game scene
    const centerX = this.cameras.main.width / 2;
    const centerY = this.cameras.main.height / 2;

    this.add.text(centerX, centerY - 50, 'Game Scene', {
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontSize: '24px',
      color: '#E6EEF6'
    }).setOrigin(0.5);

    this.add.text(centerX, centerY, `Level: ${this.gameState.current_level}`, {
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontSize: '16px',
      color: '#E6EEF6'
    }).setOrigin(0.5);

    this.add.text(centerX, centerY + 30, `Time: ${this.gameState.time_remaining}s`, {
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontSize: '16px',
      color: '#E6EEF6'
    }).setOrigin(0.5);
  }

  update(time: number, delta: number) {
    // Update timer display if timer is running
    if (this.timer && this.gameState.time_remaining > 0) {
      const centerX = this.cameras.main.width / 2;
      const centerY = this.cameras.main.height / 2;

      // Update time display (this is a simple implementation - in a real game you'd cache the text object)
      // For now, we'll just log the remaining time
      console.log(`Time remaining: ${this.gameState.time_remaining}s`);
    }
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