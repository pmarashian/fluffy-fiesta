import Phaser from 'phaser';
import { Settings } from '../types/game';
import { PersistenceService } from '../utils/persistence';

export class MenuScene extends Phaser.Scene {
  private settings!: Settings;

  constructor() {
    super('MenuScene');
  }

  create() {
    const centerX = this.cameras.main.width / 2;
    const centerY = this.cameras.main.height / 2;

    // Set background color
    this.cameras.main.setBackgroundColor('#0F172A');

    // Check localStorage availability
    try {
      const testKey = '__localStorage_test__';
      localStorage.setItem(testKey, 'test');
      localStorage.removeItem(testKey);
    } catch (error) {
      console.warn('localStorage not available; high scores will not persist.');
    }

    // Load settings from persistence
    this.settings = PersistenceService.loadSettings();

    // Title
    const titleText = this.add.text(centerX, centerY - 150, 'PixelMaze', {
      fontSize: '32px',
      color: '#E6EEF6',
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontStyle: 'bold'
    }).setOrigin(0.5, 0.5);

    // Buttons
    const buttonStyle = {
      fontSize: '16px',
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontStyle: 'normal'
    };

    // Start Game button
    const startGameButton = this.add.text(centerX, centerY - 50, 'Start Game', {
      ...buttonStyle,
      color: '#0EA5A4'
    }).setOrigin(0.5, 0.5).setInteractive();

    startGameButton.on('pointerdown', () => {
      this.scene.start('GameScene');
    });

    startGameButton.on('pointerover', () => {
      startGameButton.setScale(1.1);
    });

    startGameButton.on('pointerout', () => {
      startGameButton.setScale(1);
    });

    // High Scores button
    const highScoresButton = this.add.text(centerX, centerY, 'High Scores', {
      ...buttonStyle,
      color: '#64748B'
    }).setOrigin(0.5, 0.5).setInteractive();

    highScoresButton.on('pointerdown', () => {
      this.showHighScoresModal();
    });

    highScoresButton.on('pointerover', () => {
      highScoresButton.setScale(1.1);
    });

    highScoresButton.on('pointerout', () => {
      highScoresButton.setScale(1);
    });

    // Settings button
    const settingsButton = this.add.text(centerX, centerY + 50, 'Settings', {
      ...buttonStyle,
      color: '#64748B'
    }).setOrigin(0.5, 0.5).setInteractive();

    settingsButton.on('pointerdown', () => {
      this.showSettingsModal();
    });

    settingsButton.on('pointerover', () => {
      settingsButton.setScale(1.1);
    });

    settingsButton.on('pointerout', () => {
      settingsButton.setScale(1);
    });

    // Quit button
    const quitButton = this.add.text(centerX, centerY + 100, 'Quit', {
      ...buttonStyle,
      color: '#EF4444'
    }).setOrigin(0.5, 0.5).setInteractive();

    quitButton.on('pointerdown', () => {
      // In a web game, "quit" typically just returns to a blank screen or reloads
      window.location.reload();
    });

    quitButton.on('pointerover', () => {
      quitButton.setScale(1.1);
    });

    quitButton.on('pointerout', () => {
      quitButton.setScale(1);
    });
  }

