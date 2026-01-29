import Phaser from 'phaser'
import { MainMenu } from './scenes/MainMenu'
import { GameScene } from './scenes/GameScene'
import { LevelComplete } from './scenes/LevelComplete'
import { GameOver } from './scenes/GameOver'
import { HighScores } from './scenes/HighScores'
import { Settings } from './scenes/Settings'

// Parse URL parameters for scene selection and test mode
const params = new URLSearchParams(window.location.search);
const sceneParam = params.get('scene');

// Determine which scenes to include based on URL parameter
let scenes: any[];
if (sceneParam) {
  // Start directly at the specified scene for testing
  // Component test scenes: add case 'XTestScene': scenes = [XTestScene]; break; when creating new component test scenes (see src/scenes/component-tests/README.md)
  switch (sceneParam) {
    case 'GameScene':
      scenes = [GameScene];
      break;
    case 'MainMenu':
      scenes = [MainMenu];
      break;
    case 'LevelComplete':
      scenes = [LevelComplete];
      break;
    case 'GameOver':
      scenes = [GameOver];
      break;
    case 'HighScores':
      scenes = [HighScores];
      break;
    case 'Settings':
      scenes = [Settings];
      break;
    default:
      scenes = [MainMenu, GameScene, LevelComplete, GameOver, HighScores, Settings];
  }
} else {
  // Normal flow: start with MainMenu
  scenes = [MainMenu, GameScene, LevelComplete, GameOver, HighScores, Settings];
}

// Game configuration
const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: 1400,  // Larger base width to force Phaser.Scale.FIT to fill more screen space
  height: 1000, // Larger base height to force Phaser.Scale.FIT to fill more screen space
  parent: 'game-container',
  backgroundColor: '#2c3e50',
  scale: {
    mode: Phaser.Scale.FIT,              // Scale to fit viewport, maintain aspect ratio
    autoCenter: Phaser.Scale.CENTER_BOTH, // Center the game canvas
    min: { width: 500, height: 400 },    // Minimum size constraints for optimized base dimensions
    max: { width: 1920, height: 1080 }   // Maximum size constraints
  },
  scene: scenes,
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