import { getHighScores } from '../utils/highScoreStorage';

// Global type declarations for test seam
declare global {
  interface Window {
    __TEST__?: any;
  }
}

export class HighScores extends Phaser.Scene {
  constructor() {
    super({ key: 'HighScores' });
  }

  preload() {
    // No assets to load for this scene
  }

  create() {
    const { width, height } = this.cameras.main;

    // Create semi-transparent background overlay
    const background = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.7);
    background.setInteractive();

    // Create modal background
    const modalWidth = 400;
    const modalHeight = 500;
    const modalX = width / 2;
    const modalY = height / 2;

    const modalBackground = this.add.rectangle(modalX, modalY, modalWidth, modalHeight, 0x1E293B, 1);
    modalBackground.setStrokeStyle(2, 0x64748B);

    // Create title
    this.add.text(modalX, modalY - modalHeight / 2 + 30, 'High Scores', {
      fontSize: '24px',
      color: '#E6EEF6',
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontStyle: 'bold'
    }).setOrigin(0.5);

    // Display high scores
    this.displayHighScores(modalX, modalY - modalHeight / 2 + 80, modalWidth - 40);

    // Create back button
    const backButton = this.add.text(modalX, modalY + modalHeight / 2 - 40, 'Back', {
      fontSize: '18px',
      color: '#94A3B8',
      fontFamily: '"Press Start 2P", "Courier New", monospace'
    }).setOrigin(0.5);

    backButton.setInteractive({ useHandCursor: true });

    // Add hover effect
    backButton.on('pointerover', () => {
      backButton.setScale(1.1);
    });

    backButton.on('pointerout', () => {
      backButton.setScale(1.0);
    });

    // Add click handler
    backButton.on('pointerdown', () => {
      this.scene.stop('HighScores');
      this.scene.start('MainMenu');
    });

    // Set up test seam
    this.setupTestSeam();
  }

  private displayHighScores(startX: number, startY: number, maxWidth: number) {
    const highScores = getHighScores();

    if (highScores.length === 0) {
      // Display empty state message
      this.add.text(startX, startY + 50, 'No scores yet.\nPlay a game to set\nyour first high score!', {
        fontSize: '16px',
        color: '#64748B',
        fontFamily: '"Press Start 2P", "Courier New", monospace',
        align: 'center'
      }).setOrigin(0.5);
    } else {
      // Display top 10 scores
      highScores.slice(0, 10).forEach((score, index) => {
        const y = startY + 30 + (index * 30);

        // Rank number
        const rankText = `${index + 1}.`;
        this.add.text(startX - maxWidth / 2 + 20, y, rankText, {
          fontSize: '14px',
          color: '#E6EEF6',
          fontFamily: '"Press Start 2P", "Courier New", monospace'
        }).setOrigin(0, 0.5);

        // Score
        const scoreText = `Score: ${score.score}`;
        this.add.text(startX - maxWidth / 2 + 60, y, scoreText, {
          fontSize: '14px',
          color: '#E6EEF6',
          fontFamily: '"Press Start 2P", "Courier New", monospace'
        }).setOrigin(0, 0.5);

        // Level
        const levelText = `Level: ${score.level}`;
        this.add.text(startX + maxWidth / 2 - 20, y, levelText, {
          fontSize: '12px',
          color: '#94A3B8',
          fontFamily: '"Press Start 2P", "Courier New", monospace'
        }).setOrigin(1, 0.5);

        // Date (formatted)
        const date = new Date(score.timestamp);
        const dateText = date.toLocaleDateString();
        this.add.text(startX, y + 15, dateText, {
          fontSize: '10px',
          color: '#64748B',
          fontFamily: '"Press Start 2P", "Courier New", monospace'
        }).setOrigin(0.5, 0.5);
      });
    }
  }

  private setupTestSeam() {
    window.__TEST__ = {
      sceneKey: this.scene.key,
      commands: {
        // Get high scores for verification
        getHighScores: () => {
          return getHighScores();
        },

        // Check if modal is displaying empty state
        isEmptyStateDisplayed: () => {
          const highScores = getHighScores();
          return highScores.length === 0;
        },

        // Get the title text
        getTitleText: () => {
          const title = this.children.getAll().find(child =>
            child instanceof Phaser.GameObjects.Text &&
            (child as Phaser.GameObjects.Text).text === 'High Scores'
          ) as Phaser.GameObjects.Text;
          return title ? title.text : null;
        },

        // Get the back button text
        getBackButtonText: () => {
          const backButton = this.children.getAll().find(child =>
            child instanceof Phaser.GameObjects.Text &&
            (child as Phaser.GameObjects.Text).text === 'Back'
          ) as Phaser.GameObjects.Text;
          return backButton ? backButton.text : null;
        },

        // Get the empty state message
        getEmptyStateText: () => {
          const emptyText = this.children.getAll().find(child =>
            child instanceof Phaser.GameObjects.Text &&
            (child as Phaser.GameObjects.Text).text.includes('No scores yet')
          ) as Phaser.GameObjects.Text;
          return emptyText ? emptyText.text : null;
        },

        // Get empty state color
        getEmptyStateColor: () => {
          const emptyText = this.children.getAll().find(child =>
            child instanceof Phaser.GameObjects.Text &&
            (child as Phaser.GameObjects.Text).text.includes('No scores yet')
          ) as Phaser.GameObjects.Text;
          return emptyText ? emptyText.style.color : null;
        },

        // Get back button color
        getBackButtonColor: () => {
          const backButton = this.children.getAll().find(child =>
            child instanceof Phaser.GameObjects.Text &&
            (child as Phaser.GameObjects.Text).text === 'Back'
          ) as Phaser.GameObjects.Text;
          return backButton ? backButton.style.color : null;
        },

        // Click back button to close modal
        clickBackButton: () => {
          const backButton = this.children.getAll().find(child =>
            child instanceof Phaser.GameObjects.Text &&
            (child as Phaser.GameObjects.Text).text === 'Back'
          ) as Phaser.GameObjects.Text;
          if (backButton && backButton.input) {
            backButton.emit('pointerdown');
          }
        }
      }
    };
  }
}