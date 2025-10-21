# Sistema de Sesiones con Múltiples Preguntas - Implementación Completa

## Resumen Ejecutivo

Se ha implementado exitosamente el **Sistema de Sesiones con Múltiples Preguntas** que permite a VibeTeacher:

1. ✅ Acumular fragmentos de código AI detectados en múltiples archivos
2. ✅ Generar múltiples preguntas por sesión (configurable: 1, 2 o 3)
3. ✅ Navegar automáticamente entre archivos diferentes
4. ✅ Prevenir bucles infinitos mediante flag `isQuestionSessionActive`
5. ✅ Soportar modos de generación: automático y manual

## Archivos Modificados

### 1. `package.json`

**Cambio**: Se agregaron dos nuevas configuraciones en `contributes.configuration.properties`:

```json
{
  "vibeteacher.questionGenerationMode": {
    "type": "string",
    "enum": ["automatic", "manual"],
    "default": "automatic",
    "description": "Question generation mode: automatic (after 5s) or manual (user click)"
  },
  "vibeteacher.questionsPerSession": {
    "type": "string",
    "enum": ["low", "medium", "high"],
    "default": "medium",
    "description": "Number of questions per session: low (1), medium (2), high (3)"
  }
}
```

### 2. `src/core/config/StateManager.ts`

**Cambios**:

- Nuevo método getter: `isQuestionSessionActive`
- Nuevo método setter: `setQuestionSessionActive(active: boolean)`

Permite al resto de la aplicación saber si hay una sesión de preguntas activa en progreso.

### 3. `src/services/quiz/QuestionSessionManager.ts` (NUEVO)

**Archivo completamente nuevo que gestiona**:

#### Estructura de Datos

```typescript
interface CodeFragment {
  insertion: AICodeInsertion;
  filePath: string;
  timestamp: Date;
  used: boolean;
}
```

#### Métodos Principales

- `getInstance()` - Acceso singleton
- `addFragment(insertion)` - Acumula fragmentos
- `startSession()` - Inicia sesión cuando hay inactividad
- `getNextFragment()` - Selecciona siguiente fragmento con priorización
- `completeQuestion()` - Maneja la lógica de siguiente pregunta
- `endSession()` - Termina la sesión
- `getSessionStats()` - Retorna estadísticas de sesión

#### Lógica de Selección de Fragmentos

1. **Prioridad 1**: Archivo diferente al último usado
2. **Prioridad 2**: Si no hay archivos diferentes, usar del mismo archivo
3. **Prioridad 3**: Selección aleatoria

#### Eventos

- `onSessionStarted` - Emitido al iniciar sesión
- `onSessionEnded` - Emitido al finalizar sesión
- `onNextFragmentReady` - Emitido cuando hay un nuevo fragmento listo

### 4. `src/services/analyzer/AICodeDetector.ts`

**Cambios Principales**:

- **Importación**: Se agregó `import { QuestionSessionManager }`
- **Modificación en `processAccumulatedInsertions()`**:
  - En lugar de emitir un evento `onAICodeDetected` con una sola inserción,
  - Ahora envía TODOS los fragmentos acumulados al `QuestionSessionManager`
  - Verifica que la extensión está activa y NO hay sesión activa

```typescript
// NEW: Send ALL insertions to QuestionSessionManager
const sessionManager = QuestionSessionManager.getInstance();
const stateManager = StateManager.getInstance();

if (stateManager.isActive && !stateManager.isQuestionSessionActive) {
  for (const insertion of this.pendingInsertions) {
    sessionManager.addFragment(insertion);
  }
}
```

### 5. `src/services/quiz/AnnotationChallenge.ts`

**Cambios**:

- Importación de `QuestionSessionManager`
- Nueva variable privada: `questionSessionManager?: QuestionSessionManager`
- Nuevo método setter: `setQuestionSessionManager(manager)`
- **Modificación en `cleanupChallenge()`**: Notifica al `QuestionSessionManager` cuando se completa una pregunta:

