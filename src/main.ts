import Phaser from 'phaser';
import { MainMenu } from './scenes/MainMenu';
import { GameScene } from './scenes/GameScene';

// Basic game configuration
const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    parent: 'game-container',
    backgroundColor: '#2c3e50',
    scene: [MainMenu, GameScene]
};

// Create the game instance
const game = new Phaser.Game(config);

// Export for potential testing access
(window as any).game = game;

console.log('Pixel Game initialized with Phaser');