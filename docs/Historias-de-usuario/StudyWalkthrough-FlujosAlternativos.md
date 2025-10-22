# Historia de Usuario: Study Walkthrough - Flujos Alternativos

## Descripción General

Durante un Study Walkthrough activo, el usuario puede solicitar explicaciones más detalladas sobre aspectos específicos del código, pausando temporalmente la navegación secuencial para profundizar en temas concretos.

---

## Flujo Alternativo 1: Ask for Detail

### Contexto

El usuario está navegando en un Study Walkthrough y encuentra un fragmento que necesita más explicación sobre un concepto, línea de código, parámetro, función, etc.

---

### 1. Solicitar Detalle Adicional

**Como** usuario estudiando un fragmento  
**Quiero** pedir más detalles sobre algo específico  
**Para** profundizar en conceptos que no entiendo completamente

#### Criterios de Aceptación:

- [ ] Durante el walkthrough, el sidebar muestra:
  - Botón "Ask for Detail" (icono: 🔍 o 💬)
  - Input de texto para escribir la pregunta
  - Placeholder: "Pregunta sobre este fragmento..."
- [ ] El input acepta preguntas como:
  - "¿Qué hace el método validateUser?"
  - "Explica el parámetro 'options'"
  - "¿Por qué se usa async/await aquí?"
  - "Detalla la línea 47"
- [ ] Al hacer click en "Ask for Detail" con una pregunta:
  - El walkthrough se PAUSA (estado: `DETAIL_MODE`)
  - Se guarda el índice actual para retomar después
  - Los botones Next/Previous/Finish se ocultan temporalmente
  - Aparece botón "Continue Walkthrough" para retomar

#### Detalles Técnicos:

- Agregar estado `DETAIL_MODE` al enum `StudyWalkthroughState`
- Guardar en la sesión:

  ```typescript
  interface WalkthroughSession {
    // ... campos existentes
    pausedAtIndex?: number;
    detailQuestions: DetailQuestion[];
  }

  interface DetailQuestion {
    fragmentId: string;
    question: string;
    answer: string;
    timestamp: Date;
  }
  ```

---

### 2. Generación de Explicación Detallada

**Como** usuario que hizo una pregunta  
**Quiero** recibir una respuesta específica y detallada  
**Para** resolver mi duda concreta

#### Criterios de Aceptación:

- [ ] ClaudeService recibe contexto enriquecido:
  - Fragmento actual completo
  - Pregunta específica del usuario
  - Archivo completo para contexto
  - Explicación general ya mostrada
- [ ] La respuesta se muestra como un comentario adicional en el código
- [ ] El formato es distintivo: `// 💡 Detalle: [respuesta]`
- [ ] Si la pregunta menciona una línea específica, esa línea se resalta adicionalmente
- [ ] La respuesta es más técnica y profunda que la explicación inicial
- [ ] Máximo 10 líneas para mantener legibilidad

#### Detalles Técnicos:

- Prompt especializado a ClaudeService:
  ```typescript
  interface DetailPromptContext {
    fragment: CodeFragment;
    userQuestion: string;
    generalExplanation: string;
    fullFileContent: string;
  }
  ```
- Sistema de decoraciones en capas (explicación general + detalle)
- Resaltado diferenciado para líneas específicas mencionadas

---

### 3. Iteración de Preguntas

**Como** usuario en modo detalle  
**Quiero** hacer múltiples preguntas sobre el mismo fragmento  
**Para** explorar diferentes aspectos sin perder el contexto

#### Criterios de Aceptación:

- [ ] Después de recibir una respuesta, el botón "Ask for Detail" se convierte en "More Detail"
- [ ] El input se limpia automáticamente para nueva pregunta
- [ ] El usuario puede hacer N preguntas sucesivas
- [ ] Cada nueva respuesta se agrega al código (apiladas verticalmente)
- [ ] Máximo 3 detalles por fragmento (para no saturar)
- [ ] Si se alcanza el máximo, mostrar mensaje: "Para más detalles, consulta la documentación o continúa el walkthrough"
- [ ] Todas las preguntas y respuestas se guardan en el historial

#### Detalles Técnicos:

- Counter por fragmento: `detailCount: number`
- Array de decoraciones acumulativas
- Gestión de espacio vertical en el editor
- Scroll automático si las decoraciones salen del viewport

---

### 4. Navegación en Modo Detalle

**Como** usuario que está en modo detalle  
**Quiero** poder moverme a otro fragmento sin perder mis preguntas  
**Para** explorar libremente manteniendo mi progreso

#### Criterios de Aceptación:

