import Phaser from 'phaser';
import { getHighScores } from '../utils/highScoreStorage';

// Extend Window interface for test seam
declare global {
  interface Window {
    __TEST__?: any;
  }
}

export class MainMenu extends Phaser.Scene {
    constructor() {
        super('MainMenu');
    }

    preload() {
        // Load any assets needed for the menu
        console.log('MainMenu scene preload');
    }

    create() {
        console.log('MainMenu scene create');

        const centerX = this.cameras.main.width / 2;
        const centerY = this.cameras.main.height / 2;

        // Title text
        const title = this.add.text(centerX, centerY - 150, 'PixelMaze', {
            fontFamily: '"Press Start 2P", "Courier New", monospace',
            fontSize: '32px',
            fontStyle: 'bold',
            color: '#E6EEF6'
        }).setOrigin(0.5);

        // Button configurations
        const buttons = [
            { text: 'Start Game', color: '#0EA5A4', yOffset: -50 },
            { text: 'High Scores', color: '#64748B', yOffset: 0 },
            { text: 'Settings', color: '#64748B', yOffset: 50 },
            { text: 'Quit', color: '#EF4444', yOffset: 100 }
        ];

        // Create buttons
        buttons.forEach((buttonConfig) => {
            const button = this.add.text(centerX, centerY + buttonConfig.yOffset, buttonConfig.text, {
                fontFamily: '"Press Start 2P", "Courier New", monospace',
                fontSize: '16px',
                color: buttonConfig.color
            }).setOrigin(0.5);

            // Add interactivity
            button.setInteractive();
            button.on('pointerdown', () => {
                console.log(`${buttonConfig.text} button clicked`);

                // Handle button actions
                if (buttonConfig.text === 'Start Game') {
                    console.log('Starting game - transitioning to GameScene');
                    this.scene.start('GameScene');
                } else if (buttonConfig.text === 'High Scores') {
                    console.log('Opening high scores modal');
                    this.showHighScoresModal();
                }
                // Other buttons can be handled here as they get implemented
            });
        });

        // Add hover effects
        this.input.on('gameobjectover', (pointer: Phaser.Input.Pointer, gameObject: Phaser.GameObjects.Text) => {
            gameObject.setScale(1.1);
        });

        this.input.on('gameobjectout', (pointer: Phaser.Input.Pointer, gameObject: Phaser.GameObjects.Text) => {
            gameObject.setScale(1.0);
        });

        // Set up test seam for testing
        this.setupTestSeam();
    }

    private setupTestSeam() {
        window.__TEST__ = {
            sceneKey: this.scene.key,
            ready: true,
            commands: {
                clickStartGame: () => {
                    console.log('Test seam: clicking start game');
                    this.scene.start('GameScene');
                },
                openHighScoresModal: () => {
                    console.log('Test seam: opening high scores modal');
                    this.showHighScoresModal();
                },
                getHighScoresModalElements: () => {
                    console.log('Test seam: getting high scores modal elements');
                    const elements: { text: string; x: number; y: number; visible: boolean }[] = [];
                    this.children.getAll().forEach((child) => {
                        if (child instanceof Phaser.GameObjects.Text) {
                            if (child.text === 'High Scores' || child.text === 'Back' ||
                                child.text.includes('No scores yet') || child.text.includes('Score:')) {
                                elements.push({
                                    text: child.text,
                                    x: child.x,
                                    y: child.y,
                                    visible: child.visible
                                });
                            }
                        }
                    });
                    return elements;
                },
                closeHighScoresModal: () => {
                    console.log('Test seam: closing high scores modal');
                    // Find and click the Back button
                    this.children.getAll().forEach((child) => {
                        if (child instanceof Phaser.GameObjects.Text && child.text === 'Back') {
                            child.emit('pointerdown');
                        }
                    });
                }
            }
        };
    }

    private showHighScoresModal() {
        // Create semi-transparent overlay background
        const overlay = this.add.graphics();
        overlay.fillStyle(0x000000, 0.7);
        overlay.fillRect(0, 0, this.cameras.main.width, this.cameras.main.height);
        overlay.setDepth(200);

        // Calculate panel dimensions and position
        const panelWidth = 400;
        const panelHeight = 350;
        const panelX = (this.cameras.main.width - panelWidth) / 2;
        const panelY = (this.cameras.main.height - panelHeight) / 2;

        // Create panel background
        const panelBg = this.add.graphics();
        panelBg.fillStyle(0x1E293B, 0.9); // Dark blue background
        panelBg.fillRoundedRect(panelX, panelY, panelWidth, panelHeight, 8);
        panelBg.setDepth(201);

        // "High Scores" title
        const titleText = this.add.text(
            this.cameras.main.width / 2,
            panelY + 20,
            'High Scores',
            {
                fontFamily: '"Press Start 2P", "Courier New", monospace',
                fontSize: '16px',
                color: '#E6EEF6'
            }
        ).setOrigin(0.5, 0);
        titleText.setDepth(202);

        // Get high scores
        const highScores = getHighScores();

        // Display high scores or empty state
        if (highScores.length === 0) {
            // Empty state message
            const emptyText = this.add.text(
                this.cameras.main.width / 2,
                panelY + 70,
                'No scores yet. Play a game\nto set your first high score!',
                {
                    fontFamily: '"Press Start 2P", "Courier New", monospace',
                    fontSize: '10px',
                    color: '#64748B',
                    align: 'center'
                }
            ).setOrigin(0.5, 0);
            emptyText.setDepth(202);
        } else {
            // Display top 10 scores
            for (let i = 0; i < Math.min(highScores.length, 10); i++) {
                const score = highScores[i];
                const yOffset = panelY + 70 + (i * 20);

                const scoreText = this.add.text(
                    this.cameras.main.width / 2,
                    yOffset,
                    `${i + 1}. Score: ${score.score} (Level ${score.level})`,
                    {
                        fontFamily: '"Press Start 2P", "Courier New", monospace',
                        fontSize: '8px',
                        color: '#E6EEF6'
                    }
                ).setOrigin(0.5, 0);
                scoreText.setDepth(202);
            }
        }

        // Back button
        const backButton = this.add.text(
            this.cameras.main.width / 2,
            panelY + panelHeight - 40,
            'Back',
            {
                fontFamily: '"Press Start 2P", "Courier New", monospace',
                fontSize: '12px',
                color: '#94A3B8'
            }
        ).setOrigin(0.5, 0);
        backButton.setDepth(202);
        backButton.setInteractive();
        backButton.on('pointerdown', () => {
            console.log('Closing high scores modal');
            // Remove all modal elements
            overlay.destroy();
            panelBg.destroy();
            titleText.destroy();
            backButton.destroy();

            // Remove score texts if they exist
            if (highScores.length === 0) {
                // Remove empty state text
                this.children.getAll().forEach((child) => {
                    if (child instanceof Phaser.GameObjects.Text &&
                        child.text.includes('No scores yet')) {
                        child.destroy();
                    }
                });
            } else {
                // Remove score display texts
                this.children.getAll().forEach((child) => {
                    if (child instanceof Phaser.GameObjects.Text &&
                        child.text.includes('Score:')) {
                        child.destroy();
                    }
                });
            }
        });

        // Add hover effect for back button
        backButton.on('pointerover', () => backButton.setScale(1.1));
        backButton.on('pointerout', () => backButton.setScale(1.0));
    }

    update(time: number, delta: number) {
        // Menu scene doesn't need continuous updates
    }
}