# Comprehensive Recommendations Report
## Agent Skills, Skill Updates, and Prompt Improvements

**Analysis Date:** 2026-01-26  
**Source:** Analysis of 28 task execution logs and progress.txt patterns  
**Scope:** Project-agnostic recommendations for agent system improvements

---

## Executive Summary

This report synthesizes patterns, workflows, and learnings from 28 task executions across backend, frontend-logic, and frontend-ui roles. The analysis identifies recurring inefficiencies, successful patterns, and opportunities for improvement in three key areas:

1. **New Agent Skills** (8 recommendations)
2. **Updates to Existing Skills** (6 recommendations)
3. **Agent Prompt Updates** (12 recommendations)

**Priority Distribution:**
- High Priority: 8 recommendations
- Medium Priority: 12 recommendations
- Low Priority: 6 recommendations

---

## 1. New Agent Skills

### 1.1 Async Operation Handler Skill
**Priority:** High  
**Category:** Workflow Optimization

**Description:**
A reusable skill for handling asynchronous operations from MCP servers (PixelLab, ElevenLabs, etc.) with intelligent polling, timeout management, and parallel work opportunities.

**Rationale:**
- Observed in US-033, US-034: Agents made 10+ consecutive status checks with 1-2 second intervals
- Pattern: Character generation took 33 seconds with excessive polling (10 API calls)
- Opportunity: Exponential backoff could reduce polling overhead by 50-70%

**Implementation Guidance:**
```typescript
// Skill: async-operation-handler
// Provides:
- Exponential backoff polling (5s → 10s → 20s → 40s intervals)
- ETA-aware waiting (respects API-provided ETAs)
- Maximum timeout handling
- Progress tracking and logging
- Parallel work opportunities during waiting
- Pre-download validation (only download when status === "completed")
```

**Expected Impact:**
- Reduce async operation overhead by 50-70%
- Save 15-30 seconds per async operation
- Prevent premature download attempts
- Enable parallel work during waiting periods

**Usage Pattern:**
```javascript
load_skill("async-operation-handler");
const result = await pollAsyncOperation(
  checkStatus,
  { maxWait: 300000, backoff: 'exponential', respectETA: true }
);
```

---

### 1.2 Pre-Implementation Verification Skill
**Priority:** High  
**Category:** Workflow Efficiency

**Description:**
A skill that guides agents to verify existing implementations before coding, preventing duplicate work and enabling verification-focused workflows.

**Rationale:**
- Observed in US-030, US-036: Agents discovered features already implemented after starting work
- Pattern: Code exploration → Implementation → Discovery of existing code
- Opportunity: Early verification could save 20-40% of implementation time

**Implementation Guidance:**
```markdown
# Skill: pre-implementation-check
## Workflow:
1. Search codebase for relevant keywords/patterns
2. Check test seams for existing functionality
3. Run application to verify current state
4. If feature exists: Switch to verification mode
5. If feature missing: Proceed with implementation

## Patterns:
- Use codebase_search() before reading files
- Check test seam commands for feature indicators
- Verify via browser automation before coding
- Document findings in progress.txt
```

**Expected Impact:**
- Avoid redundant implementation work
- Reduce task duration by 20-40% for verification tasks
- Improve code reuse awareness
- Enable faster task completion

---

### 1.3 Testing Fallback Strategies Skill
**Priority:** High  
**Category:** Reliability

**Description:**
A skill providing multiple testing approaches when primary methods fail, ensuring verification always completes even when tools are unavailable.

**Rationale:**
- Observed in US-032: Agent-browser failure caused complete testing abandonment
- Pattern: Single tool failure → Testing abandoned → Task marked complete without verification
- Opportunity: Multiple fallback strategies ensure quality assurance

**Implementation Guidance:**
```markdown
# Skill: testing-fallback-strategies
## Primary Method: Browser Automation
- Use agent-browser for web applications
- Use test seams for programmatic verification

## Fallback Methods:
1. Manual browser + verification checklist
2. Unit test creation for critical paths
3. Console log verification
4. Build output inspection
5. TypeScript compilation verification

## Decision Tree:
- Browser automation fails → Try manual browser with checklist
- Browser unavailable → Create unit tests
- Tests fail → Verify console logs and compilation
- Always document verification method used
```

