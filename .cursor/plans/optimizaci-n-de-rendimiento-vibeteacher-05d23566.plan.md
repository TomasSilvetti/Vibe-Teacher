<!-- 05d23566-bea1-4795-a615-eafd915c0bb7 32548348-ead3-4c0b-913f-8c2ef33bfce7 -->
# Plan de Optimización de Rendimiento VibeTeacher

## Problema Actual

La extensión usa `onStartupFinished` en `package.json` línea 14, lo que carga todo al iniciar VSCode. Además, todas las clases se instancian inmediatamente en `extension.ts` (líneas 13-41), bloqueando la activación. Las explicaciones en modo Study no usan streaming ni cache, causando demoras perceptibles.

## Parte 1: Optimizar Carga General de la Extensión

### 1.1 Cambiar Eventos de Activación (ALTO IMPACTO)

**Archivo: `package.json`**

Reemplazar líneas 13-15:

```json
"activationEvents": [
  "onStartupFinished"
]
```

Por activación bajo demanda:

```json
"activationEvents": []
```

Esto hace que la extensión solo se active cuando el usuario la use explícitamente (abriendo el sidebar o ejecutando un comando).

### 1.2 Implementar Lazy Loading en activate() (ALTO IMPACTO)

**Archivo: `src/extension.ts`**

Refactorizar función `activate()` (líneas 13-281) para:

1. **Inicialización inmediata** (solo servicios críticos):

   - StateManager (línea 17)
   - StatusBarManager (línea 21)
   - Registro de comandos (sin instanciar servicios)

2. **Lazy loading** (cargar solo cuando se necesite):

   - AICodeDetector → cuando se active la extensión
   - StudyWalkthroughDetector → cuando se active modo Study
   - ClaudeService → cuando se necesite generar contenido
   - AnnotationChallenge → cuando se detecte código IA

Patrón a implementar:

```typescript
// Variables para lazy loading
let aiCodeDetector: AICodeDetector | undefined;
let studyDetector: StudyWalkthroughDetector | undefined;
let claudeService: ClaudeService | undefined;

// Función auxiliar para obtener/crear servicios
async function getClaudeService(): Promise<ClaudeService> {
  if (!claudeService) {
    claudeService = new ClaudeService();
  }
  return claudeService;
}
```

### 1.3 Optimizar Imports Pesados

**Archivo: `src/services/llm/ClaudeService.ts`**

Línea 1: `import axios` carga toda la librería. Evaluar alternativas:

- Usar `fetch` nativo (Node 18+) para eliminar dependencia de axios (42KB)
- Si se mantiene axios, verificar que tree-shaking funcione correctamente

### 1.4 Optimizar Bundle esbuild

**Archivo: `esbuild.config.js`**

Añadir opciones de optimización adicionales:

```javascript
const buildOptions = {
  // ... existente
  metafile: true, // Analizar tamaño del bundle
  splitting: false, // Ya está en false por defecto
  chunkNames: 'chunks/[name]-[hash]',
  // Analizar y definir aliases para reducir paths
  define: {
    'process.env.NODE_ENV': isProduction ? '"production"' : '"development"'
  }
};
```

Crear script de análisis de bundle:

```javascript
// Guardar metafile y usar esbuild-visualizer
if (result.metafile) {
  require('fs').writeFileSync('meta.json', JSON.stringify(result.metafile));
}
```

## Parte 2: Optimizar Velocidad de Explicaciones (Modo Study)

### 2.1 Implementar Streaming de Claude API (MUY IMPORTANTE)

**Archivo: `src/services/llm/ClaudeService.ts`**

Añadir nuevo método con streaming (después de línea 336):

```typescript
public async streamExplanation(
  code: string,
  language: string,
  startLine: number,
  endLine: number,
  excludeLines: number[],
  onChunk: (chunk: string) => void
): Promise<{ explanation: string; relevantLines: number[] }> {
  // Usar endpoint /messages con stream: true
  const response = await this.axiosInstance.post(
    '/messages',
    {
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 400,
      stream: true, // IMPORTANTE
      messages: [...]
    },
    {
      headers: {
        'x-api-key': this.apiKey
      },
      responseType: 'stream'
    }
  );
  
  // Procesar chunks y llamar onChunk() incremental
  // Parsear SSE (Server-Sent Events)
}
```

### 2.2 Implementar Sistema de Cache LRU

**Nuevo archivo: `src/services/llm/ExplanationCache.ts`**

Crear clase de cache simple:

