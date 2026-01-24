import Phaser from 'phaser';
import { GameState } from '../types/GameState';
import { MazeData } from '../types/MazeData';
import { generateMaze } from '../utils/mazeGenerator';

export class GameOver extends Phaser.Scene {
  private gameState!: GameState;

  constructor() {
    super('GameOver');
  }

  init(data: { gameState: GameState }) {
    this.gameState = data.gameState;
  }

  create() {
    const centerX = this.cameras.main.width / 2;
    const centerY = this.cameras.main.height / 2;

    // Add test seam for automated testing
    (window as any).__TEST__ = {
      ready: true,
      sceneKey: 'GameOver',
      state: () => ({
        scene: 'GameOver',
        title: {
          text: 'Game Over',
          color: '#EF4444'
        },
        message: {
          text: "Time's up!",
          color: '#E6EEF6'
        },
        buttons: ['Try Again', 'Main Menu']
      }),
      commands: {
        clickTryAgain: () => this.handleButtonClick('Try Again'),
        clickMainMenu: () => this.handleButtonClick('Main Menu'),
        restartGame: () => this.handleButtonClick('Try Again')
      }
    };

    // Title: "Game Over" in color #EF4444
    const title = this.add.text(centerX, centerY - 80, 'Game Over', {
      fontSize: '32px',
      color: '#EF4444',
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontStyle: 'bold'
    }).setOrigin(0.5);

    // Message: "Time's up!" in color #E6EEF6
    const message = this.add.text(centerX, centerY - 20, "Time's up!", {
      fontSize: '24px',
      color: '#E6EEF6',
      fontFamily: '"Press Start 2P", "Courier New", monospace'
    }).setOrigin(0.5);

    // Button configuration
    const buttonConfigs = [
      { text: 'Try Again', color: '#0EA5A4', yOffset: 60 },
      { text: 'Main Menu', color: '#64748B', yOffset: 100 }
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
      case 'Try Again':
        // Reset GameState with defaults
        const gameState: GameState = {
          current_level: 1,
          score: 0,
          time_remaining: 60,
          player_position: { x: 1, y: 1 }, // Start position from maze
          coins_collected: [],
          maze_seed: Math.floor(Math.random() * 1000000) // Random seed for maze generation
        };

        // Generate new maze with random seed
        try {
          const mazeData: MazeData = generateMaze(gameState.maze_seed);

          // Transition directly to GameScene with fresh game state and maze data
          this.scene.start('GameScene', {
            gameState,
            mazeData
          });
        } catch (error) {
          console.error('Failed to generate maze for game retry:', error);
          this.showMazeGenerationError();
        }
        break;
      case 'Main Menu':
        // Return to main menu
        this.scene.start('MainMenu');
        break;
    }
  }

  /**
   * Show error message when maze generation fails
   */
  showMazeGenerationError() {
    // Clear existing scene elements
    this.children.removeAll();

    // Add error title
    const errorTitle = this.add.text(
      this.cameras.main.centerX,
      this.cameras.main.centerY - 80,
      'Maze Generation Failed',
      {
        fontFamily: 'Courier New',
        fontSize: '24px',
        color: '#EF4444',
        fontStyle: 'bold'
      }
    ).setOrigin(0.5);

    // Add error message
    const errorMessage = this.add.text(
      this.cameras.main.centerX,
      this.cameras.main.centerY - 20,
      'Unable to generate a playable maze.\nPlease try again.',
      {
        fontFamily: 'Courier New',
        fontSize: '16px',
        color: '#E6EEF6',
        align: 'center'
      }
    ).setOrigin(0.5);

    // Add retry button
    const retryButton = this.add.text(
      this.cameras.main.centerX,
      this.cameras.main.centerY + 60,
      'Retry',
      {
        fontFamily: 'Courier New',
        fontSize: '18px',
        color: '#0EA5A4',
        backgroundColor: '#1E293B',
        padding: { x: 20, y: 10 }
      }
    ).setOrigin(0.5).setInteractive();

    retryButton.on('pointerdown', () => {
      // Restart the scene to try again
      this.scene.restart();
    });

    retryButton.on('pointerover', () => {
      retryButton.setColor('#16A34A');
    });

    retryButton.on('pointerout', () => {
      retryButton.setColor('#0EA5A4');
    });

    // Update test seam for error state
    (window as any).__TEST__ = {
      ready: true,
      sceneKey: 'GameOver',
      state: () => ({
        scene: 'GameOver',
        error: true,
        errorMessage: 'Maze Generation Failed',
        retryButton: 'Retry'
      }),
      retryGame: () => this.scene.restart()
    };
  }
}