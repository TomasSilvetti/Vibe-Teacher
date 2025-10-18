# Vibe Coding Learning Tool

## Herramienta de Aprendizaje Contextualizado para Desarrollo con IA

## 🎯 Resumen Ejecutivo

**Vibe Coding Learning Tool** es una extensión de VS Code que complementa herramientas de IA como Cursor, GitHub Copilot y Claude Code, transformando el desarrollo asistido por IA en una experiencia de aprendizaje activo.

### En pocas palabras:

Los desarrolladores que usan IA a menudo copian código sin entenderlo. Nuestra herramienta intercepta este proceso con "pausas educativas" inteligentes que enseñan conceptos en contexto, usando el propio proyecto del usuario.

---

## ❌ El Problema

### El dilema del "Vibe Coding"

Cuando alguien que está aprendiendo programación usa herramientas de IA como Cursor o Copilot:

**Lo que hacen:**

1. Piden a la IA: "Crea un botón de login"
2. La IA genera el código
3. Lo copian sin leer
4. Funciona ✅
5. Continúan al siguiente feature

**El resultado:**

- ❌ No aprenden qué hace el código
- ❌ No entienden por qué funciona
- ❌ Se vuelven dependientes de la IA
- ❌ No desarrollan habilidades propias
- ❌ "Atontamiento" en vez de aprendizaje

### La paradoja

Las herramientas de IA son increíblemente poderosas para construir, pero terribles para enseñar si se usan pasivamente.

---

## ✅ Nuestra Solución

### Concepto central: "Pausas de Aprendizaje"

Mantenemos el flujo de "vibe coding" (pedir a la IA, generar código) **PERO** agregamos pausas educativas estratégicas que obligan al usuario a:

1. **Entender** el código que se generó
2. **Explicar** por qué funciona
3. **Identificar** problemas potenciales
4. **Aplicar** el conocimiento inmediatamente

### ¿Cómo funciona?

```
Usuario trabaja normalmente → Cursor genera código → [PAUSA EDUCATIVA]
→ Usuario aprende sobre ESE código específico → Continúa trabajando
```

### Características clave:

- ✅ **No invasivo**: Solo pausa en momentos estratégicos
- ✅ **Contextualizado**: Preguntas sobre SU proyecto, no ejemplos genéricos
- ✅ **Inteligente**: IA genera tests adaptados al nivel del usuario
- ✅ **Verificado**: Sistema de confidence scoring valida [implementar luego, no es prioritario]
- ✅ **Flexible**: Usuario controla frecuencia y agresividad

---

## 🎯 Objetivos de la Herramienta

### Objetivo Principal

Transformar el desarrollo asistido por IA de una experiencia pasiva a un proceso de aprendizaje activo.

### Objetivos Específicos

#### 1. Comprensión Profunda

- Que el usuario entienda el código que usa, no solo que funcione
- Desarrollar mental models correctos de programación

#### 2. Retención a Largo Plazo

- Aprendizaje contextualizado se retiene mejor
- Enseñar en el momento justo (just-in-time learning)

#### 3. Independencia Progresiva

- Reducir dependencia de la IA con el tiempo
- Desarrollar habilidades para resolver problemas sin asistencia

#### 4. Debugging Skills

- Identificar errores comunes
- Entender mensajes de error
- Diagnosticar problemas

#### 5. Best Practices

- Aprender convenciones de código limpio
- Reconocer patrones y anti-patrones
- Escribir código mantenible

---

## 🏗️ Arquitectura del Sistema

### Componentes principales

