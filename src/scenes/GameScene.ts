import Phaser from 'phaser';

export class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameScene' });
  }

  preload() {
    // Load any assets here if needed
  }

  create() {
    // Add a welcome text to confirm Phaser is working
    const centerX = this.cameras.main.width / 2;
    const centerY = this.cameras.main.height / 2;

    const welcomeText = this.add.text(centerX, centerY, 'PixelMaze Game', {
      fontSize: '32px',
      color: '#ffffff',
      fontFamily: 'Arial'
    });

    welcomeText.setOrigin(0.5, 0.5);

    // Add some instructions
    const instructionsText = this.add.text(centerX, centerY + 60, 'Phaser + TypeScript + Vite', {
      fontSize: '16px',
      color: '#cccccc',
      fontFamily: 'Arial'
    });

    instructionsText.setOrigin(0.5, 0.5);
  }

  update() {
    // Game logic will go here
  }
}