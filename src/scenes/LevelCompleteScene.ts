import Phaser from 'phaser';
import { saveHighScore, getHighScores } from '../utils/highScoreStorage';
import { audioManager } from '../utils/audioManager';
import { loadSettings } from '../utils/settingsStorage';
import { Settings } from '../types/Settings';

// Extend window interface for test seam
declare global {
  interface Window {
    __TEST__?: any;
  }
}

export default class LevelCompleteScene extends Phaser.Scene {
  private gameState!: any;
  private settings!: Settings;
  private titleText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private playAgainButton!: Phaser.GameObjects.Text;
  private mainMenuButton!: Phaser.GameObjects.Text;

  constructor() {
    super('LevelCompleteScene');
  }

  init(data: any) {
    // Receive game state from GameScene
    this.gameState = data.gameState || {
      score: 0,
      current_level: 1
    };
  }

  preload() {
    console.log('LevelCompleteScene: Preload phase');
    // Load win sound effect
    this.load.audio('level-win', 'assets/audio/level-win.mp3');
  }

  create() {
    console.log('LevelCompleteScene: Create phase');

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

    // Level Complete title in #16A34A (green)
    this.titleText = this.add.text(centerX, centerY - 80, 'Level Complete', {
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontSize: '32px',
      color: '#16A34A',
      align: 'center'
    });
    this.titleText.setOrigin(0.5, 0.5);

    // Score display in #E6EEF6 (light blue)
    this.scoreText = this.add.text(centerX, centerY - 20, `Score: ${this.gameState.score}`, {
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontSize: '24px',
      color: '#E6EEF6',
      align: 'center'
    });
    this.scoreText.setOrigin(0.5, 0.5);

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

    // Play win sound effect (respects sfx_volume setting)
    audioManager.playSFX('level-win');

    // Check and save high score
    this.checkAndSaveHighScore();

    // Setup test seam for browser verification
    if (typeof window !== 'undefined') {
      window.__TEST__ = {
        ready: true,
        sceneKey: 'LevelCompleteScene',
        gameState: () => ({
          scene: 'LevelCompleteScene',
          score: this.gameState.score,
          current_level: this.gameState.current_level,
          level_complete_screen_rendered: true,
          title_text: this.titleText.text,
          title_color: this.titleText.style.color,
          title_position: { x: this.titleText.x, y: this.titleText.y },
          score_text: this.scoreText.text,
          score_color: this.scoreText.style.color,
          score_position: { x: this.scoreText.x, y: this.scoreText.y },
          play_again_button_text: this.playAgainButton.text,
          play_again_button_color: this.playAgainButton.style.color,
          play_again_button_position: { x: this.playAgainButton.x, y: this.playAgainButton.y },
          main_menu_button_text: this.mainMenuButton.text,
          main_menu_button_color: this.mainMenuButton.style.color,
          main_menu_button_position: { x: this.mainMenuButton.x, y: this.mainMenuButton.y },
          background_overlay_exists: true,
          high_scores_enabled: true,
          win_sfx_enabled: true,
          sfx_volume: this.settings.sfx_volume
        }),
        commands: {
          clickPlayAgain: () => this.handlePlayAgain(),
          clickMainMenu: () => this.handleMainMenu(),
          getHighScores: () => getHighScores(),
          checkAndSaveHighScore: () => this.checkAndSaveHighScore(),
          isNewHighScore: () => {
            const currentScore = this.gameState.score;
            const existingHighScores = getHighScores();
            return existingHighScores.length === 0 ||
                   existingHighScores.length < 10 ||
                   currentScore > existingHighScores[existingHighScores.length - 1].score;
          }
        }
      };
    }
  }

  private checkAndSaveHighScore(): void {
    const currentScore = this.gameState.score;
    const currentLevel = this.gameState.current_level;

    // Get existing high scores
    const existingHighScores = getHighScores();

    // Check if current score is a new high score
    // Either no existing high scores, or current score is higher than the lowest top 10 score
    const isNewHighScore = existingHighScores.length === 0 ||
                          existingHighScores.length < 10 ||
                          currentScore > existingHighScores[existingHighScores.length - 1].score;

    if (isNewHighScore) {
      console.log(`New high score achieved! Score: ${currentScore}, Level: ${currentLevel}`);
      saveHighScore(currentScore, currentLevel);
    } else {
      console.log(`Score ${currentScore} did not qualify as a high score.`);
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
    // Level complete screen doesn't need continuous updates
  }
}