```
┌─────────────────────────────────────────────────────────┐
│                    VS Code Extension                     │
├─────────────────────────────────────────────────────────┤
│                                                          │
│  ┌────────────────────────────────────────────────┐    │
│  │         File System Watcher                     │    │
│  │  - Detecta cambios en archivos                 │    │
│  │  - Identifica código generado por IA           │    │
│  └────────────────────────────────────────────────┘    │
│                         ↓                               │
│  ┌────────────────────────────────────────────────┐    │
│  │      Interruption Strategy Module               │    │
│  │  - Decide cuándo pausar                         │    │
│  │  - Evita interrupciones en mal momento          │    │
│  │  - Modo acumulación vs tiempo real              │    │
│  └────────────────────────────────────────────────┘    │
│                         ↓                               │
│  ┌────────────────────────────────────────────────┐    │
│  │       Context Gathering Engine                  │    │
│  │  - Archivo actual + imports                     │    │
│  │  - Estructura del proyecto                      │    │
│  │  - Historia de usuario actual                   │    │
│  │  - Nivel del estudiante                         │    │
│  └────────────────────────────────────────────────┘    │
│                         ↓                               │
│  ┌────────────────────────────────────────────────┐    │
│  │          Quiz Generator AI                      │    │
│  │  - LLM (Claude/GPT-4)                           │    │
│  │  - Genera pausas contextualizadas               │    │
│  │  - Elige tipo de pausa apropiada               │    │
│  └────────────────────────────────────────────────┘    │
│                         ↓                               │
│  ┌────────────────────────────────────────────────┐    │
│  │      Validation & Confidence System             │    │
│  │  - Validación doble con IA                      │    │
│  │  - Reality checks (APIs existen?)               │    │
│  │  - Confidence scoring (>70%)                    │    │
│  │  - Calibración de dificultad                    │    │
│  └────────────────────────────────────────────────┘    │
│                         ↓                               │
│  ┌────────────────────────────────────────────────┐    │
│  │           Educational Pause UI                  │    │
│  │  - Webview panel customizado                    │    │
│  │  - Resaltado de código                          │    │
│  │  - Interfaz interactiva                         │    │
│  │  - Feedback inmediato                           │    │
│  └────────────────────────────────────────────────┘    │
│                         ↓                               │
│  ┌────────────────────────────────────────────────┐    │
│  │        Analytics & Progress Tracking            │    │
│  │  - Performance del usuario                      │    │
│  │  - Áreas débiles identificadas                  │    │
│  │  - Progresión de dificultad                     │    │
│  └────────────────────────────────────────────────┘    │
│                                                          │
└─────────────────────────────────────────────────────────┘
```

---

## 📚 Los 10 Tipos de Pausas Educativas

### 1. Code Annotation Challenge

**Descripción:** El estudiante debe anotar/comentar el código explicando qué hace cada parte.

**Cuándo usar:**

- Código con lógica nueva para el usuario
- Funciones con múltiples pasos
- Algoritmos o transformaciones de datos

**Elementos visuales:**

- Código resaltado en bloques
- Cajas de texto flotantes para explicaciones
- Líneas conectoras desde código a cajas
- Indicadores de completado

**Mecánica:**

```
┌─────────────────────────────────────────┐
│  function saveUser(user) {              │
│    const db = getDatabase();      ←─────┼─── [Explica esta línea (se resalta)]
│    return db.insert('users', user); ←───┼─── [¿Qué retorna?]
│  }                                      │
└─────────────────────────────────────────┘
```

**Validación:**

- IA analiza si las explicaciones son correctas
- Da feedback específico sobre cada anotación
- Sugiere mejores explicaciones si es necesario

**Tipo de aprendizaje:**

- Comprensión profunda
- Pensamiento crítico
- Expresión escrita
- Metacognición

**Dificultad:** 🟢 Fácil

---

### 2. Spot the Bug

**Descripción:** Cuando la IA genera codigo y salen errores (linting errors, errores de ejecucion de comandos, etc). La herramienta hace una pausa y el estudiante debe encontrarlos y explicar por qué son errores.

Para principiantes se pueden generar errores  faciles de corregir para que el estudiante encuentre los errores y aprenda a diagnosticarlos.

**Cuándo usar:**

- Código que podría mejorarse
- Cuando hay errores comunes en el código generado
- Para enseñar debugging

**Elementos visuales:**

