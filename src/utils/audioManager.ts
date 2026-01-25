import { loadSettings, saveSettings } from './settingsStorage';

/**
 * Global audio manager for controlling music and SFX volumes across scenes
 */
class AudioManager {
  private musicVolume: number = 0.7;
  private sfxVolume: number = 0.8;
  private gameScene: any = null; // Reference to GameScene for volume updates

  constructor() {
    this.loadSettings();
  }

  /**
   * Load volume settings from localStorage
   */
  private loadSettings() {
    const settings = loadSettings();
    this.musicVolume = settings.music_volume;
    this.sfxVolume = settings.sfx_volume;
  }

  /**
   * Save volume settings to localStorage
   */
  private saveSettings() {
    const settings = loadSettings();
    settings.music_volume = this.musicVolume;
    settings.sfx_volume = this.sfxVolume;
    saveSettings(settings);
  }

  /**
   * Register the game scene to receive volume updates
   */
  registerGameScene(scene: any) {
    this.gameScene = scene;
    // Apply current volumes to the scene
    this.applyVolumesToScene();
  }

  /**
   * Unregister the game scene
   */
  unregisterGameScene() {
    this.gameScene = null;
  }

  /**
   * Apply current volumes to the registered game scene
   */
  private applyVolumesToScene() {
    if (this.gameScene) {
      if (this.gameScene.updateMusicVolume) {
        this.gameScene.updateMusicVolume(this.musicVolume);
      }
      if (this.gameScene.updateSfxVolume) {
        this.gameScene.updateSfxVolume(this.sfxVolume);
      }
    }
  }

  /**
   * Set music volume (0.0 to 1.0)
   */
  setMusicVolume(volume: number) {
    this.musicVolume = Math.max(0, Math.min(1, volume));
    this.saveSettings();
    this.applyVolumesToScene();
  }

  /**
   * Set SFX volume (0.0 to 1.0)
   */
  setSfxVolume(volume: number) {
    this.sfxVolume = Math.max(0, Math.min(1, volume));
    this.saveSettings();
    this.applyVolumesToScene();
  }

  /**
   * Get current music volume
   */
  getMusicVolume(): number {
    return this.musicVolume;
  }

  /**
   * Get current SFX volume
   */
  getSfxVolume(): number {
    return this.sfxVolume;
  }

  /**
   * Get volumes as percentage strings for UI display
   */
  getVolumesAsPercentages(): { music: string; sfx: string } {
    return {
      music: Math.round(this.musicVolume * 100) + '%',
      sfx: Math.round(this.sfxVolume * 100) + '%'
    };
  }
}

// Create singleton instance
export const audioManager = new AudioManager();

// Export for use in other modules
export default audioManager;