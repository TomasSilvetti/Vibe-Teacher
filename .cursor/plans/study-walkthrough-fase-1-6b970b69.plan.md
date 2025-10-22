<!-- 6b970b69-3743-416e-98be-0b864ec4ade8 1f4303ad-f435-46ff-bc75-c97062bb468b -->
# Plan: Implementación Fase 1 - Study Walkthrough

## Objetivo

Implementar el detector de fragmentos AI, la acumulación de fragmentos, el contador visual en el sidebar y el botón "Iniciar estudio".

## Componentes a crear

### 1. Tipos y estructuras de datos

**Archivo**: `src/types/StudyWalkthrough.ts`

- Enum `StudyWalkthroughState` (INACTIVE, DETECTING, WALKTHROUGH_ACTIVE)
- Enum `VibeTeacherMode` (REVIEW, STUDY_WALKTHROUGH) - Modos mutuamente excluyentes
- Interface `CodeFragment` con campos: id, filePath, startLine, endLine, content, timestamp, language, explanation?
- Interface `WalkthroughSession` con fragments[], currentIndex, state, startedAt?

### 2. Detector de fragmentos

**Archivo**: `src/services/study/StudyWalkthroughDetector.ts`

- Basado en la lógica de `AICodeDetector.ts`
- Escuchar eventos: `onDidChangeTextDocument`, `onDidCreateFiles`, `onDidSaveTextDocument`
- Aplicar heurísticas: >5 líneas, contenido sustancial
- **IMPORTANTE**: Almacenar TODOS los fragmentos (no selección aleatoria como AICodeDetector)
- Implementar lógica de agrupación inteligente: fragmentos en mismo archivo y líneas cercanas (delta < 5)
- Filtrar fragmentos pequeños (<3 líneas)
- Emitir evento cuando se detectan cambios en el contador

### 3. Actualización del Sidebar

**Archivo**: `src/ui/sidebar/SidebarProvider.ts`

- Agregar nueva sección "Study Walkthrough" en HTML
- Toggle para activar/desactivar detección
- Contador de fragmentos detectados ("X fragmentos detectados")
- Botón "Iniciar estudio (X pasos)" visible cuando hay fragmentos
- Escuchar mensajes: `toggleStudyWalkthrough`, `startWalkthrough`

### 4. Integración en Extension

**Archivo**: `src/extension.ts`

- Inicializar `StudyWalkthroughDetector`
- Suscribir al evento de detección para actualizar sidebar
- Registrar comandos: `vibeteacher.toggleStudyWalkthrough`, `vibeteacher.startWalkthrough`
- Conectar detector con sidebar para actualizaciones en tiempo real

## Flujo de trabajo

1. Usuario activa toggle "Study Walkthrough" en sidebar
2. `StudyWalkthroughDetector` comienza a escuchar cambios en archivos
3. Por cada cambio detectado:

- Aplicar heurísticas de detección
- Almacenar fragmento si cumple criterios
- Aplicar agrupación inteligente
- Actualizar contador en sidebar

4. Usuario ve contador actualizándose en tiempo real
5. Cuando hay fragmentos, el botón "Iniciar estudio" se habilita
6. Usuario puede desactivar toggle para detener detección

## Detalles técnicos clave

- Usar `vscode.EventEmitter` para comunicar cambios entre componentes
- Persistir estado del toggle en `context.workspaceState`
- El detector debe respetar archivos excluidos (.md, .json, .txt, etc.)
- Implementar algoritmo de agrupación: combinar fragmentos del mismo archivo con delta de líneas < 5
- No interferir con `AICodeDetector` existente (independencia total)

## Archivos a modificar

- `src/ui/sidebar/SidebarProvider.ts` - Agregar sección Study Walkthrough
- `src/extension.ts` - Registrar detector y comandos

## Archivos a crear

- `src/types/StudyWalkthrough.ts` - Tipos e interfaces
- `src/services/study/StudyWalkthroughDetector.ts` - Detector de fragmentos

### To-dos

- [ ] Crear archivo de tipos StudyWalkthrough.ts con enums, interfaces y estructuras de datos
- [ ] Implementar StudyWalkthroughDetector con detección, acumulación y agrupación de fragmentos
- [ ] Actualizar SidebarProvider con sección Study Walkthrough, toggle y contador
- [ ] Integrar detector en extension.ts y registrar comandos necesarios