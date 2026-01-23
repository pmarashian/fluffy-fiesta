import Phaser from 'phaser';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('MenuScene');
  }

  create() {
    const centerX = this.cameras.main.width / 2;
    const centerY = this.cameras.main.height / 2;

    // Set background color
    this.cameras.main.setBackgroundColor('#0F172A');

    // Title
    const titleText = this.add.text(centerX, centerY - 150, 'PixelMaze', {
      fontSize: '32px',
      color: '#E6EEF6',
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontStyle: 'bold'
    }).setOrigin(0.5, 0.5);

    // Buttons
    const buttonStyle = {
      fontSize: '16px',
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontStyle: 'normal'
    };

    // Start Game button
    const startGameButton = this.add.text(centerX, centerY - 50, 'Start Game', {
      ...buttonStyle,
      color: '#0EA5A4'
    }).setOrigin(0.5, 0.5).setInteractive();

    startGameButton.on('pointerdown', () => {
      this.scene.start('GameScene');
    });

    startGameButton.on('pointerover', () => {
      startGameButton.setScale(1.1);
    });

    startGameButton.on('pointerout', () => {
      startGameButton.setScale(1);
    });

    // High Scores button
    const highScoresButton = this.add.text(centerX, centerY, 'High Scores', {
      ...buttonStyle,
      color: '#64748B'
    }).setOrigin(0.5, 0.5).setInteractive();

    highScoresButton.on('pointerdown', () => {
      this.showHighScoresModal();
    });

    highScoresButton.on('pointerover', () => {
      highScoresButton.setScale(1.1);
    });

    highScoresButton.on('pointerout', () => {
      highScoresButton.setScale(1);
    });

    // Settings button
    const settingsButton = this.add.text(centerX, centerY + 50, 'Settings', {
      ...buttonStyle,
      color: '#64748B'
    }).setOrigin(0.5, 0.5).setInteractive();

    settingsButton.on('pointerdown', () => {
      this.showSettingsModal();
    });

    settingsButton.on('pointerover', () => {
      settingsButton.setScale(1.1);
    });

    settingsButton.on('pointerout', () => {
      settingsButton.setScale(1);
    });

    // Quit button
    const quitButton = this.add.text(centerX, centerY + 100, 'Quit', {
      ...buttonStyle,
      color: '#EF4444'
    }).setOrigin(0.5, 0.5).setInteractive();

    quitButton.on('pointerdown', () => {
      // In a web game, "quit" typically just returns to a blank screen or reloads
      window.location.reload();
    });

    quitButton.on('pointerover', () => {
      quitButton.setScale(1.1);
    });

    quitButton.on('pointerout', () => {
      quitButton.setScale(1);
    });
  }

  private showHighScoresModal() {
    // Create modal background with rounded corners
    const modalBg = this.add.graphics();
    modalBg.fillStyle(0x1E293B, 0.9);
    modalBg.fillRoundedRect(
      this.cameras.main.width / 2 - 200,
      this.cameras.main.height / 2 - 150,
      400,
      300,
      8
    );
    modalBg.setInteractive(new Phaser.Geom.Rectangle(
      this.cameras.main.width / 2 - 200,
      this.cameras.main.height / 2 - 150,
      400,
      300
    ), Phaser.Geom.Rectangle.Contains);

    // Modal title
    const titleText = this.add.text(
      this.cameras.main.width / 2,
      this.cameras.main.height / 2 - 120,
      'High Scores',
      {
        fontSize: '24px',
        color: '#E6EEF6',
        fontFamily: '"Press Start 2P", "Courier New", monospace',
        fontStyle: 'bold'
      }
    ).setOrigin(0.5, 0.5);

    // Placeholder for scores (since localStorage isn't implemented yet)
    const noScoresText = this.add.text(
      this.cameras.main.width / 2,
      this.cameras.main.height / 2 - 20,
      'No scores yet.\nPlay a game to set\nyour first high score!',
      {
        fontSize: '14px',
        color: '#64748B',
        fontFamily: '"Press Start 2P", "Courier New", monospace',
        align: 'center'
      }
    ).setOrigin(0.5, 0.5);

    // Back button
    const backButton = this.add.text(
      this.cameras.main.width / 2,
      this.cameras.main.height / 2 + 100,
      'Back',
      {
        fontSize: '16px',
        color: '#94A3B8',
        fontFamily: '"Press Start 2P", "Courier New", monospace'
      }
    ).setOrigin(0.5, 0.5).setInteractive();

    backButton.on('pointerdown', () => {
      modalBg.destroy();
      titleText.destroy();
      noScoresText.destroy();
      backButton.destroy();
    });

    backButton.on('pointerover', () => {
      backButton.setScale(1.1);
    });

    backButton.on('pointerout', () => {
      backButton.setScale(1);
    });
  }

  private showSettingsModal() {
    // Create modal background with rounded corners
    const modalBg = this.add.graphics();
    modalBg.fillStyle(0x1E293B, 0.9);
    modalBg.fillRoundedRect(
      this.cameras.main.width / 2 - 200,
      this.cameras.main.height / 2 - 175,
      400,
      350,
      8
    );
    modalBg.setInteractive(new Phaser.Geom.Rectangle(
      this.cameras.main.width / 2 - 200,
      this.cameras.main.height / 2 - 175,
      400,
      350
    ), Phaser.Geom.Rectangle.Contains);

    // Modal title
    const titleText = this.add.text(
      this.cameras.main.width / 2,
      this.cameras.main.height / 2 - 140,
      'Settings',
      {
        fontSize: '24px',
        color: '#E6EEF6',
        fontFamily: '"Press Start 2P", "Courier New", monospace',
        fontStyle: 'bold'
      }
    ).setOrigin(0.5, 0.5);

    // Music Volume label
    const musicLabel = this.add.text(
      this.cameras.main.width / 2 - 150,
      this.cameras.main.height / 2 - 60,
      'Music Volume',
      {
        fontSize: '14px',
        color: '#64748B',
        fontFamily: '"Press Start 2P", "Courier New", monospace',
        fontStyle: 'bold'
      }
    ).setOrigin(0, 0.5);

    // SFX Volume label
    const sfxLabel = this.add.text(
      this.cameras.main.width / 2 - 150,
      this.cameras.main.height / 2 - 10,
      'SFX Volume',
      {
        fontSize: '14px',
        color: '#64748B',
        fontFamily: '"Press Start 2P", "Courier New", monospace',
        fontStyle: 'bold'
      }
    ).setOrigin(0, 0.5);

    // Controls label
    const controlsLabel = this.add.text(
      this.cameras.main.width / 2 - 150,
      this.cameras.main.height / 2 + 40,
      'Controls',
      {
        fontSize: '14px',
        color: '#64748B',
        fontFamily: '"Press Start 2P", "Courier New", monospace',
        fontStyle: 'bold'
      }
    ).setOrigin(0, 0.5);

    // Placeholder controls text (since settings aren't implemented yet)
    const controlsText = this.add.text(
      this.cameras.main.width / 2 + 50,
      this.cameras.main.height / 2 + 40,
      'WASD',
      {
        fontSize: '14px',
        color: '#E6EEF6',
        fontFamily: '"Press Start 2P", "Courier New", monospace'
      }
    ).setOrigin(0, 0.5);

    // Back button
    const backButton = this.add.text(
      this.cameras.main.width / 2,
      this.cameras.main.height / 2 + 130,
      'Back',
      {
        fontSize: '16px',
        color: '#94A3B8',
        fontFamily: '"Press Start 2P", "Courier New", monospace'
      }
    ).setOrigin(0.5, 0.5).setInteractive();

    backButton.on('pointerdown', () => {
      modalBg.destroy();
      titleText.destroy();
      musicLabel.destroy();
      sfxLabel.destroy();
      controlsLabel.destroy();
      controlsText.destroy();
      backButton.destroy();
    });

    backButton.on('pointerover', () => {
      backButton.setScale(1.1);
    });

    backButton.on('pointerout', () => {
      backButton.setScale(1);
    });
  }
}