import Phaser from 'phaser';
import { getHighScores } from '../utils/highScoreStorage';

// Extend window interface for test seam
declare global {
  interface Window {
    __TEST__?: any;
  }
}

export default class HighScoresScene extends Phaser.Scene {
  private titleText!: Phaser.GameObjects.Text;
  private backButton!: Phaser.GameObjects.Text;
  private highScoresText!: Phaser.GameObjects.Text;
  private emptyStateText!: Phaser.GameObjects.Text;

  constructor() {
    super('HighScoresScene');
  }

  preload() {
    console.log('HighScoresScene: Preload phase');
  }

  create() {
    console.log('HighScoresScene: Create phase');

    const { width, height } = this.cameras.main;
    const centerX = width / 2;
    const centerY = height / 2;

    // Create background overlay (similar to LevelCompleteScene)
    const background = this.add.graphics();
    background.fillStyle(0x000000, 0.7);
    background.fillRect(0, 0, width, height);

    // High Scores title
    this.titleText = this.add.text(centerX, centerY - 120, 'High Scores', {
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontSize: '24px',
      color: '#E6EEF6',
      align: 'center'
    });
    this.titleText.setOrigin(0.5, 0.5);

    // Get high scores
    const highScores = getHighScores();

    if (highScores.length === 0) {
      // Empty state message in #64748B color
      this.emptyStateText = this.add.text(centerX, centerY - 20, 'No scores yet. Play a game\nto set your first high score!', {
        fontFamily: '"Press Start 2P", "Courier New", monospace',
        fontSize: '14px',
        color: '#64748B',
        align: 'center'
      });
      this.emptyStateText.setOrigin(0.5, 0.5);
      this.highScoresText = undefined as any; // Not rendered
    } else {
      // Display top 10 scores
      const scoreLines: string[] = [];
      highScores.forEach((score, index) => {
        const rank = (index + 1).toString().padStart(2, ' ');
        const scoreStr = score.score.toString().padStart(3, ' ');
        const levelStr = `Lv.${score.level}`;
        const dateStr = new Date(score.timestamp).toLocaleDateString();
        scoreLines.push(`${rank}. ${scoreStr} pts  ${levelStr}  ${dateStr}`);
      });

      this.highScoresText = this.add.text(centerX, centerY - 40, scoreLines.join('\n'), {
        fontFamily: '"Press Start 2P", "Courier New", monospace',
        fontSize: '12px',
        color: '#E6EEF6',
        align: 'left'
      });
      this.highScoresText.setOrigin(0.5, 0.5);
      this.emptyStateText = undefined as any; // Not rendered
    }

    // Back button in #94A3B8 color
    this.backButton = this.add.text(centerX, centerY + 120, 'Back', {
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontSize: '18px',
      color: '#94A3B8',
      align: 'center'
    });
    this.backButton.setOrigin(0.5, 0.5);
    this.backButton.setInteractive({ useHandCursor: true });

    // Hover effects for Back button
    this.backButton.on('pointerover', () => {
      this.backButton.setScale(1.1);
    });
    this.backButton.on('pointerout', () => {
      this.backButton.setScale(1.0);
    });
    this.backButton.on('pointerdown', () => {
      this.handleBack();
    });

    // Setup keyboard input for back button
    this.input.keyboard!.on('keydown-ESC', () => {
      this.handleBack();
    });

    // Setup test seam for browser verification
    if (typeof window !== 'undefined') {
      window.__TEST__ = {
        ready: true,
        sceneKey: 'HighScoresScene',
        gameState: () => ({
          scene: 'HighScoresScene',
          high_scores_modal_rendered: true,
          title_text: this.titleText.text,
          title_color: this.titleText.style.color,
          title_position: { x: this.titleText.x, y: this.titleText.y },
          back_button_text: this.backButton.text,
          back_button_color: this.backButton.style.color,
          back_button_position: { x: this.backButton.x, y: this.backButton.y },
          background_overlay_exists: true,
          high_scores_count: highScores.length,
          has_empty_state: highScores.length === 0,
          empty_state_text: this.emptyStateText ? this.emptyStateText.text : null,
          empty_state_color: this.emptyStateText ? this.emptyStateText.style.color : null,
          high_scores_displayed: this.highScoresText ? this.highScoresText.text : null
        }),
        commands: {
          clickBack: () => this.handleBack(),
          getHighScores: () => getHighScores()
        }
      };
    }
  }

  private handleBack(): void {
    console.log('Back button clicked - returning to main menu');
    this.scene.start('MainMenu');
  }

  update(time: number, delta: number) {
    // High scores scene doesn't need continuous updates
  }
}