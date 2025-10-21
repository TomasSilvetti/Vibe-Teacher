# Funcionalidades Pendientes por Implementar - VibeTeacher MVP

## Resumen Ejecutivo

Este documento detalla las funcionalidades del MVP de VibeTeacher que **NO** están incluidas en el plan de implementación actual (`vibeteacher-mvp-implementation-0162bfcf.plan.md`) pero que **SÍ** están especificadas en el alcance del MVP (`MVP-Detailed.md`).

---

## 🚫 Tipos de Pausas Educativas NO Implementadas

### HU-09: Code Prediction (NO IMPLEMENTADA)

**Estado:** ❌ No incluida en el plan actual

**Descripción:**
Sistema que oculta partes estratégicas del código generado por IA y pide al usuario que las complete, demostrando que puede anticipar la lógica correcta.

**Funcionalidades específicas:**

- Ocultar parámetros clave en llamadas a funciones con símbolos `#####`
- Ocultar condiciones en sentencias if/else
- Ocultar valores de retorno o asignaciones importantes
- Ocultar partes de bucles o iteraciones
- Validar sintaxis y lógica de la respuesta del usuario
- Proporcionar pistas si el usuario lo solicita
- Mostrar código completo correcto después de responder
- Ajustar dificultad progresivamente según nivel configurado
- Botón "Validar la respuesta" en el sidebar
- Restaurar código original sin modificaciones al terminar

**Archivos a crear:**

- `src/services/quiz/PredictionChallenge.ts`
- `src/core/utils/CodeObfuscator.ts` (para ocultar partes del código)

**Criterios de aceptación pendientes:**

- [ ] El sistema oculta partes lógicas del código (no solo sintaxis)
- [ ] El usuario debe escribir el código faltante, no solo seleccionar opciones
- [ ] Se aceptan múltiples soluciones válidas si son lógicamente equivalentes
- [ ] El sistema proporciona pistas si el usuario lo solicita
- [ ] Se muestra el código completo correcto después de responder
- [ ] Las predicciones son progresivamente más difíciles según el nivel y la configuración
- [ ] El sistema valida sintaxis y lógica de la respuesta del usuario
- [ ] El código original no sufre modificaciones al terminar la pausa
- [ ] El sistema proporciona un botón para "Validar la respuesta"

---

### HU-10: Code Assembly Puzzle (NO IMPLEMENTADA)

**Estado:** ❌ No incluida en el plan actual

**Descripción:**
Sistema que presenta bloques de código desorganizados que el usuario debe reordenar correctamente mediante copiar y pegar, demostrando comprensión de la estructura sintáctica.

**Funcionalidades específicas:**

- Dividir código en bloques lógicos coherentes
- Desordenar aleatoriamente los bloques con etiquetas (A, B, C, etc.)
- Proporcionar espacio delimitado para pegar las líneas en orden correcto
- Validar orden correcto basado en sintaxis y lógica
- Múltiples niveles de dificultad (2-5 bloques, 5-10 bloques)
- Feedback instantáneo al completar y confirmar respuesta
- Permitir revisar código correcto después de fallar
- Mantener indentación y formato original de los bloques
- Restaurar código original sin modificaciones al terminar

**Archivos a crear:**

- `src/services/quiz/AssemblyChallenge.ts`
- `src/core/utils/CodeBlockSplitter.ts` (para dividir código en bloques lógicos)

**Criterios de aceptación pendientes:**

- [ ] El código se divide en bloques lógicos coherentes
- [ ] Los bloques pueden ser reordenados mediante copiar y pegar
- [ ] El sistema valida el orden correcto basado en la sintaxis y lógica
- [ ] Existen múltiples niveles de dificultad (2-5 bloques, 5-10 bloques)
- [ ] El sistema muestra feedback instantáneo al completar y confirmar la respuesta
- [ ] Se permite revisar el código correcto después de fallar
- [ ] Los bloques mantienen indentación y formato original
- [ ] El código original no sufre modificaciones al terminar la pausa

