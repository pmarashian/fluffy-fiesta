import Phaser from 'phaser';
import { loadSettings, saveSettings } from '../utils/settingsStorage';
import { Settings } from '../types/Settings';
import { audioManager } from '../utils/audioManager';

// Extend window interface for test seam
declare global {
  interface Window {
    __TEST__?: any;
  }
}

export default class SettingsScene extends Phaser.Scene {
  private titleText!: Phaser.GameObjects.Text;
  private backButton!: Phaser.GameObjects.Text;
  private musicLabel!: Phaser.GameObjects.Text;
  private musicSliderBar!: Phaser.GameObjects.Graphics;
  private musicSliderKnob!: Phaser.GameObjects.Rectangle;
  private musicValueText!: Phaser.GameObjects.Text;
  private sfxLabel!: Phaser.GameObjects.Text;
  private sfxSliderBar!: Phaser.GameObjects.Graphics;
  private sfxSliderKnob!: Phaser.GameObjects.Rectangle;
  private sfxValueText!: Phaser.GameObjects.Text;
  private controlSchemeLabel!: Phaser.GameObjects.Text;
  private wasdButton!: Phaser.GameObjects.Text;
  private arrowsButton!: Phaser.GameObjects.Text;

  private settings!: Settings;
  private isDraggingMusicSlider: boolean = false;
  private isDraggingSfxSlider: boolean = false;

  constructor() {
    super('SettingsScene');
  }

  preload() {
    console.log('SettingsScene: Preload phase');
  }

