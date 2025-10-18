# Stack Tecnológico - VibeTeacher

## 🎯 Resumen del Stack

**Core Extension:** TypeScript + VS Code Extension API + Node.js
**UI Components:** Vanilla JS + VS Code Webview API
**Data & State:** JSON + Memento API + EventEmitter
**External Services:** HTTP Client para LLM providers
**Development Tools:** esbuild + VS Code testing framework

---

## 🏗️ Arquitectura del Stack

### Core Extension Layer
```
┌─────────────────────────────────────────┐
│              TypeScript                │
├─────────────────────────────────────────┤
│         VS Code Extension API          │
├─────────────────────────────────────────┤
│            Node.js Runtime             │
└─────────────────────────────────────────┘
```

### UI Layer
```
┌─────────────────────────────────────────┐
│         Vanilla JavaScript             │
├─────────────────────────────────────────┤
│       VS Code Webview API             │
├─────────────────────────────────────────┤
│     HTML5 + CSS3 (Modern)              │
└─────────────────────────────────────────┘
```

### Data Layer
```
┌─────────────────────────────────────────┐
│        JSON Configuration             │
├─────────────────────────────────────────┤
│      VS Code Memento API              │
├─────────────────────────────────────────┤
│       EventEmitter Pattern             │
└─────────────────────────────────────────┘
```

---

## 📋 Componentes Específicos del Stack

### 1. **Core Extension**

#### TypeScript (v5.x)
- **Por qué:** Type safety para coordinación compleja entre componentes
- **Beneficios:**
  - Autocompletado inteligente
  - Detección temprana de errores
  - Mejor mantenimiento del código
  - Refactorización segura

#### VS Code Extension API (v1.x)
- **Componentes clave:**
  ```typescript
  // Para manipulación de archivos
  import { TextDocument, TextEditor, TextEditorEdit } from 'vscode';

  // Para decoraciones y resaltado
  import { DecorationRangeOptions, DecorationRenderOptions } from 'vscode';

  // Para UI persistente
  import { TreeView, TreeItem } from 'vscode';

  // Para popups y modales
  import { WebviewPanel, window } from 'vscode';
  ```

#### Node.js Runtime
- **Versión:** 18+ (compatible con VS Code)
- **Uso:** Ecosistema nativo, mejor rendimiento

### 2. **UI Components**

#### Vanilla JavaScript + TypeScript
- **Complejidad:** 4/10 (según UIVibeteacher.md)
- **Por qué no React:**
  - Menor overhead de bundle
  - Más simple de mantener
  - Suficiente para los requisitos actuales
  - Fácil evolución futura si se necesita

#### VS Code Webview API
- **Para:** Popups modales sobre el editor
- **Características:**
  - Aislamiento seguro
  - Comunicación bidireccional
  - Estilos consistentes con VS Code

#### HTML5 + CSS3 Modern
- **Features:** Grid, Flexbox, Custom Properties
- **Estilo:** Consistente con tema de VS Code
- **Icons:** VS Code Codicon icons

### 3. **Data & State Management**

#### JSON Configuration
- **Para:** Configuración de usuario, preferencias
- **Ubicación:** `.vscode/settings.json` + archivos de configuración

#### VS Code Memento API
- **Para:** Persistencia de estado entre sesiones
- **Uso:** Progreso del usuario, estadísticas
- **Ventajas:** Integración nativa con VS Code

#### EventEmitter Pattern
- **Para:** Coordinación entre componentes
- **Implementación:**
  ```typescript
  import { EventEmitter } from 'events';

  // Coordinación entre:
  // - DocumentEditor ↔ DecorationManager
  // - PersistentSidebar ↔ ModalProvider
  // - FileWatcher ↔ QuizGenerator
  ```

### 4. **External Services Integration**

#### HTTP Client
- **Librería:** Axios v1.6+
- **Para:** Comunicación con LLM providers
- **Providers soportados:**
  - OpenAI (GPT-4)
  - Anthropic (Claude)
  - Google (Gemini)