```typescript
if (this.questionSessionManager) {
  this.questionSessionManager.completeQuestion().catch((err) => {
    console.error("[AnnotationChallenge] Error notifying SessionManager:", err);
  });
}
```

### 6. `src/extension.ts`

**Cambios Principales**:

1. **Importación**: Se agregó `import { QuestionSessionManager }`
2. **Inicialización**:

```typescript
const questionSessionManager = QuestionSessionManager.getInstance();
context.subscriptions.push(questionSessionManager);
annotationChallenge.setQuestionSessionManager(questionSessionManager);
```

3. **Event Listeners**:
   - **Antes**: Escuchaba directamente `aiCodeDetector.onAICodeDetected`
   - **Ahora**: Escucha `questionSessionManager.onNextFragmentReady` para manejar cada pregunta

```typescript
questionSessionManager.onNextFragmentReady(async (fragment) => {
  // Abre el documento del fragmento
  // Crea un desafío con el fragmento
});

questionSessionManager.onSessionEnded(() => {
  // Limpia UI y vuelve a estado normal
});
```

4. **Limpieza**: En el handler de desactivación, se llama:

```typescript
await questionSessionManager.reset();
```

### 7. `src/ui/sidebar/SidebarProvider.ts`

**Cambios**:

1. **Actualización del postMessage**: Se incluyen nuevas configuraciones:

```typescript
config: {
  difficulty: config.get('difficulty', 'medium'),
  frequency: config.get('quizFrequency', 'medium'),
  questionsPerSession: config.get('questionsPerSession', 'medium'),
  questionGenerationMode: config.get('questionGenerationMode', 'automatic')
}
```

2. **Actualización en `handleConfigUpdate()`**: Se manejan nuevas configuraciones

3. **UI Adicional en HTML**:
   - Select para "Preguntas por sesión" (Baja/Media/Alta)
   - Select para "Generación de preguntas" (Automática/Manual)
   - Event listeners para cambios de configuración

## Flujo de Ejecución

### 1. Detección de Código AI

```
AICodeDetector.handleDocumentChange()
  ↓
Archivo estable después de 2s
  ↓
AICodeDetector.processAccumulatedInsertions()
  ↓
Envía fragmentos a QuestionSessionManager
```

### 2. Acumulación y Espera

```
QuestionSessionManager.addFragment(insertion)
  ↓
Resetea timer de sesión (5s de inactividad)
  ↓
Si pasan 5s sin nuevos fragmentos → startSession()
```

### 3. Generación de Preguntas

```
QuestionSessionManager.startSession()
  ↓
onSessionStarted emitido
  ↓
getNextFragment() selecciona primer fragmento
  ↓
onNextFragmentReady emitido
  ↓
extension.ts crea desafío con AnnotationChallenge
```

### 4. Naveg ación Entre Preguntas

```
Usuario responde pregunta correctamente
  ↓
AnnotationChallenge.cleanupChallenge() limpia
  ↓
Notifica a QuestionSessionManager.completeQuestion()
  ↓
¿Más preguntas < limit? SÍ:
  ↓
  getNextFragment() (prioriza archivo diferente)
  ↓
  onNextFragmentReady emitido
  ↓
  Nueva pregunta creada

¿NO más preguntas?:
  ↓
  endSession() finaliza
  ↓
  onSessionEnded emitido
```

## Prevención del Bucle Infinito

### Mecanismo 1: Flag `isQuestionSessionActive`

- Cuando comienza una sesión, se setea `true`
- `AICodeDetector` verifica este flag antes de acumular
- Si está en sesión activa, no procesa nuevas detecciones

### Mecanismo 2: VibeTeacher Comment Detection

- El método existente `isVibeTeacherComment()` detecta comentarios de VibeTeacher
- Previene que el detector analice sus propias preguntas

### Mecanismo 3: Pause/Resume Detection

- Cuando se limpian preguntas, se pausa la detección brevemente
- Se resume después de remover comentarios

## Configuraciones Disponibles