**Expected Impact:**
- Ensure 100% verification coverage
- Prevent premature task completion
- Provide resilience against tool failures
- Maintain quality standards

---

### 1.4 Browser Test Seam Optimization Skill
**Priority:** High  
**Category:** Performance

**Description:**
A skill for optimizing browser testing workflows with test seams, reducing command overhead and improving testing efficiency.

**Rationale:**
- Observed in US-011, US-014, US-021: 20-80 browser commands per task
- Pattern: Sequential individual commands for each verification step
- Opportunity: Composite test functions could reduce testing time by 40-50%

**Implementation Guidance:**
```markdown
# Skill: browser-test-seam-optimization
## Patterns:
1. Create composite test functions:
   - testPlayAgainFlow() instead of 10+ individual commands
   - testLevelCompleteFlow() for complete scenarios
   - testSceneTransition(from, to) for navigation

2. Batch independent checks:
   - Use Promise.all() for parallel evaluations
   - Group related verifications in single calls

3. Optimize wait strategies:
   - Use simple property checks instead of Promise polling
   - Implement timeout-based checks with max wait
   - Avoid complex Promise chains in browser eval

4. Test seam readiness:
   - Check window.__TEST__?.sceneKey directly
   - Avoid Promise-based polling for readiness
   - Use Object.keys(window.__TEST__.commands) for verification
```

**Expected Impact:**
- Reduce browser testing time by 40-50%
- Save 20-40 seconds per testing phase
- Improve test reliability
- Enable more comprehensive test coverage

---

### 1.5 TypeScript Type Safety Skill
**Priority:** Medium  
**Category:** Code Quality

**Description:**
A skill providing patterns for avoiding common TypeScript errors, proper type definitions, and early type checking workflows.

**Rationale:**
- Observed in US-007, US-012, US-025: Multiple TypeScript compilation cycles required
- Pattern: Code changes → Testing → TypeScript check → Fix errors → Re-test
- Opportunity: Early type checking could prevent 50-60% of compilation errors

**Implementation Guidance:**
```markdown
# Skill: typescript-type-safety
## Common Patterns:
1. Export/Import Validation:
   - Check all imports have corresponding exports
   - Validate before first build attempt
   - Use tsc --noEmit for quick checks

2. Type Definition Patterns:
   - Global type extensions (Window.__TEST__)
   - Union types for flexible objects (Sprite | Rectangle)
   - Discriminated unions for better type safety

3. Property Initialization:
   - Initialize class properties in constructor or as optional
   - Use strictPropertyInitialization: true in tsconfig
   - Document initialization patterns

4. Workflow:
   - Run tsc --noEmit immediately after code changes
   - Fix type errors before extensive testing
   - Use incremental type checking
```

**Expected Impact:**
- Reduce TypeScript fix cycles from 3-5 to 1-2
- Save 30-60 seconds per task
- Catch type errors earlier
- Improve code quality

---

### 1.6 Phaser Scene Transition Patterns Skill
**Priority:** Medium  
**Category:** Domain-Specific

**Description:**
A skill documenting common Phaser scene transition patterns, data passing, and test seam integration for scene management.

**Rationale:**
- Observed in US-009, US-019, US-030: Scene transitions require specific patterns
- Pattern: Scene navigation, data passing, state management, test seam setup
- Opportunity: Standardized patterns reduce implementation time

**Implementation Guidance:**
```markdown
# Skill: phaser-scene-transition-patterns
## Core Patterns:
1. Scene Navigation:
   - Use this.scene.start('SceneName', data?) for transitions
   - Each scene receives data via init(data?) method
   - Scene state clears naturally when transitioning

2. Data Passing:
   - Pass data via scene.start() second parameter
   - Store in shared state object for test seam access
   - Use Phaser's scene data mechanism for reliability

3. Test Seam Integration:
   - Add test seam in scene create() method
   - Expose sceneKey, commands, and state getters
   - Wait for test seam initialization after transitions

4. State Management:
   - Game state clears when transitioning to fresh scenes
   - Each scene initializes state in create() method
   - Test seam enables programmatic state verification
```

