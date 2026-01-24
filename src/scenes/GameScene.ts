import Phaser from 'phaser';
import { GameState } from '../types/GameState';
import { MazeData } from '../types/MazeData';

export class GameScene extends Phaser.Scene {
  private gameState!: GameState;
  private mazeData!: MazeData;

  constructor() {
    super('GameScene');
  }

  init(data: { gameState: GameState; mazeData: MazeData }) {
    this.gameState = data.gameState;
    this.mazeData = data.mazeData;
  }

  preload() {
    // Load game assets here
  }

  create() {
    // Create game objects here
    const centerX = this.cameras.main.width / 2;
    const centerY = this.cameras.main.height / 2;

    // Display game state information
    const title = this.add.text(centerX, centerY - 80, 'Game Started!', {
      fontSize: '32px',
      color: '#ffffff',
      fontFamily: 'Arial'
    }).setOrigin(0.5);

    const levelText = this.add.text(centerX, centerY - 20, `Level: ${this.gameState.current_level}`, {
      fontSize: '24px',
      color: '#ffffff',
      fontFamily: 'Arial'
    }).setOrigin(0.5);

    const scoreText = this.add.text(centerX, centerY + 10, `Score: ${this.gameState.score}`, {
      fontSize: '24px',
      color: '#ffffff',
      fontFamily: 'Arial'
    }).setOrigin(0.5);

    const timeText = this.add.text(centerX, centerY + 40, `Time: ${this.gameState.time_remaining}s`, {
      fontSize: '24px',
      color: '#ffffff',
      fontFamily: 'Arial'
    }).setOrigin(0.5);

    const mazeText = this.add.text(centerX, centerY + 70, `Maze: ${this.mazeData.width}x${this.mazeData.height} (Seed: ${this.gameState.maze_seed})`, {
      fontSize: '16px',
      color: '#cccccc',
      fontFamily: 'Arial'
    }).setOrigin(0.5);

    const coinsText = this.add.text(centerX, centerY + 95, `Coins: ${this.mazeData.coin_positions.length}`, {
      fontSize: '16px',
      color: '#cccccc',
      fontFamily: 'Arial'
    }).setOrigin(0.5);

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
          mazeSeed: this.gameState.maze_seed
        }
      })
    };
  }


  update(time: number, delta: number) {
    // Game logic here
  }
}