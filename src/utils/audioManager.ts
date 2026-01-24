import Phaser from 'phaser';
import { Settings } from '../types/Settings';
import { loadSettings } from './settingsStorage';

class AudioManager {
  private scene: Phaser.Scene | null = null;
  private currentSettings: Settings;
  private music: Phaser.Sound.BaseSound | null = null;
  private sfx: Map<string, Phaser.Sound.BaseSound> = new Map();

  constructor() {
    this.currentSettings = loadSettings();
  }

  /**
   * Initialize the audio manager with a Phaser scene
   */
  init(scene: Phaser.Scene) {
    this.scene = scene;

    // Handle audio unlock for browsers that require user interaction
    this.scene.input.once('pointerdown', () => {
      if (this.scene?.sound.locked) {
        this.scene.sound.unlock();
      }
    });
  }

  /**
   * Update volume settings
   */
  updateSettings(settings: Settings) {
    this.currentSettings = settings;
    this.applyVolumeSettings();
  }

  /**
   * Apply current volume settings to all audio
   */
  private applyVolumeSettings() {
    // Apply music volume
    if (this.music) {
      (this.music as any).setVolume(this.currentSettings.music_volume);
    }

    // Apply SFX volume to all sound effects
    this.sfx.forEach(sound => {
      (sound as any).setVolume(this.currentSettings.sfx_volume);
    });
  }

  /**
   * Play background music
   */
  playMusic(key: string, config?: Phaser.Types.Sound.SoundConfig) {
    if (!this.scene) {
      console.warn('AudioManager not initialized with scene');
      return;
    }

    // Stop current music if playing
    this.stopMusic();

    // Play new music
    this.music = this.scene.sound.add(key, {
      volume: this.currentSettings.music_volume,
      loop: true,
      ...config
    });

    this.music.play();
  }

  /**
   * Stop background music
   */
  stopMusic() {
    if (this.music && this.music.isPlaying) {
      this.music.stop();
    }
    this.music = null;
  }

  /**
   * Pause background music
   */
  pauseMusic() {
    if (this.music && this.music.isPlaying) {
      this.music.pause();
    }
  }

  /**
   * Resume background music
   */
  resumeMusic() {
    if (this.music && this.music.isPaused) {
      this.music.resume();
    }
  }

  /**
   * Play a sound effect
   */
  playSFX(key: string, config?: Phaser.Types.Sound.SoundConfig) {
    if (!this.scene) {
      console.warn('AudioManager not initialized with scene');
      return;
    }

    const sound = this.scene.sound.add(key, {
      volume: this.currentSettings.sfx_volume,
      ...config
    });

    sound.play();

    // Store reference for volume updates
    this.sfx.set(key + Date.now(), sound);

    // Clean up finished sounds after a delay
    this.scene.time.delayedCall(1000, () => {
      if (sound && !sound.isPlaying) {
        this.sfx.delete(key + Date.now());
      }
    });
  }

  /**
   * Set music volume (0-1)
   */
  setMusicVolume(volume: number) {
    this.currentSettings.music_volume = Phaser.Math.Clamp(volume, 0, 1);
    this.applyVolumeSettings();
  }

  /**
   * Set SFX volume (0-1)
   */
  setSFXVolume(volume: number) {
    this.currentSettings.sfx_volume = Phaser.Math.Clamp(volume, 0, 1);
    this.applyVolumeSettings();
  }

  /**
   * Get current music volume (0-1)
   */
  getMusicVolume(): number {
    return this.currentSettings.music_volume;
  }

  /**
   * Get current SFX volume (0-1)
   */
  getSFXVolume(): number {
    return this.currentSettings.sfx_volume;
  }

  /**
   * Check if audio is unlocked (user has interacted)
   */
  isAudioUnlocked(): boolean {
    return !this.scene?.sound.locked;
  }

  /**
   * Cleanup when scene is destroyed
   */
  destroy() {
    this.stopMusic();
    this.sfx.clear();
    this.scene = null;
  }
}

// Export singleton instance
export const audioManager = new AudioManager();