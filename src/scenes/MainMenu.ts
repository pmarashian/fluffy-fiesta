import Phaser from 'phaser';
import { getHighScores } from '../utils/highScoreStorage';
import { audioManager } from '../utils/audioManager';
import { loadSettings, saveSettings } from '../utils/settingsStorage';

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
                } else if (buttonConfig.text === 'Settings') {
                    console.log('Opening settings modal');
                    this.showSettingsModal();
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
                },
                openSettingsModal: () => {
                    console.log('Test seam: opening settings modal');
                    this.showSettingsModal();
                },
                getSettingsModalElements: () => {
                    console.log('Test seam: getting settings modal elements');
                    const elements: { text: string; x: number; y: number; visible: boolean }[] = [];
                    this.children.getAll().forEach((child) => {
                        if (child instanceof Phaser.GameObjects.Text) {
                            if (child.text === 'Settings' || child.text === 'Back' ||
                                child.text.includes('Music Volume:') || child.text.includes('SFX Volume:') ||
                                child.text === 'Control Scheme:' || child.text === 'WASD' || child.text === 'Arrow Keys' ||
                                (child.text.length <= 4 && (child.text.includes('%') || child.text === '+' || child.text === '-'))) {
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
                closeSettingsModal: () => {
                    console.log('Test seam: closing settings modal');
                    // Find and click the Back button in settings modal
                    this.children.getAll().forEach((child) => {
                        if (child instanceof Phaser.GameObjects.Text && child.text === 'Back') {
                            child.emit('pointerdown');
                        }
                    });
                },
                getCurrentMusicVolume: () => {
                    console.log('Test seam: getting current music volume');
                    return audioManager.getMusicVolume();
                },
                getCurrentSfxVolume: () => {
                    console.log('Test seam: getting current SFX volume');
                    return audioManager.getSfxVolume();
                },
                setMusicVolume: (volume: number) => {
                    console.log('Test seam: setting music volume to', volume);
                    audioManager.setMusicVolume(volume);
                },
                setSfxVolume: (volume: number) => {
                    console.log('Test seam: setting SFX volume to', volume);
                    audioManager.setSfxVolume(volume);
                },
                getCurrentControlScheme: () => {
                    console.log('Test seam: getting current control scheme');
                    return loadSettings().control_scheme;
                },
                setControlScheme: (scheme: 'wasd' | 'arrows') => {
                    console.log('Test seam: setting control scheme to', scheme);
                    const currentSettings = loadSettings();
                    const newSettings = { ...currentSettings, control_scheme: scheme };
                    saveSettings(newSettings);
                },
                clickControlSchemeWASD: () => {
                    console.log('Test seam: clicking WASD control scheme button');
                    // Find and click the WASD button
                    this.children.getAll().forEach((child) => {
                        if (child instanceof Phaser.GameObjects.Text && child.text === 'WASD') {
                            child.emit('pointerdown');
                        }
                    });
                },
                clickControlSchemeArrows: () => {
                    console.log('Test seam: clicking Arrow Keys control scheme button');
                    // Find and click the Arrow Keys button
                    this.children.getAll().forEach((child) => {
                        if (child instanceof Phaser.GameObjects.Text && child.text === 'Arrow Keys') {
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

    private showSettingsModal() {
        // Create semi-transparent overlay background
        const overlay = this.add.graphics();
        overlay.fillStyle(0x000000, 0.7);
        overlay.fillRect(0, 0, this.cameras.main.width, this.cameras.main.height);
        overlay.setDepth(200);

        // Calculate panel dimensions and position
        const panelWidth = 400;
        const panelHeight = 350; // Increased height for control scheme toggle
        const panelX = (this.cameras.main.width - panelWidth) / 2;
        const panelY = (this.cameras.main.height - panelHeight) / 2;

        // Create panel background
        const panelBg = this.add.graphics();
        panelBg.fillStyle(0x1E293B, 0.9); // Dark blue background
        panelBg.fillRoundedRect(panelX, panelY, panelWidth, panelHeight, 8);
        panelBg.setDepth(201);

        // "Settings" title
        const titleText = this.add.text(
            this.cameras.main.width / 2,
            panelY + 20,
            'Settings',
            {
                fontFamily: '"Press Start 2P", "Courier New", monospace',
                fontSize: '16px',
                color: '#E6EEF6'
            }
        ).setOrigin(0.5, 0);
        titleText.setDepth(202);

        // Get current volumes and settings
        const currentVolumes = audioManager.getVolumesAsPercentages();
        const currentSettings = loadSettings();

        // Music Volume Section
        const musicLabel = this.add.text(
            panelX + 20,
            panelY + 60,
            'Music Volume:',
            {
                fontFamily: '"Press Start 2P", "Courier New", monospace',
                fontSize: '10px',
                color: '#E6EEF6'
            }
        ).setOrigin(0, 0);
        musicLabel.setDepth(202);

        // Music volume slider track
        const musicTrack = this.add.graphics();
        musicTrack.fillStyle(0x64748B);
        musicTrack.fillRect(panelX + 20, panelY + 85, 200, 8);
        musicTrack.setDepth(201);

        // Music volume slider handle
        const musicHandle = this.add.graphics();
        const musicVolumePercent = Math.round(audioManager.getMusicVolume() * 100);
        const musicHandleX = panelX + 20 + (musicVolumePercent / 100) * 200;
        musicHandle.fillStyle(0x0EA5A4);
        musicHandle.fillRect(musicHandleX - 8, panelY + 81, 16, 16);
        musicHandle.setDepth(202);

        // Music volume percentage text
        const musicPercentText = this.add.text(
            panelX + 240,
            panelY + 80,
            currentVolumes.music,
            {
                fontFamily: '"Press Start 2P", "Courier New", monospace',
                fontSize: '10px',
                color: '#FBBF24'
            }
        ).setOrigin(0, 0);
        musicPercentText.setDepth(202);

        // Music volume controls (- and + buttons)
        const musicMinusBtn = this.add.text(
            panelX + 280,
            panelY + 80,
            '-',
            {
                fontFamily: '"Press Start 2P", "Courier New", monospace',
                fontSize: '12px',
                color: '#94A3B8'
            }
        ).setOrigin(0, 0);
        musicMinusBtn.setDepth(202);
        musicMinusBtn.setInteractive();
        musicMinusBtn.on('pointerdown', () => {
            const currentVolume = audioManager.getMusicVolume();
            const newVolume = Math.max(0, currentVolume - 0.1);
            audioManager.setMusicVolume(newVolume);
            musicPercentText.setText(Math.round(newVolume * 100) + '%');
            this.updateSliderHandle(musicHandle, newVolume, panelX + 20, 200);
        });

        const musicPlusBtn = this.add.text(
            panelX + 310,
            panelY + 80,
            '+',
            {
                fontFamily: '"Press Start 2P", "Courier New", monospace',
                fontSize: '12px',
                color: '#94A3B8'
            }
        ).setOrigin(0, 0);
        musicPlusBtn.setDepth(202);
        musicPlusBtn.setInteractive();
        musicPlusBtn.on('pointerdown', () => {
            const currentVolume = audioManager.getMusicVolume();
            const newVolume = Math.min(1, currentVolume + 0.1);
            audioManager.setMusicVolume(newVolume);
            musicPercentText.setText(Math.round(newVolume * 100) + '%');
            this.updateSliderHandle(musicHandle, newVolume, panelX + 20, 200);
        });

        // SFX Volume Section
        const sfxLabel = this.add.text(
            panelX + 20,
            panelY + 120,
            'SFX Volume:',
            {
                fontFamily: '"Press Start 2P", "Courier New", monospace',
                fontSize: '10px',
                color: '#E6EEF6'
            }
        ).setOrigin(0, 0);
        sfxLabel.setDepth(202);

        // SFX volume slider track
        const sfxTrack = this.add.graphics();
        sfxTrack.fillStyle(0x64748B);
        sfxTrack.fillRect(panelX + 20, panelY + 145, 200, 8);
        sfxTrack.setDepth(201);

        // SFX volume slider handle
        const sfxHandle = this.add.graphics();
        const sfxVolumePercent = Math.round(audioManager.getSfxVolume() * 100);
        const sfxHandleX = panelX + 20 + (sfxVolumePercent / 100) * 200;
        sfxHandle.fillStyle(0x0EA5A4);
        sfxHandle.fillRect(sfxHandleX - 8, panelY + 141, 16, 16);
        sfxHandle.setDepth(202);

        // SFX volume percentage text
        const sfxPercentText = this.add.text(
            panelX + 240,
            panelY + 140,
            currentVolumes.sfx,
            {
                fontFamily: '"Press Start 2P", "Courier New", monospace',
                fontSize: '10px',
                color: '#FBBF24'
            }
        ).setOrigin(0, 0);
        sfxPercentText.setDepth(202);

        // SFX volume controls (- and + buttons)
        const sfxMinusBtn = this.add.text(
            panelX + 280,
            panelY + 140,
            '-',
            {
                fontFamily: '"Press Start 2P", "Courier New", monospace',
                fontSize: '12px',
                color: '#94A3B8'
            }
        ).setOrigin(0, 0);
        sfxMinusBtn.setDepth(202);
        sfxMinusBtn.setInteractive();
        sfxMinusBtn.on('pointerdown', () => {
            const currentVolume = audioManager.getSfxVolume();
            const newVolume = Math.max(0, currentVolume - 0.1);
            audioManager.setSfxVolume(newVolume);
            sfxPercentText.setText(Math.round(newVolume * 100) + '%');
            this.updateSliderHandle(sfxHandle, newVolume, panelX + 20, 200);
        });

        const sfxPlusBtn = this.add.text(
            panelX + 310,
            panelY + 140,
            '+',
            {
                fontFamily: '"Press Start 2P", "Courier New", monospace',
                fontSize: '12px',
                color: '#94A3B8'
            }
        ).setOrigin(0, 0);
        sfxPlusBtn.setDepth(202);
        sfxPlusBtn.setInteractive();
        sfxPlusBtn.on('pointerdown', () => {
            const currentVolume = audioManager.getSfxVolume();
            const newVolume = Math.min(1, currentVolume + 0.1);
            audioManager.setSfxVolume(newVolume);
            sfxPercentText.setText(Math.round(newVolume * 100) + '%');
            this.updateSliderHandle(sfxHandle, newVolume, panelX + 20, 200);
        });

        // Control Scheme Section
        const controlSchemeLabel = this.add.text(
            panelX + 20,
            panelY + 190,
            'Control Scheme:',
            {
                fontFamily: '"Press Start 2P", "Courier New", monospace',
                fontSize: '10px',
                color: '#E6EEF6'
            }
        ).setOrigin(0, 0);
        controlSchemeLabel.setDepth(202);

        // WASD button
        const wasdBtn = this.add.text(
            panelX + 20,
            panelY + 210,
            'WASD',
            {
                fontFamily: '"Press Start 2P", "Courier New", monospace',
                fontSize: '12px',
                color: currentSettings.control_scheme === 'wasd' ? '#FBBF24' : '#94A3B8'
            }
        ).setOrigin(0, 0);
        wasdBtn.setDepth(202);
        wasdBtn.setInteractive();
        wasdBtn.on('pointerdown', () => {
            const newSettings = { ...currentSettings, control_scheme: 'wasd' as const };
            saveSettings(newSettings);
            wasdBtn.setColor('#FBBF24');
            arrowsBtn.setColor('#94A3B8');
            console.log('Control scheme changed to WASD');
        });

        // Arrow Keys button
        const arrowsBtn = this.add.text(
            panelX + 120,
            panelY + 210,
            'Arrow Keys',
            {
                fontFamily: '"Press Start 2P", "Courier New", monospace',
                fontSize: '12px',
                color: currentSettings.control_scheme === 'arrows' ? '#FBBF24' : '#94A3B8'
            }
        ).setOrigin(0, 0);
        arrowsBtn.setDepth(202);
        arrowsBtn.setInteractive();
        arrowsBtn.on('pointerdown', () => {
            const newSettings = { ...currentSettings, control_scheme: 'arrows' as const };
            saveSettings(newSettings);
            arrowsBtn.setColor('#FBBF24');
            wasdBtn.setColor('#94A3B8');
            console.log('Control scheme changed to Arrow Keys');
        });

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
            console.log('Closing settings modal');
            // Remove all modal elements
            overlay.destroy();
            panelBg.destroy();
            titleText.destroy();
            musicLabel.destroy();
            musicTrack.destroy();
            musicHandle.destroy();
            musicPercentText.destroy();
            musicMinusBtn.destroy();
            musicPlusBtn.destroy();
            sfxLabel.destroy();
            sfxTrack.destroy();
            sfxHandle.destroy();
            sfxPercentText.destroy();
            sfxMinusBtn.destroy();
            sfxPlusBtn.destroy();
            controlSchemeLabel.destroy();
            wasdBtn.destroy();
            arrowsBtn.destroy();
            backButton.destroy();
        });

        // Add hover effect for back button
        backButton.on('pointerover', () => backButton.setScale(1.1));
        backButton.on('pointerout', () => backButton.setScale(1.0));
    }

    private updateSliderHandle(handle: Phaser.GameObjects.Graphics, volume: number, trackStartX: number, trackWidth: number) {
        // Clear previous handle
        handle.clear();

        // Calculate new position
        const volumePercent = Math.round(volume * 100);
        const handleX = trackStartX + (volumePercent / 100) * trackWidth;

        // Draw new handle
        handle.fillStyle(0x0EA5A4);
        handle.fillRect(handleX - 8, handle.y, 16, 16);
    }

    update(time: number, delta: number) {
        // Menu scene doesn't need continuous updates
    }
}