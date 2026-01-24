import Phaser from 'phaser';

// Extend window interface for test seam
declare global {
  interface Window {
    __TEST__?: any;
  }
}

export default class MainMenu extends Phaser.Scene {
  constructor() {
    super('MainMenu');
  }

  preload() {
    // Load any menu-specific assets if needed
    // For now, we'll use built-in text rendering
  }

  create() {
    console.log('MainMenu: Create phase - Loading main menu');

    const { width, height } = this.cameras.main;

    // Setup test seam for verification
    if (typeof window !== 'undefined') {
      window.__TEST__ = {
        ready: true,
        sceneKey: 'MainMenu',
        titleText: 'PixelMaze',
        buttonCount: 4,
        buttonTexts: ['Start Game', 'High Scores', 'Settings', 'Quit'],
        gameState: () => ({
          scene: 'MainMenu',
          titleVisible: true,
          buttonsVisible: true
        }),
        commands: {
          clickStartGame: () => this.handleButtonClick('Start Game'),
          clickHighScores: () => this.handleButtonClick('High Scores'),
          clickSettings: () => this.handleButtonClick('Settings'),
          clickQuit: () => this.handleButtonClick('Quit')
        }
      };
    }

    // Center coordinates
    const centerX = width / 2;
    const centerY = height / 2;

    // Title
    const title = this.add.text(centerX, centerY - 100, 'PixelMaze', {
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontSize: '32px',
      fontStyle: 'bold',
      color: '#E6EEF6',
      align: 'center'
    });
    title.setOrigin(0.5, 0.5);

    // Button configurations
    const buttonConfigs = [
      { text: 'Start Game', color: '#0EA5A4', y: centerY - 20 },
      { text: 'High Scores', color: '#64748B', y: centerY + 20 },
      { text: 'Settings', color: '#64748B', y: centerY + 60 },
      { text: 'Quit', color: '#EF4444', y: centerY + 100 }
    ];

    // Create buttons
    buttonConfigs.forEach(config => {
      const button = this.add.text(centerX, config.y, config.text, {
        fontFamily: '"Press Start 2P", "Courier New", monospace',
        fontSize: '16px',
        color: config.color,
        align: 'center'
      });
      button.setOrigin(0.5, 0.5);

      // Make buttons interactive
      button.setInteractive({ useHandCursor: true });

      // Add hover effect
      button.on('pointerover', () => {
        button.setScale(1.1);
      });

      button.on('pointerout', () => {
        button.setScale(1.0);
      });

      // Handle button clicks
      button.on('pointerdown', () => {
        this.handleButtonClick(config.text);
      });
    });
  }

  handleButtonClick(buttonText: string) {
    switch (buttonText) {
      case 'Start Game':
        // Initialize new game with default state
        const gameState = {
          current_level: 1,
          score: 0,
          time_remaining: 60,
          coins_collected: [],
          maze_seed: Math.floor(Math.random() * 1000000)
        };
        this.scene.start('GameScene', gameState);
        break;
      case 'High Scores':
        // TODO: Implement high scores scene
        console.log('High Scores button clicked');
        break;
      case 'Settings':
        // TODO: Implement settings scene
        console.log('Settings button clicked');
        break;
      case 'Quit':
        // For web games, this might redirect to another page or show a message
        console.log('Quit button clicked');
        break;
    }
  }
}