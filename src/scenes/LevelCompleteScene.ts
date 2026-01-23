import Phaser from 'phaser';

export class LevelCompleteScene extends Phaser.Scene {
  private score: number = 0;
  private isNewHighScore: boolean = false;

  constructor() {
    super('LevelCompleteScene');
  }

  init(data: { score: number; isNewHighScore?: boolean }) {
    this.score = data.score || 0;
    this.isNewHighScore = data.isNewHighScore || false;
  }

  create() {
    const centerX = this.cameras.main.width / 2;
    const centerY = this.cameras.main.height / 2;

    // Full-screen overlay background
    this.add.rectangle(centerX, centerY, this.cameras.main.width, this.cameras.main.height, 0x1E293B, 0.9);

    // Title
    const titleText = this.add.text(centerX, centerY - 100, 'Level Complete', {
      fontSize: '32px',
      color: '#16A34A',
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontStyle: 'bold'
    }).setOrigin(0.5, 0.5);

    // Message
    const messageText = this.add.text(centerX, centerY - 40, 'You escaped!', {
      fontSize: '20px',
      color: '#E6EEF6',
      fontFamily: '"Press Start 2P", "Courier New", monospace'
    }).setOrigin(0.5, 0.5);

    // New High Score text (if applicable)
    if (this.isNewHighScore) {
      const newHighScoreText = this.add.text(centerX, centerY - 10, 'New High Score!', {
        fontSize: '16px',
        color: '#FBBF24',
        fontFamily: '"Press Start 2P", "Courier New", monospace',
        fontStyle: 'bold'
      }).setOrigin(0.5, 0.5);
    }

    // Score display
    const scoreText = this.add.text(centerX, centerY + 20, `Score: ${this.score}`, {
      fontSize: '18px',
      color: '#E6EEF6',
      fontFamily: '"Press Start 2P", "Courier New", monospace'
    }).setOrigin(0.5, 0.5);

    // Buttons
    const buttonStyle = {
      fontSize: '16px',
      fontFamily: '"Press Start 2P", "Courier New", monospace'
    };

    // Play Again button
    const playAgainButton = this.add.text(centerX - 120, centerY + 80, 'Play Again', {
      ...buttonStyle,
      color: '#0EA5A4'
    }).setOrigin(0.5, 0.5).setInteractive();

    playAgainButton.on('pointerdown', () => {
      this.scene.start('GameScene');
    });

    playAgainButton.on('pointerover', () => {
      playAgainButton.setScale(1.1);
    });

    playAgainButton.on('pointerout', () => {
      playAgainButton.setScale(1);
    });

    // Main Menu button
    const menuButton = this.add.text(centerX + 120, centerY + 80, 'Main Menu', {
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