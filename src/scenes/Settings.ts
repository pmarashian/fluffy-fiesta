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
    // Load toggle switch graphics
    this.load.image('toggle-switch-off', 'assets/sprites/toggle-switch-off.png');
    this.load.image('toggle-switch-on', 'assets/sprites/toggle-switch-on.png');

    // Load slider graphics
    this.load.image('slider-track', 'assets/sprites/slider-track.png');
    this.load.image('slider-handle', 'assets/sprites/slider-handle.png');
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
    const modalHeight = 380; // Adjusted height for better proportions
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

    // Create control scheme toggle - positioned below volume controls with consistent spacing
    this.createControlSchemeToggle(modalX, modalY - modalHeight / 2 + 180);

    // Create back button - positioned with consistent spacing from control scheme
    const backButton = this.add.text(modalX, modalY + modalHeight / 2 - 40, 'Back', {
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
    const spacing = 50; // Reduced spacing for better vertical rhythm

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
    const spacing = 120; // Increased spacing for better separation

    // Label text - centered above toggles with consistent spacing
    this.add.text(startX, startY - 20, 'Control Scheme', {
      fontSize: '14px',
      color: '#E6EEF6',
      fontFamily: '"Press Start 2P", "Courier New", monospace'
    }).setOrigin(0.5, 0.5); // Centered above both toggles

    // WASD toggle sprite - positioned left of center
    const wasdToggle = this.add.sprite(
      startX - spacing / 2,
      startY + 30, // Position below centered label with proper spacing
      this.settings.control_scheme === 'wasd' ? 'toggle-switch-on' : 'toggle-switch-off'
    ).setScale(0.8); // Better visibility while maintaining retro aesthetic

    wasdToggle.setInteractive({ useHandCursor: true });

    // Arrow Keys toggle sprite - positioned right of center
    const arrowsToggle = this.add.sprite(
      startX + spacing / 2,
      startY + 30, // Position below centered label with proper spacing
      this.settings.control_scheme === 'arrows' ? 'toggle-switch-on' : 'toggle-switch-off'
    ).setScale(0.8); // Better visibility while maintaining retro aesthetic

    arrowsToggle.setInteractive({ useHandCursor: true });

    // WASD text label - positioned below toggle sprite
    const wasdLabel = this.add.text(startX - spacing / 2, startY + 55, 'WASD', {
      fontSize: '11px',
      color: '#E6EEF6',
      fontFamily: '"Press Start 2P", "Courier New", monospace'
    }).setOrigin(0.5);

    // Arrow Keys text label - positioned below toggle sprite
    const arrowsLabel = this.add.text(startX + spacing / 2, startY + 55, 'Arrow Keys', {
      fontSize: '11px',
      color: '#E6EEF6',
      fontFamily: '"Press Start 2P", "Courier New", monospace'
    }).setOrigin(0.5);

    // Set depths to ensure text is above graphics (depth 200 > depth 100)
    wasdLabel.setDepth(200);
    arrowsLabel.setDepth(200);
    wasdToggle.setDepth(100);
    arrowsToggle.setDepth(100);

    // Store reference
    this.controlSchemeToggle = { wasdToggle, arrowsToggle, wasdLabel, arrowsLabel };

    // Add enhanced hover and active effects to toggles
    [wasdToggle, arrowsToggle].forEach(toggle => {
      toggle.on('pointerover', () => {
        toggle.setScale(0.9); // Slightly larger on hover (from 0.8 base)
        toggle.setTint(0xE6EEF6); // Light tint on hover for better feedback
      });

      toggle.on('pointerout', () => {
        toggle.setScale(0.8); // Back to normal
        toggle.clearTint();
      });

      toggle.on('pointerdown', () => {
        toggle.setTint(0xCBD5E1); // Darker tint when pressed
      });

      toggle.on('pointerup', () => {
        toggle.clearTint();
        toggle.setScale(0.9); // Stay at hover scale after click
      });
    });

    // Add click handlers
    wasdToggle.on('pointerdown', () => {
      this.setControlScheme('wasd');
    });

    arrowsToggle.on('pointerdown', () => {
      this.setControlScheme('arrows');
    });
  }

  private setControlScheme(scheme: 'wasd' | 'arrows') {
    this.settings.control_scheme = scheme;
    this.saveAndApplySettings();

    // Update toggle appearances
    if (this.controlSchemeToggle) {
      const { wasdToggle, arrowsToggle } = this.controlSchemeToggle;

      // Update toggle sprites based on selected scheme
      wasdToggle.setTexture(scheme === 'wasd' ? 'toggle-switch-on' : 'toggle-switch-off');
      arrowsToggle.setTexture(scheme === 'arrows' ? 'toggle-switch-on' : 'toggle-switch-off');

      // Ensure proper scaling and tint after texture change
      wasdToggle.setScale(0.8);
      arrowsToggle.setScale(0.8);
      wasdToggle.clearTint();
      arrowsToggle.clearTint();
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

    // Label text - positioned consistently with proper spacing
    this.add.text(x - width / 2 - 40, y, label, {
      fontSize: '14px',
      color: '#E6EEF6',
      fontFamily: '"Press Start 2P", "Courier New", monospace'
    }).setOrigin(1, 0.5); // Right-aligned to slider track

    // Slider track - use retro pixel art sprite with better scaling
    const track = this.add.sprite(x, y, 'slider-track').setScale(1.0); // Full size for better retro aesthetic
    track.setInteractive({ useHandCursor: true });

    // Slider fill (initial) - account for handle radius (scaled to match sprite)
    const handleRadius = 16; // Increased for better visibility with larger handle
    const clampedX = handleRadius + (width - 2 * handleRadius) * initialValue;
    const fillWidth = clampedX;
    const fill = this.add.rectangle(x - width / 2 + fillWidth / 2, y, fillWidth, sliderHeight, 0x0EA5A4);

    // Slider handle - use retro pixel art sprite with better scaling
    const handleX = x - width / 2 + clampedX;
    const handle = this.add.sprite(handleX, y, 'slider-handle').setScale(0.8); // Better visibility while maintaining retro look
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

    // Add hover effects for better UX
    track.on('pointerover', () => {
      track.setTint(0x94A3B8); // Light blue tint on hover
    });

    track.on('pointerout', () => {
      track.clearTint();
    });

    handle.on('pointerover', () => {
      handle.setTint(0xE6EEF6); // Light tint on hover
      handle.setScale(0.9); // Slightly larger on hover
    });

    handle.on('pointerout', () => {
      handle.clearTint();
      handle.setScale(0.8); // Back to normal size
    });

    // Handle dragging
    let isDragging = false;

    handle.on('pointerdown', () => {
      isDragging = true;
      handle.setTint(0xCBD5E1); // Darker tint when active
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (isDragging && pointer.isDown) {
        this.updateSliderValue(pointer.x, x, width, fill, handle, valueText, onChange);
      }
    });

    this.input.on('pointerup', () => {
      isDragging = false;
      handle.clearTint(); // Clear active tint
    });

    // Click on track to set value
    track.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.updateSliderValue(pointer.x, x, width, fill, handle, valueText, onChange);
    });
  }

  private updateSliderValue(
    pointerX: number,
    sliderX: number,
    sliderWidth: number,
    fill: Phaser.GameObjects.Rectangle,
    handle: Phaser.GameObjects.Sprite,
    valueText: Phaser.GameObjects.Text,
    onChange: (value: number) => void
  ) {
    // Handle has a radius of 16 pixels (scaled to match sprite size) - account for this in positioning
    const handleRadius = 16;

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
            const sliderWidth = 200; // Slider width constant
            const handleRadius = 16; // Updated handle radius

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
            const sliderWidth = 200; // Slider width constant
            const handleRadius = 16; // Updated handle radius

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

        getWASDToggleTexture: () => {
          return this.controlSchemeToggle?.wasdToggle?.texture?.key || null;
        },

        getArrowsToggleTexture: () => {
          return this.controlSchemeToggle?.arrowsToggle?.texture?.key || null;
        },

        clickWASDToggle: () => {
          if (this.controlSchemeToggle?.wasdToggle?.input) {
            this.controlSchemeToggle.wasdToggle.emit('pointerdown');
          }
        },

        clickArrowsToggle: () => {
          if (this.controlSchemeToggle?.arrowsToggle?.input) {
            this.controlSchemeToggle.arrowsToggle.emit('pointerdown');
          }
        },

        getWASDLabelText: () => {
          return this.controlSchemeToggle?.wasdLabel?.text || null;
        },

        getArrowsLabelText: () => {
          return this.controlSchemeToggle?.arrowsLabel?.text || null;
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
            trackWidth: 200 // Slider width constant (track is now a sprite)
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
            trackWidth: 200 // Slider width constant (track is now a sprite)
          };
        },

        // Convert value (0-1) to pixel position on slider track
        valueToPixelPosition: (type: 'music' | 'sfx', value: number) => {
          const slider = type === 'music' ? this.musicSlider : this.sfxSlider;
          if (!slider) return null;
          const { track } = slider;
          const handleRadius = 16; // Updated handle radius
          const sliderX = track.x;
          const sliderWidth = 200; // Slider width constant (track is now a sprite)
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
          const sliderWidth = 200; // Slider width constant
          const sliderY = track.y;
          const handleRadius = 16; // Updated handle radius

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
          const sliderWidth = 200; // Slider width constant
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