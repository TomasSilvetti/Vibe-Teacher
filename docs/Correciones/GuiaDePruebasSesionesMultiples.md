# Guía Completa de Pruebas - Sistema de Sesiones Múltiples

## Preparación del Entorno

### 1. Compilación

```bash
npm run compile
```

### 2. Lanzar Modo Debug

- En VS Code: `F5` o `Ctrl+Shift+D`
- Se abrirá una ventana de VS Code en modo extensión
- Abrir la carpeta del proyecto en la ventana de debug

### 3. Verificar que VibeTeacher está Activo

- En la sidebar izquierda, buscar panel "VibeTeacher"
- Debe mostrar botón de toggle para activar/desactivar
- Activar haciendo click en el toggle

---

## Test 1: Sesión Simple (1 Archivo, 1 Pregunta)

### Objetivo

Verificar que una pregunta se genera correctamente cuando se detecta código en un archivo.

### Pasos

1. **Preparación**

   - Abrir nueva terminal integrada en VS Code
   - Crear archivo `test1.js`:

   ```bash
   mkdir test_sesiones
   cd test_sesiones
   code test1.js
   ```

2. **Generar Código**

   - Usar Cursor Code o copiar este código:

   ```javascript
   function calculateSum(numbers) {
     return numbers.reduce((acc, num) => acc + num, 0);
   }

   function calculateAverage(numbers) {
     if (numbers.length === 0) return 0;
     return calculateSum(numbers) / numbers.length;
   }

   const data = [10, 20, 30, 40, 50];
   const result = calculateAverage(data);
   console.log(result);
   ```

3. **Guardar Archivo**

   - `Ctrl+S` para guardar

4. **Esperar Detección**

   - Observar OUTPUT → VibeTeacher
   - Debe aparecer mensaje: "AI code detected"
   - Esperar ~7-10 segundos (2s estabilización + 5s sesión)

5. **Verificar Pregunta**

   - La pregunta debe aparecer insertada en el código
   - En el sidebar debe aparecer la pregunta activa

6. **Responder Pregunta**

   - Leer la pregunta generada
   - Escribir respuesta en el lugar indicado
   - Click en "✓ Validar Respuesta" o comando `vibeteacher.validateAnswer`

7. **Verificación Final**
   - Si es correcta: mensaje de éxito
   - Pregunta debe desaparecer del código
   - Sidebar debe limpiar
   - En OUTPUT → VibeTeacher: "Session ended"

### Criterios de Éxito

- ✅ Se detecta código AI
- ✅ Se genera 1 pregunta
- ✅ Pregunta aparece en el archivo correcto
- ✅ Se puede responder y validar
- ✅ Sesión termina correctamente

---

## Test 2: Múltiples Archivos (2 Archivos, 2 Preguntas)

### Objetivo

Verificar que se pueden generar múltiples preguntas de diferentes archivos.

### Pasos

1. **Crear Archivo A**

   ```bash
   code test2a.js
   ```

   - Generar código (diferente al Test 1)

2. **Guardar Archivo A**

   - `Ctrl+S`

3. **Esperar Brevemente** (3-4 segundos)

   - NO debe generar pregunta aún (acumulando)

4. **Crear Archivo B**

   - `Ctrl+N` → código nuevo
   - Generar código diferente en otro archivo
   - Guardar como `test2b.ts`

5. **Esperar Acumulación**

   - Esperar ~5 segundos de inactividad desde última detección
   - En OUTPUT debe mostrarse:
     ```
     [QuestionSessionManager] 🎯 Sesión iniciada con 2 fragmentos
     ```

6. **Primera Pregunta**

   - Debe aparece pregunta del archivo A o B (aleatorio)
   - Responder correctamente

7. **Verificar Transición a Segunda Pregunta**

   - Después de limpiar, debería aparecer pregunta del OTRO archivo
   - Si primera fue de A, segunda debe ser de B
   - En OUTPUT:
     ```
     [QuestionSessionManager] 📂 Seleccionado fragmento de archivo diferente
     [QuestionSessionManager] ✅ Pregunta completada: 1/2
     [QuestionSessionManager] ➡️  Continuando con siguiente fragmento
     ```

8. **Segunda Pregunta**
   - Responder correctamente
   - En OUTPUT:
     ```
     [QuestionSessionManager] 🎉 Sesión completada: límite de preguntas alcanzado
     ```

### Criterios de Éxito

- ✅ Se acumulan fragmentos de 2 archivos
- ✅ Se generan 2 preguntas consecutivas
- ✅ Primera y segunda pregunta son de archivos diferentes
- ✅ Sesión termina después de 2 preguntas
- ✅ Pool se limpia correctamente