**Expected Impact:**
- Reduce scene transition implementation time by 30-40%
- Standardize scene management patterns
- Improve test seam integration
- Enable faster feature development

---

### 1.7 Asset Integration Workflow Skill
**Priority:** Medium  
**Category:** Asset Management

**Description:**
A skill for integrating external assets (PixelLab, ElevenLabs) into projects with proper error handling, fallback mechanisms, and testing patterns.

**Rationale:**
- Observed in US-033, US-034: Asset generation and integration patterns
- Pattern: Generate asset → Download → Integrate → Test → Fallback
- Opportunity: Standardized workflow reduces integration time

**Implementation Guidance:**
```markdown
# Skill: asset-integration-workflow
## Workflow:
1. Asset Generation:
   - Use async-operation-handler for generation
   - Work on integration code while waiting
   - Validate completion before download

2. Asset Organization:
   - Follow project conventions (public/assets/)
   - Use descriptive file names
   - Organize by type (sprites/, audio/, etc.)

3. Integration:
   - Load assets in preload() method
   - Implement try-catch error handling
   - Add texture existence checks
   - Provide fallback to placeholder graphics

4. Testing:
   - Verify asset loading in browser
   - Test fallback mechanisms
   - Check console for warnings
   - Verify visual rendering
```

**Expected Impact:**
- Standardize asset integration patterns
- Reduce integration time by 25-35%
- Improve error handling consistency
- Enable reliable fallback mechanisms

---

### 1.8 Completion Marker Optimization Skill
**Priority:** Medium  
**Category:** System Efficiency

**Description:**
A skill ensuring efficient completion marker generation to prevent timeouts and improve task completion reliability.

**Rationale:**
- Observed in US-025, US-028, US-036: Character-by-character streaming caused timeouts
- Pattern: Completion marker streamed incrementally, taking 15+ seconds
- Opportunity: Atomic completion could prevent timeouts

**Implementation Guidance:**
```markdown
# Skill: completion-marker-optimization
## Best Practices:
1. Output Format:
   - Output <ralph>COMPLETE</ralph> as single atomic string
   - Do NOT stream character-by-character
   - Include in final assistant response, not via shell commands

2. Timing:
   - Output immediately after final verification
   - Do not perform cleanup after completion marker
   - Signal completion before resource cleanup

3. Validation:
   - Ensure all success criteria met
   - Verify functional testing completed
   - Check TypeScript compilation passed
   - Confirm no console errors

4. Common Pitfalls:
   - Avoid echo commands for completion marker
   - Don't stream completion marker incrementally
   - Don't delay completion for cleanup operations
```

**Expected Impact:**
- Eliminate timeout issues on completion
- Reduce completion time by 10-15 seconds
- Improve task completion reliability
- Prevent unnecessary retries

---

## 2. Updates to Existing Skills

### 2.1 Enhance `phaser-game-testing` Skill
**Priority:** High  
**Category:** Skill Enhancement

**Current State:**
Skill exists and is used, but lacks comprehensive patterns for common testing scenarios.

**Recommended Updates:**

1. **Add Composite Test Functions:**
   ```javascript
   // Add to skill:
   - testPlayAgainFlow() - Complete play again scenario
   - testLevelCompleteFlow() - Navigate to level complete
   - testSceneTransition(from, to) - Scene navigation testing
   - testGameStateReset() - Verify state clearing
   ```

2. **Add Test Seam Readiness Patterns:**
   ```javascript
   // Document best practices:
   - Use window.__TEST__?.sceneKey for direct checks
   - Avoid Promise-based polling for readiness
   - Check Object.keys(window.__TEST__.commands) for availability
   - Wait for scene initialization after transitions
   ```

