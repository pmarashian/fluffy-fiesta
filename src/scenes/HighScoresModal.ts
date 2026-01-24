import Phaser from 'phaser';
import { getHighScores } from '../utils/highScoreStorage';
import { HighScore } from '../types/HighScore';

export class HighScoresModal extends Phaser.Scene {
  constructor() {
    super('HighScoresModal');
  }

  create(): void {
    console.log('HighScoresModal scene created');

    // Center coordinates
    const centerX = this.cameras.main.width / 2;
    const centerY = this.cameras.main.height / 2;

    // Create modal background (semi-transparent overlay)
    const modalBg = this.add.rectangle(centerX, centerY, 600, 500, 0x000000, 0.8);
    modalBg.setInteractive();

    // Create modal content background
    const modalContent = this.add.rectangle(centerX, centerY, 550, 450, 0x1e293b);

    // Title text
    const title = this.add.text(centerX, centerY - 200, 'High Scores', {
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontSize: '24px',
      fontStyle: 'bold',
      color: '#E6EEF6'
    });
    title.setOrigin(0.5, 0.5);

    // Get high scores
    const highScores = getHighScores();

    if (highScores.length === 0) {
      // Empty state message
      const emptyMessage = this.add.text(centerX, centerY - 50, 'No scores yet.\nPlay a game to set\nyour first high score!', {
        fontFamily: '"Press Start 2P", "Courier New", monospace',
        fontSize: '14px',
        color: '#64748B',
        align: 'center'
      });
      emptyMessage.setOrigin(0.5, 0.5);
    } else {
      // Display scores
      highScores.forEach((score: HighScore, index: number) => {
        const yPosition = centerY - 120 + (index * 30);

        // Format score display: "1.  125 pts  (Level 3)"
        const scoreText = `${index + 1}.  ${score.score} pts  (Level ${score.level})`;

        const scoreDisplay = this.add.text(centerX, yPosition, scoreText, {
          fontFamily: '"Press Start 2P", "Courier New", monospace',
          fontSize: '12px',
          color: '#E6EEF6'
        });
        scoreDisplay.setOrigin(0.5, 0.5);
      });
    }

    // Back button
    const backButtonY = centerY + 180;
    const backButtonBg = this.add.rectangle(centerX, backButtonY, 150, 40, Phaser.Display.Color.HexStringToColor('#94A3B8').color);
    backButtonBg.setInteractive();

    const backButtonText = this.add.text(centerX, backButtonY, 'Back', {
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontSize: '14px',
      color: '#ffffff'
    });
    backButtonText.setOrigin(0.5, 0.5);

    // Add hover effect to back button
    backButtonBg.on('pointerover', () => {
      backButtonBg.setScale(1.05);
      backButtonText.setScale(1.05);
    });

    backButtonBg.on('pointerout', () => {
      backButtonBg.setScale(1.0);
      backButtonText.setScale(1.0);
    });

    // Add click handler to back button
    backButtonBg.on('pointerdown', () => {
      console.log('Back button clicked - closing high scores modal');
      this.scene.stop('HighScoresModal');
    });

    // Add keyboard shortcut for testing (press ESC to close modal)
    const escKey = this.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
    escKey?.on('down', () => {
      console.log('ESC key pressed - closing high scores modal');
      this.scene.stop('HighScoresModal');
    });
  }
}