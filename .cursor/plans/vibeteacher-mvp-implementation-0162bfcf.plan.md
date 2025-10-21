<!-- 0162bfcf-1e60-4021-b1cf-180c94645af0 b188afec-a7a0-4f17-8840-f54d94ef31ac -->
# VibeTeacher MVP Implementation Plan

## User Stories Implementation Order (by Dependencies)

### Phase 1: Foundation & Sidebar (Week 1)

**Goal**: Working sidebar with activation/deactivation toggle

1. **HU-02: Activation/Deactivation** (No dependencies)

- Create sidebar view provider with toggle button
- Implement state management for active/inactive status
- Persist state in VS Code workspace state
- Add visual indicator (logo color change)
- Files: `src/ui/sidebar/SidebarProvider.ts`, `src/core/config/StateManager.ts`

2. **HU-11: Panel Lateral Persistente** (Depends on HU-02)

- Build sidebar webview with simple violet-themed design
- Add sections: status toggle, quick stats placeholder, settings access
- Implement real-time updates without reload
- Use VS Code theme (dark/light) for base styling
- Files: `src/ui/sidebar/SidebarProvider.ts`, `src/ui/styles/sidebar.css`

3. **HU-12: Indicador Visual de Estado** (Depends on HU-02)

- Add status bar item showing extension state
- Implement state colors: 🟢 Active, 🔴 Inactive, 🟡 Processing, 🔵 Question Active
- Add tooltips explaining each state
- Files: `src/ui/sidebar/StatusBarManager.ts`

### Phase 2: AI Code Detection (Week 2)

**Goal**: Detect when AI tools insert code

4. **HU-03: Detección de Código IA** (Depends on HU-02 - needs active state)

- Implement `FileWatcher` service using `vscode.workspace.onDidChangeTextDocument`
- Detect large insertions (>5 lines in single change event)
- Measure insertion velocity (instantaneous = AI)
- Filter out manual typing (character-by-character changes)
- Exclude non-code files (.md, .json, .env, etc.)
- Files: `src/services/analyzer/AICodeDetector.ts`, enhance existing `file-watcher.ts`

### Phase 3: Code Annotation Challenge (Week 3-4)

**Goal**: First working educational pause type

5. **HU-08: Code Annotation Challenge** (Depends on HU-03)

- Identify key lines in detected AI code (max 5 lines)
- Generate contextual questions using Claude API
- Insert temporary comments with format `// VibeTeacher: [question]`
- Add response section with delimiters for user input
- Files: `src/services/quiz/AnnotationChallenge.ts`, `src/services/llm/ClaudeService.ts`

6. **HU-04: Inserción de Preguntas en Código** (Part of HU-08)

- Implement `TextManipulator` to insert/remove comments
- Use special prefix `// VibeTeacher:` for identification
- Add response delimiters in comments
- Ensure no interference with code functionality
- Files: `src/core/utils/TextManipulator.ts`

7. **HU-05: Resaltado Visual** (Depends on HU-08)

- Create `DecorationManager` for visual highlights
- Apply violet-colored background to relevant code lines
- Remove decorations after correct answer
- Make it configurable (can be disabled)
- Files: `src/ui/decorations/DecorationManager.ts`

8. **HU-06: Validación de Respuestas** (Depends on HU-08)

- Extract user response from comment delimiters
- Send to Claude API for semantic validation
- Handle partial correctness with specific feedback
- Implement 3-second timeout with basic fallback
- Log results for progress tracking
- Files: `src/services/llm/AnswerValidator.ts`

9. **Sidebar Integration for Annotation** (Depends on HU-08, HU-11)

- Add "Validate Answer" button to sidebar
- Show current question context
- Display feedback after validation
- Update status indicator during question flow
- Files: Update `src/ui/sidebar/SidebarProvider.ts`

10. **HU-13: Limpieza Automática** (Depends on HU-06, HU-05)

- Remove VibeTeacher comments after correct answer
- Clear decorations simultaneously
- Restore original code state
- Handle multiple active questions
- Add debug mode to keep comments
- Files: `src/core/utils/CleanupManager.ts`

### Phase 4: Configuration & Progress (Week 5)

**Goal**: User can configure behavior and see basic progress

11. **HU-01: Configuración de la Extensión** (Depends on HU-11)

- Add configuration UI in sidebar
- Implement: frequency (every 5/10 insertions, auto, manual)
- Implement: difficulty (basic, intermediate, advanced)
- Implement: language (Spanish, English)
- Save to VS Code settings automatically
- Files: `src/ui/sidebar/ConfigurationPanel.ts`, update `package.json` contributes

12. **HU-14: Registro de Respuestas** (Depends on HU-06)

- Create local storage for answer history
- Record: timestamp, question type, response, result, context
- Persist between sessions
- Add privacy option to clear history
- Files: `src/data/storage/ProgressStorage.ts`

13. **HU-15: Métricas de Aprendizaje** (Depends on HU-14, HU-11)

- Display stats in sidebar: pauses today, accuracy, streak
- Show recent 5 questions with results
- Add simple progress visualization
- Update in real-time
- Files: Update `src/ui/sidebar/SidebarProvider.ts`, `src/data/models/Statistics.ts`

## Key Technical Components

### Core Architecture

- **StateManager**: Global extension state (active/inactive)
- **AICodeDetector**: Monitors document changes, detects AI insertions
- **AnnotationChallenge**: Orchestrates Code Annotation pause type
- **TextManipulator**: Inserts/removes temporary comments
- **DecorationManager**: Visual highlighting
- **ClaudeService**: LLM integration for questions and validation
- **AnswerValidator**: Validates user responses semantically
- **CleanupManager**: Removes temporary artifacts
- **SidebarProvider**: Main UI with webview
- **ProgressStorage**: Local data persistence

### VS Code APIs Used

- `vscode.workspace.onDidChangeTextDocument` - AI code detection
- `vscode.window.createTextEditorDecorationType` - Visual highlights
- `vscode.window.createWebviewViewProvider` - Sidebar UI
- `vscode.window.createStatusBarItem` - Status indicator
- `vscode.workspace.getConfiguration` - Settings management
- `context.workspaceState` - State persistence

### External Dependencies

- Claude API (via axios) for question generation and answer validation
- User must provide API key in settings

## MVP Limitations

- Single language: Spanish only initially (English in config but not implemented)
- One pause type: Code Annotation Challenge only
- No gamification or achievements
- Basic statistics only
- Local storage only (no cloud sync)

### To-dos

- [ ] HU-02: Implement activation/deactivation toggle in sidebar
- [ ] HU-11: Build persistent sidebar panel with violet theme
- [ ] HU-12: Add visual state indicators (status bar, tooltips)
- [ ] HU-03: Implement AI code detection via document change events
- [ ] HU-08: Build Code Annotation Challenge with Claude integration
- [ ] HU-04: Implement TextManipulator for comment insertion/removal
- [ ] HU-05: Create DecorationManager for visual code highlighting
- [ ] HU-06: Implement answer validation with Claude API
- [ ] Integrate annotation challenge with sidebar (validate button, feedback)
- [ ] HU-13: Implement automatic cleanup of comments and decorations
- [ ] HU-01: Add configuration panel (frequency, difficulty, language)
- [ ] HU-14: Implement local progress storage and answer logging
- [ ] HU-15: Display learning metrics in sidebar