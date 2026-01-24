import Phaser from 'phaser';
import { getHighScores } from '../utils/highScoreStorage';

export class HighScore extends Phaser.Scene {
  constructor() {
    super('HighScore');
  }

  preload() {
    // Load any assets needed for the high score display
  }

  create() {
    const centerX = this.cameras.main.width / 2;
    const centerY = this.cameras.main.height / 2;

    // Add test seam for automated testing
    (window as any).__TEST__ = {
      ready: true,
      sceneKey: 'HighScore',
      state: () => ({
        scene: 'HighScore',
        title: 'High Scores',
        hasScores: getHighScores().length > 0,
        scoreCount: getHighScores().length,
        backButton: 'Back'
      }),
      commands: {
        clickBack: () => this.handleBackClick()
      }
    };

    // Title
    const title = this.add.text(centerX, centerY - 180, 'High Scores', {
      fontSize: '28px',
      color: '#E6EEF6',
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontStyle: 'bold'
    }).setOrigin(0.5);

    // Get high scores
    const highScores = getHighScores();

    if (highScores.length === 0) {
      // Empty state message
      const emptyMessage = this.add.text(centerX, centerY - 40, 'No scores yet. Play a game to set your first high score!', {
        fontSize: '14px',
        color: '#64748B',
        fontFamily: '"Press Start 2P", "Courier New", monospace',
        wordWrap: { width: 600, useAdvancedWrap: true },
        align: 'center'
      }).setOrigin(0.5);
    } else {
      // Display top 10 scores
      const scoreStartY = centerY - 120;
      const scoreSpacing = 32;

      highScores.forEach((score, index) => {
        const rank = index + 1;
        const scoreText = `${rank}. Score: ${score.score} (Level ${score.level})`;

        // Format timestamp for display
        const date = new Date(score.timestamp);
        const dateText = date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

        // Score line
        const scoreLine = this.add.text(centerX, scoreStartY + (index * scoreSpacing), scoreText, {
          fontSize: '14px',
          color: '#E6EEF6',
          fontFamily: '"Press Start 2P", "Courier New", monospace'
        }).setOrigin(0.5);

        // Date line (smaller, below score)
        const dateLine = this.add.text(centerX, scoreStartY + (index * scoreSpacing) + 16, dateText, {
          fontSize: '10px',
          color: '#94A3B8',
          fontFamily: '"Press Start 2P", "Courier New", monospace'
        }).setOrigin(0.5);
      });
    }

    // Back button
    const backButton = this.add.text(centerX, centerY + 200, 'Back', {
      fontSize: '18px',
      color: '#94A3B8',
      fontFamily: '"Press Start 2P", "Courier New", monospace'
    }).setOrigin(0.5);

    // Make back button interactive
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
      this.handleBackClick();
    });
  }

  handleBackClick() {
    // Return to main menu
    this.scene.start('MainMenu');
  }

  update(time: number, delta: number) {
    // High score display update logic if needed
  }
}