```typescript
export class ExplanationCache {
  private cache: Map<string, CachedExplanation> = new Map();
  private maxSize: number = 100;
  
  private generateKey(code: string): string {
    // Hash MD5 del código
    return crypto.createHash('md5').update(code).digest('hex');
  }
  
  get(code: string): CachedExplanation | undefined {
    const key = this.generateKey(code);
    return this.cache.get(key);
  }
  
  set(code: string, explanation: CachedExplanation): void {
    // Implementar LRU: eliminar el más antiguo si se supera maxSize
  }
}
```

**Archivo: `src/services/llm/ClaudeService.ts`**

Añadir cache como propiedad (línea 18):

```typescript
private cache: ExplanationCache;

constructor() {
  this.cache = new ExplanationCache();
  // ... resto
}
```

Modificar `generateExplanation()` (línea 246) para usar cache:

```typescript
const cached = this.cache.get(code);
if (cached) {
  return cached;
}
// ... generar con API
const result = { explanation, relevantLines };
this.cache.set(code, result);
return result;
```

### 2.3 Actualizar StudyWalkthroughManager para Streaming

**Archivo: `src/services/study/StudyWalkthroughManager.ts`**

Modificar método `displayCurrentFragment()` (línea 216):

1. Mostrar placeholder inmediato antes de llamar Claude (después línea 236):
```typescript
// Mostrar placeholder de carga en el editor
await this.showLoadingPlaceholder(editor, fragment.startLine);
```

2. Reemplazar llamada síncrona (líneas 241-270) por versión con streaming:
```typescript
let explanation = '';
let isStreaming = true;

await this.claudeService.streamExplanation(
  fragment.content,
  fragment.language,
  fragment.startLine,
  fragment.endLine,
  excludedLines,
  async (chunk) => {
    explanation += chunk;
    // Actualizar comentario incrementalmente
    await this.updateExplanationComment(document, editor, explanation, fragment.startLine);
  }
);
```

3. Añadir nuevos métodos auxiliares:
```typescript
private async showLoadingPlaceholder(editor: vscode.TextEditor, line: number): Promise<void> {
  // Insertar "// 📚 VibeTeacher: Generando explicación..."
}

private async updateExplanationComment(
  document: vscode.TextDocument,
  editor: vscode.TextEditor, 
  partialExplanation: string,
  line: number
): Promise<void> {
  // Actualizar comentario existente sin crear uno nuevo
}
```


### 2.4 Pre-compilar Template del Webview (Si aplica)

**Archivo: `src/ui/sidebar/SidebarProvider.ts`**

Si hay templates HTML repetitivos, pre-compilarlos una vez en el constructor en lugar de regenerar en cada actualización.

### 2.5 Añadir Métricas de Rendimiento

**Nuevo archivo: `src/core/utils/PerformanceMonitor.ts`**

```typescript
export class PerformanceMonitor {
  static measureActivation(name: string, fn: () => Promise<void>) {
    const start = performance.now();
    await fn();
    const duration = performance.now() - start;
    console.log(`[Performance] ${name}: ${duration.toFixed(2)}ms`);
  }
}
```

Usar en `extension.ts` para medir tiempos de activación y en `StudyWalkthroughManager` para medir generación de explicaciones.

## Impacto Esperado

**Carga de extensión:**

- Cambio de activación: -100% tiempo al inicio de VSCode (no se carga hasta usarse)
- Lazy loading: -60-70% tiempo de activate() (solo carga lo necesario)
- Optimización bundle: -15-20% tamaño final

**Explicaciones modo Study:**

- Streaming: Primera palabra visible en ~200-500ms vs 2-3s
- Cache: Explicaciones repetidas instantáneas (0ms vs 2-3s)
- Placeholder: Feedback inmediato al usuario

## Orden de Implementación

1. Cache de explicaciones (rápido, alto impacto)
2. Placeholder inmediato (rápido, mejora UX)
3. Cambiar eventos de activación (medio, altísimo impacto)
4. Lazy loading en activate() (complejo, alto impacto)
5. Streaming de Claude (complejo, alto impacto)
6. Optimizar imports/bundle (medio, impacto moderado)

### To-dos

- [ ] Implementar sistema de cache LRU para explicaciones de Claude
- [ ] Añadir placeholder de carga inmediato en modo Study
- [ ] Cambiar activationEvents en package.json a activación bajo demanda
- [ ] Refactorizar activate() para lazy loading de servicios pesados
- [ ] Implementar streaming en ClaudeService para respuestas incrementales
- [ ] Evaluar reemplazo de axios por fetch nativo
- [ ] Añadir análisis de bundle con metafile de esbuild
- [ ] Añadir métricas de rendimiento para monitorear mejoras