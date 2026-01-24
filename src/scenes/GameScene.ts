import Phaser from 'phaser';

export class GameScene extends Phaser.Scene {
  private player?: Phaser.Physics.Arcade.Sprite;
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;

  constructor() {
    super('GameScene');
  }

  preload(): void {
    // Create a simple colored rectangle as a placeholder sprite
    const graphics = this.add.graphics();
    graphics.fillStyle(0xff0000);
    graphics.fillRect(0, 0, 32, 32);
    graphics.generateTexture('player', 32, 32);
    graphics.destroy();
  }

  create(): void {
    // Add player sprite
    this.player = this.physics.add.sprite(400, 300, 'player');
    this.player.setCollideWorldBounds(true);

    // Set up input
    this.cursors = this.input.keyboard?.createCursorKeys();

    // Add some text to show the game is working
    const text = this.add.text(400, 50, 'Pixel Game - Phaser + TypeScript + Vite', {
      fontSize: '24px',
      color: '#ffffff'
    });
    text.setOrigin(0.5, 0.5);

    // Add instructions
    const instructions = this.add.text(400, 550, 'Use arrow keys to move the red square', {
      fontSize: '16px',
      color: '#ffffff'
    });
    instructions.setOrigin(0.5, 0.5);
  }

  update(): void {
    if (!this.player || !this.cursors) return;

    // Handle player movement
    const speed = 160;

    if (this.cursors.left?.isDown) {
      this.player.setVelocityX(-speed);
    } else if (this.cursors.right?.isDown) {
      this.player.setVelocityX(speed);
    } else {
      this.player.setVelocityX(0);
    }

    if (this.cursors.up?.isDown) {
      this.player.setVelocityY(-speed);
    } else if (this.cursors.down?.isDown) {
      this.player.setVelocityY(speed);
    } else {
      this.player.setVelocityY(0);
    }
  }
}