3. **Add Error Scenario Testing:**
   ```javascript
   // From US-032 learnings:
   - forceMazeFailure() pattern for error testing
   - restoreMazeGeneration() for cleanup
   - Test fallback mechanisms
   - Verify error handling paths
   ```

4. **Add Browser Testing Optimization:**
   - Batch related commands
   - Use parallel evaluation where possible
   - Reduce wait times between commands
   - Document timeout strategies

**Expected Impact:**
- Reduce testing time by 30-40%
- Improve test reliability
- Standardize testing patterns
- Enable more comprehensive coverage

---

### 2.2 Enhance `agent-browser` Skill
**Priority:** High  
**Category:** Skill Enhancement

**Current State:**
Skill is used extensively but lacks optimization patterns and fallback strategies.

**Recommended Updates:**

1. **Add Cache Management:**
   ```markdown
   # From US-031 learnings:
   - Always use hard refresh in development
   - Clear cache before testing code changes
   - Use cache-busting URL parameters when needed
   - Document Vite caching behavior
   ```

2. **Add Viewport Testing Patterns:**
   ```markdown
   # From US-031 learnings:
   - Test at minimum 3 viewport sizes
   - Use window.innerWidth/innerHeight for viewport detection
   - Distinguish between canvas dimensions and viewport size
   - Document Phaser-specific viewport patterns
   ```

3. **Add Wait Strategy Optimization:**
   ```markdown
   # From US-036 learnings:
   - Use simple property checks instead of Promise polling
   - Implement timeout-based checks (max 5 seconds)
   - Avoid complex Promise chains in eval
   - Document efficient test seam interaction
   ```

4. **Add Fallback Testing Methods:**
   - Manual browser verification checklists
   - Console log verification patterns
   - Screenshot comparison utilities
   - Error detection workflows

**Expected Impact:**
- Reduce browser testing overhead by 25-35%
- Improve cache management
- Enable better viewport testing
- Provide fallback strategies

---

### 2.3 Enhance `writing-phaser-3-games` Skill
**Priority:** Medium  
**Category:** Skill Enhancement

**Current State:**
Skill provides Phaser guidance but lacks specific patterns observed in executions.

**Recommended Updates:**

1. **Add Camera Management Patterns:**
   ```markdown
   # From US-031 learnings:
   - Camera zoom and centerOn() for full visibility
   - Viewport scaling with aspect ratio maintenance
   - window.innerWidth/innerHeight for viewport calculations
   - Canvas centering with flexbox
   ```

2. **Add Audio Integration Patterns:**
   ```markdown
   # From US-025, US-027 learnings:
   - Loading audio in preload() method
   - Volume control integration with Settings
   - Background music with looping
   - Sound effect triggering patterns
   - Test seam commands for audio testing
   ```

3. **Add Sprite Management Patterns:**
   ```markdown
   # From US-033, US-034 learnings:
   - Individual sprite images vs spritesheets
   - Proper scaling (setScale) and origin (setOrigin)
   - Texture existence checks (this.textures.exists())
   - Fallback to placeholder graphics
   - Union types for Sprite | Rectangle
   ```

4. **Add Error Handling Patterns:**
   ```markdown
   # From US-032 learnings:
   - Retry logic with new seeds
   - Fallback mechanisms for critical operations
   - Try-catch in scene create() methods
   - Console warnings for debugging
   - Test seam commands for error scenarios
   ```

**Expected Impact:**
- Reduce Phaser implementation time by 20-30%
- Standardize common patterns
- Improve error handling consistency
- Enable faster feature development

---

### 2.4 Enhance `git-best-practices` Skill
**Priority:** Low  
**Category:** Skill Enhancement

**Current State:**
Skill is used but could include more workflow patterns.

**Recommended Updates:**

1. **Add Pre-Commit Validation:**
   ```markdown
   # Pattern observed across tasks:
   - Run TypeScript compilation check before commit
   - Verify no console errors
   - Check git status before staging
   - Review changes with git diff
   ```

2. **Add Commit Message Patterns:**
   ```markdown
   # Observed successful pattern:
   - Format: "feat: TASK-ID - Description"
   - Include task ID for traceability
   - Use conventional commit types
   - Keep messages descriptive but concise
   ```