  private showHighScoresModal() {
    // Load high scores from persistence
    const highScore = PersistenceService.loadHighScores();

    // Create modal background with rounded corners
    const modalBg = this.add.graphics();
    modalBg.fillStyle(0x1E293B, 0.9);
    modalBg.fillRoundedRect(
      this.cameras.main.width / 2 - 200,
      this.cameras.main.height / 2 - 150,
      400,
      300,
      8
    );
    modalBg.setInteractive(new Phaser.Geom.Rectangle(
      this.cameras.main.width / 2 - 200,
      this.cameras.main.height / 2 - 150,
      400,
      300
    ), Phaser.Geom.Rectangle.Contains);

    // Modal title
    const titleText = this.add.text(
      this.cameras.main.width / 2,
      this.cameras.main.height / 2 - 120,
      'High Scores',
      {
        fontSize: '24px',
        color: '#E6EEF6',
        fontFamily: '"Press Start 2P", "Courier New", monospace',
        fontStyle: 'bold'
      }
    ).setOrigin(0.5, 0.5);

    const modalElements: Phaser.GameObjects.GameObject[] = [modalBg, titleText];

    if (highScore.entries.length === 0) {
      // No scores yet
      const noScoresText = this.add.text(
        this.cameras.main.width / 2,
        this.cameras.main.height / 2 - 20,
        'No scores yet.\nPlay a game to set\nyour first high score!',
        {
          fontSize: '14px',
          color: '#64748B',
          fontFamily: '"Press Start 2P", "Courier New", monospace',
          align: 'center'
        }
      ).setOrigin(0.5, 0.5);
      modalElements.push(noScoresText);
    } else {
      // Display high scores
      highScore.entries.slice(0, 8).forEach((entry, index) => {
        const y = this.cameras.main.height / 2 - 80 + index * 25;
        const rank = (index + 1).toString().padStart(2, ' ');
        const score = entry.score.toString().padStart(3, ' ');
        const time = Math.floor(entry.timeMs / 1000); // Convert to seconds
        const timeStr = time.toString().padStart(3, ' ');

        const scoreText = this.add.text(
          this.cameras.main.width / 2 - 180,
          y,
          `${rank}. ${entry.playerName}`,
          {
            fontSize: '12px',
            color: '#E6EEF6',
            fontFamily: '"Press Start 2P", "Courier New", monospace'
          }
        ).setOrigin(0, 0.5);

        const statsText = this.add.text(
          this.cameras.main.width / 2 + 180,
          y,
          `${score} pts ${timeStr}s ${entry.difficulty}`,
          {
            fontSize: '10px',
            color: '#94A3B8',
            fontFamily: '"Press Start 2P", "Courier New", monospace'
          }
        ).setOrigin(1, 0.5);

        modalElements.push(scoreText, statsText);
      });
    }

    // Back button
    const backButton = this.add.text(
      this.cameras.main.width / 2,
      this.cameras.main.height / 2 + 100,
      'Back',
      {
        fontSize: '16px',
        color: '#94A3B8',
        fontFamily: '"Press Start 2P", "Courier New", monospace'
      }
    ).setOrigin(0.5, 0.5).setInteractive();

    modalElements.push(backButton);

    backButton.on('pointerdown', () => {
      // Clean up all modal elements
      modalElements.forEach(element => element.destroy());
    });

    backButton.on('pointerover', () => {
      backButton.setScale(1.1);
    });

    backButton.on('pointerout', () => {
      backButton.setScale(1);
    });
  }