#### LLM Integration
- **Para:** Generación de quizzes contextualizados
- **Arquitectura:** API calls asíncronos
- **Caching:** Respuestas cacheadas localmente

### 5. **Testing & Quality Assurance**

#### Testing Framework - Esencial
- **Test Runner:** Mocha + Chai
- **VS Code Testing:** @vscode/test-electron (requerido para extensiones)
- **TypeScript Support:** ts-node (ejecución directa de TypeScript)

#### Mocking - Esencial
- **Test Spies:** Sinon (mocking básico de funciones y objetos)

#### Mocking - Opcional (agregar según necesidad)
- **HTTP Mocking:** Nock (solo si necesitas mock de APIs externas como LLMs)
- **File System Mocking:** mock-fs (solo si mock mucho el file system)
- **DOM Mocking:** jsdom (solo para webviews complejas)
- **Data Generation:** @faker-js/faker (solo para datos de prueba complejos)

#### Coverage - Opcional
- **Coverage:** NYC (Istanbul) (solo si necesitas reportes de cobertura detallados)

#### Testing Strategy
- **Unit Tests:** Componentes aislados con mocks
- **Integration Tests:** Flujo entre componentes
- **E2E Tests:** Escenarios completos del usuario
- **Mock Strategy:** LLM responses, VS Code APIs, file system

---

## 📦 Dependencias (package.json)

### Dependencies
```json
{
  "dependencies": {
    "@types/node": "^20.11.0",
    "@types/vscode": "^1.85.0",
    "axios": "^1.6.5",
    "@typescript-eslint/parser": "^6.19.1",
    "typescript": "^5.3.3"
  }
}
```

### DevDependencies

#### Esencial (Mínimo Viable)
```json
{
  "devDependencies": {
    "@vscode/test-electron": "^2.3.9",
    "esbuild": "^0.19.11",
    "@types/mocha": "^10.0.6",
    "mocha": "^10.2.0",
    "chai": "^5.0.3",
    "sinon": "^17.0.1",
    "@types/sinon": "^17.0.3",
    "ts-node": "^10.9.2"
  }
}
```

#### Completo (para proyecto robusto)
```json
{
  "devDependencies": {
    "@vscode/test-electron": "^2.3.9",
    "esbuild": "^0.19.11",
    "@types/mocha": "^10.0.6",
    "mocha": "^10.2.0",
    "chai": "^5.0.3",
    "sinon": "^17.0.1",
    "@types/sinon": "^17.0.3",
    "nock": "^13.5.4",
    "mock-fs": "^5.2.0",
    "jsdom": "^23.0.1",
    "@types/jsdom": "^21.1.6",
    "@faker-js/faker": "^8.4.1",
    "nyc": "^15.1.0",
    "ts-node": "^10.9.2"
  }
}
```

---

## 🏛️ Estructura de Archivos del Stack

```
src/
├── extension.ts          # Punto de entrada principal
├── core/
│   ├── types/           # Tipos TypeScript
│   ├── config/          # Configuración y constants
│   └── utils/           # Utilidades generales
├── ui/
│   ├── sidebar/         # Componentes del sidebar persistente
│   ├── modal/           # Sistema de popups
│   ├── decorations/     # Resaltado de código
│   └── styles/          # CSS y themes
├── data/
│   ├── storage/         # Persistencia con Memento
│   ├── events/          # EventEmitter setup
│   └── models/          # Modelos de datos
├── services/
│   ├── llm/             # Integración con LLM providers
│   ├── analyzer/        # Análisis de código
│   └── quiz/            # Generación de quizzes
└── test/
    ├── unit/            # Tests unitarios aislados
    │   ├── core/        # Lógica de negocio
    │   ├── ui/          # Componentes UI
    │   └── data/        # Manejo de datos
    ├── integration/     # Tests de integración
    ├── e2e/             # End-to-end tests
    ├── fixtures/        # Datos de prueba
    │   ├── sample-code.ts     # Código ejemplo
    │   ├── llm-responses.ts   # Mocks de LLM
    │   └── user-data.ts       # Mocks de usuarios
    ├── mocks/           # Configuración de mocks
    │   ├── vscode.mock.ts     # VS Code API mock
    │   ├── llm.mock.ts        # LLM providers mock
    │   └── filesystem.mock.ts # File system mock
    └── utils/
        ├── test-helpers.ts    # Utilidades de testing
        └── assertions.ts      # Assertions custom
```

