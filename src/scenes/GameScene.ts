import Phaser from 'phaser';

export class GameScene extends Phaser.Scene {
  constructor() {
    super('GameScene');
  }

  preload() {
    // Load game assets here
  }

  create() {
    // Create game objects here
    const centerX = this.cameras.main.width / 2;
    const centerY = this.cameras.main.height / 2;

    const text = this.add.text(centerX, centerY, 'Pixel Game', {
      fontSize: '32px',
      color: '#ffffff',
      fontFamily: 'Arial'
    }).setOrigin(0.5);

    const subtitle = this.add.text(centerX, centerY + 50, 'Phaser 3 + TypeScript + Vite', {
      fontSize: '16px',
      color: '#cccccc',
      fontFamily: 'Arial'
    }).setOrigin(0.5);

    // Add test seam for automated testing
    (window as any).__TEST__ = {
      ready: true,
      sceneKey: 'GameScene',
      state: () => ({
        scene: 'GameScene',
        title: 'Pixel Game',
        subtitle: 'Phaser 3 + TypeScript + Vite'
      })
    };
  }


  update(time: number, delta: number) {
    // Game logic here
  }
}