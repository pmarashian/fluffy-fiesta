import Phaser from 'phaser'

// Game configuration
const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: 800,
  height: 600,
  parent: 'game-container',
  backgroundColor: '#2c3e50',
  scene: {
    preload: preload,
    create: create,
    update: update
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 0 },
      debug: false
    }
  }
}

// Create the game instance
new Phaser.Game(config)

function preload(this: Phaser.Scene) {
  // Preload assets here
  // Example: this.load.image('sky', 'assets/sky.png')
}

function create(this: Phaser.Scene) {
  // Create game objects here
  // Example: this.add.image(400, 300, 'sky')

  // Add a welcome text
  this.add.text(400, 300, 'Pixel Game Ready!', {
    fontSize: '32px',
    color: '#ffffff',
    fontFamily: 'Arial'
  }).setOrigin(0.5)
}

function update(this: Phaser.Scene) {
  // Game logic here
  // Called 60 times per second by default
}