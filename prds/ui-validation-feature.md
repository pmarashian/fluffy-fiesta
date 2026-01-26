# UI Validation Feature for PixelMaze Game

## Task Summary

Implement an AI-powered UI validation system that allows a dev agent to automatically validate game UI elements, colors, text, and layout correctness by analyzing screenshots of the game using AI vision APIs.

## Problem Statement

Currently, UI validation for the PixelMaze game requires manual visual inspection. We need an automated way for a dev agent to:
- Verify UI elements are present and correctly rendered
- Validate colors match the design specification (hex codes)
- Check text content matches expected strings
- Ensure layout and positioning are correct
- Validate UI states (e.g., timer color changes, empty states)

## Goal

Create a validation system that:
1. Captures screenshots of game scenes (Main Menu, Game Scene, Game Over, Level Complete, Settings, High Scores)
2. Sends screenshots to an AI vision API for analysis
3. Validates UI elements against the PRD specifications
4. Returns structured pass/fail results for automated testing

## Technical Approach

### Architecture
1. **Screenshot Capture**: Use browser automation (Playwright/Puppeteer) to:
   - Launch the game in a headless browser
   - Navigate to specific scenes/states
   - Capture screenshots at key moments

2. **AI Vision API Integration**: 
   - Primary recommendation: **OpenAI Vision API (GPT-4o or GPT-4.1-mini)**
   - Alternative options: Anthropic Claude Vision, Google Cloud Vision API
   - Send screenshots with validation prompts
   - Use structured outputs for consistent results

3. **Validation Prompts**: Create specific prompts for each scene/state:
   - Main Menu: Verify title "PixelMaze", buttons with correct colors
   - Game Scene: Verify HUD elements, timer format, coin counter
   - Game Over/Level Complete: Verify messages and button presence
   - Settings/High Scores: Verify modal content and layout

### Key Validation Scenarios

#### Main Menu Validation
- Title "PixelMaze" is visible with color #E6EEF6
- Buttons present: "Start Game" (#0EA5A4), "High Scores" (#64748B), "Settings" (#64748B), "Quit" (#EF4444)
- Layout: Centered, stacked vertically with proper spacing

#### Game Scene HUD Validation
- Timer displays in MM:SS format (e.g., "01:00")
- Timer text color is white (#ffffff) normally, red (#EF4444) when < 10 seconds
- Coin counter displays "Coins: X" with gold color (#FBBF24)
- HUD background is #1E293B with 80% opacity
- "Main Menu (M)" and "Restart (R)" buttons visible

#### Game Over Screen Validation
- Title "Game Over" visible
- Message "Time's up!" displayed
- Buttons: "Restart" and "Main Menu" present
- Title color: #EF4444 (danger color)

#### Level Complete Screen Validation
- Title "Level Complete" visible
- Message "You escaped!" displayed
- Final score displayed
- "New High Score!" text visible if applicable (color #FBBF24)
- Buttons: "Play Again" and "Main Menu" present
- Title color: #16A34A (success color)

#### Settings Modal Validation
- Modal overlay with semi-transparent background (#1E293B at 90% opacity)
- Title "Settings" visible (#E6EEF6)
- Music Volume slider (0-100%)
- SFX Volume slider (0-100%)
- Control scheme toggle ("WASD" / "Arrow Keys")
- "Back" button (#94A3B8)

#### High Scores Modal Validation
- Modal overlay present
- Title "High Scores" visible (#E6EEF6)
- Top 10 scores displayed, sorted descending
- Empty state: "No scores yet. Play a game to set your first high score!" (#64748B)
- "Back" button present

## Implementation Requirements

### Dependencies
- Browser automation: `playwright` or `puppeteer`
- AI API client: `openai` (for OpenAI Vision) or equivalent
- Image handling: Built-in Node.js `fs` for screenshot storage
- TypeScript support for type safety

### API Configuration
- OpenAI API key (environment variable: `OPENAI_API_KEY`)
- Model: `gpt-4o` or `gpt-4.1-mini` (cost-effective option)
- Use `detail: "high"` for accurate color/text validation

### Function Structure
```typescript
interface ValidationResult {
  scene: string;
  passed: boolean;
  checks: Array<{
    description: string;
    passed: boolean;
    details?: string;
  }>;
  screenshotPath?: string;
}

async function validateUIScene(
  scene: 'mainMenu' | 'gameScene' | 'gameOver' | 'levelComplete' | 'settings' | 'highScores',
  gameUrl: string,
  additionalState?: any
): Promise<ValidationResult>
```

### Validation Prompt Template
For each scene, create prompts like:
```
"Analyze this screenshot of the [SCENE_NAME] screen. Verify:
1. The title '[EXPECTED_TITLE]' is visible with color #[HEX_COLOR]
2. The following buttons are present with their specified colors:
   - '[BUTTON_TEXT]' should be color #[HEX_COLOR]
3. The layout matches: [LAYOUT_DESCRIPTION]
4. [ADDITIONAL_SCENE_SPECIFIC_CHECKS]

Return a JSON object with:
- overallPass: boolean
- checks: array of {description: string, passed: boolean, details: string}"
```

## Expected Output

The validation system should return structured results that can be:
- Used in automated test suites
- Integrated into CI/CD pipelines
- Logged for debugging
- Used by dev agents to verify UI correctness

## Success Criteria

1. ✅ Can capture screenshots of all game scenes
2. ✅ Can validate UI elements, colors, and text against PRD specs
3. ✅ Returns structured pass/fail results
4. ✅ Handles edge cases (empty states, timer color changes)
5. ✅ Can be integrated into automated testing workflows
6. ✅ Provides clear failure messages for debugging

## Reference Materials

- PRD: `prds/prd-pixel-maze.md` (sections 5, 6, 8 for UI specs)
- Game scenes: `src/scenes/` directory
- UI color palette: Defined in PRD section 6
- Current manual verification screenshots exist in project root (e.g., `mainmenu-verification.png`, `timer-verification.png`)

## Notes

- The game uses Phaser 3.80.1 for rendering
- Viewport: minimum 800x600px, optimal 1024x768px
- Font: "Press Start 2P" or "Courier New" fallback
- All UI is rendered via Phaser (no separate HTML/CSS for game UI)
- Screenshots should be captured at optimal viewport size (1024x768px)
