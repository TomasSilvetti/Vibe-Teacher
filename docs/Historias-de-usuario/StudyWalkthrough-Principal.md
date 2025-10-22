# Historia de Usuario: Study Walkthrough - Funcionalidad Principal

## Descripción General

El usuario puede estudiar paso a paso todas las implementaciones que generó una IA en su código, con explicaciones contextuales y navegación secuencial.

---

## Flujo Principal

### 1. Activación de Detección

**Como** desarrollador que usa IA para generar código  
**Quiero** activar el modo "study walkthrough"
**Para** que VibeTeacher capture todos los cambios que la IA implemento en el codigo mientras el usuario esta trabajando en el proyecto

#### Criterios de Aceptación:

- [ ] En el sidebar existe una nueva sección "Study Walkthrough"
- [ ] Hay un toggle/switch para "Activar Study Walkthrough"
- [ ] Al activar el toggle, VibeTeacher comienza a detectar cambios de código
- [ ] Aparece un contador visual que muestra "X fragmentos detectados"
- [ ] El contador se actualiza en tiempo real mientras la IA genera código
- [ ] La detección NO interrumpe al usuario (sin popups, sin preguntas)

#### Detalles Técnicos:

- Crear `StudyWalkthroughDetector.ts` basado en la lógica de `AICodeDetector.ts`
- Escuchar eventos: `onDidChangeTextDocument`, `onDidCreateFiles`, `onDidSaveTextDocument`
- Aplicar heurísticas similares (>5 líneas, contenido sustancial)
- Almacenar TODOS los fragmentos detectados (no seleccionar aleatoriamente)
- Estado: `DETECTING` mientras el toggle está activo

---

### 2. Acumulación de Fragmentos

**Como** usuario con el modo de detección activo  
**Quiero** que se capturen todos los cambios de código generados por IA  
**Para** poder estudiarlos después sin perder ninguno

#### Criterios de Aceptación:

- [ ] Cada fragmento detectado se almacena con:
  - `filePath`: Ruta del archivo
  - `startLine`: Línea inicial
  - `endLine`: Línea final
  - `content`: Contenido del fragmento
  - `timestamp`: Momento de detección
  - `language`: Lenguaje de programación
- [ ] Los fragmentos se ordenan cronológicamente
- [ ] Fragmentos en el mismo archivo y cercanos en líneas se agrupan automáticamente
- [ ] Fragmentos muy pequeños (<3 líneas) se ignoran o combinan
- [ ] El contador en sidebar refleja la cantidad final de "pasos"

#### Detalles Técnicos:

- Implementar lógica de agrupación inteligente
- Crear estructura de datos para almacenar sesión de walkthrough
- Algoritmo de combinación de fragmentos cercanos (delta de líneas < 5)
- Filtrado de fragmentos insignificantes

---

### 3. Inicio del Study Walkthrough

**Como** usuario que terminó de recibir código de la IA  
**Quiero** iniciar el estudio paso a paso  
**Para** entender cada implementación en contexto

#### Criterios de Aceptación:

- [ ] Botón "Start Walkthrough" visible y activo en el sidebar cuando hay fragmentos detectados
- [ ] El botón muestra "Iniciar estudio (X pasos)"
- [ ] Al hacer click:
  - Se detiene la detección automática
  - Se abre el archivo del primer fragmento
  - El editor se posiciona en ese fragmento
  - Las líneas del fragmento que se explicara se resaltan visualmente (color violeta de VibeTeacher)
  - Aparece una explicación del código resaltado en un comentario temporal en el codigo (formato: "// 📚 VibeTeacher: ...", color violeta)
- [ ] La interfaz cambia a modo "Walkthrough Activo"
- [ ] Se muestran controles de navegación: "Next", "Previous", "Finish Walkthrough"
- [ ] Indicador de progreso: "Paso 1 de N"

#### Detalles Técnicos:

- Crear `StudyWalkthroughManager.ts` para gestionar la sesión activa
- Usar `DecorationManager.ts` para resaltar código
- Integrar con `ClaudeService.ts` para generar explicación del fragmento
- Estado: cambiar a `WALKTHROUGH_ACTIVE`
- Índice de navegación: iniciar en 0

---

### 4. Generación de Explicaciones con IA

**Como** usuario estudiando un fragmento  
**Quiero** recibir una explicación clara y contextual  
**Para** entender qué hace el código y por qué

#### Criterios de Aceptación:

- [ ] Para cada fragmento, ClaudeService genera una explicación que incluye:
  - Qué hace el código
  - Por qué es necesario
  - Conceptos clave involucrados
  - Relación con otros fragmentos (si aplica)
- [ ] La explicación se muestra como comentario temporal en el código
- [ ] El comentario usa un formato distintivo (ej: `// 📚 VibeTeacher: ...`)
- [ ] La explicación tiene un máximo de 5-7 líneas para no saturar
- [ ] Se resaltan las lineas de codigo del fragmento que sean relevantes para la explicacion (color violeta de VibeTeacher)

#### Detalles Técnicos:

- Prompt a ClaudeService con contexto:
  - Contenido del fragmento
  - Lenguaje de programación
  - Archivo completo (para contexto)
  - Objetivo: explicación educativa concisa
- Sistema de decoraciones para mostrar comentarios temporales y reslatados de codigo (color violeta de VibeTeacher)


---

### 5. Navegación Secuencial

**Como** usuario en modo walkthrough  
**Quiero** navegar entre fragmentos fácilmente  
**Para** estudiar en mi propio ritmo

#### Criterios de Aceptación:

