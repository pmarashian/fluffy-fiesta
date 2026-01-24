import Phaser from 'phaser';
import MainMenu from './scenes/MainMenu';

// Basic Game Scene
class GameScene extends Phaser.Scene {
  constructor() {
    super('GameScene');
  }

  preload() {
    console.log('GameScene: Preload phase');
    // Load assets here in the future
  }

  create() {
    console.log('GameScene: Create phase');

    // Add some basic visual feedback to show the game is working
    const centerX = this.cameras.main.width / 2;
    const centerY = this.cameras.main.height / 2;

    const text = this.add.text(centerX, centerY, 'Pixel Game Ready!', {
      fontSize: '32px',
      color: '#ffffff',
      align: 'center'
    });
    text.setOrigin(0.5, 0.5);

    // Add a simple rectangle to show Phaser is rendering
    const graphics = this.add.graphics();
    graphics.fillStyle(0x00ff00, 1);
    graphics.fillRect(centerX - 50, centerY + 50, 100, 20);
  }
}

// Phaser Game Configuration
const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game-container',
  width: 800,
  height: 600,
  backgroundColor: '#2c3e50',
  scene: [MainMenu, GameScene],
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH
  }
};

// Initialize the game
console.log('Initializing Phaser game...');
const game = new Phaser.Game(config);

console.log('Pixel Game initialized successfully!');