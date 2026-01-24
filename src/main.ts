// Simple TypeScript file to test compilation
const message: string = "Hello, Pixel Game!";
console.log(message);

// Test Phaser import (if available)
import Phaser from 'phaser';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: 800,
  height: 600,
  scene: {
    preload: function() {
      console.log('Preload phase');
    },
    create: function() {
      console.log('Create phase');
    }
  }
};

console.log('Phaser config created:', config);