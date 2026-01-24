import Phaser from 'phaser';
import MainMenu from './scenes/MainMenu';
import GameScene from './scenes/GameScene';
import LevelCompleteScene from './scenes/LevelCompleteScene';
import GameOverScene from './scenes/GameOverScene';
import HighScoresScene from './scenes/HighScoresScene';
import SettingsScene from './scenes/SettingsScene';

// Phaser Game Configuration
const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game-container',
  width: 800,
  height: 600,
  backgroundColor: '#2c3e50',
  scene: [MainMenu, GameScene, LevelCompleteScene, GameOverScene, HighScoresScene, SettingsScene],
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH
  }
};

// Initialize the game
console.log('Initializing Phaser game...');
const game = new Phaser.Game(config);

console.log('Pixel Game initialized successfully!');