3. **Add Workflow Patterns:**
   - Check git status before operations
   - Stage only relevant files
   - Commit after verification passes
   - Update progress.txt before commit

**Expected Impact:**
- Improve git workflow consistency
- Better commit history quality
- Reduced git-related errors

---

### 2.5 Enhance `error-scenario-testing` Skill
**Priority:** Medium  
**Category:** Skill Enhancement

**Current State:**
Skill exists but could be expanded with observed patterns.

**Recommended Updates:**

1. **Add Test Seam Error Injection:**
   ```markdown
   # From US-032 learnings:
   - forceMazeFailure() pattern
   - restoreMazeGeneration() cleanup
   - Error scenario test commands
   - Fallback mechanism verification
   ```

2. **Add Error Recovery Patterns:**
   ```markdown
   # Observed patterns:
   - Retry logic with configurable attempts
   - Fallback mechanisms for critical operations
   - Console warning patterns
   - Graceful degradation strategies
   ```

3. **Add Verification Checklists:**
   - Verify error handling works
   - Test fallback mechanisms
   - Check console warnings
   - Validate recovery behavior

**Expected Impact:**
- Improve error handling testing
- Standardize error scenario patterns
- Enable comprehensive error testing

---

### 2.6 Create/Enhance `typescript-incremental-check` Skill
**Priority:** Medium  
**Category:** Skill Enhancement

**Current State:**
Skill exists but could be enhanced with workflow patterns.

**Recommended Updates:**

1. **Add Early Type Checking Workflow:**
   ```markdown
   # Pattern: Run type-check immediately after code changes
   - Make code changes
   - Run tsc --noEmit immediately
   - Fix errors before extensive testing
   - Re-check after fixes
   ```

2. **Add Export/Import Validation:**
   ```markdown
   # From US-032 learnings:
   - Validate exports before imports
   - Check import/export consistency
   - Use tsc --noEmit for quick validation
   - Fix before full build
   ```

3. **Add Common Error Patterns:**
   - Missing exports
   - Type conflicts (Settings class vs type)
   - Property initialization issues
   - Global type extensions

**Expected Impact:**
- Catch type errors 50-60% earlier
- Reduce compilation fix cycles
- Improve code quality

---

## 3. Agent Prompt Updates

### 3.1 Mandatory Skill Discovery Workflow
**Priority:** High  
**Category:** Process Compliance

**Current Issue:**
Some agents skip skill discovery step, missing relevant skills.

**Recommended Addition:**
```markdown
MANDATORY WORKFLOW - DO NOT SKIP:
1. Read task file
2. Read progress.txt for context
3. Call search_skills("") to discover ALL available skills
4. Load required skills based on task type:
   - Phaser tasks: phaser-game-testing (MANDATORY)
   - Web tasks: agent-browser (MANDATORY)
   - TypeScript tasks: typescript-incremental-check
5. Review skill instructions before proceeding
6. Proceed with implementation
```

**Rationale:**
- Observed in US-002, US-004: Agents skipped skill discovery
- Pattern: Direct to implementation without skill loading
- Impact: Missing best practices and testing patterns

---

### 3.2 Pre-Implementation Verification Requirement
**Priority:** High  
**Category:** Workflow Efficiency

**Current Issue:**
Agents implement features that already exist, wasting time.

**Recommended Addition:**
```markdown
BEFORE IMPLEMENTING NEW FUNCTIONALITY:
1. Search codebase for existing implementations:
   - Use codebase_search() with relevant keywords
   - Use grep to find function/class names
   - Check test seam commands for feature indicators

2. Verify current state:
   - Run application if possible
   - Check test seams for existing functionality
   - Review progress.txt for recent implementations

3. Decision:
   - If feature exists: Switch to verification mode
   - Verify functionality meets requirements
   - Document findings in progress.txt
   - Only implement if feature is missing or incomplete
```

