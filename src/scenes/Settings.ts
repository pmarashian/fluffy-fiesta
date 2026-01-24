import Phaser from 'phaser';
import { Settings as SettingsType } from '../types/Settings';
import { loadSettings, saveSettings } from '../utils/settingsStorage';
import { audioManager } from '../utils/audioManager';

export class Settings extends Phaser.Scene {
  private currentSettings!: SettingsType;
  private musicSlider!: { track: Phaser.GameObjects.Rectangle, handle: Phaser.GameObjects.Rectangle, valueText: Phaser.GameObjects.Text };
  private sfxSlider!: { track: Phaser.GameObjects.Rectangle, handle: Phaser.GameObjects.Rectangle, valueText: Phaser.GameObjects.Text };
  private controlSchemeToggle!: { wasdButton: Phaser.GameObjects.Text, arrowsButton: Phaser.GameObjects.Text };

  constructor() {
    super('Settings');
  }

  preload() {
    // Load any assets needed for the settings modal
  }

  create() {
    const centerX = this.cameras.main.width / 2;
    const centerY = this.cameras.main.height / 2;

    // Load current settings
    this.currentSettings = loadSettings();

    // Initialize audio manager with this scene
    audioManager.init(this);

    // Add test seam for automated testing
    (window as any).__TEST__ = {
      ready: true,
      sceneKey: 'Settings',
      state: () => ({
        scene: 'Settings',
        title: 'Settings',
        musicVolume: this.currentSettings.music_volume,
        sfxVolume: this.currentSettings.sfx_volume,
        controlScheme: this.currentSettings.control_scheme,
        backButton: 'Back'
      }),
      commands: {
        clickBack: () => this.handleBackClick(),
        setMusicVolume: (volume: number) => this.setMusicVolume(volume),
        setSfxVolume: (volume: number) => this.setSfxVolume(volume),
        setControlScheme: (scheme: 'wasd' | 'arrows') => this.setControlScheme(scheme)
      }
    };

    // Modal background (semi-transparent overlay)
    const modalBg = this.add.rectangle(centerX, centerY, 600, 400, 0x000000, 0.8);
    modalBg.setStrokeStyle(2, 0x64748B);

    // Title
    const title = this.add.text(centerX, centerY - 160, 'Settings', {
      fontSize: '28px',
      color: '#E6EEF6',
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontStyle: 'bold'
    }).setOrigin(0.5);

    // Music Volume Section
    const musicLabel = this.add.text(centerX - 200, centerY - 80, 'Music Volume:', {
      fontSize: '16px',
      color: '#E6EEF6',
      fontFamily: '"Press Start 2P", "Courier New", monospace'
    }).setOrigin(0, 0.5);

    // Create music volume slider
    this.musicSlider = this.createVolumeSlider(centerX - 180, centerY - 80, this.currentSettings.music_volume);

    // SFX Volume Section
    const sfxLabel = this.add.text(centerX - 200, centerY - 20, 'SFX Volume:', {
      fontSize: '16px',
      color: '#E6EEF6',
      fontFamily: '"Press Start 2P", "Courier New", monospace'
    }).setOrigin(0, 0.5);

    // Create SFX volume slider
    this.sfxSlider = this.createVolumeSlider(centerX - 180, centerY - 20, this.currentSettings.sfx_volume);

    // Control Scheme Section
    const controlLabel = this.add.text(centerX - 200, centerY + 40, 'Control Scheme:', {
      fontSize: '16px',
      color: '#E6EEF6',
      fontFamily: '"Press Start 2P", "Courier New", monospace'
    }).setOrigin(0, 0.5);

    // Create control scheme toggle
    this.controlSchemeToggle = this.createControlSchemeToggle(centerX - 180, centerY + 40);

    // Back button
    const backButton = this.add.text(centerX, centerY + 140, 'Back', {
      fontSize: '18px',
      color: '#94A3B8',
      fontFamily: '"Press Start 2P", "Courier New", monospace'
    }).setOrigin(0.5);

    // Make back button interactive
    backButton.setInteractive({ useHandCursor: true });

    // Add hover effect
    backButton.on('pointerover', () => {
      backButton.setScale(1.1);
    });

    backButton.on('pointerout', () => {
      backButton.setScale(1.0);
    });

    // Add click handler
    backButton.on('pointerdown', () => {
      this.handleBackClick();
    });

    // Add keyboard support (ESC to go back)
    const escKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
    escKey.on('down', () => {
      this.handleBackClick();
    });
  }

