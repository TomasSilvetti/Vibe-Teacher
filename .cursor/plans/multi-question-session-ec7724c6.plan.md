<!-- ec7724c6-16b0-47f0-a84d-ea42f89a4c2c f394a6bf-95fa-4c25-ba3f-5c747d58b28e -->
# Plan: Sistema de Sesiones con Múltiples Preguntas

## Problema Identificado

El sistema actual genera una pregunta inmediatamente después de detectar código IA, y al guardar el archivo con la respuesta, puede detectar nuevamente cambios y crear un bucle infinito. Necesitamos:

1. Controlar cuántas preguntas se generan por sesión
2. Acumular fragmentos de múltiples archivos antes de generar preguntas
3. Priorizar preguntas en archivos diferentes

## Arquitectura de la Solución

### 1. Nueva Configuración en Sidebar (questionsPerSession)

**Archivo**: `src/ui/sidebar/SidebarProvider.ts`

- **Modo de generación** (NUEVO - Radio buttons):
  - Automática: Genera preguntas automáticamente después de 3s de inactividad
  - Manual: Espera a que el usuario haga click en botón "Generar Preguntas"
  - Config: `vibeteacher.questionGenerationMode` ("automatic" | "manual")
  - Default: "automatic"

- **Cantidad de preguntas** (Select dropdown):
  - "Baja" = 1 pregunta por sesión
  - "Media" = 2 preguntas por sesión  
  - "Alta" = 3 preguntas por sesión
  - Config: `vibeteacher.questionsPerSession` ("low" | "medium" | "high")
  - Default: "medium" (2 preguntas)

- **Botón dinámico** (solo visible en modo Manual):
  - "🎯 Generar Preguntas" + contador de fragmentos acumulados
  - Deshabilitado si no hay fragmentos
  - Al hacer click: Inicia sesión de preguntas
  - Muestra estado: "Esperando cambios de IA..." cuando no hay fragmentos

**Archivo**: `package.json`

- Agregar `vibeteacher.questionGenerationMode`: "automatic" | "manual" (default: "automatic")
- Agregar `vibeteacher.questionsPerSession`: "low" | "medium" | "high" (default: "medium")

### 2. Sistema de Acumulación de Fragmentos (Basado en File Save)

**Archivo**: `src/services/analyzer/AICodeDetector.ts`

**Cambios principales**:

- Detectar cambios incrementales durante la escritura de la IA (2s de inactividad = archivo estable)
- Cuando el archivo se guarda (`onDidSaveTextDocument`), confirmar que la sesión IA terminó
- Solo ENTONCES acumular el fragmento en `QuestionSessionManager`
- NO emitir eventos directos; en su lugar, enviar fragmentos al gestor de sesiones

**Nueva estructura de datos**:

```typescript
interface CodeFragment {
  insertion: AICodeInsertion;
  filePath: string;
  timestamp: Date;
  used: boolean; // marca si ya se usó en esta sesión
}
```

**Flujo mejorado**:

1. `onDidChangeTextDocument` → resetea timer de estabilización (2s)
2. Luego de 2s sin cambios → archivo se considera estable
3. `onDidSaveTextDocument` dispara → CONFIRMACIÓN de que IA terminó
4. Acumular fragmento en `QuestionSessionManager`
5. `QuestionSessionManager` inicia sesión cuando se ha acumulado suficiente tiempo sin nuevos archivos

**Beneficio**: Elimina el timer arbitrario de 5s y se sincroniza con eventos reales del editor

### 3. Gestor de Sesiones de Preguntas

**Nuevo archivo**: `src/services/quiz/QuestionSessionManager.ts`

Responsabilidades:

- Mantener pool de fragmentos acumulados
- Controlar cuántas preguntas se han hecho en la sesión actual
- Seleccionar el próximo fragmento siguiendo las reglas:

  1. Priorizar archivos diferentes al último usado
  2. Si no hay archivos diferentes, usar el mismo archivo (si tiene más fragmentos)
  3. Si no hay suficientes fragmentos, notificar al usuario

**Métodos principales**:

