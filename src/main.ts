import Phaser from 'phaser';
import { MainMenu } from './scenes/MainMenu';
import { GameScene } from './scenes/GameScene';
import { LevelComplete } from './scenes/LevelComplete';
import { GameOver } from './scenes/GameOver';
import { HighScore } from './scenes/HighScore';
import { Settings } from './scenes/Settings';
import { GameState } from './types/GameState';
import { generateMaze } from './utils/mazeGenerator';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: 800,
  height: 600,
  parent: 'game-container',
  backgroundColor: '#2d2d2d',
  scene: [MainMenu, GameScene, LevelComplete, GameOver, HighScore, Settings],
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 0 },
      debug: false
    }
  }
};

new Phaser.Game(config);