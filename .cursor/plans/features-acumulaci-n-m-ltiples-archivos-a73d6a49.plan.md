<!-- a73d6a49-f73d-446a-82a9-c6ca740ce1f4 274235fa-8b4b-46ac-9dad-3f3df6c88a26 -->
# Plan: Features de Acumulación y Control de Pausas

## Contexto

Implementar tres nuevas funcionalidades para mejorar la experiencia de las pausas educativas:

1. Sistema de acumulación de múltiples fragmentos de código IA para selección aleatoria
2. Detección automática de respuesta al escribir "..."
3. Función para omitir preguntas escribiendo "omitir"

## Archivos Principales a Modificar

- `src/services/analyzer/AICodeDetector.ts` - Acumulación de inserciones
- `src/services/quiz/AnnotationChallenge.ts` - Lógica de creación y gestión de challenges
- `src/core/utils/TextManipulator.ts` - Detección de keywords "..." y "omitir"
- `src/data/storage/ProgressStorage.ts` - Registro de preguntas omitidas
- `src/extension.ts` - Integración de nuevos eventos

## Implementación

### Feature 1: Acumulación y Selección Aleatoria de Código IA

**Modificar `AICodeDetector.ts`:**

- Añadir un buffer/cola para almacenar múltiples inserciones de código de la última ejecución de IA
- Detectar cuando termina una "sesión de IA" (por ejemplo, sin cambios significativos durante 3-5 segundos)
- Al finalizar la sesión, elegir aleatoriamente uno de los fragmentos acumulados
- Emitir evento `onAICodeDetected` solo para el fragmento seleccionado
- Limpiar el buffer después de la selección

**Estructura de datos:**

```typescript
private pendingInsertions: AICodeInsertion[] = [];
private sessionTimer: NodeJS.Timeout | undefined;
private readonly SESSION_TIMEOUT = 5000; // 5 segundos
```

### Feature 2: Detección Automática con "..."

**Modificar `TextManipulator.ts`:**

- Añadir método `containsAnswerKeyword(text: string): boolean` que detecte "..."
- Verificar que los tres puntos no sean parte de código (ej: spread operator)

**Modificar `AnnotationChallenge.ts`:**

- Añadir listener de cambios en el documento activo cuando hay un challenge activo
- Cuando se detecta "..." en la zona de respuesta, auto-validar
- Mantener el botón existente de validación manual como alternativa

**Agregar en `extension.ts`:**

- Conectar eventos de cambio de documento con la validación automática

### Feature 3: Función "Omitir"

**Modificar `TextManipulator.ts`:**

- Añadir método `containsSkipKeyword(text: string): boolean` que detecte "omitir"

**Modificar `AnnotationChallenge.ts`:**

- Añadir método `skipChallenge(challengeId: string)`
- Al detectar "omitir", limpiar el challenge sin validación
- Registrar en estadísticas como "omitida"

**Modificar `ProgressStorage.ts`:**

- Extender `AnswerRecord` para incluir estado `skipped: boolean`
- Modificar `updateDailyStats` para trackear preguntas omitidas
- Añadir `DailyStats.skippedQuestions: number`

**Agregar comando en `extension.ts`:**

- Registrar comando `vibeteacher.skipQuestion` para uso programático
- Conectar detección de keyword con el comando

## Consideraciones Técnicas

- **Timing:** El timeout de sesión IA debe ser configurable por el usuario
- **Regex seguro:** Detectar "..." y "omitir" solo en contexto de respuesta, no en código
- **Performance:** No afectar el rendimiento del editor con listeners excesivos
- **Estado limpio:** Asegurar limpieza completa de highlights y comentarios al omitir
- **Backward compatibility:** Mantener funcionamiento actual para usuarios que no usen las nuevas features

## Testing

- Verificar acumulación de múltiples inserciones en sesión única
- Probar selección aleatoria con 3-5 fragmentos
- Validar detección de "..." en diferentes contextos
- Confirmar que "omitir" limpia completamente el estado
- Verificar registro correcto en estadísticas

### To-dos

- [ ] Implementar sistema de acumulación de inserciones de código IA en AICodeDetector.ts
- [ ] Implementar selección aleatoria de fragmento al finalizar sesión IA
- [ ] Añadir método de detección de '...' en TextManipulator.ts
- [ ] Implementar validación automática al detectar '...' en AnnotationChallenge.ts
- [ ] Añadir método de detección de 'omitir' en TextManipulator.ts
- [ ] Implementar lógica de omisión de challenge en AnnotationChallenge.ts
- [ ] Extender ProgressStorage para registrar preguntas omitidas
- [ ] Integrar todas las features en extension.ts y conectar eventos