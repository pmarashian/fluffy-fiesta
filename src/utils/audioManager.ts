import { Settings } from '../types/Settings';

/**
 * AudioManager handles music and sound effect playback with volume controls
 */
class AudioManager {
  private musicVolume: number = 0.7;
  private sfxVolume: number = 0.8;
  private currentMusic?: Phaser.Sound.BaseSound;
  private scene?: Phaser.Scene;

  /**
   * Initialize the audio manager with a Phaser scene
   * @param scene The Phaser scene to use for audio playback
   */
  initialize(scene: Phaser.Scene): void {
    this.scene = scene;
  }

  /**
   * Update volume settings
   * @param settings The settings object with volume values
   */
  updateVolumes(settings: Settings): void {
    this.musicVolume = settings.music_volume;
    this.sfxVolume = settings.sfx_volume;

    // Apply volume changes to currently playing music
    if (this.currentMusic && this.currentMusic instanceof Phaser.Sound.WebAudioSound || this.currentMusic instanceof Phaser.Sound.HTML5AudioSound) {
      (this.currentMusic as any).setVolume(this.musicVolume);
    }
  }

  /**
   * Play background music
   * @param key The audio asset key
   * @param loop Whether to loop the music (default: true)
   */
  playMusic(key: string, loop: boolean = true): void {
    if (!this.scene) {
      console.warn('AudioManager not initialized with scene');
      return;
    }

    // Stop current music if playing
    if (this.currentMusic) {
      this.currentMusic.stop();
    }

    // Play new music
    this.currentMusic = this.scene.sound.play(key, {
      loop: loop,
      volume: this.musicVolume
    }) as any as Phaser.Sound.BaseSound;
  }

  /**
   * Stop currently playing music
   */
  stopMusic(): void {
    if (this.currentMusic) {
      this.currentMusic.stop();
      this.currentMusic = undefined;
    }
  }

  /**
   * Play a sound effect
   * @param key The audio asset key
   * @param allowOverlap Whether to allow overlapping sounds of the same type (default: true)
   */
  playSFX(key: string, allowOverlap: boolean = true): void {
    if (!this.scene) {
      console.warn('AudioManager not initialized with scene');
      return;
    }

    // Check if sound is already playing and overlap not allowed
    if (!allowOverlap) {
      const existingSound = this.scene.sound.get(key);
      if (existingSound && existingSound.isPlaying) {
        return;
      }
    }

    console.log(`AudioManager: Playing SFX '${key}' at volume ${this.sfxVolume}`);

    // Play sound effect
    this.scene.sound.play(key, {
      volume: this.sfxVolume
    });
  }

  /**
   * Stop all sounds
   */
  stopAll(): void {
    if (!this.scene) return;

    this.scene.sound.stopAll();
    this.currentMusic = undefined;
  }

  /**
   * Check if audio is locked (browser restriction)
   */
  isLocked(): boolean {
    return this.scene ? this.scene.sound.locked : true;
  }

  /**
   * Unlock audio (call after user interaction)
   */
  unlock(): void {
    if (this.scene) {
      this.scene.sound.unlock();
    }
  }

  /**
   * Get current volume settings
   */
  getVolumes(): { music: number; sfx: number } {
    return {
      music: this.musicVolume,
      sfx: this.sfxVolume
    };
  }
}

// Export singleton instance
export const audioManager = new AudioManager();