- [ ] Botón "Next" avanza al siguiente fragmento:
  - Limpia resaltado actual
  - Remueve explicación anterior
  - Abre el siguiente archivo (si cambió)
  - Resalta nuevo codigo relevante del fragmento
  - Genera y muestra nueva explicación en un comentario temporal en el codigo (formato: "// 📚 VibeTeacher: ...", color violeta)
  - Actualiza contador: "Paso 2 de N"
- [ ] Botón "Previous" retrocede al fragmento anterior:
  - Funcionalidad similar a "Next" pero en reversa
  - Puede reutilizar explicación ya generada (opcional)
- [ ] Atajo de teclado para "Next" (ej: `Ctrl+Shift+N`)
- [ ] Atajo de teclado para "Previous" (ej: `Ctrl+Shift+P`)
- [ ] Al llegar al último fragmento, "Next" se deshabilita
- [ ] Al estar en el primer fragmento, "Previous" se deshabilita

#### Detalles Técnicos:

- Gestión de índice de navegación en `StudyWalkthroughManager`
- Limpieza de decoraciones antes de aplicar nuevas
- Comandos de VS Code para atajos de teclado
- Control de límites del array de fragmentos

---

### 6. Finalización del Walkthrough

**Como** usuario que terminó de estudiar  
**Quiero** finalizar la sesión de estudio  
**Para** volver al modo normal de VibeTeacher

#### Criterios de Aceptación:

- [ ] Botón "Finish Walkthrough" visible en todo momento durante el estudio
- [ ] Al hacer click:
  - Se limpian todos los resaltados
  - Se remueven todas las explicaciones temporales
  - Se vuelve al estado `DETECTING` 
  - El sidebar vuelve a mostrar el toggle para activar/desactivar el Study Walkthrough
  - Se limpia el contador de fragmentos detectados
- [ ] Mensaje de confirmación: "¿Finalizar estudio? Se perderán los fragmentos detectados"


#### Detalles Técnicos:

- Método de limpieza completa en `StudyWalkthroughManager`
- Confirmación con `vscode.window.showWarningMessage`
- Reset de estado a inicial
- Opcional: Persistir estadísticas de la sesión

---

## Componentes a Crear/Modificar

### Nuevos Archivos:

1. `src/services/study/StudyWalkthroughDetector.ts` - Detección y acumulación de fragmentos
2. `src/services/study/StudyWalkthroughManager.ts` - Gestión de sesión activa y navegación
3. `src/types/StudyWalkthrough.ts` - Tipos e interfaces

### Archivos a Modificar:

1. `src/ui/sidebar/SidebarProvider.ts` - Agregar sección Study Walkthrough
2. `src/extension.ts` - Registrar comandos y servicios
3. `src/services/llm/ClaudeService.ts` - Agregar método para generar explicaciones

---

## Estados del Sistema

```typescript
enum StudyWalkthroughState {
  INACTIVE, // Toggle apagado, no detecta nada
  DETECTING, // Acumulando fragmentos en background
  WALKTHROUGH_ACTIVE, // Navegando paso a paso (fase 1 completa)
}
```

---

## Estructura de Datos

```typescript
interface CodeFragment {
  id: string;
  filePath: string;
  startLine: number;
  endLine: number;
  content: string;
  timestamp: Date;
  language: string;
  explanation?: string; // Generada por ClaudeService
}

interface WalkthroughSession {
  fragments: CodeFragment[];
  currentIndex: number;
  state: StudyWalkthroughState;
  startedAt?: Date;
}
```

---

## Mockups de UI (Sidebar)

### Modo Detección:

```
┌─────────────────────────────────┐
│  📚 Study Walkthrough           │
├─────────────────────────────────┤
│                                 │
│  Detectar fragmentos  [●] ON   │
│                                 │
│  📊 Fragmentos detectados: 8    │
│                                 │
│  [  Iniciar estudio (8 pasos) ]│
│                                 │
└─────────────────────────────────┘
```

### Modo Walkthrough Activo:

```
┌─────────────────────────────────┐
│  📚 Study Walkthrough           │
├─────────────────────────────────┤
│                                 │
│  📍 Paso 3 de 8                 │
│                                 │
│  📄 UserService.ts              │
│     Líneas 45-62                │
│                                 │
│  [  ← Previous ]  [  Next →  ] │
│                                 │
│  [    Finish Walkthrough    ]   │
│                                 │
└─────────────────────────────────┘
```

---

## Definición de Terminado (DoD)

- [ ] El usuario puede activar/desactivar la detección de fragmentos
- [ ] Los fragmentos se detectan y acumulan correctamente
- [ ] El contador muestra la cantidad correcta de fragmentos
- [ ] El botón "Start Walkthrough" funciona e inicia la navegación
- [ ] Cada fragmento se resalta correctamente en el editor
- [ ] ClaudeService genera explicaciones relevantes para cada fragmento
- [ ] Los botones Next/Previous navegan correctamente
- [ ] Los atajos de teclado funcionan
- [ ] El botón "Finish Walkthrough" limpia todo correctamente
- [ ] No hay conflictos con la funcionalidad de pausas educativas existente
- [ ] Tests unitarios para detector y manager
- [ ] Tests de integración para el flujo completo

---

## Notas de Implementación

### Prioridad de tareas:

1. **Fase 1**: Detector + Acumulación + Contador UI
2. **Fase 2**: Manager + Navegación básica (Next/Previous)
3. **Fase 3**: Integración con ClaudeService para explicaciones
4. **Fase 4**: Resaltado visual + Comentarios temporales
5. **Fase 5**: Atajos de teclado + Pulido UI

### Consideraciones:

- Mantener independencia total con `AICodeDetector` existente
- basarse en la logica de `DecorationManager` para consistencia visual
- El sistema debe ser robusto ante archivos eliminados/modificados externamente
- Considerar límite máximo de fragmentos (ej: 20) para evitar sesiones muy largas
