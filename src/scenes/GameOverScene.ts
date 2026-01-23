import Phaser from 'phaser';

export class GameOverScene extends Phaser.Scene {
  constructor() {
    super('GameOverScene');
  }

  create() {
    const centerX = this.cameras.main.width / 2;
    const centerY = this.cameras.main.height / 2;

    // Full-screen overlay background
    this.add.rectangle(centerX, centerY, this.cameras.main.width, this.cameras.main.height, 0x1E293B, 0.9);

    // Title
    const titleText = this.add.text(centerX, centerY - 80, 'Game Over', {
      fontSize: '32px',
      color: '#EF4444',
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontStyle: 'bold'
    }).setOrigin(0.5, 0.5);

    // Message
    const messageText = this.add.text(centerX, centerY - 20, 'Time\'s up!', {
      fontSize: '20px',
      color: '#E6EEF6',
      fontFamily: '"Press Start 2P", "Courier New", monospace'
    }).setOrigin(0.5, 0.5);

    // Buttons
    const buttonStyle = {
      fontSize: '16px',
      fontFamily: '"Press Start 2P", "Courier New", monospace'
    };

    // Restart button
    const restartButton = this.add.text(centerX - 100, centerY + 60, 'Restart', {
      ...buttonStyle,
      color: '#0EA5A4'
    }).setOrigin(0.5, 0.5).setInteractive();

    restartButton.on('pointerdown', () => {
      this.scene.start('GameScene');
    });

    restartButton.on('pointerover', () => {
      restartButton.setScale(1.1);
    });

    restartButton.on('pointerout', () => {
      restartButton.setScale(1);
    });

    // Main Menu button
    const menuButton = this.add.text(centerX + 100, centerY + 60, 'Main Menu', {
      ...buttonStyle,
      color: '#64748B'
    }).setOrigin(0.5, 0.5).setInteractive();

    menuButton.on('pointerdown', () => {
      this.scene.start('MenuScene');
    });

    menuButton.on('pointerover', () => {
      menuButton.setScale(1.1);
    });

    menuButton.on('pointerout', () => {
      menuButton.setScale(1);
    });
  }
}