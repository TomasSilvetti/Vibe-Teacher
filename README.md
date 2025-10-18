# VibeTeacher - VS Code Extension

Educational pause extension for VS Code that helps developers understand AI-generated code through interactive quizzes and learning moments.

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- VS Code
- Git

### Setup Development Environment

1. **Clone repository**
   ```bash
   git clone <repository-url>
   cd VibeTeacher
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Compile TypeScript**
   ```bash
   npm run compile
   ```

4. **Run in Development**
   - Open VS Code
   - Press `F5` to launch Extension Development Host
   - Or use `Run > Start Debugging`

## 🛠️ Development Commands

```bash
# Development with hot reload
npm run watch

# Compile TypeScript
npm run compile

# Run tests
npm test
npm run test:unit
npm run test:integration
npm run test:e2e

# Test coverage
npm run test:coverage

# Build for production
npm run build
```

## 📁 Project Structure

```
src/
├── extension.ts          # Main entry point
├── core/
│   ├── types/           # TypeScript type definitions
│   ├── config/          # Configuration and constants
│   └── utils/           # Utility functions
├── ui/
│   ├── sidebar/         # Sidebar components
│   ├── modal/           # Modal popups
│   ├── decorations/     # Code highlighting
│   └── styles/          # CSS and theming
├── data/
│   ├── storage/         # Data persistence
│   ├── events/          # Event coordination
│   └── models/          # Data models
├── services/
│   ├── llm/             # LLM provider integration
│   ├── analyzer/        # Code analysis
│   └── quiz/            # Quiz generation
└── test/
    ├── unit/            # Unit tests
    ├── integration/     # Integration tests
    ├── e2e/             # End-to-end tests
    ├── fixtures/        # Test data
    └── mocks/           # Mock configurations
```

## 🎯 MVP Features

### Core Functionality
1. **AI Code Detection** - Identify AI-generated code snippets
2. **Educational Pauses** - Interrupt with learning moments
3. **Interactive Quizzes** - Context-aware questions about code
4. **Progress Tracking** - User learning progress and statistics
5. **Multiple LLM Support** - OpenAI, Claude, Gemini integration

### UI Components
- Persistent sidebar with quiz status
- Modal popups for quiz interaction
- Code decorations for highlighting
- Status bar integration

## 🔧 Configuration

The extension can be configured via VS Code settings:

```json
{
  "vibeteacher.quizFrequency": "medium",  // high, medium, low
  "vibeteacher.difficulty": "medium",     // easy, medium, hard
  "vibeteacher.llmProvider": "openai",    // openai, claude, gemini
  "vibeteacher.apiKey": "your-api-key"
}
```

## 🧪 Testing Strategy

### Testing Pyramid
- **Unit Tests** (70%): Core logic, individual components
- **Integration Tests** (20%): Component interactions
- **E2E Tests** (10%): Complete user workflows

### Running Tests
```bash
# All tests
npm test

# Specific test types
npm run test:unit
npm run test:integration
npm run test:e2e

# Watch mode
npm run test:watch

# Coverage report
npm run test:coverage
```

## 🐛 Debugging

### VS Code Debug Configuration
1. Set breakpoints in TypeScript files
2. Press `F5` to launch debug session
3. Use Debug Console for logging
4. Inspect variables in debug panel

### Common Debug Commands
```javascript
// In extension code
console.log('Debug info:', data);
debugger; // Breakpoint
```

## 📦 Technology Stack

- **Core**: TypeScript + VS Code Extension API
- **Build**: esbuild
- **Testing**: Mocha + Chai + Sinon
- **UI**: Vanilla JavaScript + VS Code Webview API
- **Data**: JSON + VS Code Memento API
- **External**: Axios for LLM API calls

## 🚀 Deployment

### Package Extension
```bash
npm install -g vsce
vsce package
```

### Install from VSIX
```bash
code --install-extension vibeteacher-0.0.1.vsix
```

### Publish to Marketplace
```bash
vsce publish
```

## 🤝 Contributing

1. Fork the repository
2. Create feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push to branch: `git push origin feature/amazing-feature`
5. Open Pull Request

### Development Guidelines
- Follow TypeScript best practices
- Write tests for new features
- Maintain 80%+ test coverage
- Use conventional commit messages
- Update documentation for API changes

## 📝 License

MIT License - see [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- VS Code Extension API documentation
- OpenAI, Anthropic, Google for LLM services
- The open-source community for inspiration and tools