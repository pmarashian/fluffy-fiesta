import { loadSettings, saveSettings } from '../utils/settingsStorage';
import { Settings as SettingsType } from '../types/Settings';

// Global type declarations for test seam
declare global {
  interface Window {
    __TEST__?: any;
  }
}

export class Settings extends Phaser.Scene {
  private settings!: SettingsType;
  private musicSlider: any = null;
  private sfxSlider: any = null;
  private musicValueText: Phaser.GameObjects.Text | null = null;
  private sfxValueText: Phaser.GameObjects.Text | null = null;
  private controlSchemeToggle: any = null;

  constructor() {
    super({ key: 'Settings' });
  }

  preload() {
    // No assets to load for this scene
  }

  create() {
    const { width, height } = this.cameras.main;

    // Load current settings
    this.settings = loadSettings();

    // Create semi-transparent background overlay
    const background = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.7);
    background.setInteractive();

    // Create modal background
    const modalWidth = 500;
    const modalHeight = 520;
    const modalX = width / 2;
    const modalY = height / 2;

    const modalBackground = this.add.rectangle(modalX, modalY, modalWidth, modalHeight, 0x1E293B, 1);
    modalBackground.setStrokeStyle(2, 0x64748B);

    // Create title
    this.add.text(modalX, modalY - modalHeight / 2 + 30, 'Settings', {
      fontSize: '24px',
      color: '#E6EEF6',
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontStyle: 'bold'
    }).setOrigin(0.5);

    // Create volume controls
    this.createVolumeControls(modalX, modalY - modalHeight / 2 + 80);

    // Create control scheme toggle - positioned below volume controls with spacing
    this.createControlSchemeToggle(modalX, modalY - modalHeight / 2 + 180);