---

## ⚙️ Configuración Avanzada Pendiente

### HU-01: Configuración de Tipos de Pausas (PARCIALMENTE IMPLEMENTADA)

**Estado:** ⚠️ Implementación parcial en el plan actual

**Lo que SÍ está en el plan:**

- Frecuencia de pausas (cada 5/10 inserciones, auto, manual)
- Nivel de dificultad (básico, intermedio, avanzado)
- Idioma (español, inglés)

**Lo que NO está en el plan:**

- **Checkboxes para habilitar/deshabilitar tipos de pausas:**
  - [ ] Code Annotation Challenge (checkbox)
  - [ ] Code Prediction (checkbox)
  - [ ] Code Assembly Puzzle (checkbox)

**Impacto:**
El usuario no podrá seleccionar qué tipos de pausas educativas desea activar. Según el plan actual, solo tendrá disponible Code Annotation Challenge sin opción de elegir.

**Archivos a modificar:**

- `src/ui/sidebar/ConfigurationPanel.ts` (agregar checkboxes de tipos de pausas)
- `package.json` (agregar configuraciones para cada tipo de pausa)
- `src/core/config/StateManager.ts` (gestionar estado de tipos de pausas activas)

---

## 🎨 Características de Interfaz Pendientes

### HU-11: Funcionalidades Avanzadas del Panel Lateral (PARCIALMENTE IMPLEMENTADA)

**Estado:** ⚠️ Implementación parcial en el plan actual

**Lo que SÍ está en el plan:**

- Toggle de activación/desactivación
- Estadísticas rápidas (pausas hoy, precisión, racha)
- Botón "Validar Respuesta"
- Historial reciente (últimas 5 preguntas)
- Diseño simple con tema violeta

**Lo que NO está explícitamente en el plan:**

- **Controles de sesión:**
  - [ ] Botón "Reiniciar progreso"
  - [ ] Botón "Ver historial completo" (modal o vista expandida)
- **Configuración rápida:**

  - [ ] Botones rápidos para cambiar frecuencia sin ir a configuración
  - [ ] Botones rápidos para cambiar dificultad sin ir a configuración

- **Opción de colapsar/expandir secciones:**
  - [ ] Secciones colapsables para ahorrar espacio

**Archivos a modificar:**

- `src/ui/sidebar/SidebarProvider.ts` (agregar controles de sesión y secciones colapsables)
- `src/ui/modal/HistoryModal.ts` (crear modal de historial completo) - **NUEVO ARCHIVO**

---

### HU-12: Indicadores Visuales Avanzados (PARCIALMENTE IMPLEMENTADA)

**Estado:** ⚠️ Implementación parcial en el plan actual

**Lo que SÍ está en el plan:**

- Indicador en barra de estado de VS Code
- Estados: 🟢 Activo, 🔴 Inactivo, 🟡 Procesando, 🔵 Pregunta Activa
- Tooltips explicativos

**Lo que NO está en el plan:**

- **Estado adicional:**
  - [ ] 🟠 **Error:** Problema con configuración o servicio IA
- **Notificaciones toast:**
  - [ ] Notificaciones para cambios de estado importantes
  - [ ] Alertas cuando hay problemas con la API de Claude
- **Indicadores en el editor:**
  - [ ] Iconos cerca del código afectado (gutter icons)
  - [ ] Badge en el panel lateral mostrando estado actual

**Archivos a crear/modificar:**

- `src/ui/notifications/ToastManager.ts` - **NUEVO ARCHIVO**
- `src/ui/sidebar/StatusBarManager.ts` (agregar estado de error)
- `src/ui/decorations/DecorationManager.ts` (agregar gutter icons)

---

## 📊 Métricas y Progreso Avanzados

### HU-15: Métricas de Aprendizaje Avanzadas (PARCIALMENTE IMPLEMENTADA)

**Estado:** ⚠️ Implementación parcial en el plan actual

**Lo que SÍ está en el plan:**

