# VibeTeacher MVP Roadmap

## 🎯 MVP Objective
Create a functional VS Code extension that detects AI-generated code and provides educational pauses with interactive quizzes.

## 📋 MVP Features (Priority Order)

### Phase 1: Core Detection (Week 1)
**Priority: CRITICAL**

1. **File Change Detection**
   - Monitor file modifications
   - Detect paste events and large code blocks
   - Identify suspicious AI patterns

2. **Basic AI Code Analysis**
   - Simple pattern matching for AI-generated code
   - Function complexity analysis
   - Code similarity checks

### Phase 2: Quiz Generation (Week 2)
**Priority: HIGH**

3. **LLM Integration**
   - Connect to OpenAI/Claude API
   - Generate contextual quizzes
   - Cache responses for performance

4. **Quiz Types**
   - Code explanation questions
   - "What does this function do?"
   - "Identify the bug"
   - "Complete the missing part"

### Phase 3: UI Implementation (Week 3)
**Priority: HIGH**

5. **Modal Popup System**
   - Educational pause overlay
   - Quiz interface
   - Answer validation
   - Progress feedback

6. **Sidebar Integration**
   - Active quiz status
   - User progress tracking
   - Settings panel

### Phase 4: User Experience (Week 4)
**Priority: MEDIUM**

7. **Progress System**
   - User level tracking
   - Streak counters
   - Achievement badges

8. **Smart Difficulty**
   - Adaptive quiz difficulty
   - Performance-based adjustments
   - User preference settings

## 🏗️ Technical Implementation Plan

### Core Components to Build

#### 1. FileWatcher Service
```typescript
// src/services/analyzer/file-watcher.ts
class FileWatcher {
  onDidChange: vscode.Event<vscode.TextDocumentChangeEvent>
  onDidSave: vscode.Event<vscode.TextDocumentChangeEvent>
  analyzeCodeChange(document: vscode.TextDocument): CodeAnalysis
}
```

#### 2. CodeAnalyzer Service
```typescript
// src/services/analyzer/code-analyzer.ts
class CodeAnalyzer {
  detectAIGeneratedCode(code: string): AICodeDetection
  calculateComplexity(code: number): ComplexityMetrics
  generateQuizContext(code: string): QuizContext
}
```

#### 3. QuizGenerator Service
```typescript
// src/services/quiz/quiz-generator.ts
class QuizGenerator {
  generateQuiz(context: QuizContext): Promise<Quiz>
  validateAnswer(quiz: Quiz, answer: string): ValidationResult
  getHint(quiz: Quiz): string
}
```

#### 4. ModalProvider Service
```typescript
// src/ui/modal/modal-provider.ts
class ModalProvider {
  showQuizModal(quiz: Quiz): Promise<QuizResult>
  showEducationalPause(content: string): Promise<void>
  handleUserInteraction(event: UserEvent): void
}
```

#### 5. StorageManager
```typescript
// src/data/storage/storage-manager.ts
class StorageManager {
  saveUserProgress(progress: UserProgress): void
  getUserProgress(): UserProgress
  saveQuizHistory(history: QuizHistory[]): void
}
```

## 📅 Development Timeline

### Week 1: Foundation
- [x] Project setup
- [x] Development environment
- [ ] FileWatcher implementation
- [ ] Basic CodeAnalyzer
- [ ] Unit tests for core services

### Week 2: Intelligence
- [ ] LLM integration (OpenAI)
- [ ] Quiz generation logic
- [ ] Context analysis
- [ ] Response caching
- [ ] Integration tests

### Week 3: Interface
- [ ] Modal popup system
- [ ] Quiz UI components
- [ ] Sidebar implementation
- [ ] Status bar integration
- [ ] E2E tests

### Week 4: Polish
- [ ] Progress tracking
- [ ] Settings configuration
- [ ] Error handling
- [ ] Performance optimization
- [ ] Documentation

## 🎯 Success Metrics

### MVP Success Criteria
1. **Detection Accuracy**: 70%+ AI code identification
2. **Quiz Relevance**: 80%+ contextual accuracy
3. **User Engagement**: 60%+ quiz completion rate
4. **Performance**: <2s response time
5. **Stability**: <5% crash rate

### Technical KPIs
- Test coverage: 80%+
- Bundle size: <500KB
- Startup time: <500ms
- Memory usage: <50MB

## 🚨 Risk Mitigation

### Technical Risks
1. **LLM API Limits** → Implement rate limiting & caching
2. **Code Detection Accuracy** → Multiple detection strategies
3. **Performance Issues** → Async processing & debouncing
4. **VS Code API Changes** → Version pinning & compatibility testing

### User Experience Risks
1. **Intrusive Interruptions** → Smart timing & frequency controls
2. **Difficult Quizzes** → Adaptive difficulty & hints
3. **Poor Detection** → User feedback & false positive handling

## 🔄 Iteration Plan

### Post-MVP Features
1. **Multi-language Support** → Python, Java, C++, etc.
2. **Advanced Detection** → ML-based code analysis
3. **Collaborative Features** → Team challenges & leaderboards
4. **Custom Quiz Types** → User-generated content
5. **Integration Extensions** → Cursor, GitHub Copilot, etc.

### Feedback Loop
1. **User Analytics** → Usage patterns & drop-off points
2. **A/B Testing** → Different quiz formats & timings
3. **User Surveys** → Satisfaction & feature requests
4. **Performance Monitoring** → Crash reports & timing metrics

---

## 🎯 Next Actions

### Immediate (This Week)
1. **Implement FileWatcher** service
2. **Create CodeAnalyzer** with basic pattern matching
3. **Set up LLM API** integration
4. **Build first QuizGenerator** prototype

### This Sprint
1. **Complete Phase 1** features
2. **Write comprehensive tests**
3. **Create CI/CD pipeline**
4. **Prepare user testing** environment

Ready to start building! 🚀