  create() {
    console.log('SettingsScene: Create phase');

    const { width, height } = this.cameras.main;
    const centerX = width / 2;
    const centerY = height / 2;

    // Load current settings
    this.settings = loadSettings();

    // Create background overlay
    const background = this.add.graphics();
    background.fillStyle(0x000000, 0.7);
    background.fillRect(0, 0, width, height);

    // Settings title
    this.titleText = this.add.text(centerX, centerY - 120, 'Settings', {
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontSize: '24px',
      color: '#E6EEF6',
      align: 'center'
    });
    this.titleText.setOrigin(0.5, 0.5);

    // Music Volume Section
    this.musicLabel = this.add.text(centerX - 150, centerY - 40, 'Music Volume:', {
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontSize: '14px',
      color: '#E6EEF6',
      align: 'left'
    });
    this.musicLabel.setOrigin(0, 0.5);

    // Music slider bar (background)
    this.musicSliderBar = this.add.graphics();
    this.musicSliderBar.fillStyle(0x64748B);
    this.musicSliderBar.fillRect(centerX - 50, centerY - 50, 200, 8);

    // Music slider knob
    this.musicSliderKnob = this.add.rectangle(
      centerX - 50 + (this.settings.music_volume * 200),
      centerY - 46,
      16,
      16,
      0x0EA5A4
    );
    this.musicSliderKnob.setInteractive({ draggable: true });
    this.musicSliderKnob.setStrokeStyle(2, 0xE6EEF6);

    // Music value text
    this.musicValueText = this.add.text(centerX + 170, centerY - 40, `${Math.round(this.settings.music_volume * 100)}%`, {
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontSize: '14px',
      color: '#E6EEF6',
      align: 'right'
    });
    this.musicValueText.setOrigin(1, 0.5);

    // SFX Volume Section
    this.sfxLabel = this.add.text(centerX - 150, centerY + 20, 'SFX Volume:', {
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontSize: '14px',
      color: '#E6EEF6',
      align: 'left'
    });
    this.sfxLabel.setOrigin(0, 0.5);

    // SFX slider bar (background)
    this.sfxSliderBar = this.add.graphics();
    this.sfxSliderBar.fillStyle(0x64748B);
    this.sfxSliderBar.fillRect(centerX - 50, centerY + 10, 200, 8);

    // SFX slider knob
    this.sfxSliderKnob = this.add.rectangle(
      centerX - 50 + (this.settings.sfx_volume * 200),
      centerY + 14,
      16,
      16,
      0x0EA5A4
    );
    this.sfxSliderKnob.setInteractive({ draggable: true });
    this.sfxSliderKnob.setStrokeStyle(2, 0xE6EEF6);

    // SFX value text
    this.sfxValueText = this.add.text(centerX + 170, centerY + 20, `${Math.round(this.settings.sfx_volume * 100)}%`, {
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontSize: '14px',
      color: '#E6EEF6',
      align: 'right'
    });
    this.sfxValueText.setOrigin(1, 0.5);

    // Control Scheme Section
    this.controlSchemeLabel = this.add.text(centerX - 150, centerY + 80, 'Control Scheme:', {
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontSize: '14px',
      color: '#E6EEF6',
      align: 'left'
    });
    this.controlSchemeLabel.setOrigin(0, 0.5);

    // WASD Button
    this.wasdButton = this.add.text(centerX - 50, centerY + 80, 'WASD', {
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontSize: '14px',
      color: this.settings.control_scheme === 'wasd' ? '#0EA5A4' : '#64748B',
      align: 'center'
    });
    this.wasdButton.setOrigin(0.5, 0.5);
    this.wasdButton.setInteractive({ useHandCursor: true });

    // Arrow Keys Button
    this.arrowsButton = this.add.text(centerX + 50, centerY + 80, 'Arrow Keys', {
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontSize: '14px',
      color: this.settings.control_scheme === 'arrows' ? '#0EA5A4' : '#64748B',
      align: 'center'
    });
    this.arrowsButton.setOrigin(0.5, 0.5);
    this.arrowsButton.setInteractive({ useHandCursor: true });

    // Setup slider interactions and control scheme interactions
    this.setupSliderInteractions();
    this.setupControlSchemeInteractions();

    // Back button
    this.backButton = this.add.text(centerX, centerY + 140, 'Back', {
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
        sceneKey: 'SettingsScene',
        gameState: () => ({
          scene: 'SettingsScene',
          settings_modal_rendered: true,
          title_text: this.titleText.text,
          title_color: this.titleText.style.color,
          title_position: { x: this.titleText.x, y: this.titleText.y },
          back_button_text: this.backButton.text,
          back_button_color: this.backButton.style.color,
          back_button_position: { x: this.backButton.x, y: this.backButton.y },
          background_overlay_exists: true,
          music_slider_rendered: true,
          music_slider_value: this.settings.music_volume,
          music_slider_display_value: this.musicValueText.text,
          sfx_slider_rendered: true,
          sfx_slider_value: this.settings.sfx_volume,
          sfx_slider_display_value: this.sfxValueText.text,
          music_label_text: this.musicLabel.text,
          sfx_label_text: this.sfxLabel.text,
          control_scheme_rendered: true,
          control_scheme_label_text: this.controlSchemeLabel.text,
          control_scheme_current: this.settings.control_scheme,
          wasd_button_text: this.wasdButton.text,
          wasd_button_color: this.wasdButton.style.color,
          arrows_button_text: this.arrowsButton.text,
          arrows_button_color: this.arrowsButton.style.color
        }),
        commands: {
          clickBack: () => this.handleBack(),
          getSettings: () => this.settings,
          setMusicVolume: (volume: number) => this.setMusicVolume(volume),
          setSfxVolume: (volume: number) => this.setSfxVolume(volume),
          setControlScheme: (scheme: 'wasd' | 'arrows') => this.setControlScheme(scheme)
        }
      };
    }
  }

  private setupSliderInteractions(): void {
    // Music slider drag handling
    this.musicSliderKnob.on('pointerdown', () => {
      this.isDraggingMusicSlider = true;
    });

    this.musicSliderKnob.on('pointerup', () => {
      this.isDraggingMusicSlider = false;
    });

    this.musicSliderKnob.on('drag', (pointer: Phaser.Input.Pointer) => {
      if (this.isDraggingMusicSlider) {
        this.updateMusicSlider(pointer.x);
      }
    });

    // SFX slider drag handling
    this.sfxSliderKnob.on('pointerdown', () => {
      this.isDraggingSfxSlider = true;
    });

    this.sfxSliderKnob.on('pointerup', () => {
      this.isDraggingSfxSlider = false;
    });

    this.sfxSliderKnob.on('drag', (pointer: Phaser.Input.Pointer) => {
      if (this.isDraggingSfxSlider) {
        this.updateSfxSlider(pointer.x);
      }
    });

    // Global pointer up to handle drag end outside of knob
    this.input.on('pointerup', () => {
      this.isDraggingMusicSlider = false;
      this.isDraggingSfxSlider = false;
    });
  }