**Rationale:**
- Observed in US-030, US-036: Features already implemented
- Pattern: Implementation → Discovery of existing code
- Impact: 20-40% time waste on redundant work

---

### 3.3 Early TypeScript Validation Requirement
**Priority:** High  
**Category:** Code Quality

**Current Issue:**
TypeScript errors discovered late, requiring multiple fix cycles.

**Recommended Addition:**
```markdown
TYPESCRIPT VALIDATION WORKFLOW:
1. After making ANY TypeScript changes:
   - Run `npx tsc --noEmit` or `npm run type-check` IMMEDIATELY
   - Do NOT proceed to testing until compilation succeeds

2. Fix errors systematically:
   - Address one error type at a time
   - Re-run type-check after each fix
   - Verify compilation before moving forward

3. Common issues to check:
   - Missing exports for imported functions
   - Type conflicts (class vs type names)
   - Property initialization in constructors
   - Global type extensions (Window.__TEST__)
```

**Rationale:**
- Observed in US-007, US-012, US-025: 3-5 TypeScript fix cycles
- Pattern: Code → Test → Type check → Fix → Re-test
- Impact: 30-60 seconds wasted per task

---

### 3.4 Functional Verification Mandate
**Priority:** High  
**Category:** Quality Assurance

**Current Issue:**
Tasks marked complete without functional verification.

**Recommended Addition:**
```markdown
CRITICAL: Task is NOT complete until ALL of the following are verified:
1. TypeScript compilation succeeds (no errors)
2. Application runs without crashes
3. Functionality is verified in browser/runtime:
   - For web apps: Use agent-browser for testing
   - For backend: Run unit tests or manual verification
4. No errors in console/logs
5. Success criteria explicitly met and documented

If primary testing tool fails:
- Use fallback testing methods (manual browser, unit tests, console verification)
- Document verification method used
- Never mark complete without functional verification
```

**Rationale:**
- Observed in US-032: Task marked complete with 0/5 criteria met
- Pattern: Code implementation → Testing failure → Abandon testing → Complete
- Impact: Unverified functionality, quality risk

---

### 3.5 Async Operation Best Practices
**Priority:** Medium  
**Category:** Performance

**Current Issue:**
Excessive polling and premature download attempts for async operations.

**Recommended Addition:**
```markdown
ASYNC OPERATION BEST PRACTICES:
When working with async operations (PixelLab, ElevenLabs, etc.):

1. Polling Strategy:
   - Use exponential backoff: 5s → 10s → 20s → 40s intervals
   - Respect API-provided ETAs when available
   - Don't poll more frequently than every 5 seconds
   - Stop polling when status === "completed"

2. Download Validation:
   - ALWAYS verify status === "completed" before download
   - Handle HTTP 423 (Locked) errors gracefully
   - Don't attempt download until resource is ready

3. Parallel Work:
   - Use waiting time for parallel work:
     * Code integration
     * Documentation
     * Test preparation
   - Don't wait idly for async operations

4. Timeout Handling:
   - Set maximum timeout (e.g., 5 minutes for character generation)
   - Log progress and ETA for transparency
   - Handle timeout errors gracefully
```

**Rationale:**
- Observed in US-033: 10 status checks with 1-2s intervals
- Pattern: Aggressive polling, premature downloads
- Impact: 15-30 seconds wasted per async operation

---

### 3.6 Browser Testing Optimization Guidance
**Priority:** Medium  
**Category:** Performance

**Current Issue:**
Excessive sequential browser commands, inefficient testing.

**Recommended Addition:**
```markdown
BROWSER TESTING OPTIMIZATION:
1. Use Test Seams Efficiently:
   - Create composite test functions for common flows
   - Batch independent checks with Promise.all()
   - Use simple property checks instead of Promise polling

2. Test Seam Readiness:
   - Check window.__TEST__?.sceneKey directly
   - Avoid Promise-based polling for readiness
   - Use Object.keys(window.__TEST__.commands) for verification

3. Command Batching:
   - Group related verifications in single calls
   - Use test seam composite functions when available
   - Reduce wait times between commands

4. Cache Management:
   - Always use hard refresh in development
   - Clear cache before testing code changes
   - Use cache-busting URL parameters when needed
```

