import Phaser from 'phaser';

export class MainMenu extends Phaser.Scene {
  constructor() {
    super('MainMenu');
  }

  create(): void {
    console.log('MainMenu scene created');

    // Center coordinates
    const centerX = this.cameras.main.width / 2;
    const centerY = this.cameras.main.height / 2;

    // Title text
    const title = this.add.text(centerX, centerY - 120, 'PixelMaze', {
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontSize: '32px',
      fontStyle: 'bold',
      color: '#E6EEF6'
    });
    title.setOrigin(0.5, 0.5);

    // Button colors and labels
    const buttons = [
      { text: 'Start Game', color: '#0EA5A4' },
      { text: 'High Scores', color: '#64748B' },
      { text: 'Settings', color: '#64748B' },
      { text: 'Quit', color: '#EF4444' }
    ];

    // Create buttons with 16px vertical spacing
    buttons.forEach((button, index) => {
      const buttonY = centerY - 40 + (index * 60); // 60px total spacing (44px button + 16px gap)

      // Create button background (simple colored rectangle)
      const buttonBg = this.add.rectangle(centerX, buttonY, 200, 44, Phaser.Display.Color.HexStringToColor(button.color).color);
      buttonBg.setInteractive();

      // Create button text
      const buttonText = this.add.text(centerX, buttonY, button.text, {
        fontFamily: '"Press Start 2P", "Courier New", monospace',
        fontSize: '16px',
        color: '#ffffff'
      });
      buttonText.setOrigin(0.5, 0.5);

      // Add hover effect
      buttonBg.on('pointerover', () => {
        buttonBg.setScale(1.05);
        buttonText.setScale(1.05);
      });

      buttonBg.on('pointerout', () => {
        buttonBg.setScale(1.0);
        buttonText.setScale(1.0);
      });

      // Add click handlers
      buttonBg.on('pointerdown', () => {
        this.handleButtonClick(button.text);
      });
    });
  }

  private handleButtonClick(buttonText: string): void {
    switch (buttonText) {
      case 'Start Game':
        this.scene.start('GameScene');
        break;
      case 'High Scores':
        // TODO: Navigate to high scores scene
        console.log('High Scores clicked');
        break;
      case 'Settings':
        // TODO: Navigate to settings scene
        console.log('Settings clicked');
        break;
      case 'Quit':
        // For web games, this might close the window or show a quit confirmation
        if (window.confirm('Are you sure you want to quit?')) {
          // In a web context, we can't actually quit, but we could return to a main menu
          console.log('Quit clicked');
        }
        break;
    }
  }
}