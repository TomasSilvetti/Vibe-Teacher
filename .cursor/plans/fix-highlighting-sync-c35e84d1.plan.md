<!-- c35e84d1-a553-470f-818a-7559122e5a04 7802f34d-81b6-467a-b74b-be618c1715af -->
# Solución: Resaltado Incorrecto de Líneas

## Problema

El resaltado visual no coincide con las líneas relevantes para responder la pregunta. El algoritmo actual prioriza keywords genéricos (import, const) sobre lógica real (llamadas a funciones), y usa un ajuste fijo de +7 líneas que no refleja las líneas realmente insertadas.

## Archivos Afectados

- `src/services/quiz/AnnotationChallenge.ts` (líneas 62-143, 288-335)
- `src/core/utils/TextManipulator.ts` (líneas 14-45)
- `src/services/llm/ClaudeService.ts` (líneas 41-103)

## Cambios Principales

### 1. Mejorar algoritmo de selección de líneas (AnnotationChallenge.ts)

**Líneas 288-335**: Reemplazar `selectKeyLines()` con sistema de puntuación educativo:

```typescript
private selectKeyLines(...): number[] {
  // ALTA prioridad: llamadas a funciones, operaciones lógicas
  if (/\w+\(.*\)/.test(lineText) && !lineText.includes('import')) {
    score += 10;
  }
  
  // MEDIA prioridad: estructuras de control
  if (/\b(if|for|while|switch|return)\b/.test(lineText)) {
    score += 7;
  }
  
  // BAJA prioridad: declaraciones con lógica
  if (/=.*[+\-*/<>]/.test(lineText)) {
    score += 3;
  }
  
  // IGNORAR: imports, exports, líneas vacías
  if (/^(import|export)\b/.test(lineText)) {
    continue;
  }
}
```

### 2. Hacer ajuste dinámico de líneas (TextManipulator.ts)

**Líneas 14-45**: Modificar `insertQuestion()` para retornar número de líneas insertadas:

```typescript
public static async insertQuestion(...): Promise<number> {
  // ... código existente ...
  
  const commentLines: string[] = [...];
  const success = await editor.edit(...);
  
  return success ? commentLines.length : 0; // Retornar líneas insertadas
}
```

### 3. Enviar solo líneas seleccionadas a la IA (ClaudeService.ts)

**Líneas 57-70**: Actualizar prompt para enfocarse en líneas específicas:

```typescript
const prompt = `Analiza el siguiente código en ${language}.

ENFÓCATE ESPECÍFICAMENTE en estas líneas: ${targetLines.join(', ')}

${difficultyPrompts[difficulty]}

Código completo para contexto:
\`\`\`${language}
${code}
\`\`\`

Líneas relevantes:
${selectedLinesCode}

Genera UNA pregunta sobre las líneas resaltadas.`;
```

### 4. Sincronizar flujo completo (AnnotationChallenge.ts)

**Líneas 62-143**: Modificar `createChallenge()`:

```typescript
// 1. Seleccionar líneas educativamente relevantes
const linesToHighlight = this.selectKeyLines(...);

// 2. Extraer SOLO esas líneas
const selectedCode = this.extractSelectedLines(document, linesToHighlight);

// 3. Enviar líneas específicas a la IA
const question = await this.claudeService.generateQuestion(
  code, // código completo para contexto
  language,
  difficulty,
  linesToHighlight,
  selectedCode // líneas específicas
);

// 4. Insertar y obtener líneas agregadas
const insertedLines = await TextManipulator.insertQuestion(...);

// 5. Ajustar dinámicamente
const adjustedLines = linesToHighlight.map(line => line + insertedLines);

// 6. Resaltar líneas ajustadas
this.decorationManager.highlightLines(document, adjustedLines);
```

## Validación

Probar con el escenario del documento:

- Código con imports (líneas 7-9) y llamadas a funciones (líneas 12-14)
- Verificar que se seleccionen líneas 12-14 (no imports)
- Verificar que la pregunta mencione las funciones específicas
- Verificar que el resaltado coincida con las líneas de la pregunta

## Impacto

- **Claridad**: Estudiante ve exactamente el código relevante
- **Precisión**: Pregunta y resaltado 100% sincronizados
- **Flexibilidad**: Ajuste dinámico funciona con cualquier longitud de comentario

### To-dos

- [ ] Mejorar algoritmo selectKeyLines() con sistema de puntuación educativo que priorice llamadas a funciones y lógica sobre imports
- [ ] Modificar insertQuestion() para retornar número de líneas insertadas en lugar de usar valor fijo
- [ ] Crear método extractSelectedLines() para extraer solo las líneas específicas seleccionadas
- [ ] Actualizar generateQuestion() para recibir y enfocarse en las líneas específicas seleccionadas
- [ ] Modificar createChallenge() para usar ajuste dinámico y enviar líneas específicas a la IA
- [ ] Probar con escenario de imports + llamadas a funciones para validar que el resaltado sea correcto