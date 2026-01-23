import Phaser from 'phaser';

export class GameScene extends Phaser.Scene {
  private timeRemaining: number = 60; // 60 seconds for demo
  private score: number = 0;
  private timerText: Phaser.GameObjects.Text | null = null;
  private scoreText: Phaser.GameObjects.Text | null = null;
  private gameTimer: Phaser.Time.TimerEvent | null = null;

  constructor() {
    super({ key: 'GameScene' });
  }

  create() {
    // Set background color for game scene
    this.cameras.main.setBackgroundColor('#0F172A');

    const centerX = this.cameras.main.width / 2;
    const centerY = this.cameras.main.height / 2;

    // HUD Background
    const hudBg = this.add.rectangle(0, 0, this.cameras.main.width, 40, 0x1E293B, 0.8);
    hudBg.setOrigin(0, 0);

    // HUD - Timer (top left with background)
    const timerBg = this.add.rectangle(8, 8, 120, 24, 0x1E293B, 0.8);
    timerBg.setOrigin(0, 0);
    timerBg.setStrokeStyle(1, 0x1E293B, 0.8);

    this.timerText = this.add.text(16, 16, 'Time: 60.00', {
      fontSize: '14px',
      color: '#E6EEF6',
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontStyle: 'bold'
    });

    // HUD - Score (top right with background)
    const scoreBg = this.add.rectangle(this.cameras.main.width - 128, 8, 120, 24, 0x1E293B, 0.8);
    scoreBg.setOrigin(0, 0);
    scoreBg.setStrokeStyle(1, 0x1E293B, 0.8);

    this.scoreText = this.add.text(this.cameras.main.width - 16, 16, 'Coins: 0', {
      fontSize: '14px',
      color: '#FBBF24',
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontStyle: 'bold'
    }).setOrigin(1, 0);

    // Placeholder game area text
    const placeholderText = this.add.text(centerX, centerY, 'Maze Game Area\n\n(Press SPACE to simulate win)\n(Press ESC to simulate lose)', {
      fontSize: '16px',
      color: '#64748B',
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      align: 'center'
    }).setOrigin(0.5, 0.5);

    // Set up input for testing scene transitions
    this.input.keyboard!.on('keydown-SPACE', () => {
      // Simulate winning the game
      this.scene.start('LevelCompleteScene', { score: this.score, isNewHighScore: false });
    });

    this.input.keyboard!.on('keydown-ESC', () => {
      // Simulate losing the game
      this.scene.start('GameOverScene');
    });

    // Start the game timer
    this.startGameTimer();

    // TODO: Initialize maze data, player position, etc.
    // This will be implemented in later tasks
  }

  update(time: number, delta: number) {
    // Update timer display
    if (this.timerText) {
      const seconds = Math.max(0, this.timeRemaining);
      const minutes = Math.floor(seconds / 60);
      const remainingSeconds = Math.floor(seconds % 60);
      const displayTime = `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
      const color = seconds < 10 ? '#EF4444' : '#E6EEF6'; // Red when < 10 seconds

      this.timerText.setText(`Time: ${displayTime}`);
      this.timerText.setColor(color);
    }

    // TODO: Update player movement, collision detection, coin collection
    // This will be implemented in later tasks

    // Check for game end conditions
    if (this.timeRemaining <= 0) {
      this.gameOver();
    }
  }

  private startGameTimer() {
    this.gameTimer = this.time.addEvent({
      delay: 100, // Update every 100ms for smooth countdown
      callback: () => {
        this.timeRemaining -= 0.1;
        if (this.timeRemaining <= 0) {
          this.timeRemaining = 0;
          if (this.gameTimer) {
            this.gameTimer.destroy();
          }
          this.gameOver();
        }
      },
      callbackScope: this,
      loop: true
    });
  }

  private gameOver() {
    // Stop the timer
    if (this.gameTimer) {
      this.gameTimer.destroy();
      this.gameTimer = null;
    }

    // Transition to game over scene
    this.scene.start('GameOverScene');
  }

  private levelComplete() {
    // Stop the timer
    if (this.gameTimer) {
      this.gameTimer.destroy();
      this.gameTimer = null;
    }

    // Transition to level complete scene
    this.scene.start('LevelCompleteScene', { score: this.score, isNewHighScore: false });
  }

}