- Estadísticas básicas: pausas hoy, precisión, racha
- Últimas 5 preguntas con resultados
- Visualización simple de progreso

**Lo que NO está en el plan:**

- **Progreso semanal:**
  - [ ] Gráfico simple de actividad semanal
- **Conceptos dominados:**
  - [ ] Lista de temas donde el usuario tiene buena precisión
- **Áreas de mejora:**
  - [ ] Conceptos donde necesita más práctica
- **Logros básicos:**
  - [ ] Hitos desbloqueables (primer día, 10 pausas, etc.)
- **Filtros por período:**
  - [ ] Filtro "hoy"
  - [ ] Filtro "esta semana"
  - [ ] Filtro "este mes"
- **Progreso relativo:**
  - [ ] Comparación con períodos anteriores
- **Opción de compartir:**
  - [ ] Exportar estadísticas básicas (opcional)

**Archivos a crear/modificar:**

- `src/data/models/Statistics.ts` (agregar modelos para conceptos y logros)
- `src/data/analytics/ConceptTracker.ts` - **NUEVO ARCHIVO**
- `src/data/analytics/AchievementSystem.ts` - **NUEVO ARCHIVO**
- `src/ui/sidebar/SidebarProvider.ts` (agregar visualización de métricas avanzadas)

---

## 🧠 Funcionalidades de IA Pendientes

### HU-04: Prevención de Preguntas Repetitivas (NO IMPLEMENTADA)

**Estado:** ❌ No incluida en el plan actual

**Descripción:**
El sistema debe evitar hacer preguntas repetitivas sobre conceptos que el usuario ya ha demostrado dominar.

**Funcionalidades específicas:**

- Trackear conceptos aprendidos por el usuario
- Analizar historial de respuestas correctas
- Identificar patrones de comprensión
- Ajustar generación de preguntas para evitar repetición
- Priorizar conceptos nuevos o no dominados

**Archivos a crear:**

- `src/services/llm/ConceptMemory.ts` - **NUEVO ARCHIVO**
- Modificar `src/services/llm/ClaudeService.ts` para incluir contexto de conceptos aprendidos

**Criterios de aceptación pendientes:**

- [ ] El sistema evita preguntas repetitivas sobre conceptos ya aprendidos
- [ ] Se mantiene registro de conceptos dominados por el usuario

---

### HU-06: Validación Offline Fallback (NO IMPLEMENTADA)

**Estado:** ❌ No incluida en el plan actual

**Descripción:**
Sistema de validación básica offline que funciona cuando la API de Claude no responde o hay problemas de conexión.

**Funcionalidades específicas:**

- Detección de timeout o error de API (> 3 segundos)
- Validación básica por palabras clave
- Validación por longitud de respuesta
- Mensaje al usuario indicando validación offline
- Registro de respuestas validadas offline para revisión posterior

**Archivos a crear:**

- `src/services/llm/OfflineValidator.ts` - **NUEVO ARCHIVO**

**Criterios de aceptación pendientes:**

- [ ] Existe fallback de validación offline básica si la IA no responde

---

## 🎨 Características de Estilo Pendientes

### HU-04: Color Distintivo para Comentarios VibeTeacher (NO IMPLEMENTADA)

**Estado:** ❌ No incluida en el plan actual

**Descripción:**
Los comentarios de VibeTeacher deben tener un color distintivo (violeta suave) para diferenciarlos de comentarios normales.

**Funcionalidades específicas:**

- Aplicar decoración de color a comentarios `// VibeTeacher:`
- Color violeta suave consistente con el tema de la extensión
- No interferir con el syntax highlighting de VS Code

**Archivos a modificar:**

- `src/ui/decorations/DecorationManager.ts` (agregar decoración específica para comentarios)

**Criterios de aceptación pendientes:**

- [ ] El color del texto del comentario debe ser distintivo (ej. violeta suave)

---

## 📋 Resumen de Archivos Nuevos Requeridos

Los siguientes archivos **NO** existen en el plan actual y deben ser creados:

1. `src/services/quiz/PredictionChallenge.ts` - Pausa tipo Code Prediction
2. `src/core/utils/CodeObfuscator.ts` - Ocultar partes del código
3. `src/services/quiz/AssemblyChallenge.ts` - Pausa tipo Code Assembly
4. `src/core/utils/CodeBlockSplitter.ts` - Dividir código en bloques lógicos
5. `src/ui/modal/HistoryModal.ts` - Modal de historial completo
6. `src/ui/notifications/ToastManager.ts` - Sistema de notificaciones toast
7. `src/data/analytics/ConceptTracker.ts` - Trackeo de conceptos aprendidos
8. `src/data/analytics/AchievementSystem.ts` - Sistema de logros
9. `src/services/llm/ConceptMemory.ts` - Memoria de conceptos aprendidos
10. `src/services/llm/OfflineValidator.ts` - Validador offline fallback

---

## 📊 Estadísticas de Implementación

### Historias de Usuario (HU)

| HU    | Nombre                   | Estado en Plan Actual | Falta Implementar                                |
| ----- | ------------------------ | --------------------- | ------------------------------------------------ |
| HU-01 | Configuración            | ⚠️ Parcial            | Checkboxes de tipos de pausas                    |
| HU-02 | Activación/Desactivación | ✅ Completa           | -                                                |
| HU-03 | Detección de Código IA   | ✅ Completa           | -                                                |
| HU-04 | Inserción de Preguntas   | ⚠️ Parcial            | Color distintivo, prevención repetitivas         |
| HU-05 | Resaltado Visual         | ✅ Completa           | -                                                |
| HU-06 | Validación de Respuestas | ⚠️ Parcial            | Fallback offline                                 |
| HU-08 | Code Annotation          | ✅ Completa           | -                                                |
| HU-09 | Code Prediction          | ❌ No incluida        | **TODO**                                         |
| HU-10 | Code Assembly            | ❌ No incluida        | **TODO**                                         |
| HU-11 | Panel Lateral            | ⚠️ Parcial            | Controles de sesión, secciones colapsables       |
| HU-12 | Indicador Visual         | ⚠️ Parcial            | Estado error, notificaciones toast, gutter icons |
| HU-13 | Limpieza Automática      | ✅ Completa           | -                                                |
| HU-14 | Registro de Respuestas   | ✅ Completa           | -                                                |
| HU-15 | Métricas de Aprendizaje  | ⚠️ Parcial            | Gráficos, conceptos, logros, filtros             |

### Resumen Cuantitativo

- **Historias Completas:** 5/13 (38%)
- **Historias Parciales:** 6/13 (46%)
- **Historias No Incluidas:** 2/13 (16%)

---

## 🎯 Priorización Recomendada

### Prioridad Alta (Crítico para MVP)

1. **HU-09: Code Prediction** - Tipo de pausa fundamental del MVP
2. **HU-10: Code Assembly** - Tipo de pausa fundamental del MVP
3. **HU-06: Fallback Offline** - Crítico para experiencia de usuario robusta
4. **HU-01: Checkboxes de tipos de pausas** - Necesario para configuración completa

### Prioridad Media (Importante para UX)

5. **HU-12: Notificaciones toast** - Mejora feedback al usuario
6. **HU-11: Controles de sesión** - Funcionalidad esperada por usuarios
7. **HU-04: Prevención de repetición** - Mejora experiencia de aprendizaje

### Prioridad Baja (Nice to Have)

8. **HU-15: Métricas avanzadas** - Gamificación y motivación
9. **HU-12: Gutter icons** - Mejora visual secundaria
10. **HU-04: Color distintivo comentarios** - Detalle estético

---

## 📝 Notas Finales

Este documento debe actualizarse conforme se implementen las funcionalidades pendientes. Se recomienda revisar cada historia de usuario del MVP-Detailed.md y validar que todos los criterios de aceptación estén cubiertos antes de considerar el MVP completo.

**Última actualización:** 2025-10-20
