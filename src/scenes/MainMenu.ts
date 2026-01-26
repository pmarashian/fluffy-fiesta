import { generateMaze } from '../utils/mazeGenerator';

// Global type declarations for test seam
declare global {
  interface Window {
    __TEST__?: any;
  }
}

export class MainMenu extends Phaser.Scene {
  constructor() {
    super({ key: 'MainMenu' });
  }

  preload() {
    // Load any assets needed for the main menu
    // For now, we'll use built-in text rendering
  }

  create() {
    const { width, height } = this.cameras.main;

    // Create title
    this.add.text(width / 2, height * 0.3, 'PixelMaze', {
      fontSize: '32px',
      color: '#E6EEF6',
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontStyle: 'bold'
    }).setOrigin(0.5);

    // Define button configurations
    const buttonConfigs = [
      { text: 'Start Game', color: '#0EA5A4', y: height * 0.5 },
      { text: 'High Scores', color: '#64748B', y: height * 0.5 + 60 },
      { text: 'Settings', color: '#64748B', y: height * 0.5 + 120 },
      { text: 'Quit', color: '#EF4444', y: height * 0.5 + 180 }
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

      // Add click handler based on button text
      if (config.text === 'Start Game') {
        button.on('pointerdown', () => {
          this.startGame();
        });
      } else if (config.text === 'High Scores') {
        button.on('pointerdown', () => {
          this.showHighScores();
        });
      } else if (config.text === 'Settings') {
        button.on('pointerdown', () => {
          this.showSettings();
        });
      }
      // Other buttons can be handled later
      // else if (config.text === 'Quit') { ... }

      buttons.push(button);
    });

    // Set up test seam for browser testing
    this.setupTestSeam();
  }

  private startGame() {
    // Initialize GameState with defaults
    const gameState = {
      current_level: 1,
      score: 0,
      time_remaining: 60,
      player_position: { x: 1, y: 1 },
      coins_collected: [],
      maze_seed: Math.floor(Math.random() * 1000000)
    };

    // Generate maze
    const mazeData = generateMaze(gameState.maze_seed);

    // Transition to GameScene with initialized state
    this.scene.start('GameScene', {
      gameState: gameState,
      mazeData: mazeData
    });
  }

  private showHighScores() {
    // Pause MainMenu scene and launch HighScores scene as overlay
    this.scene.pause();
    this.scene.launch('HighScores');
  }

  private showSettings() {
    // Pause MainMenu scene and launch Settings scene as overlay
    this.scene.pause();
    this.scene.launch('Settings');
  }

  private setupTestSeam() {
    window.__TEST__ = {
      sceneKey: this.scene.key,
      commands: {
        // Test commands for browser verification
        getTitleText: () => {
          const title = this.children.getAll().find(child =>
            child instanceof Phaser.GameObjects.Text &&
            (child as Phaser.GameObjects.Text).text === 'PixelMaze'
          ) as Phaser.GameObjects.Text;
          return title ? title.text : null;
        },

        getButtonTexts: () => {
          const buttons = this.children.getAll().filter(child =>
            child instanceof Phaser.GameObjects.Text &&
            (child as Phaser.GameObjects.Text).text !== 'PixelMaze'
          ) as Phaser.GameObjects.Text[];
          return buttons.map(button => button.text);
        },

        getTitleColor: () => {
          const title = this.children.getAll().find(child =>
            child instanceof Phaser.GameObjects.Text &&
            (child as Phaser.GameObjects.Text).text === 'PixelMaze'
          ) as Phaser.GameObjects.Text;
          return title ? title.style.color : null;
        },

        getButtonColors: () => {
          const buttons = this.children.getAll().filter(child =>
            child instanceof Phaser.GameObjects.Text &&
            (child as Phaser.GameObjects.Text).text !== 'PixelMaze'
          ) as Phaser.GameObjects.Text[];
          return buttons.map(button => button.style.color);
        },

        // Add command to trigger start game for testing
        clickStartGame: () => {
          this.startGame();
        },

        // Add command to trigger high scores modal for testing
        clickHighScores: () => {
          this.showHighScores();
        },

        // Add command to trigger settings modal for testing
        clickSettings: () => {
          this.showSettings();
        },

        // Add command to verify scene transition
        verifyGameSceneTransition: () => {
          // This will be checked after transition
          return this.scene.key === 'MainMenu'; // Should be false after transition
        }
      }
    };
  }
}