---

## ⚙️ Configuración del Stack

### tsconfig.json
```json
{
  "compilerOptions": {
    "module": "commonjs",
    "target": "ES2022",
    "outDir": "out",
    "lib": ["ES2022"],
    "sourceMap": true,
    "rootDir": "src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true
  },
  "exclude": ["node_modules", ".vscode-test"]
}
```

### esbuild.config.js
```javascript
const esbuild = require('esbuild');

esbuild.build({
  entryPoints: ['src/extension.ts'],
  bundle: true,
  outfile: 'out/extension.js',
  external: ['vscode'],
  format: 'cjs',
  platform: 'node',
  sourcemap: true,
  minify: false,
}).catch(() => process.exit(1));
```

---

## 🚀 Flujo de Desarrollo con este Stack

### 1. Setup Inicial
```bash
npm install
npm run compile
npm test
```

### 2. Desarrollo
```bash
# Development con hot reload
npm run watch

# Testing continuo
npm run test:watch

# Build para producción
npm run build
```

### 3. Testing
```bash
# Todos los tests
npm test

# Unit tests únicamente
npm run test:unit

# Integration tests
npm run test:integration

# E2E tests
npm run test:e2e

# Coverage report
npm run test:coverage
```

### 4. Debugging
- **VS Code Debug Launch:** F5 dentro de VS Code
- **Breakpoints:** Directamente en TypeScript
- **Console logging:** `console.log()` o extensión debugger

---

## 🎯 Ventajas de este Stack para VibeTeacher

### ✅ Perfecto para UI Mixta
- **Sidebar persistente:** TreeView API nativa
- **Modificación de archivos:** TextEditor API directa
- **Popups modales:** Webview Panel integrado
- **Decoraciones:** DecorationType API nativa

### ✅ Performance Óptima
- **Bundle size mínimo:** Vanilla JS + tree-shaking
- **Startup rápido:** Módulos lazy-loaded
- **Memory eficiente:** Sin framework overhead

### ✅ Mantenimiento Sostenible
- **TypeScript:** Refactorización segura
- **Modular:** Componentes desacoplados
- **Testable:** Arquitectura test-friendly

### ✅ Escalabilidad Futura
- **Component-based:** Fácil agregar nuevos features
- **Plugin architecture:** Extensible con nuevos tipos de pausas
- **Provider pattern:** Soporte para múltiples LLMs

---

## 🔄 Roadmap de Evolución del Stack

### Fase 1 (MVP - Stack Actual)
- ✅ TypeScript + VS Code APIs
- ✅ Vanilla JS UI
- ✅ JSON storage

### Fase 2 (Si se necesita más complejidad)
- 🔄 React en webviews (opcional)
- 🔄 Redux/Zustand para state management
- 🔄 Database SQLite para persistencia avanzada

### Fase 3 (Escalabilidad)
- 🔄 Microservicios para LLM processing
- 🔄 WebSocket para real-time features
- 🔄 Plugin system para terceros

---

## 📚 Recursos y Documentación