- `addFragment(insertion: AICodeInsertion)`: agregar fragmento al pool
- `startSession()`: iniciar nueva sesión de preguntas
- `getNextFragment()`: obtener siguiente fragmento según prioridad
- `completeQuestion()`: marcar pregunta completada y decidir si continuar
- `endSession()`: limpiar sesión actual

### 4. Integración en Extension

**Archivo**: `src/extension.ts`

**Flujo actualizado**:

1. `AICodeDetector` detecta código → acumula en `QuestionSessionManager`
2. Cuando se completa el timeout de sesión (5s), `QuestionSessionManager.startSession()` se ejecuta
3. Se obtiene el primer fragmento y se crea la primera pregunta
4. Al completar/validar pregunta → `QuestionSessionManager.completeQuestion()`:

   - Incrementa contador de preguntas respondidas
   - Si `questionsAnswered < questionsPerSession`:
     - Obtiene siguiente fragmento (priorizando archivo diferente)
     - Redirige al archivo del fragmento
     - Crea nueva pregunta inmediatamente
   - Si no hay más fragmentos disponibles:
     - Muestra notificación: "Solo se pudieron generar X preguntas (solo X fragmentos detectados)"
     - Termina sesión
   - Si se alcanzó el límite de preguntas:
     - Termina sesión exitosamente

### 5. Prevención del Bucle Infinito

**Mejoras en**: `src/services/analyzer/AICodeDetector.ts`

- El método `isVibeTeacherComment()` ya existe (línea 549) pero necesita mejora
- Agregar verificación más robusta en `isAIGeneratedFile()` para detectar archivos que ya tienen preguntas activas
- No emitir eventos durante una sesión activa de preguntas

**Nuevo estado en StateManager**: `src/core/config/StateManager.ts`

- Agregar flag: `isQuestionSessionActive: boolean`
- Cuando hay sesión activa, `AICodeDetector` NO debe procesar nuevos cambios

## Archivos a Modificar

1. ✅ `package.json` - Nueva configuración
2. ✅ `src/ui/sidebar/SidebarProvider.ts` - UI para configuración
3. ✅ `src/services/quiz/QuestionSessionManager.ts` - NUEVO archivo
4. ✅ `src/services/analyzer/AICodeDetector.ts` - Modificar acumulación
5. ✅ `src/extension.ts` - Integrar session manager
6. ✅ `src/core/config/StateManager.ts` - Agregar estado de sesión
7. ✅ `src/services/quiz/AnnotationChallenge.ts` - Notificar al session manager al completar

## Casos Edge a Manejar

1. **Usuario configura 3 preguntas pero solo hay 1 fragmento**: Mostrar 1 pregunta + notificación
2. **Usuario responde incorrectamente**: NO avanzar a la siguiente pregunta, permitir reintentar
3. **Usuario skipea una pregunta**: Contar como pregunta completada y avanzar a la siguiente
4. **Múltiples archivos modificados simultáneamente**: Selección aleatoria priorizando diversidad

## Validaciones

- Si `questionsPerSession` no está configurado, usar default "medium" (2)
- Si pool de fragmentos está vacío al intentar continuar sesión, terminar sesión gracefully
- Prevenir que `AICodeDetector` detecte las preguntas insertadas por VibeTeacher

### To-dos

- [ ] Agregar configuración de preguntas por sesión en el sidebar (select con opciones Low/Medium/High)
- [ ] Agregar nueva configuración questionsPerSession en package.json
- [ ] Crear QuestionSessionManager para gestionar pool de fragmentos y lógica de selección
- [ ] Agregar flag isQuestionSessionActive en StateManager para prevenir detecciones durante sesión activa
- [ ] Modificar AICodeDetector para enviar fragmentos a SessionManager en lugar de emitir eventos directos
- [ ] Actualizar extension.ts para orquestar el flujo de sesiones de preguntas consecutivas
- [ ] Implementar navegación automática entre archivos al mostrar preguntas consecutivas
- [ ] Actualizar AnnotationChallenge para notificar a SessionManager al completar/skipear pregunta
- [ ] Implementar manejo de casos edge (fragmentos insuficientes, respuestas incorrectas, etc.)
- [ ] Probar el sistema completo con múltiples archivos modificados y diferentes configuraciones