  private setupControlSchemeInteractions(): void {
    // WASD button click handler
    this.wasdButton.on('pointerdown', () => {
      this.setControlScheme('wasd');
    });

    // Arrow Keys button click handler
    this.arrowsButton.on('pointerdown', () => {
      this.setControlScheme('arrows');
    });

    // Hover effects for buttons
    this.wasdButton.on('pointerover', () => {
      if (this.settings.control_scheme !== 'wasd') {
        this.wasdButton.setScale(1.05);
      }
    });
    this.wasdButton.on('pointerout', () => {
      this.wasdButton.setScale(1.0);
    });

    this.arrowsButton.on('pointerover', () => {
      if (this.settings.control_scheme !== 'arrows') {
        this.arrowsButton.setScale(1.05);
      }
    });
    this.arrowsButton.on('pointerout', () => {
      this.arrowsButton.setScale(1.0);
    });
  }

  private updateMusicSlider(pointerX: number): void {
    const { width } = this.cameras.main;
    const centerX = width / 2;
    const sliderStartX = centerX - 50;
    const sliderEndX = centerX + 150;
    const clampedX = Phaser.Math.Clamp(pointerX, sliderStartX, sliderEndX);

    // Update knob position
    this.musicSliderKnob.x = clampedX;

    // Calculate volume (0-1)
    const volume = (clampedX - sliderStartX) / 200;
    this.setMusicVolume(volume);
  }

  private updateSfxSlider(pointerX: number): void {
    const { width } = this.cameras.main;
    const centerX = width / 2;
    const sliderStartX = centerX - 50;
    const sliderEndX = centerX + 150;
    const clampedX = Phaser.Math.Clamp(pointerX, sliderStartX, sliderEndX);

    // Update knob position
    this.sfxSliderKnob.x = clampedX;

    // Calculate volume (0-1)
    const volume = (clampedX - sliderStartX) / 200;
    this.setSfxVolume(volume);
  }

  private setMusicVolume(volume: number): void {
    // Clamp volume between 0 and 1
    volume = Phaser.Math.Clamp(volume, 0, 1);

    // Update settings
    this.settings.music_volume = volume;

    // Update display text
    this.musicValueText.setText(`${Math.round(volume * 100)}%`);

    // Save settings and update audio manager
    this.saveAndApplySettings();
  }

  private setSfxVolume(volume: number): void {
    // Clamp volume between 0 and 1
    volume = Phaser.Math.Clamp(volume, 0, 1);

    // Update settings
    this.settings.sfx_volume = volume;

    // Update display text
    this.sfxValueText.setText(`${Math.round(volume * 100)}%`);

    // Save settings and update audio manager
    this.saveAndApplySettings();
  }

  private setControlScheme(scheme: 'wasd' | 'arrows'): void {
    // Update settings
    this.settings.control_scheme = scheme;

    // Update button colors
    this.wasdButton.setColor(scheme === 'wasd' ? '#0EA5A4' : '#64748B');
    this.arrowsButton.setColor(scheme === 'arrows' ? '#0EA5A4' : '#64748B');

    // Save settings
    this.saveAndApplySettings();
  }

  private saveAndApplySettings(): void {
    // Save to localStorage
    saveSettings(this.settings);

    // Update audio manager with new volumes
    audioManager.updateVolumes(this.settings);
  }

  private handleBack(): void {
    console.log('Back button clicked - returning to main menu');
    this.scene.start('MainMenu');
  }

  update(time: number, delta: number) {
    // Settings scene doesn't need continuous updates
  }
}