**Rationale:**
- Observed in US-011, US-014, US-021: 20-80 browser commands
- Pattern: Sequential individual commands
- Impact: 40-50% of testing time could be saved

---

### 3.7 Completion Marker Protocol
**Priority:** Medium  
**Category:** System Efficiency

**Current Issue:**
Character-by-character streaming causes timeouts.

**Recommended Addition:**
```markdown
COMPLETION MARKER PROTOCOL:
1. Output Format:
   - Output <ralph>COMPLETE</ralph> as a SINGLE ATOMIC STRING
   - Include in your final assistant response text
   - Do NOT use shell echo commands
   - Do NOT stream character-by-character

2. Timing:
   - Output immediately after final verification passes
   - Do NOT perform cleanup operations after completion marker
   - Signal completion before resource cleanup

3. Validation Before Completion:
   - All success criteria met
   - Functional testing completed
   - TypeScript compilation passed
   - No console errors
   - Progress.txt updated
```

**Rationale:**
- Observed in US-025, US-028, US-036: Streaming caused timeouts
- Pattern: Character-by-character output, 15+ seconds
- Impact: Timeout issues, unnecessary retries

---

### 3.8 Tool Selection Decision Framework
**Priority:** Medium  
**Category:** Tool Usage

**Current Issue:**
Agents select inappropriate tools (e.g., text_to_speech for testing).

**Recommended Addition:**
```markdown
TOOL SELECTION DECISION FRAMEWORK:
Before calling any tool, ask:
1. Is this tool appropriate for the current task phase?
   - Testing phase → agent-browser, not text_to_speech
   - Audio task → text_to_speech, not agent-browser

2. Is this tool necessary for the task?
   - Explain reasoning before calling
   - Consider free alternatives first
   - Verify tool availability/capability

3. Has this tool failed recently?
   - After 3 consecutive failures, switch to alternative
   - Never retry the same failing tool indefinitely
   - Use circuit breaker pattern for tool failures
```

**Rationale:**
- Observed in US-031: 37 failed text_to_speech attempts
- Pattern: Wrong tool selection, infinite retries
- Impact: Task failures, time waste

---

### 3.9 Error Recovery Patterns
**Priority:** Medium  
**Category:** Reliability

**Current Issue:**
Agents abandon workflows when tools fail.

**Recommended Addition:**
```markdown
ERROR RECOVERY PATTERNS:
When a tool fails:
1. Assess the failure:
   - Is the tool appropriate for the task?
   - Is this a transient error or permanent failure?
   - How many times has it failed?

2. Recovery Strategy:
   - If inappropriate tool: Switch immediately
   - If transient: Retry max 2 more times (3 total)
   - If permanent: Use alternative approach
   - After 3 failures: Never retry, use fallback

3. Fallback Methods:
   - Browser automation fails → Manual browser + checklist
   - Build fails → Type check first, incremental fixes
   - Test execution fails → Simplify test, verify prerequisites

4. Documentation:
   - Log which tool failed and why
   - Document fallback method used
   - Update progress.txt with learnings
```

**Rationale:**
- Observed in US-032: Testing abandoned after 2 failures
- Pattern: Single failure → Complete abandonment
- Impact: Unverified functionality, quality risk

---

### 3.10 Progress Tracking Requirements
**Priority:** Low  
**Category:** Observability

**Current Issue:**
Progress shows 0% despite successful completion.

**Recommended Addition:**
```markdown
PROGRESS TRACKING:
1. Update progress.txt incrementally:
   - After major milestones
   - When patterns are discovered
   - Before task completion

2. Document Learnings:
   - Use "Learnings for future iterations:" section
   - Include codebase patterns discovered
   - Document successful approaches
   - Note common pitfalls

3. Success Criteria Validation:
   - Explicitly verify each success criterion
   - Document verification method used
   - Update progress before completion marker
```

