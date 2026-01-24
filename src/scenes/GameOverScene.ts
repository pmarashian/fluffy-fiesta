import Phaser from 'phaser';
import { audioManager } from '../utils/audioManager';
import { loadSettings } from '../utils/settingsStorage';
import { Settings } from '../types/Settings';

// Extend window interface for test seam
declare global {
  interface Window {
    __TEST__?: any;
  }
}

export default class GameOverScene extends Phaser.Scene {
  private gameState!: any;
  private settings!: Settings;
  private titleText!: Phaser.GameObjects.Text;
  private messageText!: Phaser.GameObjects.Text;
  private playAgainButton!: Phaser.GameObjects.Text;
  private mainMenuButton!: Phaser.GameObjects.Text;

  constructor() {
    super('GameOverScene');
  }

  init(data: any) {
    // Receive game state from GameScene
    this.gameState = data.gameState || {
      score: 0,
      current_level: 1
    };
  }

  preload() {
    console.log('GameOverScene: Preload phase');
    // Load lose sound effect
    this.load.audio('level-lose', 'assets/audio/level-lose.mp3');
  }

  create() {
    console.log('GameOverScene: Create phase');

    // Load settings
    this.settings = loadSettings();

    // Initialize audio manager
    audioManager.initialize(this);
    audioManager.updateVolumes(this.settings);

    const { width, height } = this.cameras.main;
    const centerX = width / 2;
    const centerY = height / 2;

    // Create background overlay
    const background = this.add.graphics();
    background.fillStyle(0x000000, 0.7);
    background.fillRect(0, 0, width, height);

    // Game Over title in #EF4444 (red)
    this.titleText = this.add.text(centerX, centerY - 80, 'Game Over', {
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontSize: '32px',
      color: '#EF4444',
      align: 'center'
    });
    this.titleText.setOrigin(0.5, 0.5);

    // Time's up! message in #E6EEF6 (light blue)
    this.messageText = this.add.text(centerX, centerY - 20, "Time's up!", {
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontSize: '24px',
      color: '#E6EEF6',
      align: 'center'
    });
    this.messageText.setOrigin(0.5, 0.5);

    // Play Again button in #0EA5A4 (teal)
    this.playAgainButton = this.add.text(centerX, centerY + 40, 'Play Again', {
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontSize: '18px',
      color: '#0EA5A4',
      align: 'center'
    });
    this.playAgainButton.setOrigin(0.5, 0.5);
    this.playAgainButton.setInteractive({ useHandCursor: true });

    // Hover effects for Play Again button
    this.playAgainButton.on('pointerover', () => {
      this.playAgainButton.setScale(1.1);
    });
    this.playAgainButton.on('pointerout', () => {
      this.playAgainButton.setScale(1.0);
    });
    this.playAgainButton.on('pointerdown', () => {
      this.handlePlayAgain();
    });

    // Main Menu button in #64748B (gray)
    this.mainMenuButton = this.add.text(centerX, centerY + 80, 'Main Menu', {
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontSize: '18px',
      color: '#64748B',
      align: 'center'
    });
    this.mainMenuButton.setOrigin(0.5, 0.5);
    this.mainMenuButton.setInteractive({ useHandCursor: true });

    // Hover effects for Main Menu button
    this.mainMenuButton.on('pointerover', () => {
      this.mainMenuButton.setScale(1.1);
    });
    this.mainMenuButton.on('pointerout', () => {
      this.mainMenuButton.setScale(1.0);
    });
    this.mainMenuButton.on('pointerdown', () => {
      this.handleMainMenu();
    });

    // Setup keyboard input for button selection
    this.input.keyboard!.on('keydown-ENTER', () => {
      this.handlePlayAgain();
    });
    this.input.keyboard!.on('keydown-ESC', () => {
      this.handleMainMenu();
    });

    // Play lose sound effect (respects sfx_volume setting)
    audioManager.playSFX('level-lose');

    // Setup test seam for browser verification
    if (typeof window !== 'undefined') {
      window.__TEST__ = {
        ready: true,
        sceneKey: 'GameOverScene',
        gameState: () => ({
          scene: 'GameOverScene',
          score: this.gameState.score,
          current_level: this.gameState.current_level,
          game_over_screen_rendered: true,
          title_text: this.titleText.text,
          title_color: this.titleText.style.color,
          title_position: { x: this.titleText.x, y: this.titleText.y },
          message_text: this.messageText.text,
          message_color: this.messageText.style.color,
          message_position: { x: this.messageText.x, y: this.messageText.y },
          play_again_button_text: this.playAgainButton.text,
          play_again_button_color: this.playAgainButton.style.color,
          play_again_button_position: { x: this.playAgainButton.x, y: this.playAgainButton.y },
          main_menu_button_text: this.mainMenuButton.text,
          main_menu_button_color: this.mainMenuButton.style.color,
          main_menu_button_position: { x: this.mainMenuButton.x, y: this.mainMenuButton.y },
          background_overlay_exists: true,
          lose_sfx_enabled: true,
          sfx_volume: this.settings.sfx_volume
        }),
        commands: {
          clickPlayAgain: () => this.handlePlayAgain(),
          clickMainMenu: () => this.handleMainMenu()
        }
      };
    }
  }

  private handlePlayAgain(): void {
    console.log('Play Again button clicked - starting new game');

    // Generate new random seed for new game
    const newSeed = Math.floor(Math.random() * 1000000);

    // Start new game with fresh state
    this.scene.start('GameScene', {
      current_level: 1,
      score: 0,
      time_remaining: 60,
      coins_collected: [],
      maze_seed: newSeed
    });
  }

  private handleMainMenu(): void {
    console.log('Main Menu button clicked - returning to main menu');
    this.scene.start('MainMenu');
  }

  update(time: number, delta: number) {
    // Game over screen doesn't need continuous updates
  }
}