- Código con líneas (IDE que esta usando VsCode, cursor, etc)
- Boton en el sidebar para seleccionar bug (al hacer click en el boton, permite extraer la linea de codigo que resalta el estudiante)
- La IA verifica si la linea es correcta (si es correcta le pide explicacion general del error y lo marca como correcto, si no es correcta le da hints para que lo corrija)
- Panel lateral: "Bugs encontrados: 0/2"
- Highlights rojos cuando marca, se convierte en verde cuando es correcto y se borra cuando se resuelve.

**Mecánica:**

```
1  async function fetchUser(id) {
2    const response = await fetch('/api/users/${id}'); ← BUG
3    const user = response.json(); ← BUG
4    return user.name;
5  }
```

**Ejemplos de bugs a detectar:**

- Template literals mal usados (`'${var}'` en vez de `` `${var}` ``)
- `await` faltante en promesas
- Validación de null/undefined faltante
- Variables no declaradas
- Errores de sintaxis sutiles

**Validación:**

- Usuario debe encontrar todos los bugs 
- Debe explicar correctamente cada uno, puede recibir feedback de la IA si no es correcta.
- IA da hints progresivos si se atasca

**Tipo de aprendizaje:**

- Debugging skills
- Atención al detalle
- Razonamiento lógico
- Prevención de errores

**Dificultad:** 🟡 Media

---

### 3. Code Prediction

**Descripción:** Código con partes ocultas. El estudiante predice qué debería ir en las secciones faltantes.

**Cuándo usar:**

- Patrones comunes de código
- Completar estructuras conocidas
- Reforzar sintaxis

**Elementos visuales:**

- Código con secciones "pixeladas"
- Espacios en blanco interactivos
- Drag & drop de opciones
- O typing directo

**Mecánica:**

```
function calculateTotal(items) {
  let total = 0;

  for (let item of items) {
    total ▢▢ item.price; ← [¿Qué operador?]
  }

  return ▢▢▢▢▢; ← [¿Qué retorna?]
}

[Opciones: += | -= | *= | total | items | 0]
```

**Variaciones de dificultad:**

- **Fácil:** Múltiple choice
- **Medio:** Drag & drop
- **Difícil:** Escribir desde cero

**Validación:**

- Verificar sintaxis correcta
- Verificar lógica correcta
- Ejecutar código para confirmar

**Tipo de aprendizaje:**

- Predicción y anticipación
- Reconocimiento de patrones
- Lógica de programación
- Sintaxis

**Dificultad:** 🟢 Fácil

---

### 4. Code Refactoring Challenge

**Descripción:** Código funcional pero mal escrito. El estudiante debe mejorarlo.

**Cuándo usar:**

- Código que funciona pero es poco legible
- Para enseñar clean code
- Cuando hay oportunidad de mejora clara

**Elementos visuales:**

- Código "feo" vs espacio para refactor
- Métricas de calidad en tiempo real
- Comparación lado a lado
- Gráficos de mejora

**Mecánica:**

```
[Original - MAL]              [Tu refactor]
function x(a,b,c){            function calculateDiscount(...) {
let d=a*(b/100);                // Escribe aquí tu versión mejorada
if(c==true){d=d*1.5}          }
return a-d;
}

[Métricas]
📊 Legibilidad: █████░░░░░ 5→8
📊 Nombres: ███░░░░░░░ 3→8
📊 Estructura: ██████░░░░ 6→9
```

**Aspectos a evaluar:**

- Nombres descriptivos
- Estructura clara
- Manejo de edge cases
- Eficiencia
- Documentación

**Validación:**

- IA evalúa mejoras específicas
- Funcionalidad debe mantenerse
- Sugiere optimizaciones adicionales

**Tipo de aprendizaje:**

- Clean code principles
- Naming conventions
- Code readability
- Best practices

**Dificultad:** 🔴 Difícil

---

### 5. Trace the Execution

**Descripción:** Seguir el flujo de ejecución paso a paso, prediciendo valores de variables.

**Cuándo usar:**

- Código con lógica compleja
- Loops y condicionales
- Para desarrollar mental models

**Elementos visuales:**

- Código con líneas numeradas
- Panel de "Estado de Variables"
- Animación de línea de ejecución
- Inputs para predecir valores

**Mecánica:**