**Rationale:**
- Observed across multiple tasks: 0% progress despite completion
- Pattern: Progress tracking not synchronized with completion
- Impact: Reduced observability, tracking issues

---

### 3.11 Test Seam Planning Workflow
**Priority:** Medium  
**Category:** Workflow Efficiency

**Current Issue:**
Test seam commands added mid-testing, causing rebuilds.

**Recommended Addition:**
```markdown
TEST SEAM PLANNING WORKFLOW:
Before starting implementation:
1. Review task requirements
2. Identify testing needs
3. Check existing test seam commands in codebase
4. Plan additional test seam commands needed
5. Implement feature + test seam commands together
6. Build once
7. Test comprehensively

This prevents:
- Multiple rebuild cycles
- Mid-testing code changes
- Incomplete test coverage
```

**Rationale:**
- Observed in US-016: 4 rebuilds due to test seam additions
- Pattern: Add test seams reactively during testing
- Impact: 30-40 seconds wasted on rebuilds

---

### 3.12 File Context Management
**Priority:** Low  
**Category:** Performance

**Current Issue:**
Excessive file re-reading during implementation.

**Recommended Addition:**
```markdown
FILE CONTEXT MANAGEMENT:
1. After reading a file:
   - Maintain its contents in your context
   - Only re-read if you suspect external modifications
   - Use targeted reads (line ranges) when checking specific sections

2. File Reading Strategy:
   - Read files once at the start of implementation phase
   - Cache file contents mentally
   - Re-read only when necessary (external changes, verification)

3. Optimization:
   - Batch file reads when possible
   - Read only necessary sections of large files
   - Use codebase search before deep file reading
```

**Rationale:**
- Observed in US-018: 8+ reads of same file
- Pattern: Read before each edit, not maintaining context
- Impact: 2-5 seconds wasted per task

---

## Implementation Priority Summary

### High Priority (Implement First)
1. Async Operation Handler Skill
2. Pre-Implementation Verification Skill
3. Testing Fallback Strategies Skill
4. Browser Test Seam Optimization Skill
5. Enhance phaser-game-testing Skill
6. Enhance agent-browser Skill
7. Mandatory Skill Discovery Workflow
8. Pre-Implementation Verification Requirement
9. Early TypeScript Validation Requirement
10. Functional Verification Mandate

### Medium Priority (Implement Next)
1. TypeScript Type Safety Skill
2. Phaser Scene Transition Patterns Skill
3. Asset Integration Workflow Skill
4. Completion Marker Optimization Skill
5. Enhance writing-phaser-3-games Skill
6. Enhance error-scenario-testing Skill
7. Enhance typescript-incremental-check Skill
8. Async Operation Best Practices
9. Browser Testing Optimization Guidance
10. Completion Marker Protocol
11. Tool Selection Decision Framework
12. Error Recovery Patterns
13. Test Seam Planning Workflow

### Low Priority (Nice to Have)
1. Enhance git-best-practices Skill
2. Progress Tracking Requirements
3. File Context Management

---

## Expected Overall Impact

**Performance Improvements:**
- Reduce task execution time by 20-30% on average
- Eliminate timeout issues on completion
- Reduce testing overhead by 40-50%
- Prevent redundant implementation work

**Quality Improvements:**
- Ensure 100% functional verification coverage
- Catch type errors 50-60% earlier
- Standardize testing patterns
- Improve error handling consistency

**Reliability Improvements:**
- Provide fallback strategies for tool failures
- Prevent premature task completion
- Improve tool selection accuracy
- Enhance error recovery capabilities

---

## Conclusion

These recommendations are based on systematic analysis of 28 task executions, identifying recurring patterns, successful approaches, and optimization opportunities. Implementation should prioritize high-impact items first, with medium and low priority items following based on resource availability.

All recommendations are project-agnostic and can be applied to any agent-based development workflow. They focus on reusable patterns, standardized workflows, and systematic improvements rather than project-specific solutions.

---

**Report Generated:** 2026-01-26  
**Analysis Method:** Systematic review of execution logs and pattern extraction  
**Confidence Level:** High (comprehensive data from 28 tasks)