### VS Code Extension API
- [Official Documentation](https://code.visualstudio.com/api)
- [Extension API Reference](https://code.visualstudio.com/api/references/vscode-api)

### TypeScript
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [VS Code + TypeScript Setup](https://code.visualstudio.com/docs/typescript/typescript-compiling)

### Best Practices
- [Extension Guidelines](https://code.visualstudio.com/api/working-with-extensions/best-practices)
- [UI Components](https://code.visualstudio.com/api/working-with-extensions/webview)

---

## 🧪 Testing Strategy Detallada

### **Recomendación: Empezar Simple**

**Comienza con el set esencial de 5 librerías:**
- Mocha + Chai + @vscode/test-electron + Sinon + ts-node
- Agrega las otras solo cuando las necesites específicamente

### **Testing Pyramid para VibeTeacher**

```
        ▲ E2E Tests (User Scenarios)
       / ▲ \
      / / ▲ \
     / / / ▲ \
    Integration Tests (Component Interaction)
   / / / / / ▲ \
  Unit Tests (Core Logic)
```

### **1. Unit Tests (Base de la pirámide)**

#### **Componentes a testear:**
- **QuizGenerator** - Lógica de generación de quizzes
- **CodeAnalyzer** - Detección de código generado por IA
- **StorageManager** - Persistencia de datos
- **EventCoordinator** - Comunicación entre componentes

#### **Ejemplo de Test Unitario:**
```typescript
// test/unit/core/quiz-generator.test.ts
import { expect } from 'chai';
import { QuizGenerator } from '../../../src/services/quiz/quiz-generator';
import { mockLLMResponses } from '../../fixtures/llm-responses';

describe('QuizGenerator', () => {
  let quizGenerator: QuizGenerator;

  beforeEach(() => {
    quizGenerator = new QuizGenerator();
  });

  describe('generateCodeAnnotation', () => {
    it('should generate annotation quiz for function code', async () => {
      const code = 'function saveUser(user) { return db.save(user); }';
      const quiz = await quizGenerator.generateCodeAnnotation(code);

      expect(quiz.type).to.equal('code_annotation');
      expect(quiz.code).to.equal(code);
      expect(quiz.question).to.be.a('string');
    });
  });
});
```

### **2. Integration Tests**

#### **Flujos a testear:**
- **File Change → Quiz Generation → UI Display**
- **User Answer → Validation → Progress Update**
- **Sidebar ↔ Modal ↔ Decoration System**

#### **Ejemplo de Test de Integración:**
```typescript
// test/integration/workflow.test.ts
import { expect } from 'chai';
import { VibeTeacherExtension } from '../../src/extension';
import { setupMockVSCode, setupMockFileSystem } from '../mocks';

describe('Complete Workflow Integration', () => {
  beforeEach(() => {
    setupMockVSCode();
    setupMockFileSystem();
  });

  it('should detect AI-generated code and create quiz', async () => {
    const extension = new VibeTeacherExtension();
    await extension.activate();

    // Simular archivo modificado por IA
    const mockFileChange = {
      uri: '/test/component.ts',
      content: 'function fetchData() { return fetch("/api/data"); }'
    };

    const result = await extension.handleFileChange(mockFileChange);

    expect(result.quizGenerated).to.be.true;
    expect(result.uiUpdated).to.be.true;
    expect(result.decorationsApplied).to.be.true;
  });
});
```

### **3. E2E Tests (Top de la pirámide)**

#### **Escenarios de usuario:**
- **"Developer copia código de Cursor"** → Sistema detecta → Pausa educativa → Progreso guardado
- **"Usuario completa quiz correctamente"** → Feedback → Dificultad ajustada
- **"Usuario falla múltiples veces"** → Hints → Tutorial → Reducción de dificultad

### **4. Mocking Strategy**

#### **LLM API Mocking:**
```typescript
// test/mocks/llm.mock.ts
import nock from 'nock';

export function mockOpenAIResponse(response: any) {
  nock('https://api.openai.com')
    .post('/v1/chat/completions')
    .reply(200, {
      choices: [{ message: { content: JSON.stringify(response) } }]
    });
}

export function mockClaudeResponse(response: any) {
  nock('https://api.anthropic.com')
    .post('/v1/messages')
    .reply(200, {
      content: [{ text: JSON.stringify(response) }]
    });
}
```

#### **VS Code API Mocking:**
```typescript
// test/mocks/vscode.mock.ts
import * as vscode from 'vscode';
import sinon from 'sinon';

export const mockVSCode = {
  window: {
    showInformationMessage: sinon.stub(),
    createWebviewPanel: sinon.stub(),
    activeTextEditor: {
      document: { getText: sinon.stub(), uri: { fsPath: '/test' } },
      edit: sinon.stub()
    }
  },
  workspace: {
    getConfiguration: sinon.stub(),
    workspaceFolders: [{ uri: { fsPath: '/test-project' } }]
  }
};

export function setupMockVSCode() {
  global.vscode = mockVSCode;
}
```

### **5. Test Data Fixtures**

#### **Código de Ejemplo:**
```typescript
// test/fixtures/sample-code.ts
export const sampleCodeSnippets = {
  simpleFunction: 'function calculateTotal(items) { return items.reduce((a, b) => a + b.price, 0); }',
  asyncFunction: 'async function fetchUser(id) { const response = await fetch(`/api/users/${id}`); return response.json(); }',
  reactComponent: 'const UserProfile = ({ user }) => { return <div>{user.name}</div>; }',
  buggyCode: 'function process(data) { const items = data.map(item => item.value); return items.sort(); }'
};
```

#### **User Data Mocks:**
```typescript
// test/fixtures/user-data.ts
import { faker } from '@faker-js/faker';

export const generateMockUser = (level: number = 5) => ({
  id: faker.datatype.uuid(),
  level,
  preferences: {
    quizFrequency: faker.helpers.arrayElement(['high', 'medium', 'low']),
    difficulty: faker.helpers.arrayElement(['easy', 'medium', 'hard']),
    preferredStyle: faker.helpers.arrayElement(['visual', 'textual', 'interactive'])
  },
  progress: {
    totalQuizzes: faker.datatype.number({ min: 10, max: 100 }),
    correctAnswers: faker.datatype.number({ min: 5, max: 50 }),
    weakAreas: faker.helpers.arrayElements(['functions', 'async', 'react', 'debugging'])
  }
});
```

### **6. Coverage Requirements**

#### **Metas de cobertura:**
- **Core Logic:** 90%+
- **UI Components:** 80%+
- **Integration Points:** 85%+
- **Overall Coverage:** 80%+

#### **Configuración de NYC:**
```json
{
  "nyc": {
    "extends": "@istanbuljs/nyc-config-typescript",
    "all": true,
    "include": [
      "src/**/*.ts"
    ],
    "exclude": [
      "src/test/**",
      "src/**/*.d.ts"
    ],
    "reporter": [
      "text",
      "html",
      "lcov"
    ],
    "check-coverage": true,
    "lines": 80,
    "functions": 80,
    "branches": 75,
    "statements": 80
  }
}
```

### **7. Continuous Testing**

#### **GitHub Actions Workflow:**
```yaml
# .github/workflows/test.yml
name: Test
on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: npm ci
      - run: npm run compile
      - run: npm run test:coverage
      - uses: codecov/codecov-action@v3
```

---

## 🎉 Conclusión

Este stack está **optimizado específicamente** para los requisitos únicos de VibeTeacher:

1. **UI Mixta Compleja** - Sidebar + Archivos + Popups
2. **Manipulación de Código en Vivo** - Requiere APIs nativas
3. **Coordinación entre Componentes** - TypeScript + EventEmitter
4. **Simplicidad Mantenible** - Vanilla JS sobre React
5. **Testing Robusto** - Estrategia completa con mocks específicos
6. **Evolución Flexible** - Arquitectura preparada para crecer

**Resultado:** Un stack robusto, performante, bien testado y perfectamente alineado con la visión del proyecto.