```
[Código]              [Variables]
1  let x = 5;         Línea 1: x = ? [Input: ___]
2  let y = 10;        Línea 2: y = ? [Input: ___]
3  x = x + y;         Línea 3: x = ? [Input: ___]
4  y = x - 3;         Línea 4: y = ? [Input: ___]
5  console.log(x,y);  Output: ? [Input: ___]
```

**Variaciones:**

- Con loops (múltiples iteraciones)
- Con funciones (call stack)
- Con objetos (mutación)
- Con async/await

**Validación:**

- Comparar predicción vs ejecución real
- Mostrar diferencias si hay errores
- Explicar por qué el valor es diferente

**Tipo de aprendizaje:**

- Mental models
- Debugging mental
- Comprensión profunda
- Estado del programa

**Dificultad:** 🟡 Media

---

### 6. Code Assembly Puzzle

**Descripción:** Código "desarmado" en piezas. El estudiante debe ordenarlas correctamente.

**Cuándo usar:**

- Enseñar estructura de código
- Orden lógico de operaciones
- Sintaxis y jerarquía

**Elementos visuales:**

- Bloques de código como puzzle
- Área de construcción drag & drop
- Feedback visual al conectar
- Efecto "snap" cuando correcto

**Mecánica:**

```
[Piezas desordenadas]
┌────────────────┐  ┌────────────────┐
│ return result; │  │ let result = 0;│
└────────────────┘  └────────────────┘

[Área de construcción]
1. [Vacío]
2. [Vacío]
3. [Vacío]
4. [Vacío]
```

**Variaciones:**

- Solo ordenar (todas las piezas correctas)
- Ordenar + eliminar (piezas extra incorrectas)
- Multi-archivo (organizar en archivos)

**Validación:**

- Orden sintácticamente correcto
- Lógica coherente
- Ejecutable sin errores

**Tipo de aprendizaje:**

- Estructura del código
- Orden lógico
- Pensamiento secuencial
- Pattern recognition

**Dificultad:** 🟢 Fácil

---

### 7. Visual Output Prediction

**Descripción:** Mostrar código que genera algo visual. El estudiante predice cómo se verá.

**Cuándo usar:**

- Código HTML/CSS
- Canvas/SVG
- Componentes visuales
- UI layouts

**Elementos visuales:**

- Código en panel izquierdo
- Opciones visuales (mockups)
- O canvas para dibujar predicción
- Comparación con resultado real

**Mecánica:**

```
[Código]
<div style="display: flex; gap: 20px;">
  <div style="width: 100px; background: red;"></div>
  <div style="width: 50px; background: blue;"></div>
</div>

[¿Cómo se verá?]
Opción A:    Opción B:    Opción C:
┌─────┐     ┌───┐┌──┐    ┌─────┐
│ RED │     │RED││BL│    │ RED │
└─────┘     └───┘└──┘    ├─────┤
┌────┐                    │BLUE │
│BLUE│                    └─────┘
└────┘
```

**Validación:**

- Renderizar código real
- Comparar con predicción
- Explicar diferencias

**Tipo de aprendizaje:**

- Visualización mental
- CSS/HTML comprehension
- Spatial reasoning
- Layouts

**Dificultad:** 🟡 Media

---

### 8. Error Message Detective

**Descripción:** Mostrar un error real. El estudiante debe diagnosticar causa y solución.

**Cuándo usar:**

- Después de errores comunes
- Para enseñar a leer stack traces
- Debugging real world

**Elementos visuales:**

- Terminal con error real
- Stack trace resaltado
- Código relacionado
- Proceso guiado de diagnóstico

**Mecánica:**

```
[Error]
❌ TypeError: Cannot read property 'name' of undefined
    at getUserName (app.js:15)
    at handleClick (app.js:42)

[Paso 1] ¿Qué línea tiene el problema?
[Paso 2] ¿Por qué ocurre?
[Paso 3] ¿Cómo arreglarlo?
[Paso 4] ¿Cómo prevenirlo?
```

**Errores comunes a cubrir:**