    // Create back button
    const backButton = this.add.text(modalX, modalY + modalHeight / 2 - 50, 'Back', {
      fontSize: '18px',
      color: '#94A3B8',
      fontFamily: '"Press Start 2P", "Courier New", monospace'
    }).setOrigin(0.5);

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
      this.closeSettings();
    });

    // Set up test seam
    this.setupTestSeam();
  }

  private createVolumeControls(startX: number, startY: number) {
    const sliderWidth = 200;
    const spacing = 60;

    // Music Volume Slider
    this.createVolumeSlider(
      startX,
      startY,
      sliderWidth,
      'Music Volume',
      this.settings.music_volume,
      (value: number) => {
        this.settings.music_volume = value;
        this.saveAndApplySettings();
      },
      'music'
    );

    // SFX Volume Slider
    this.createVolumeSlider(
      startX,
      startY + spacing,
      sliderWidth,
      'SFX Volume',
      this.settings.sfx_volume,
      (value: number) => {
        this.settings.sfx_volume = value;
        this.saveAndApplySettings();
      },
      'sfx'
    );
  }

  private createControlSchemeToggle(startX: number, startY: number) {
    const buttonWidth = 140;
    const buttonHeight = 30;
    const spacing = 20;

    // Label text - position with proper spacing from left button
    // Position to the left of WASD button with minimum 25px spacing
    const labelX = startX - spacing / 2 - buttonWidth / 2 - 25;
    this.add.text(labelX, startY, 'Control Scheme', {
      fontSize: '14px',
      color: '#E6EEF6',
      fontFamily: '"Press Start 2P", "Courier New", monospace'
    }).setOrigin(0, 0.5);

    // WASD button
    const wasdButton = this.add.text(startX - spacing / 2 - buttonWidth / 2, startY, 'WASD', {
      fontSize: '12px',
      color: this.settings.control_scheme === 'wasd' ? '#ffffff' : '#64748B',
      fontFamily: '"Press Start 2P", "Courier New", monospace'
    }).setOrigin(0.5);

    wasdButton.setInteractive({ useHandCursor: true });

    // Arrow Keys button
    const arrowsButton = this.add.text(startX + spacing / 2 + buttonWidth / 2, startY, 'Arrow Keys', {
      fontSize: '12px',
      color: this.settings.control_scheme === 'arrows' ? '#ffffff' : '#64748B',
      fontFamily: '"Press Start 2P", "Courier New", monospace'
    }).setOrigin(0.5);

    arrowsButton.setInteractive({ useHandCursor: true });

    // Background rectangles for buttons
    const wasdBg = this.add.rectangle(
      startX - spacing / 2 - buttonWidth / 2,
      startY,
      buttonWidth,
      buttonHeight,
      this.settings.control_scheme === 'wasd' ? 0x0EA5A4 : 0x64748B,
      0.8
    ).setStrokeStyle(2, 0x94A3B8);

    const arrowsBg = this.add.rectangle(
      startX + spacing / 2 + buttonWidth / 2,
      startY,
      buttonWidth,
      buttonHeight,
      this.settings.control_scheme === 'arrows' ? 0x0EA5A4 : 0x64748B,
      0.8
    ).setStrokeStyle(2, 0x94A3B8);

    // Store reference
    this.controlSchemeToggle = { wasdButton, arrowsButton, wasdBg, arrowsBg };

    // Add hover effects
    [wasdButton, arrowsButton].forEach(button => {
      button.on('pointerover', () => {
        button.setScale(1.05);
      });

      button.on('pointerout', () => {
        button.setScale(1.0);
      });
    });

    // Add click handlers
    wasdButton.on('pointerdown', () => {
      this.setControlScheme('wasd');
    });

    arrowsButton.on('pointerdown', () => {
      this.setControlScheme('arrows');
    });
  }

  private setControlScheme(scheme: 'wasd' | 'arrows') {
    this.settings.control_scheme = scheme;
    this.saveAndApplySettings();

    // Update button appearances
    if (this.controlSchemeToggle) {
      const { wasdButton, arrowsButton, wasdBg, arrowsBg } = this.controlSchemeToggle;

      wasdButton.setColor(scheme === 'wasd' ? '#ffffff' : '#64748B');
      arrowsButton.setColor(scheme === 'arrows' ? '#ffffff' : '#64748B');

      wasdBg.setFillStyle(scheme === 'wasd' ? 0x0EA5A4 : 0x64748B);
      arrowsBg.setFillStyle(scheme === 'arrows' ? 0x0EA5A4 : 0x64748B);
    }
  }

  private createVolumeSlider(
    x: number,
    y: number,
    width: number,
    label: string,
    initialValue: number,
    onChange: (value: number) => void,
    type: 'music' | 'sfx'
  ) {
    const sliderHeight = 20; // Define slider height constant

    // Label text - increased spacing to prevent overlap
    this.add.text(x - width / 2 - 25, y, label, {
      fontSize: '14px',
      color: '#E6EEF6',
      fontFamily: '"Press Start 2P", "Courier New", monospace'
    }).setOrigin(1, 0.5);

    // Slider track
    const track = this.add.rectangle(x, y, width, sliderHeight, 0x64748B);
    track.setStrokeStyle(1, 0x94A3B8);

    // Slider fill (initial) - account for handle radius
    const handleRadius = 12;
    const clampedX = handleRadius + (width - 2 * handleRadius) * initialValue;
    const fillWidth = clampedX;
    const fill = this.add.rectangle(x - width / 2 + fillWidth / 2, y, fillWidth, sliderHeight, 0x0EA5A4);

    // Slider handle
    const handleX = x - width / 2 + clampedX;
    const handle = this.add.circle(handleX, y, handleRadius, 0xE6EEF6) as any;
    handle.setStrokeStyle(2, 0x64748B);
    handle.setInteractive({ useHandCursor: true });

    // Value text
    const valueText = this.add.text(x + width / 2 + 20, y, `${Math.round(initialValue * 100)}%`, {
      fontSize: '14px',
      color: '#E6EEF6',
      fontFamily: '"Press Start 2P", "Courier New", monospace'
    }).setOrigin(0, 0.5);

    // Store references based on type
    if (type === 'music') {
      this.musicSlider = { track, fill, handle };
      this.musicValueText = valueText;
    } else {
      this.sfxSlider = { track, fill, handle };
      this.sfxValueText = valueText;
    }

    // Handle dragging
    let isDragging = false;

    handle.on('pointerdown', () => {
      isDragging = true;
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (isDragging && pointer.isDown) {
        this.updateSliderValue(pointer.x, x, width, fill, handle, valueText, onChange);
      }
    });

    this.input.on('pointerup', () => {
      isDragging = false;
    });

    // Click on track to set value
    track.setInteractive();
    track.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.updateSliderValue(pointer.x, x, width, fill, handle, valueText, onChange);
    });
  }

  private updateSliderValue(
    pointerX: number,
    sliderX: number,
    sliderWidth: number,
    fill: Phaser.GameObjects.Rectangle,
    handle: any,
    valueText: Phaser.GameObjects.Text,
    onChange: (value: number) => void
  ) {
    // Handle has a radius of 12 pixels - account for this in positioning
    const handleRadius = 12;

    // Calculate the valid range for handle center (handle cannot go beyond track edges)
    const trackLeft = sliderX - sliderWidth / 2;

    // Calculate value based on pointer position
    const relativeX = pointerX - trackLeft;
    const clampedX = Phaser.Math.Clamp(relativeX, handleRadius, sliderWidth - handleRadius);
    const value = (clampedX - handleRadius) / (sliderWidth - 2 * handleRadius);

    // Update fill width and position (fill should extend from track left to handle center)
    const fillWidth = clampedX;
    fill.width = fillWidth;
    fill.x = trackLeft + fillWidth / 2;

    // Update handle position (clamped to stay within track boundaries)
    handle.x = trackLeft + clampedX;

    // Update value text
    valueText.setText(`${Math.round(value * 100)}%`);

    // Call change callback
    onChange(value);
  }

  private saveAndApplySettings() {
    // Save settings to localStorage
    saveSettings(this.settings);

    // Apply volume changes immediately (when audio is implemented)
    // For now, just save to localStorage
    // This will be enhanced when audio is added to the game
  }

  private closeSettings() {
    this.scene.stop('Settings');
    this.scene.start('MainMenu');
  }

  private setupTestSeam() {
    window.__TEST__ = {
      sceneKey: this.scene.key,
      commands: {
        // Get current settings
        getSettings: () => {
          return this.settings;
        },

        // Get music volume value
        getMusicVolume: () => {
          return this.settings.music_volume;
        },

        // Get SFX volume value
        getSfxVolume: () => {
          return this.settings.sfx_volume;
        },

        // Get music volume display text
        getMusicVolumeText: () => {
          return this.musicValueText ? this.musicValueText.text : null;
        },

        // Get SFX volume display text
        getSfxVolumeText: () => {
          return this.sfxValueText ? this.sfxValueText.text : null;
        },

        // Set music volume programmatically
        setMusicVolume: (value: number) => {
          const clampedValue = Phaser.Math.Clamp(value, 0, 1);
          this.settings.music_volume = clampedValue;
          this.saveAndApplySettings();

          // Update UI if sliders exist
          if (this.musicSlider && this.musicValueText) {
            const { track, fill, handle } = this.musicSlider;
            const sliderX = track.x;
            const sliderWidth = track.width;
            const handleRadius = 12;

            // Calculate handle position accounting for radius
            const clampedX = handleRadius + (sliderWidth - 2 * handleRadius) * clampedValue;
            const fillWidth = clampedX;

            fill.width = fillWidth;
            fill.x = sliderX - sliderWidth / 2 + fillWidth / 2;
            handle.x = sliderX - sliderWidth / 2 + clampedX;
            this.musicValueText.setText(`${Math.round(clampedValue * 100)}%`);
          }
        },

        // Set SFX volume programmatically
        setSfxVolume: (value: number) => {
          const clampedValue = Phaser.Math.Clamp(value, 0, 1);
          this.settings.sfx_volume = clampedValue;
          this.saveAndApplySettings();

          // Update UI if sliders exist
          if (this.sfxSlider && this.sfxValueText) {
            const { track, fill, handle } = this.sfxSlider;
            const sliderX = track.x;
            const sliderWidth = track.width;
            const handleRadius = 12;

            // Calculate handle position accounting for radius
            const clampedX = handleRadius + (sliderWidth - 2 * handleRadius) * clampedValue;
            const fillWidth = clampedX;

            fill.width = fillWidth;
            fill.x = sliderX - sliderWidth / 2 + fillWidth / 2;
            handle.x = sliderX - sliderWidth / 2 + clampedX;
            this.sfxValueText.setText(`${Math.round(clampedValue * 100)}%`);
          }
        },

        // Get the title text
        getTitleText: () => {
          const title = this.children.getAll().find(child =>
            child instanceof Phaser.GameObjects.Text &&
            (child as Phaser.GameObjects.Text).text === 'Settings'
          ) as Phaser.GameObjects.Text;
          return title ? title.text : null;
        },

        // Get the back button text
        getBackButtonText: () => {
          const backButton = this.children.getAll().find(child =>
            child instanceof Phaser.GameObjects.Text &&
            (child as Phaser.GameObjects.Text).text === 'Back'
          ) as Phaser.GameObjects.Text;
          return backButton ? backButton.text : null;
        },

        // Get back button color
        getBackButtonColor: () => {
          const backButton = this.children.getAll().find(child =>
            child instanceof Phaser.GameObjects.Text &&
            (child as Phaser.GameObjects.Text).text === 'Back'
          ) as Phaser.GameObjects.Text;
          return backButton ? backButton.style.color : null;
        },

        // Click back button to close modal
        clickBackButton: () => {
          const backButton = this.children.getAll().find(child =>
            child instanceof Phaser.GameObjects.Text &&
            (child as Phaser.GameObjects.Text).text === 'Back'
          ) as Phaser.GameObjects.Text;
          if (backButton && backButton.input) {
            backButton.emit('pointerdown');
          }
        },

        // Check if settings modal is open
        isSettingsModalOpen: () => {
          return this.scene.key === 'Settings';
        },

        // Control scheme commands
        getControlScheme: () => {
          return this.settings.control_scheme;
        },

        setControlScheme: (scheme: 'wasd' | 'arrows') => {
          this.setControlScheme(scheme);
        },

        getWASDButtonColor: () => {
          return this.controlSchemeToggle?.wasdButton?.style.color || null;
        },

        getArrowsButtonColor: () => {
          return this.controlSchemeToggle?.arrowsButton?.style.color || null;
        },

        clickWASDButton: () => {
          if (this.controlSchemeToggle?.wasdButton?.input) {
            this.controlSchemeToggle.wasdButton.emit('pointerdown');
          }
        },

        clickArrowsButton: () => {
          if (this.controlSchemeToggle?.arrowsButton?.input) {
            this.controlSchemeToggle.arrowsButton.emit('pointerdown');
          }
        },

        // Debug command to get all text elements in scene
        getAllTextElements: () => {
          const textElements = this.children.getAll().filter(child =>
            child instanceof Phaser.GameObjects.Text
          ) as Phaser.GameObjects.Text[];
          return textElements.map(text => ({
            text: text.text,
            x: text.x,
            y: text.y,
            visible: text.visible
          }));
        },

        // Get music slider handle position (scene coordinates)
        getMusicSliderHandlePosition: () => {
          if (!this.musicSlider) return null;
          const { handle, track } = this.musicSlider;
          return {
            x: handle.x,
            y: handle.y,
            trackX: track.x,
            trackY: track.y,
            trackWidth: track.width
          };
        },

        // Get SFX slider handle position (scene coordinates)
        getSfxSliderHandlePosition: () => {
          if (!this.sfxSlider) return null;
          const { handle, track } = this.sfxSlider;
          return {
            x: handle.x,
            y: handle.y,
            trackX: track.x,
            trackY: track.y,
            trackWidth: track.width
          };
        },

        // Convert value (0-1) to pixel position on slider track
        valueToPixelPosition: (type: 'music' | 'sfx', value: number) => {
          const slider = type === 'music' ? this.musicSlider : this.sfxSlider;
          if (!slider) return null;
          const { track } = slider;
          const handleRadius = 12;
          const sliderX = track.x;
          const sliderWidth = track.width;
          const clampedX = handleRadius + (sliderWidth - 2 * handleRadius) * Phaser.Math.Clamp(value, 0, 1);
          return sliderX - sliderWidth / 2 + clampedX;
        },

        // Simulate dragging a slider by value (triggers actual drag interaction flow)
        simulateDragSlider: (type: 'music' | 'sfx', startValue: number, endValue: number, steps: number = 10) => {
          const slider = type === 'music' ? this.musicSlider : this.sfxSlider;
          const valueText = type === 'music' ? this.musicValueText : this.sfxValueText;
          const onChange = type === 'music' 
            ? (value: number) => {
                this.settings.music_volume = value;
                this.saveAndApplySettings();
              }
            : (value: number) => {
                this.settings.sfx_volume = value;
                this.saveAndApplySettings();
              };

          if (!slider || !valueText) {
            return { success: false, error: 'Slider not found' };
          }

          const { track, fill, handle } = slider;
          const sliderX = track.x;
          const sliderWidth = track.width;
          const sliderY = track.y;
          const handleRadius = 12;

          // Calculate start and end pixel positions
          const clampedStartValue = Phaser.Math.Clamp(startValue, 0, 1);
          const clampedEndValue = Phaser.Math.Clamp(endValue, 0, 1);
          const startPixelX = sliderX - sliderWidth / 2 + handleRadius + (sliderWidth - 2 * handleRadius) * clampedStartValue;
          const endPixelX = sliderX - sliderWidth / 2 + handleRadius + (sliderWidth - 2 * handleRadius) * clampedEndValue;

          // Simulate pointerdown on handle
          handle.emit('pointerdown', { x: startPixelX, y: sliderY, isDown: true });

          // Simulate multiple pointermove events for smooth drag
          const stepSize = (endPixelX - startPixelX) / steps;
          for (let i = 0; i <= steps; i++) {
            const currentX = startPixelX + (stepSize * i);
            
            // Call updateSliderValue directly to simulate pointermove
            this.updateSliderValue(currentX, sliderX, sliderWidth, fill, handle, valueText, onChange);
          }

          // Simulate pointerup
          this.input.manager.events.emit('pointerup', { x: endPixelX, y: sliderY, isDown: false });

          return { 
            success: true, 
            startValue, 
            endValue, 
            finalValue: type === 'music' ? this.settings.music_volume : this.settings.sfx_volume 
          };
        },

        // Simulate dragging from one pixel position to another
        simulateDragFromTo: (type: 'music' | 'sfx', startX: number, endX: number, steps: number = 10) => {
          const slider = type === 'music' ? this.musicSlider : this.sfxSlider;
          const valueText = type === 'music' ? this.musicValueText : this.sfxValueText;
          const onChange = type === 'music' 
            ? (value: number) => {
                this.settings.music_volume = value;
                this.saveAndApplySettings();
              }
            : (value: number) => {
                this.settings.sfx_volume = value;
                this.saveAndApplySettings();
              };

          if (!slider || !valueText) {
            return { success: false, error: 'Slider not found' };
          }

          const { track, fill, handle } = slider;
          const sliderX = track.x;
          const sliderWidth = track.width;
          const sliderY = track.y;

          // Simulate pointerdown on handle at start position
          handle.emit('pointerdown', { x: startX, y: sliderY, isDown: true });

          // Simulate multiple pointermove events
          const stepSize = (endX - startX) / steps;
          for (let i = 0; i <= steps; i++) {
            const currentX = startX + (stepSize * i);
            
            // Call updateSliderValue directly
            this.updateSliderValue(currentX, sliderX, sliderWidth, fill, handle, valueText, onChange);
          }

          // Simulate pointerup
          this.input.manager.events.emit('pointerup', { x: endX, y: sliderY, isDown: false });

          return { 
            success: true, 
            startX, 
            endX, 
            finalValue: type === 'music' ? this.settings.music_volume : this.settings.sfx_volume 
          };
        }
      }
    };
  }
}