---

## Test 3: Configuración - Cambiar Preguntas por Sesión

### Objetivo

Verificar que la configuración de cantidad de preguntas funciona.

### Test 3A: Bajo (1 pregunta)

1. En Sidebar → ⚙️ Configuración → "Preguntas por sesión" → "Baja (1)"
2. Crear 3 archivos con código AI
3. Guardar todos
4. Verificar que:
   - Se detectan 3 fragmentos
   - Se genera SOLO 1 pregunta
   - Sesión termina después de 1 pregunta
   - En OUTPUT: `Pregunta completada: 1/1`

### Test 3B: Alto (3 preguntas)

1. En Sidebar → cambiar a "Alta (3)"
2. Crear 3 archivos con código AI (o usar los anteriores)
3. Guardar todos
4. Verificar que:
   - Se generan 3 preguntas consecutivas
   - Cada pregunta es de archivo diferente (priorizando diversidad)
   - En OUTPUT: `Pregunta completada: 1/3`, `2/3`, `3/3`

### Criterios de Éxito

- ✅ Configuración se guarda correctamente
- ✅ Cantidad de preguntas respeta la configuración
- ✅ Session manager respeta el límite

---

## Test 4: Fragmentos Insuficientes

### Objetivo

Verificar manejo cuando hay menos fragmentos que preguntas configuradas.

### Pasos

1. Cambiar configuración a "Alta (3)"
2. Crear SOLO 1 archivo con código AI
3. Guardar
4. Esperar acumulación
5. Verificar que:
   - Se genera 1 pregunta
   - Después de responder correctamente, sesión termina
   - Aparece notificación:
     ```
     "Solo se pudieron generar 1 pregunta (solo 1 fragmento detectado)"
     ```
   - En OUTPUT: `Pregunta completada: 1/3`

### Criterios de Éxito

- ✅ Se detecta insuficiencia de fragmentos
- ✅ Sesión termina gracefully
- ✅ Se muestra notificación informativa al usuario

---

## Test 5: Prevención de Bucle Infinito

### Objetivo

Verificar que NO se detectan nuevas preguntas cuando VibeTeacher está insertando preguntas.

### Pasos

1. Crear archivo con código AI
2. Guardar
3. Esperar a que se genere pregunta
4. Responder correctamente
5. **Punto crítico**: Guardar archivo después de responder
6. Verificar en OUTPUT:
   - Pregunta se limpia correctamente
   - NO aparece nueva detección después de limpiar
   - Flag `isQuestionSessionActive` pasa de `true` a `false`
   - En OUTPUT:
     ```
     [AnnotationChallenge] Cleaning up challenge
     [AICodeDetector] ⏭️  File already has VibeTeacher questions, skipping
     [AICodeDetector] isQuestionSessionActive: false
     ```

### Criterios de Éxito

- ✅ No hay bucle infinito
- ✅ No se detectan preguntas insertadas por VibeTeacher
- ✅ Detector se pausa durante limpieza

---

## Test 6: Skip y Respuesta Incorrecta

### Objetivo

Verificar comportamiento con skip e intentos fallidos.

### Test 6A: Skip de Pregunta

1. Generar código en archivo
2. Esperar pregunta
3. Click en "Saltar" (skip command o similar)
4. Verificar:
   - Se cuenta como pregunta completada
   - Pasa a siguiente pregunta si hay fragmentos
   - En OUTPUT: `Pregunta completada: 1/2` (skip)

### Test 6B: Respuesta Incorrecta

1. Generar código
2. Esperar pregunta
3. Escribir respuesta INCORRECTA
4. Click "Validar"
5. Verificar:
   - Mensaje de error
   - Pregunta NO desaparece
   - Se permite reintentar
   - **NO avanza** a siguiente pregunta

### Criterios de Éxito

- ✅ Skip se cuenta como completada
- ✅ Respuesta incorrecta no avanza
- ✅ Se permite reintentar

---

## Test 7: Estados y Transiciones

### Objetivo

Verificar que los estados se actualizan correctamente.

### Pasos

1. Monitorear el STATUS BAR (parte inferior VS Code)
2. Generar código y observar transiciones:

   ```
   Estado: ACTIVO
   ↓ (Se detecta código)
   Estado: PROCESANDO
   ↓ (Se genera pregunta)
   Estado: PREGUNTA ACTIVA
   ↓ (Se responde)
   Estado: ACTIVO
   ```

3. Observar panel VibeTeacher:

   - Cuando hay pregunta: muestra "Pregunta Activa" + botón validar
   - Cuando no hay: muestra "Estadísticas de hoy"

