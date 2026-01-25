import Phaser from 'phaser';

// Define a simple scene class for proper TypeScript typing
class GameScene extends Phaser.Scene {
    constructor() {
        super('GameScene');
    }

    preload() {
        // Load assets here when needed
        console.log('Phaser game preload');
    }

    create() {
        // Create game objects and setup
        console.log('Phaser game create');

        // Add a simple text to verify Phaser is working
        const centerX = this.cameras.main.width / 2;
        const centerY = this.cameras.main.height / 2;

        this.add.text(centerX, centerY, 'Pixel Game Ready!', {
            fontSize: '32px',
            color: '#ffffff'
        }).setOrigin(0.5);
    }

    update(time: number, delta: number) {
        // Game loop - runs every frame
        // Add game logic here when needed
    }
}

// Basic game configuration
const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    parent: 'game-container',
    backgroundColor: '#2c3e50',
    scene: GameScene
};

// Create the game instance
const game = new Phaser.Game(config);

// Export for potential testing access
(window as any).game = game;

console.log('Pixel Game initialized with Phaser');