- TypeError (null/undefined)
- ReferenceError (variable no definida)
- SyntaxError
- Promise rejection
- CORS errors
- 404/500 HTTP errors

**Validación:**

- IA evalúa si el fix funciona
- Verifica que no rompe nada más
- Sugiere mejores alternativas

**Tipo de aprendizaje:**

- Debugging real
- Reading stack traces
- Problem solving
- Prevention mindset

**Dificultad:** 🟡 Media

---

### 9. Code Interview Simulation

**Descripción:** Simular entrevista técnica. Explicar razonamiento sobre el código.

**Cuándo usar:**

- Código con decisiones de diseño
- Trade-offs de implementación
- Para enseñar comunicación técnica

**Elementos visuales:**

- "Entrevistador virtual" (avatar)
- Código del estudiante visible
- Grabadora para respuesta
- Follow-up questions

**Mecánica:**

```
[Entrevistador 🤖]
"Veo que usaste un Map. ¿Por qué no un Array?"

[Tu código]
function findDuplicates(arr) {
  const seen = new Map();
  // ...
}

[Tu respuesta]
┌────────────────────────────┐
│ [Escribe tu explicación]   │
└────────────────────────────┘

[Follow-up]
"¿Cuál es la complejidad temporal?"
```

**Preguntas típicas:**

- "¿Por qué esta estructura de datos?"
- "¿Cuál es la complejidad?"
- "¿Hay alternativas?"
- "¿Qué pasa con datos grandes?"
- "¿Cómo lo optimizarías?"

**Validación:**

- IA evalúa completitud
- Evalúa precisión técnica
- Evalúa comunicación clara

**Tipo de aprendizaje:**

- Communication skills
- Technical reasoning
- Trade-off analysis
- Interview preparation

**Dificultad:** 🔴 Difícil

---

### 10. Code Evolution Timeline

**Descripción:** 3-4 versiones del mismo código (novato → experto). Ordenar por calidad y explicar mejoras.

**Cuándo usar:**

- Después de refactoring
- Para mostrar progresión
- Enseñar best practices

**Elementos visuales:**

- Versiones lado a lado
- Drag para ordenar
- Anotaciones de mejoras
- Timeline visual

**Mecánica:**

```
[Ordena de PEOR a MEJOR]

Versión A: function f(x){if(x<0)return 0;...}
Versión B: const calculate = (x) => {...}
Versión C: function calculate(x) {...}
Versión D: const calculate = (income) => {...}

[Tu orden]
1. [Versión más básica]
2. [Mejor]
3. [Mejor aún]
4. [Profesional]

[Explica qué mejoró en cada paso]
```

**Aspectos de evolución:**

- Naming
- Estructura
- Edge cases
- Legibilidad
- Eficiencia
- Documentación

**Validación:**

- IA evalúa orden correcto
- Evalúa explicaciones
- Ofrece insights adicionales

**Tipo de aprendizaje:**

- Code evolution
- Quality assessment
- Best practices
- Growth mindset

**Dificultad:** 🟡 Media

---

## 🎲 Sistema de Selección de Tipo de Pausa

La herramienta usa IA para elegir el tipo de pausa más apropiado según:

1. **Tipo de código generado**

   - Función → Trace Execution o Annotation
   - UI/CSS → Visual Output
   - Error prone → Spot the Bug
   - Mal estructurado → Refactoring

2. **Nivel del estudiante**

   - Principiante → Prediction, Assembly
   - Intermedio → Spot Bug, Trace Execution
   - Avanzado → Interview, Refactoring

3. **Historial reciente**

   - No repetir mismo tipo seguido
   - Variar para mantener engagement
   - Priorizar áreas débiles del usuario

4. **Contexto del proyecto**
   - Frontend → más Visual Output
   - Backend → más Error Detective
   - Algoritmos → más Trace Execution

---

## 🎯 Sistema de Confidence Scoring

### ¿Qué es?

Un sistema que evalúa la **calidad y precisión** de cada quiz generado por la IA antes de mostrarlo al usuario. Solo se muestran quizzes con confianza > 70%.

### ¿Por qué es necesario?

La IA generadora de quizzes puede cometer errores:

- ❌ Marcar código correcto como "bug"
- ❌ Sugerir APIs que no existen en el proyecto
- ❌ Generar preguntas demasiado difíciles o triviales
- ❌ No entender el contexto del proyecto
- ❌ Inventar soluciones incorrectas

### Componentes del Confidence Score

```
Confidence Score = (Factor1 × Factor2 × Factor3 × Factor4 × Factor5) × 100%
```

#### Factor 1: Code Match (0.5 - 1.0)

**Pregunta:** ¿La pregunta es sobre código que realmente se generó?

```typescript
if (codeMatchesQuestion(quiz, generatedCode)) {
  factor1 = 1.0; // Perfecto
} else {
  factor1 = 0.5; // Sospechoso
}
```

**Ejemplo problema:**

- Código generado: `const user = await fetchUser(id);`
- Quiz pregunta sobre: `user.validate()`
- ❌ `validate()` no aparece en el código → factor = 0.5

---

#### Factor 2: API Validation (0.3 - 1.0)

**Pregunta:** ¿Las APIs/métodos mencionados existen en el proyecto?

```typescript
async function validateAPIs(quiz, project) {
  const mentionedAPIs = extractAPIs(quiz);

  for (const api of mentionedAPIs) {
    const exists = await searchInProject(api);
    if (!exists) return 0.3; // API no existe
  }

  return 1.0; // Todas las APIs existen
}
```

**Método:**

1. Extraer todas las menciones de funciones/métodos
2. Buscar en archivos del proyecto
3. Verificar en dependencias (package.json)
4. Confirmar en documentación de librerías

**Ejemplo problema:**

- Quiz menciona: `user.save()`
- Pero el proyecto usa: `saveUser(user)`
- ❌ Método no existe → factor = 0.3

---

#### Factor 3: Difficulty Appropriateness (0.6 - 1.0)

**Pregunta:** ¿La dificultad es apropiada para el nivel del estudiante?

```typescript
function assessDifficulty(quiz, studentLevel) {
  const quizDifficulty = estimateDifficulty(quiz);
  const gap = Math.abs(quizDifficulty - studentLevel);

  if (gap <= 1) return 1.0; // Perfecto
  else if (gap <= 2) return 0.8; // Aceptable
  else return 0.6; // Demasiado fácil o difícil
}
```

**Factores de dificultad:**

- Complejidad del código
- Conceptos requeridos
- Historial del estudiante
- Contexto necesario

**Ejemplo problema:**

- Estudiante nivel 2/10 (principiante)
- Quiz pregunta sobre: "optimización de complejidad algorítmica O(n²) vs O(n log n)"
- ❌ Demasiado avanzado → factor = 0.6

---

#### Factor 4: Answer Verifiability (0.6 - 1.0)

**Pregunta:** ¿La respuesta correcta es verificable objetivamente?

```typescript
function canVerifyAnswer(quiz) {
  // ¿Podemos ejecutar código para verificar?
  if (quiz.type === "code_execution") return 1.0;

  // ¿Hay consensus claro en la comunidad?
  if (quiz.type === "best_practice") return 0.9;

  // ¿Es subjetivo u opinión?
  if (quiz.type === "style_preference") return 0.6;

  return 0.8; // Default
}
```

**Ejemplos:**

- ✅ "¿Qué imprime este código?" → Verificable ejecutando
- ✅ "¿Cuál es la complejidad?" → Verificable matemáticamente
- ⚠️ "¿Es mejor usar const o let aquí?" → Depende del contexto
- ❌ "¿Qué nombre de variable prefieres?" → Subjetivo

---

#### Factor 5: Contextual Relevance (0.7 - 1.0)

**Pregunta:** ¿La pregunta es relevante para el proyecto actual del estudiante?

```typescript
function assessRelevance(quiz, projectContext) {
    // ¿Usa tecnologías del proyecto?
    const usesProjectTech = checkTechnologies(quiz, projectContext);

    // ¿Relacionado con la historia de usuario actual?
    const relatedToUserStory = checkUserStory(quiz, projectContext);
```