  private createVolumeSlider(x: number, y: number, initialValue: number): { track: Phaser.GameObjects.Rectangle, handle: Phaser.GameObjects.Rectangle, valueText: Phaser.GameObjects.Text } {
    const sliderWidth = 300;
    const sliderHeight = 20;

    // Slider track
    const track = this.add.rectangle(x + sliderWidth / 2, y, sliderWidth, sliderHeight, 0x4B5563);
    track.setStrokeStyle(1, 0x94A3B8);

    // Slider handle
    const handleX = x + (initialValue * sliderWidth);
    const handle = this.add.rectangle(handleX, y, 20, 30, 0x0EA5A4);
    handle.setInteractive({ useHandCursor: true, draggable: true });

    // Value text
    const valueText = this.add.text(x + sliderWidth + 20, y, `${Math.round(initialValue * 100)}%`, {
      fontSize: '14px',
      color: '#E6EEF6',
      fontFamily: '"Press Start 2P", "Courier New", monospace'
    }).setOrigin(0, 0.5);

    // Handle dragging
    let isDragging = false;

    handle.on('pointerdown', () => {
      isDragging = true;
    });

    handle.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (isDragging) {
        const newX = Phaser.Math.Clamp(pointer.x, x, x + sliderWidth);
        handle.setX(newX);
        const newValue = (newX - x) / sliderWidth;
        this.updateSliderValue(valueText, newValue, handle === this.musicSlider.handle ? 'music' : 'sfx');
      }
    });

    handle.on('pointerup', () => {
      isDragging = false;
    });

    // Global pointer up to handle mouse release outside slider
    this.input.on('pointerup', () => {
      isDragging = false;
    });

    return { track, handle, valueText };
  }

  private createControlSchemeToggle(x: number, y: number): { wasdButton: Phaser.GameObjects.Text, arrowsButton: Phaser.GameObjects.Text } {
    // WASD button
    const wasdButton = this.add.text(x, y, 'WASD', {
      fontSize: '14px',
      color: this.currentSettings.control_scheme === 'wasd' ? '#0EA5A4' : '#64748B',
      fontFamily: '"Press Start 2P", "Courier New", monospace'
    }).setOrigin(0.5);

    // Arrow Keys button
    const arrowsButton = this.add.text(x + 120, y, 'Arrow Keys', {
      fontSize: '14px',
      color: this.currentSettings.control_scheme === 'arrows' ? '#0EA5A4' : '#64748B',
      fontFamily: '"Press Start 2P", "Courier New", monospace'
    }).setOrigin(0.5);

    // Make buttons interactive
    wasdButton.setInteractive({ useHandCursor: true });
    arrowsButton.setInteractive({ useHandCursor: true });

    // Add hover effects
    wasdButton.on('pointerover', () => {
      if (this.currentSettings.control_scheme !== 'wasd') {
        wasdButton.setScale(1.05);
      }
    });

    wasdButton.on('pointerout', () => {
      if (this.currentSettings.control_scheme !== 'wasd') {
        wasdButton.setScale(1.0);
      }
    });

    arrowsButton.on('pointerover', () => {
      if (this.currentSettings.control_scheme !== 'arrows') {
        arrowsButton.setScale(1.05);
      }
    });

    arrowsButton.on('pointerout', () => {
      if (this.currentSettings.control_scheme !== 'arrows') {
        arrowsButton.setScale(1.0);
      }
    });

    // Add click handlers
    wasdButton.on('pointerdown', () => {
      this.setControlScheme('wasd');
    });

    arrowsButton.on('pointerdown', () => {
      this.setControlScheme('arrows');
    });

    return { wasdButton, arrowsButton };
  }

  private updateSliderValue(valueText: Phaser.GameObjects.Text, value: number, type: 'music' | 'sfx') {
    const percentage = Math.round(value * 100);
    valueText.setText(`${percentage}%`);

    // Update settings and save
    if (type === 'music') {
      this.currentSettings.music_volume = value;
      audioManager.setMusicVolume(value);
    } else {
      this.currentSettings.sfx_volume = value;
      audioManager.setSFXVolume(value);
    }

    saveSettings(this.currentSettings);

    console.log(`${type} volume updated to ${percentage}%`);
  }

  private setMusicVolume(volume: number) {
    // Update slider position and value for testing
    const normalizedVolume = Phaser.Math.Clamp(volume / 100, 0, 1);
    const sliderX = this.musicSlider.track.x - this.musicSlider.track.width / 2;
    const newX = sliderX + (normalizedVolume * this.musicSlider.track.width);
    this.musicSlider.handle.setX(newX);
    this.updateSliderValue(this.musicSlider.valueText, normalizedVolume, 'music');
  }

  private setSfxVolume(volume: number) {
    // Update slider position and value for testing
    const normalizedVolume = Phaser.Math.Clamp(volume / 100, 0, 1);
    const sliderX = this.sfxSlider.track.x - this.sfxSlider.track.width / 2;
    const newX = sliderX + (normalizedVolume * this.sfxSlider.track.width);
    this.sfxSlider.handle.setX(newX);
    this.updateSliderValue(this.sfxSlider.valueText, normalizedVolume, 'sfx');
  }

  private setControlScheme(scheme: 'wasd' | 'arrows') {
    // Update settings
    this.currentSettings.control_scheme = scheme;

    // Update button colors
    this.controlSchemeToggle.wasdButton.setColor(scheme === 'wasd' ? '#0EA5A4' : '#64748B');
    this.controlSchemeToggle.arrowsButton.setColor(scheme === 'arrows' ? '#0EA5A4' : '#64748B');

    // Reset scales
    this.controlSchemeToggle.wasdButton.setScale(scheme === 'wasd' ? 1.0 : 1.0);
    this.controlSchemeToggle.arrowsButton.setScale(scheme === 'arrows' ? 1.0 : 1.0);

    // Save settings
    saveSettings(this.currentSettings);

    console.log(`Control scheme changed to ${scheme}`);
  }

  handleBackClick() {
    // Return to main menu
    this.scene.start('MainMenu');
  }

  update(time: number, delta: number) {
    // Settings update logic if needed
  }
}