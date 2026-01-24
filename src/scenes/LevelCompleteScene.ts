import Phaser from 'phaser';
import { GameState } from '../types/GameState';
import { generateMaze } from '../utils/mazeGenerator';

export class LevelCompleteScene extends Phaser.Scene {
  private finalScore: number = 0;

  constructor() {
    super('LevelCompleteScene');
  }

  init(data: { finalScore: number }): void {
    this.finalScore = data.finalScore || 0;
    console.log('LevelCompleteScene initialized with final score:', this.finalScore);
  }

  create(): void {
    console.log('LevelCompleteScene created');

    // Center coordinates
    const centerX = this.cameras.main.width / 2;
    const centerY = this.cameras.main.height / 2;

    // Title text: "Level Complete" in #16A34A
    const title = this.add.text(centerX, centerY - 120, 'Level Complete', {
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontSize: '32px',
      fontStyle: 'bold',
      color: '#16A34A'
    });
    title.setOrigin(0.5, 0.5);

    // Score display: "Score: {count}" in #E6EEF6
    const scoreText = this.add.text(centerX, centerY - 60, `Score: ${this.finalScore}`, {
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontSize: '24px',
      color: '#E6EEF6'
    });
    scoreText.setOrigin(0.5, 0.5);

    // Button definitions
    const buttons = [
      { text: 'Play Again', color: '#0EA5A4' },
      { text: 'Main Menu', color: '#64748B' }
    ];

    // Create buttons with 16px vertical spacing
    buttons.forEach((button, index) => {
      const buttonY = centerY - 20 + (index * 60); // 60px total spacing (44px button + 16px gap)

      // Create button background (simple colored rectangle)
      const buttonBg = this.add.rectangle(centerX, buttonY, 200, 44, Phaser.Display.Color.HexStringToColor(button.color).color);
      buttonBg.setInteractive();

      // Create button text
      const buttonText = this.add.text(centerX, buttonY, button.text, {
        fontFamily: '"Press Start 2P", "Courier New", monospace',
        fontSize: '16px',
        color: '#ffffff'
      });
      buttonText.setOrigin(0.5, 0.5);

      // Add hover effect
      buttonBg.on('pointerover', () => {
        buttonBg.setScale(1.05);
        buttonText.setScale(1.05);
      });

      buttonBg.on('pointerout', () => {
        buttonBg.setScale(1.0);
        buttonText.setScale(1.0);
      });

      // Add click handlers
      buttonBg.on('pointerdown', () => {
        console.log(`Button clicked: ${button.text}`);
        this.handleButtonClick(button.text);
      });
    });
  }

  private handleButtonClick(buttonText: string): void {
    console.log(`Handling button click: ${buttonText}`);
    switch (buttonText) {
      case 'Play Again':
        console.log('Starting new game...');
        // Initialize new game state with defaults (similar to MainMenu)
        const gameState: GameState = {
          current_level: 1,
          score: 0,
          time_remaining: 60,
          player_position: { x: 0, y: 0 }, // Will be set to maze start position
          coins_collected: [],
          maze_seed: Math.floor(Math.random() * 1000000) // Random seed for maze generation
        };

        console.log('Generating new maze...');
        // Generate maze with random seed
        const mazeData = generateMaze(gameState.maze_seed);

        // Set player position to maze start position
        gameState.player_position = {
          x: mazeData.start_position.x * 16, // Convert grid to pixel coordinates (16px tile size)
          y: mazeData.start_position.y * 16
        };

        console.log('Starting new GameScene with data:', { gameState, mazeData });
        // Transition to GameScene with new game state and maze data
        this.scene.start('GameScene', {
          gameState,
          mazeData
        });
        break;
      case 'Main Menu':
        console.log('Returning to main menu...');
        // Transition back to MainMenu scene
        this.scene.start('MainMenu');
        break;
    }
  }
}