4. Desactivar extensión:
   - Click toggle en Sidebar
   - Debe limpiarse todo
   - Status: INACTIVO

### Criterios de Éxito

- ✅ Estados transicionan correctamente
- ✅ UI se actualiza según estado
- ✅ Desactivación limpia correctamente

---

## Test 8: Logs y Debugging

### Objetivo

Verificar que los logs son correctos para debugging.

### Pasos

1. Abrir OUTPUT → seleccionar "VibeTeacher"
2. Generar código y responder pregunta
3. Verificar logs esperados:

```
[AICodeDetector] 📝 File change detected (NEW FILE): /path/to/file
[AICodeDetector] 🔄 File still changing, resetting stabilization timer
[AICodeDetector] ⏱️  File stabilized: /path/to/file
[AICodeDetector] 🤖 AI-generated file detected (after stabilization)
[AICodeDetector] Processing accumulated insertions
[AICodeDetector] 📦 Fragment sent to SessionManager: /path/to/file

[QuestionSessionManager] 📦 Fragmento agregado. Pool actual: 1
[QuestionSessionManager] ⏳ Temporizador de sesión: 5000ms
[QuestionSessionManager] 🎯 Sesión iniciada con 1 fragmentos
[QuestionSessionManager] 📂 Primera selección: fragmento aleatorio
[QuestionSessionManager] 📌 Fragmento seleccionado: /path/to/file

[Extension] Next fragment ready: /path/to/file
[AnnotationChallenge] Challenge created
[AnnotationChallenge] Challenge cleaned up

[QuestionSessionManager] ✅ Pregunta completada: 1/1
[QuestionSessionManager] 🎉 Sesión completada: límite de preguntas alcanzado
[QuestionSessionManager] 🛑 Sesión finalizada
```

### Criterios de Éxito

- ✅ Logs siguen el flujo esperado
- ✅ Timestamps son correctos
- ✅ Estados se registran adecuadamente

---

## Test 9: Casos Edge Avanzados

### Caso 1: Fragmentos Duplicados

1. Crear archivo, generar código
2. Guardar
3. Esperar detección (~7s)
4. SIN responder pregunta, generar MISMO código en el mismo lugar
5. Guardar de nuevo
6. Verificar que no se duplica el fragmento en el pool
7. En OUTPUT: `Duplicado ignorado`

### Caso 2: Cambio Rápido de Configuración

1. Cambiar "Preguntas por sesión" mientras hay pregunta activa
2. Responder pregunta
3. Verificar que usa nueva configuración para siguiente sesión

### Caso 3: Generación Mientras Hay Pregunta Activa

1. Generar código (Archivo A)
2. Esperar pregunta
3. Mientras hay pregunta: generar código en Archivo B
4. Verificar:
   - Nuevo fragmento se ignora
   - NO hay nueva detección
   - En OUTPUT: `isQuestionSessionActive: true, skipping`

---

## Comandos útiles para Testing

### Ver toda la salida de VibeTeacher

```
OUTPUT → VibeTeacher
```

### Forzar recompilación

```bash
npm run compile
```

### Limpiar y recompila

```bash
rm -r out && npm run compile
```

### Ejecutar tests existentes

```bash
npm run test
```

### Ver estado del workspace

```
F1 → VibeTeacher: diagnostics
```

---

## Checklist Final

- [ ] Test 1: Sesión simple completado ✓
- [ ] Test 2: Múltiples archivos completado ✓
- [ ] Test 3: Configuración completado ✓
- [ ] Test 4: Fragmentos insuficientes completado ✓
- [ ] Test 5: Prevención bucle infinito completado ✓
- [ ] Test 6: Skip e incorrecta completado ✓
- [ ] Test 7: Estados y transiciones completado ✓
- [ ] Test 8: Logs verificados ✓
- [ ] Test 9: Edge cases completado ✓

---

## Reportar Bugs

Si encuentra algún problema, cree un issue en el repositorio con:

1. **Título claro**: "Bug: [descripción corta]"
2. **Reproducción**:
   - Pasos exactos para reproducir
   - Archivos involucrados
3. **Logs**: Copiar/pegar los logs del OUTPUT
4. **Configuración**: Qué configuración tenía
5. **Esperado vs Actual**: Qué debería suceder vs qué sucedió

---

## Notas Importantes

- **Tiempo de acumulación**: 5 segundos desde último fragmento detectado
- **Tiempo de estabilización**: 2 segundos sin cambios en archivo
- **Límite máximo de preguntas**: 3 por sesión (configurable)
- **Priorización**: Diferente archivo > mismo archivo > aleatorio
