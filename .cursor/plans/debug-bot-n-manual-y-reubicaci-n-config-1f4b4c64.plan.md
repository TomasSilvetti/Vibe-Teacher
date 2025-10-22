<!-- 1f4b4c64-8e34-4d61-a248-c212d3827f55 1afd98e9-e271-4499-80ff-9256dda7b20f -->
# Plan: Debug Botón Manual y Reubicación de Configuración

## Problema 1: Botón "Generar Preguntas" no se muestra en modo manual

### Análisis del código actual

En `src/ui/sidebar/SidebarProvider.ts`, el botón se controla con esta lógica JavaScript (líneas 820-831):

```javascript
// Show/hide manual question section based on mode and fragments
if (config.questionGenerationMode === 'manual' && isActive) {
    manualQuestionSection.style.display = 'block';
    const fragmentCount = stats ? (stats.fragmentCount || 0) : 0;
    fragmentCountElement.textContent = fragmentCount;
    generateQuestionButton.disabled = (fragmentCount === 0);
} else {
    manualQuestionSection.style.display = 'none';
}
```

### Posibles causas del problema

1. **La configuración no se está leyendo correctamente**: El valor de `config.questionGenerationMode` podría no estar llegando como 'manual'
2. **El estado `isActive` es false**: Si la extensión no está activa, el botón no se muestra
3. **Stats no incluye `fragmentCount`**: La propiedad `stats.fragmentCount` podría ser undefined
4. **El mensaje `stateUpdate` no se envía al cambiar la configuración**: La actualización no se propaga correctamente

### Requisito importante: Visibilidad del botón

**El botón debe ser SIEMPRE VISIBLE cuando:**

- El modo de generación está configurado como "manual"
- La extensión está activa

**El botón debe estar:**

- ✅ **Visible y habilitado** cuando hay fragmentos disponibles (fragmentCount > 0)
- ✅ **Visible pero deshabilitado** cuando NO hay fragmentos disponibles (fragmentCount = 0)
- ❌ **Oculto** solo cuando el modo es "automático" o la extensión está inactiva

Esto permite al usuario ver que la funcionalidad existe, incluso si aún no ha acumulado fragmentos.

### Pasos de debugging

1. **Agregar logs detallados en el JavaScript del webview** para verificar:

   - Valor de `config.questionGenerationMode`
   - Valor de `isActive`
   - Valor de `stats.fragmentCount`
   - Si se está ejecutando el bloque de código correcto

2. **Verificar que `sendStateUpdate()` se llama correctamente** después de cambiar la configuración

3. **Confirmar que `getFragmentCount()` retorna valores correctos** desde `QuestionSessionManager`

4. **Revisar la inicialización del webview** para asegurar que el estado inicial se carga correctamente

## Problema 2: Mover sección de configuraciones debajo del header

### Cambio requerido

Actualmente la sección de configuraciones está al final del sidebar. Se debe:

1. **Mover el HTML de la sección de configuración** (líneas 626-661 en `SidebarProvider.ts`) para que aparezca inmediatamente después del header (después de la línea 552)

2. **Cambiar la lógica de toggle** para que el botón ⚙️ en el header despliegue/oculte la sección que ahora estará justo debajo

3. **Ajustar estilos si es necesario** para que la transición visual sea fluida

### Estructura HTML esperada

```
Header (con logo y botón de configuración)
↓
Sección de Configuración (colapsable)
↓  
Toggle de activación
↓
Sección de generar pregunta manual
↓
Estadísticas
↓
Pregunta activa (si existe)
↓
Actividad reciente
```

## Archivos a modificar

- `src/ui/sidebar/SidebarProvider.ts`: Agregar logs de debugging, verificar flujo de actualización de estado, y reorganizar el HTML del webview

## Estrategia de implementación

1. **Fase 1: Debugging del botón manual**

   - Agregar logs extensivos en la función `updateUI` del JavaScript
   - Verificar que `fragmentCount` se envía correctamente en `sendStateUpdate()`
   - Probar el flujo completo: activar extensión → cambiar a manual → acumular fragmentos

2. **Fase 2: Reubicación de configuraciones**

   - Mover el bloque HTML de configuración después del header
   - Ajustar estilos si es necesario para la nueva posición
   - Probar el toggle de visibilidad

3. **Fase 3: Validación**

   - Verificar que ambos cambios funcionan correctamente
   - Revisar la experiencia de usuario en diferentes estados (activo/inactivo, con/sin fragmentos, modo manual/automático)

### To-dos

- [ ] Agregar logs detallados en la función updateUI del JavaScript para debuggear por qué no se muestra el botón en modo manual
- [ ] Verificar que getFragmentCount() retorna valores correctos y que se envía en el mensaje stateUpdate
- [ ] Asegurar que al cambiar a modo manual se actualiza inmediatamente el estado del sidebar
- [ ] Reorganizar el HTML del sidebar para que la sección de configuraciones aparezca debajo del header
- [ ] Probar el flujo completo: activar extensión → cambiar a manual → acumular fragmentos → ver botón → generar pregunta