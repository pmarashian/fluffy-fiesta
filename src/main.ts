import Phaser from 'phaser'
import { MainMenu } from './scenes/MainMenu'
import { GameScene } from './scenes/GameScene'
import { LevelComplete } from './scenes/LevelComplete'

// Game configuration
const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: 800,
  height: 600,
  parent: 'game-container',
  backgroundColor: '#2c3e50',
  scene: [MainMenu, GameScene, LevelComplete],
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