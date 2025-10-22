<!-- 034b6a5c-b5a1-406c-a705-8fad87762770 94fa17eb-acee-41ff-adea-54ad6ac91f93 -->
# Plan: Configuración y Modo Manual de Preguntas

## Cambios en el Sidebar (SidebarProvider.ts)

### 1. Agregar botón de configuraciones en el header

- Añadir un ícono de engranaje (⚙️) al lado del logo en el header
- El botón debe alternar la visibilidad de la sección de configuración (`configSection`)
- Añadir estilos CSS para el botón de configuración

### 2. Crear sección para generar pregunta manual

- Nueva sección visible entre el header y el toggle de activación
- Solo visible cuando `questionGenerationMode === 'manual'`
- Debe incluir:
  - Título explicativo
  - Botón para generar pregunta manualmente
  - Mensaje indicando cuántos fragmentos hay guardados (pendientes)
  - Estado deshabilitado si no hay fragmentos guardados o si la extensión está inactiva

### 3. Actualizar HTML del sidebar

Modificar `getHtmlContent()` para incluir:

```html
<!-- En el header, agregar botón de config -->
<button class="config-button" id="configButton">⚙️</button>

<!-- Nueva sección de pregunta manual -->
<div class="manual-question-section" id="manualQuestionSection" style="display: none;">
  <div class="section-title">Generar Pregunta</div>
  <p class="description">...</p>
  <button class="generate-question-button" id="generateQuestionButton">
    📝 Generar Pregunta
  </button>
  <div class="fragments-info" id="fragmentsInfo">
    Fragmentos guardados: <span id="fragmentCount">0</span>
  </div>
</div>
```

### 4. Agregar estilos CSS

- `.config-button` - botón pequeño de engranaje
- `.manual-question-section` - sección para modo manual
- `.generate-question-button` - botón para generar pregunta
- `.fragments-info` - información de fragmentos

### 5. Lógica JavaScript en el webview

- Event listener para el botón de configuración (toggle visibility)
- Event listener para el botón de generar pregunta manual
- Enviar mensaje al backend: `{ type: 'generateManualQuestion' }`
- Actualizar UI según el modo y cantidad de fragmentos

### 6. Handler de mensajes en TypeScript

Añadir nuevo case en `onDidReceiveMessage`:

```typescript
case 'generateManualQuestion':
  await this.handleGenerateManualQuestion();
  break;
case 'toggleConfig':
  // No es necesario, solo UI
  break;
```

## Cambios en Extension.ts

### 7. Registrar comando para generar pregunta manual

```typescript
const generateManualQuestionCommand = vscode.commands.registerCommand(
  'vibeteacher.generateManualQuestion',
  async () => {
    // Verificar modo manual
    // Obtener siguiente fragmento
    // Crear challenge
  }
);
```

### 8. Modificar lógica de QuestionSessionManager

- En modo manual, NO disparar automáticamente `onNextFragmentReady`
- Guardar fragmentos en cola pero esperar trigger manual
- Agregar método público `triggerManualQuestion()` para generar bajo demanda

## Cambios en QuestionSessionManager.ts

### 9. Agregar propiedad para rastrear modo

```typescript
private isManualMode(): boolean {
  const config = vscode.workspace.getConfiguration('vibeteacher');
  return config.get('questionGenerationMode') === 'manual';
}
```

### 10. Modificar método de procesamiento de fragmentos

- Si `isManualMode()`, solo acumular fragmentos sin generar pregunta
- Añadir método público:
```typescript
public async triggerManualQuestion(): Promise<void> {
  if (!this.isManualMode()) return;
  // Obtener siguiente fragmento y disparar evento
}

public getFragmentCount(): number {
  return this.sessionFragments.length;
}
```


### 11. Actualizar mensaje de estado a sidebar

- Incluir `fragmentCount` en el mensaje `stateUpdate`
- El sidebar mostrará este contador en modo manual

## Archivos a Modificar

1. **src/ui/sidebar/SidebarProvider.ts** (líneas 146-717)

   - Añadir botón config en header
   - Añadir sección manual
   - Añadir estilos CSS
   - Añadir lógica JS
   - Handler `handleGenerateManualQuestion()`

2. **src/extension.ts** (líneas 1-215)

   - Registrar comando `generateManualQuestion`
   - Conectar con QuestionSessionManager

3. **src/services/quiz/QuestionSessionManager.ts**

   - Añadir lógica para modo manual
   - Métodos `triggerManualQuestion()` y `getFragmentCount()`
   - Modificar lógica de auto-trigger según modo

## Flujo de Funcionamiento

**Modo Automático (actual):**

1. AI genera código → se detecta → se acumula fragmento
2. Después de 3s de inactividad → se genera pregunta automáticamente

**Modo Manual (nuevo):**

1. AI genera código → se detecta → se acumula fragmento
2. Usuario ve contador de fragmentos en sidebar
3. Usuario hace clic en "Generar Pregunta"
4. Sistema elige fragmento aleatorio y genera pregunta

### To-dos

- [ ] Modificar HTML del sidebar para agregar botón de configuración en header y sección de pregunta manual
- [ ] Añadir estilos CSS para botón de configuración, sección manual y botón de generar pregunta
- [ ] Implementar lógica JavaScript en webview para manejar eventos de configuración y generación manual
- [ ] Crear handler handleGenerateManualQuestion() en SidebarProvider y actualizar sendStateUpdate() para incluir fragmentCount
- [ ] Modificar QuestionSessionManager para soportar modo manual: añadir métodos triggerManualQuestion() y getFragmentCount(), y lógica para no auto-generar en modo manual
- [ ] Registrar comando vibeteacher.generateManualQuestion en extension.ts y conectar con QuestionSessionManager
- [ ] Probar el flujo completo: alternar modo, acumular fragmentos, generar pregunta manual, y verificar que modo automático sigue funcionando