  private showSettingsModal() {
    // Create modal background with rounded corners
    const modalBg = this.add.graphics();
    modalBg.fillStyle(0x1E293B, 0.9);
    modalBg.fillRoundedRect(
      this.cameras.main.width / 2 - 200,
      this.cameras.main.height / 2 - 175,
      400,
      350,
      8
    );
    modalBg.setInteractive(new Phaser.Geom.Rectangle(
      this.cameras.main.width / 2 - 200,
      this.cameras.main.height / 2 - 175,
      400,
      350
    ), Phaser.Geom.Rectangle.Contains);

    // Modal title
    const titleText = this.add.text(
      this.cameras.main.width / 2,
      this.cameras.main.height / 2 - 140,
      'Settings',
      {
        fontSize: '24px',
        color: '#E6EEF6',
        fontFamily: '"Press Start 2P", "Courier New", monospace',
        fontStyle: 'bold'
      }
    ).setOrigin(0.5, 0.5);

    // Audio Settings
    const audioTitle = this.add.text(
      this.cameras.main.width / 2,
      this.cameras.main.height / 2 - 100,
      'Audio',
      {
        fontSize: '16px',
        color: '#94A3B8',
        fontFamily: '"Press Start 2P", "Courier New", monospace',
        fontStyle: 'bold'
      }
    ).setOrigin(0.5, 0.5);

    // Music Volume Toggle
    const musicToggle = this.createToggleButton(
      this.cameras.main.width / 2 - 120,
      this.cameras.main.height / 2 - 70,
      'Music',
      this.settings.audio.musicEnabled,
      (enabled: boolean) => {
        this.settings.audio.musicEnabled = enabled;
        PersistenceService.saveSettings(this.settings);
      }
    );

    // SFX Volume Toggle
    const sfxToggle = this.createToggleButton(
      this.cameras.main.width / 2 - 120,
      this.cameras.main.height / 2 - 40,
      'SFX',
      this.settings.audio.sfxEnabled,
      (enabled: boolean) => {
        this.settings.audio.sfxEnabled = enabled;
        PersistenceService.saveSettings(this.settings);
      }
    );

    // Graphics Settings
    const graphicsTitle = this.add.text(
      this.cameras.main.width / 2,
      this.cameras.main.height / 2 - 10,
      'Graphics',
      {
        fontSize: '16px',
        color: '#94A3B8',
        fontFamily: '"Press Start 2P", "Courier New", monospace',
        fontStyle: 'bold'
      }
    ).setOrigin(0.5, 0.5);

    // Fullscreen Toggle
    const fullscreenToggle = this.createToggleButton(
      this.cameras.main.width / 2 - 120,
      this.cameras.main.height / 2 + 20,
      'Fullscreen',
      this.settings.graphics.fullscreen,
      (enabled: boolean) => {
        this.settings.graphics.fullscreen = enabled;
        PersistenceService.saveSettings(this.settings);
        // Note: Actual fullscreen toggle would require additional implementation
      }
    );

    // Minimap Toggle
    const minimapToggle = this.createToggleButton(
      this.cameras.main.width / 2 - 120,
      this.cameras.main.height / 2 + 50,
      'Minimap',
      this.settings.graphics.showMinimap,
      (enabled: boolean) => {
        this.settings.graphics.showMinimap = enabled;
        PersistenceService.saveSettings(this.settings);
      }
    );

    // Gameplay Settings
    const gameplayTitle = this.add.text(
      this.cameras.main.width / 2,
      this.cameras.main.height / 2 + 80,
      'Gameplay',
      {
        fontSize: '16px',
        color: '#94A3B8',
        fontFamily: '"Press Start 2P", "Courier New", monospace',
        fontStyle: 'bold'
      }
    ).setOrigin(0.5, 0.5);

    // Difficulty selector
    const difficultyText = this.add.text(
      this.cameras.main.width / 2 - 120,
      this.cameras.main.height / 2 + 110,
      `Difficulty: ${this.settings.gameplay.difficulty.toUpperCase()}`,
      {
        fontSize: '12px',
        color: '#E6EEF6',
        fontFamily: '"Press Start 2P", "Courier New", monospace'
      }
    ).setOrigin(0, 0.5).setInteractive();

    difficultyText.on('pointerdown', () => {
      const difficulties: ('easy' | 'medium' | 'hard')[] = ['easy', 'medium', 'hard'];
      const currentIndex = difficulties.indexOf(this.settings.gameplay.difficulty);
      const nextIndex = (currentIndex + 1) % difficulties.length;
      this.settings.gameplay.difficulty = difficulties[nextIndex];
      difficultyText.setText(`Difficulty: ${this.settings.gameplay.difficulty.toUpperCase()}`);
      PersistenceService.saveSettings(this.settings);
    });

    // Back button
    const backButton = this.add.text(
      this.cameras.main.width / 2,
      this.cameras.main.height / 2 + 140,
      'Back',
      {
        fontSize: '16px',
        color: '#94A3B8',
        fontFamily: '"Press Start 2P", "Courier New", monospace'
      }
    ).setOrigin(0.5, 0.5).setInteractive();

    backButton.on('pointerdown', () => {
      // Clean up all modal elements
      modalBg.destroy();
      titleText.destroy();
      audioTitle.destroy();
      musicToggle.label.destroy();
      musicToggle.button.destroy();
      sfxToggle.label.destroy();
      sfxToggle.button.destroy();
      graphicsTitle.destroy();
      fullscreenToggle.label.destroy();
      fullscreenToggle.button.destroy();
      minimapToggle.label.destroy();
      minimapToggle.button.destroy();
      gameplayTitle.destroy();
      difficultyText.destroy();
      backButton.destroy();
    });

    backButton.on('pointerover', () => {
      backButton.setScale(1.1);
    });

    backButton.on('pointerout', () => {
      backButton.setScale(1);
    });
  }

  private createToggleButton(x: number, y: number, label: string, initialState: boolean, onToggle: (enabled: boolean) => void) {
    const labelText = this.add.text(x, y, label, {
      fontSize: '12px',
      color: '#64748B',
      fontFamily: '"Press Start 2P", "Courier New", monospace'
    }).setOrigin(0, 0.5);

    const buttonText = this.add.text(x + 120, y, initialState ? 'ON' : 'OFF', {
      fontSize: '12px',
      color: initialState ? '#16A34A' : '#EF4444',
      fontFamily: '"Press Start 2P", "Courier New", monospace'
    }).setOrigin(0, 0.5).setInteractive();

    buttonText.on('pointerdown', () => {
      const newState = !initialState;
      buttonText.setText(newState ? 'ON' : 'OFF');
      buttonText.setColor(newState ? '#16A34A' : '#EF4444');
      onToggle(newState);
    });

    return { label: labelText, button: buttonText };
  }
}