- [ ] Durante modo detalle, aparece opción "Browse fragments" (opcional)
- [ ] Al seleccionar otro fragmento:
  - Se guardan las preguntas/respuestas del fragmento actual
  - Se cambia al nuevo fragmento
  - Se muestra su explicación general
  - Se mantiene el modo `DETAIL_MODE`
  - Se puede hacer preguntas en el nuevo fragmento
- [ ] Las preguntas previas se mantienen asociadas a cada fragmento
- [ ] Al volver a un fragmento visitado, se muestran sus preguntas/respuestas previas

#### Detalles Técnicos:

- Mapa de preguntas por fragmento:
  ```typescript
  detailsByFragment: Map<string, DetailQuestion[]>;
  ```
- Restaurar decoraciones al volver a un fragmento
- Indicador visual de fragmentos con detalles (ej: 🔍 en lista)

---

### 5. Retomar el Walkthrough

**Como** usuario que terminó de explorar detalles  
**Quiero** continuar con la navegación secuencial  
**Para** completar el estudio de todos los fragmentos

#### Criterios de Aceptación:

- [ ] Botón "Continue Walkthrough" visible en todo momento durante modo detalle
- [ ] Al hacer click:
  - Se limpian las decoraciones de detalles (opcional: dejar o quitar)
  - Se restaura el índice guardado
  - Se vuelve a estado `WALKTHROUGH_ACTIVE`
  - Reaparecen botones Next/Previous/Finish
  - Se oculta el botón "Continue Walkthrough"
- [ ] El fragmento actual muestra su explicación general
- [ ] Las preguntas/respuestas quedan guardadas en historial pero no visibles
- [ ] El usuario puede volver a pedir detalles en cualquier otro fragmento

#### Detalles Técnicos:

- Restaurar `currentIndex` desde `pausedAtIndex`
- Limpieza selectiva de decoraciones (mantener explicación general)
- Estado: `DETAIL_MODE` → `WALKTHROUGH_ACTIVE`

---

## Flujo Alternativo 2: Exportar Sesión de Estudio (Opcional)

### 1. Guardar Progreso

**Como** usuario que quiere interrumpir su estudio  
**Quiero** guardar mi progreso y preguntas  
**Para** retomarlo más tarde

#### Criterios de Aceptación:

- [ ] Botón "Save Progress" en sidebar
- [ ] Al guardar:
  - Todos los fragmentos detectados
  - Índice actual
  - Todas las preguntas y respuestas generadas
  - Timestamp de guardado
- [ ] Se guarda en `StudyWalkthroughStorage.ts`
- [ ] Al reabrir VS Code, opción de "Retomar último estudio"

---

### 2. Exportar a Markdown

**Como** usuario que completó un estudio  
**Quiero** exportar todo el contenido a un archivo  
**Para** tener una referencia permanente

#### Criterios de Aceptación:

- [ ] Botón "Export Study" al finalizar walkthrough
- [ ] Genera archivo `.md` con:
  - Lista de todos los fragmentos
  - Explicaciones generadas
  - Preguntas y respuestas
  - Enlaces a archivos y líneas
- [ ] Se guarda en carpeta configurable (ej: `.vibe-teacher/studies/`)

---

## UI Mockups

### Modo Walkthrough con Ask for Detail:

```
┌─────────────────────────────────────┐
│  📚 Study Walkthrough               │
├─────────────────────────────────────┤
│                                     │
│  📍 Paso 3 de 8                     │
│                                     │
│  📄 UserService.ts (líneas 45-62)   │
│                                     │
│  ┌─────────────────────────────┐   │
│  │ Pregunta sobre fragmento... │   │
│  └─────────────────────────────┘   │
│                                     │
│  [  🔍 Ask for Detail  ]            │
│                                     │
│  [  ← Previous ]  [  Next →  ]     │
│                                     │
│  [    Finish Walkthrough    ]       │
│                                     │
└─────────────────────────────────────┘
```

### Modo Detalle Activo:

```
┌─────────────────────────────────────┐
│  📚 Study Walkthrough               │
├─────────────────────────────────────┤
│                                     │
│  💡 Modo Detalle - Paso 3           │
│                                     │
│  📄 UserService.ts                  │
│                                     │
│  📝 Preguntas realizadas: 2/3       │
│                                     │
│  ┌─────────────────────────────┐   │
│  │ Nueva pregunta...           │   │
│  └─────────────────────────────┘   │
│                                     │
│  [  💬 More Detail  ]               │
│                                     │
│  [  ↩  Continue Walkthrough  ]      │
│                                     │
└─────────────────────────────────────┘
```

