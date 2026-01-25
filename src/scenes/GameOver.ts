import { generateMaze } from '../utils/mazeGenerator';

// Global type declarations for test seam
declare global {
  interface Window {
    __TEST__?: any;
  }
}

export class GameOver extends Phaser.Scene {
  private finalScore: number = 0;

  constructor() {
    super({ key: 'GameOver' });
  }

  init(data?: any) {
    // Get final score from passed data
    this.finalScore = data?.score || 0;
  }

  preload() {
    // Load any assets needed for the game over screen
    // For now, we'll use built-in text rendering
  }

  create() {
    const { width, height } = this.cameras.main;

    // Create background
    this.add.rectangle(width / 2, height / 2, width, height, 0x1a1a1a);

    // Create "Game Over" title in #EF4444 (red)
    this.add.text(width / 2, height * 0.3, 'Game Over', {
      fontSize: '32px',
      color: '#EF4444',
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontStyle: 'bold'
    }).setOrigin(0.5);

    // Create "Time's up!" message in #E6EEF6 (light blue)
    this.add.text(width / 2, height * 0.45, "Time's up!", {
      fontSize: '24px',
      color: '#E6EEF6',
      fontFamily: '"Press Start 2P", "Courier New", monospace'
    }).setOrigin(0.5);

    // Define button configurations
    const buttonConfigs = [
      { text: 'Play Again', color: '#0EA5A4', y: height * 0.6, action: () => this.playAgain() },
      { text: 'Main Menu', color: '#64748B', y: height * 0.6 + 80, action: () => this.goToMainMenu() }
    ];

    // Create buttons
    const buttons: Phaser.GameObjects.Text[] = [];

    buttonConfigs.forEach(config => {
      const button = this.add.text(width / 2, config.y, config.text, {
        fontSize: '20px',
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
      button.on('pointerdown', config.action);

      buttons.push(button);
    });

    // Set up test seam for browser testing
    this.setupTestSeam();
  }

  private playAgain() {
    // Reset game state for restart
    const freshGameState = {
      current_level: 1,
      score: 0,
      time_remaining: 60,
      player_position: { x: 1, y: 1 },
      coins_collected: [],
      maze_seed: Math.floor(Math.random() * 1000000)
    };

    // Generate new maze with random seed
    const freshMazeData = generateMaze(freshGameState.maze_seed);

    // Start new GameScene with fresh state
    this.scene.start('GameScene', {
      gameState: freshGameState,
      mazeData: freshMazeData
    });
  }

  private goToMainMenu() {
    // Return to main menu
    this.scene.start('MainMenu');
  }

  private setupTestSeam() {
    window.__TEST__ = {
      sceneKey: this.scene.key,
      commands: {
        // Test commands for browser verification
        getGameOverTitle: () => {
          const title = this.children.getAll().find(child =>
            child instanceof Phaser.GameObjects.Text &&
            (child as Phaser.GameObjects.Text).text === 'Game Over'
          ) as Phaser.GameObjects.Text;
          return title ? title.text : null;
        },

        getGameOverTitleColor: () => {
          const title = this.children.getAll().find(child =>
            child instanceof Phaser.GameObjects.Text &&
            (child as Phaser.GameObjects.Text).text === 'Game Over'
          ) as Phaser.GameObjects.Text;
          return title ? title.style.color : null;
        },

        getTimesUpMessage: () => {
          const message = this.children.getAll().find(child =>
            child instanceof Phaser.GameObjects.Text &&
            (child as Phaser.GameObjects.Text).text === "Time's up!"
          ) as Phaser.GameObjects.Text;
          return message ? message.text : null;
        },

        getTimesUpMessageColor: () => {
          const message = this.children.getAll().find(child =>
            child instanceof Phaser.GameObjects.Text &&
            (child as Phaser.GameObjects.Text).text === "Time's up!"
          ) as Phaser.GameObjects.Text;
          return message ? message.style.color : null;
        },

        getButtonTexts: () => {
          const buttons = this.children.getAll().filter(child =>
            child instanceof Phaser.GameObjects.Text &&
            !((child as Phaser.GameObjects.Text).text === 'Game Over') &&
            !((child as Phaser.GameObjects.Text).text === "Time's up!")
          ) as Phaser.GameObjects.Text[];
          return buttons.map(button => button.text);
        },

        getButtonColors: () => {
          const buttons = this.children.getAll().filter(child =>
            child instanceof Phaser.GameObjects.Text &&
            !((child as Phaser.GameObjects.Text).text === 'Game Over') &&
            !((child as Phaser.GameObjects.Text).text === "Time's up!")
          ) as Phaser.GameObjects.Text[];
          return buttons.map(button => button.style.color);
        },

        // Commands to simulate button clicks for testing
        clickPlayAgain: () => {
          this.playAgain();
        },

        clickMainMenu: () => {
          this.goToMainMenu();
        },

        // Restart game command for testing
        restartGame: () => {
          this.playAgain();
        },

        // Get final score for verification
        getFinalScore: () => this.finalScore
      }
    };
  }
}