import Phaser from 'phaser';
import { GameState } from '../types/GameState';
import { MazeData } from '../types/MazeData';
import { generateMaze } from '../utils/mazeGenerator';

export class MainMenu extends Phaser.Scene {
  constructor() {
    super('MainMenu');
  }

  preload() {
    // Load any assets needed for the menu
  }

  create() {
    const centerX = this.cameras.main.width / 2;
    const centerY = this.cameras.main.height / 2;

    // Add test seam for automated testing
    (window as any).__TEST__ = {
      ready: true,
      sceneKey: 'MainMenu',
      state: () => ({
        scene: 'MainMenu',
        title: 'PixelMaze',
        buttons: ['Start Game', 'High Scores', 'Settings', 'Quit']
      }),
      commands: {
        clickStartGame: () => this.handleButtonClick('Start Game'),
        clickHighScores: () => this.handleButtonClick('High Scores'),
        clickSettings: () => this.handleButtonClick('Settings')
      }
    };

    // Title
    const title = this.add.text(centerX, centerY - 120, 'PixelMaze', {
      fontSize: '32px',
      color: '#E6EEF6',
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontStyle: 'bold'
    }).setOrigin(0.5);

    // Button configuration
    const buttonConfigs = [
      { text: 'Start Game', color: '#0EA5A4', yOffset: -40 },
      { text: 'High Scores', color: '#64748B', yOffset: 0 },
      { text: 'Settings', color: '#64748B', yOffset: 40 },
      { text: 'Quit', color: '#EF4444', yOffset: 80 }
    ];

    // Create buttons
    buttonConfigs.forEach(config => {
      const button = this.add.text(centerX, centerY + config.yOffset, config.text, {
        fontSize: '18px',
        color: config.color,
        fontFamily: '"Press Start 2P", "Courier New", monospace'
      }).setOrigin(0.5);

      // Make button interactive
      button.setInteractive({ useHandCursor: true });

      // Add hover effect
      button.on('pointerover', () => {
        button.setScale(1.1);
      });

      button.on('pointerout', () => {
        button.setScale(1.0);
      });

      // Add click handler
      button.on('pointerdown', () => {
        this.handleButtonClick(config.text);
      });
    });
  }

  handleButtonClick(buttonText: string) {
    switch (buttonText) {
      case 'Start Game':
        // Initialize new GameState with defaults
        const gameState: GameState = {
          current_level: 1,
          score: 0,
          time_remaining: 60,
          player_position: { x: 1, y: 1 }, // Start position from maze
          coins_collected: [],
          maze_seed: Math.floor(Math.random() * 1000000) // Random seed for maze generation
        };

        // Generate maze with random seed
        const mazeData: MazeData = generateMaze(gameState.maze_seed);

        // Set timer to 60 seconds (will be managed in GameScene)
        // Note: The timer will be started in GameScene

        // Transition to GameScene with game state and maze data
        this.scene.start('GameScene', {
          gameState,
          mazeData
        });
        break;
      case 'High Scores':
        this.scene.start('HighScore');
        break;
      case 'Settings':
        this.scene.start('Settings');
        break;
      case 'Quit':
        // For web games, this might not be applicable, but we can show a message
        console.log('Quit clicked');
        break;
    }
  }

  update(time: number, delta: number) {
    // Menu update logic if needed
  }
}