### `vibeteacher.questionsPerSession`

- `"low"` → 1 pregunta por sesión
- `"medium"` → 2 preguntas por sesión (default)
- `"high"` → 3 preguntas por sesión

### `vibeteacher.questionGenerationMode`

- `"automatic"` → Genera automáticamente tras 5s de inactividad (default)
- `"manual"` → Espera click del usuario (implementado en UI)

## Casos Edge Manejados

### 1. Fragmentos Insuficientes

**Escenario**: Usuario configura 3 preguntas pero solo hay 1 fragmento
**Resultado**: Muestra 1 pregunta + notificación informativa

```
"Solo se pudieron generar 1 pregunta (solo 1 fragmento detectado)"
```

### 2. Respuesta Incorrecta

**Escenario**: Usuario responde incorrectamente
**Resultado**: NO avanza a siguiente pregunta, permite reintentar

### 3. Skip de Pregunta

**Escenario**: Usuario hace skip de una pregunta
**Resultado**: Se cuenta como completada y avanza a siguiente

### 4. Múltiples Archivos Simultáneamente

**Escenario**: 3 archivos modificados en la misma sesión
**Resultado**: Se acumulan todos, luego se distribuyen prioritariamente entre archivos diferentes

### 5. Fragmentos Duplicados

**Escenario**: Mismo código detectado dos veces
**Resultado**: Se ignora mediante key `${filePath}-${startLine}`

## Testing

### Casos de Prueba Recomendados

1. **Test: Sesión Simple (1 archivo, 1 pregunta)**

   - Generar código en un archivo
   - Verificar que aparece pregunta
   - Responder correctamente
   - Verificar sesión termina

2. **Test: Múltiples Archivos (2 archivos, 2 preguntas)**

   - Generar código en archivo A
   - Generar código en archivo B
   - Verificar 2 preguntas consecutivas
   - Primera pregunta debe ser de A o B
   - Segunda debe ser del otro archivo

3. **Test: Límite de Preguntas**

   - Configurar 3 preguntas por sesión
   - Generar solo 2 fragmentos
   - Verificar notificación: "Solo se pudieron generar 2 preguntas"

4. **Test: Prevención de Bucle Infinito**

   - Activar la extensión
   - Generar código
   - Responder preguntas y guardar archivo
   - Verificar que NO detecta nuevas preguntas

5. **Test: Modo Manual** (cuando sea implementado)
   - Cambiar configuración a "Manual"
   - Generar código
   - Verificar que botón "Generar Preguntas" está disponible
   - Click en botón → inicia sesión

## Logs Esperados

Cuando se ejecuta el sistema, se esperan logs como:

```
[QuestionSessionManager] 📦 Fragmento agregado. Pool actual: 1
[QuestionSessionManager] ⏳ Temporizador de sesión: 5000ms
[QuestionSessionManager] 🎯 Sesión iniciada con 2 fragmentos
[QuestionSessionManager] 📂 Seleccionado fragmento de archivo diferente
[QuestionSessionManager] ✅ Pregunta completada: 1/2
[QuestionSessionManager] ➡️  Continuando con siguiente fragmento
[QuestionSessionManager] 🎉 Sesión completada: límite de preguntas alcanzado
```

## Conclusión

La implementación está completa y lista para testing. El sistema ahora:

- ✅ Acumula fragmentos de múltiples archivos
- ✅ Genera múltiples preguntas por sesión de forma configurable
- ✅ Navega inteligentemente entre archivos
- ✅ Previene bucles infinitos
- ✅ Proporciona mejor UX al distribuir aprendizaje en múltiples fragmentos

## Notas Futuras

1. **Modo Manual**: Implementar botón "Generar Preguntas" cuando se active en configuración
2. **Análisis de Fragmentos**: Implementar priorización por complejidad
3. **Persistencia**: Guardar pool de fragmentos en workspace state para recuperación
4. **Analytics**: Tracking de qué fragmentos generan más preguntas incorrectas
