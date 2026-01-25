import Phaser from 'phaser';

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
                }
            }
        };
    }

    update(time: number, delta: number) {
        // Menu scene doesn't need continuous updates
    }
}