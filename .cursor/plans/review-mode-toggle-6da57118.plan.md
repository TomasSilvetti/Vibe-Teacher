<!-- 6da57118-e2b9-40b0-8ddc-76a2b2d5193f 9246c95e-23fe-42d8-a747-e40d83e39f5d -->
# Plan: Implementación de Review Mode Toggle en Sidebar

## Objetivo

Agregar un toggle de "Review Mode" en el sidebar que controle la detección de código generado por IA y la creación de preguntas. Este modo será mutuamente excluyente con "Study Walkthrough".

## Cambios a Realizar

### 1. Actualizar `SidebarProvider.ts`

**Archivo:** `src/ui/sidebar/SidebarProvider.ts`

- Agregar propiedad `isReviewModeEnabled: boolean = false` (línea ~16)
- Agregar handler `handleToggleReviewMode()` similar a `handleToggleStudyWalkthrough()` (después de línea 97)
- En el método `resolveWebviewView`, agregar case para `'toggleReviewMode'` en el switch (línea ~56)
- Actualizar `sendStateUpdate()` para incluir el estado de review mode en el mensaje (línea ~160)
- Implementar lógica de exclusión mutua:
  - Al activar Review Mode → desactivar Study Walkthrough
  - Al activar Study Walkthrough → desactivar Review Mode
- Por defecto al activar la extensión, activar Study Walkthrough automáticamente

### 2. Actualizar HTML del Sidebar

**Archivo:** `src/ui/sidebar/SidebarProvider.ts` (método `getHtmlContent`)

**Agregar sección de Review Mode después de la línea 623 (después del toggle principal):**

```html
<div class="review-container" id="reviewContainer" style="display: none;">
    <div class="review-header">
        <span class="toggle-label">Review Mode</span>
        <button class="review-toggle" id="reviewToggle" disabled>
            <div class="review-slider"></div>
        </button>
    </div>
    <div class="toggle-description">
        Detecta código generado por IA y hace preguntas sobre él
    </div>
</div>
```

**Agregar estilos CSS para review-container** (después de línea 594):

- `.review-container` - similar a `.walkthrough-container`
- `.review-toggle` - similar a `.walkthrough-toggle` pero con gradiente morado (#9333ea)
- `.review-slider` - similar a `.walkthrough-slider`

### 3. Actualizar JavaScript del Sidebar

**Archivo:** `src/ui/sidebar/SidebarProvider.ts` (sección `<script>`)

**Línea ~721:** Agregar referencias a elementos DOM:

```javascript
const reviewContainer = document.getElementById('reviewContainer');
const reviewToggle = document.getElementById('reviewToggle');
```

**Línea ~760:** Agregar event listener:

```javascript
reviewToggle.addEventListener('click', () => {
    vscode.postMessage({ type: 'toggleReviewMode' });
});
```

**En función `updateUI()` (línea ~779):**

- Si `isActive === true`: mostrar `reviewContainer` y habilitar `reviewToggle`
- Si `isActive === false`: ocultar `reviewContainer` y deshabilitar `reviewToggle`
- Actualizar clase `active` del toggle según `data.reviewMode.isEnabled`

### 4. Conectar Review Mode con AICodeDetector

**Archivo:** `src/extension.ts`

**Modificar el handler `aiCodeDetector.onAICodeDetected` (línea ~164):**

- Verificar si Review Mode está activo antes de crear challenge
- Si Review Mode está desactivado, ignorar la detección

**Agregar método público en `SidebarProvider`:**

- `isReviewModeEnabled(): boolean` para consultar el estado

### 5. Modificar AICodeDetector

**Archivo:** `src/services/analyzer/AICodeDetector.ts`

- Agregar callback opcional para verificar si Review Mode está activo
- En métodos de detección, verificar estado de Review Mode antes de emitir eventos
- Método `setReviewModeChecker(checker: () => boolean)` similar a `setActiveChallengeChecker`

### 6. Lógica de Activación Inicial

**Archivo:** `src/extension.ts`

- En el listener `stateManager.onStateChange` (línea ~201)
- Cuando la extensión se active (`isActive === true`), activar automáticamente Study Walkthrough
- Asegurar que Review Mode esté desactivado por defecto

## Flujo de Funcionamiento

1. **Extensión Inactiva:**

   - Review Mode toggle: visible pero deshabilitado
   - Study Walkthrough toggle: visible pero deshabilitado

2. **Extensión Activa:**

   - Ambos toggles se habilitan
   - Study Walkthrough se activa automáticamente
   - Review Mode permanece desactivado

3. **Activar Review Mode:**

   - Study Walkthrough se desactiva automáticamente
   - AICodeDetector comienza a detectar y crear preguntas

4. **Activar Study Walkthrough:**

   - Review Mode se desactiva automáticamente
   - StudyWalkthroughDetector comienza a acumular fragmentos

## Archivos Impactados

- `src/ui/sidebar/SidebarProvider.ts` (principal)
- `src/extension.ts` (conexión de lógica)
- `src/services/analyzer/AICodeDetector.ts` (verificación de modo)

### To-dos

- [ ] Agregar propiedades y métodos de Review Mode en SidebarProvider.ts
- [ ] Agregar sección HTML y estilos CSS para Review Mode en el sidebar
- [ ] Agregar event listeners y lógica de actualización en JavaScript del sidebar
- [ ] Conectar Review Mode con AICodeDetector en extension.ts
- [ ] Agregar verificación de Review Mode en AICodeDetector
- [ ] Implementar activación automática de Study Walkthrough al iniciar extensión