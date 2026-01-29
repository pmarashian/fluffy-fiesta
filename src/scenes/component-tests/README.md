# Component Test Scenes

Standalone Phaser scenes for testing a single UI component in isolation.

- **Naming**: `ComponentNameTestScene` (e.g. `SliderTestScene`, `ToggleTestScene`).
- **Boot**: Open `http://localhost:<port>?scene=<SceneKey>` to load only that scene.
- **Registration**: Each new component test scene must be registered in `src/main.ts` in the `?scene=` switch (add a case for the scene key and set `scenes = [ThatScene]`).

See the **phaser-component-test-scenes** skill for workflow and template.