---

## Ejemplo de Decoraciones en Editor

### Código con Explicación General:

```typescript
// 📚 VibeTeacher: Este método valida las credenciales del usuario
// comparando el hash de la contraseña y verificando el estado de la cuenta.
async function validateUser(email: string, password: string) {
  const user = await db.findUserByEmail(email);
  // ...
}
```

### Código con Detalle Adicional:

```typescript
// 📚 VibeTeacher: Este método valida las credenciales del usuario
// comparando el hash de la contraseña y verificando el estado de la cuenta.

// 💡 Detalle: bcrypt.compare() es asíncrono porque el proceso de
// verificación es computacionalmente intensivo. Usa un algoritmo de
// hashing lento intencionalmente para proteger contra ataques de fuerza bruta.
async function validateUser(email: string, password: string) {
  const user = await db.findUserByEmail(email);
  const isValid = await bcrypt.compare(password, user.passwordHash); // ← Línea específica resaltada
  // ...
}
```

---

## Estados del Sistema (Actualizado)

```typescript
enum StudyWalkthroughState {
  INACTIVE, // Toggle apagado
  DETECTING, // Acumulando fragmentos
  WALKTHROUGH_ACTIVE, // Navegando paso a paso
  DETAIL_MODE, // Usuario pidió detalles (NUEVO)
}
```

---

## Estructura de Datos (Actualizado)

```typescript
interface DetailQuestion {
  id: string;
  fragmentId: string;
  question: string;
  answer: string;
  timestamp: Date;
  mentionedLines?: number[]; // Líneas específicas mencionadas
}

interface WalkthroughSession {
  fragments: CodeFragment[];
  currentIndex: number;
  state: StudyWalkthroughState;
  startedAt?: Date;

  // NUEVO: Soporte para modo detalle
  pausedAtIndex?: number;
  detailsByFragment: Map<string, DetailQuestion[]>;
  maxDetailsPerFragment: number; // default: 3
}
```

---

## Comandos Adicionales

```typescript
// Nuevos comandos a registrar
"vibeteacher.studyWalkthrough.askDetail";
"vibeteacher.studyWalkthrough.continueWalkthrough";
"vibeteacher.studyWalkthrough.exportStudy";
"vibeteacher.studyWalkthrough.saveProgress";
```

---

## Modificaciones a ClaudeService

### Nuevo método para detalles:

```typescript
async generateDetailedExplanation(context: DetailPromptContext): Promise<string> {
  // Prompt especializado para responder pregunta específica
  // Considera:
  // - La pregunta del usuario
  // - El fragmento completo
  // - La explicación general ya dada
  // - Contexto del archivo completo
}
```

---

## Definición de Terminado (DoD)

- [ ] El botón "Ask for Detail" funciona y pausa el walkthrough
- [ ] El input de pregunta acepta y procesa texto correctamente
- [ ] ClaudeService genera respuestas específicas a las preguntas
- [ ] Las respuestas se muestran correctamente en el código
- [ ] El usuario puede hacer múltiples preguntas (hasta el límite)
- [ ] El botón "Continue Walkthrough" retoma correctamente la navegación
- [ ] Las preguntas se guardan en el historial de la sesión
- [ ] El límite de 3 preguntas por fragmento se respeta
- [ ] No hay memory leaks con las decoraciones acumuladas
- [ ] Tests unitarios para el modo detalle
- [ ] Tests de integración para flujo completo con preguntas

---

## Prioridad de Implementación

1. **Historia Principal primero** (debe estar 100% completa)
2. **Ask for Detail - Básico** (una pregunta, una respuesta)
3. **Iteración de preguntas** (múltiples preguntas)
4. **Navegación en modo detalle** (opcional, puede ser fase 3)
5. **Exportar/Guardar** (opcional, fase futura)

---

## Notas de Implementación

### Consideraciones UX:

- El modo detalle debe sentirse como una "pausa natural" en el estudio
- Las respuestas deben ser claras y concisas (evitar wall of text)
- El usuario debe tener control total (salir del detalle cuando quiera)
- Indicadores visuales claros de en qué modo está (walkthrough vs detalle)

### Consideraciones Técnicas:

- Las decoraciones de detalle deben coexistir con la explicación general
- Gestión cuidadosa de la memoria con múltiples decoraciones
- El historial de preguntas puede crecer mucho (considerar límite global)
- ClaudeService debe manejar rate limiting (muchas preguntas seguidas)
- Caché opcional para preguntas repetidas en diferentes fragmentos
