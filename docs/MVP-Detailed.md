# MVP - VibeTeacher

## 🎯 Alcance del MVP

**VibeTeacher** es una extensión de VS Code que introduce "pausas educativas" inteligentes durante el desarrollo asistido por IA, transformando el flujo de copiar código generado por IA en una experiencia de aprendizaje activo.

### Funcionalidades principales del MVP:
- Detección de código generado por IA en el editor
- Inserción temporal de comentarios con preguntas educativas
- Resaltado visual del código relevante
- Popup modal para respuestas del usuario
- Limpieza automática de comentarios educativos
- Panel lateral persistente con controles básicos

---

## 📋 Historias de Usuario del MVP

### Configuración Inicial

**HU-01: Configuración de la extensión**
*Como usuario* quiero poder configurar las opciones básicas de VibeTeacher (frecuencia de pausas, dificultad, idioma) para adaptar la herramienta a mi nivel de aprendizaje.

**Descripción detallada:**
El usuario necesita un panel de configuración accesible donde pueda ajustar los parámetros fundamentales de VibeTeacher. La configuración debe incluir:

- **Frecuencia de pausas:** Opciones como "cada 5 inserciones", "cada 10 inserciones", "automático" o "manual"
- **Nivel de dificultad:** Básico (preguntas sobre sintaxis), Intermedio (preguntas sobre lógica), Avanzado (preguntas sobre patrones y optimización)
- **Idioma de las preguntas:** Español e ingles (únicos idioma en MVP)
- **Tipos de pausas activas:** checkboxes para habilitar/deshabilitar Code Annotation, Code Prediction, Code Assembly

**Criterios de aceptación:**
- [ ] La configuración se puede acceder desde el panel lateral de VibeTeacher
- [ ] Los cambios de configuración se guardan automáticamente en las settings de VS Code
- [ ] La configuración se aplica inmediatamente sin necesidad de recargar la extensión
- [ ] Existen valores por defecto razonables para todas las opciones
- [ ] La interfaz es intuitiva y agrupa las opciones por categorías lógicas

---

**HU-02: Activación/desactivación**
*Como usuario* quiero poder activar y desactivar VibeTeacher fácilmente desde la barra lateral para usarla solo cuando la necesite.

**Descripción detallada:**
El usuario necesita un control principal claro y accesible para habilitar o deshabilitar completamente la funcionalidad de VibeTeacher. Este control debe ser visible en el  toggle en la esquina superior que se usa para desplegar el panel lateral y tener un estado claro (activo/inactivo). Cuando está inactivo, la extensión no debe insertar preguntas, ni modificar el código, ni mostrar popups.

**Criterios de aceptación:**
- [ ] Existe un toggle principal claramente visible en el panel lateral
- [ ] El estado (activo/inactivo) se indica visualmente cambiando el color del logo de vibeTeacher
- [ ] Cuando está inactivo, no se realizan modificaciones al código ni se muestran modales
- [ ] El estado persiste entre sesiones de VS Code
- [ ] Al desactivar, se limpian automáticamente los comentarios educativos pendientes
- [ ] Al activar, se restaura la configuración anterior sin necesidad de reconfigurar

### Sistema de Pausas Educativas

**HU-03: Detección de código IA**
*Como sistema* quiero detectar automáticamente cuando se inserta código generado por IA (copiado desde Cursor, Copilot, etc.) para activar las pausas educativas.

**Descripción detallada:**
El sistema debe monitorear activamente las inserciones de código en el editor para identificar patrones característicos de código generado por IA. Esto incluye:

- Detección de grandes bloques de código insertados rápidamente (> 5 líneas en < 2 segundos)
- Detección de código insertado por cursor,github copilot, claude code, etc
- Análisis de contexto para determinar si el código parece generado por IA (comentarios, nombres de variables, patrones)
- Ignorar inserciones de código que claramente no son de IA (código digitado caracter por caracter)

**Criterios de aceptación:**
- [ ] El sistema detecta inserciones de código > 5 líneas en menos de 2 segundos
- [ ] El sistema ignora escritura manual (caracter por caracter)
- [ ] El sistema identifica código pegado desde fuentes comunes (Copilot, Cursor, ChatGPT)
- [ ] La detección no causa impacto en el rendimiento del editor
- [ ] Se excluyen tipos de archivo donde no aplica (configuración, README, .env, etc.)

---

**HU-04: Inserción de preguntas en código**
*Como sistema* quiero insertar comentarios temporales con preguntas sobre el código específico generado para forzar la comprensión del usuario.

**Descripción detallada:**
El sistema debe generar e insertar preguntas educativas directamente en el código como comentarios temporales. Estas preguntas deben:

- Ser contextualmente relevantes al código específico detectado
- Tener diferentes niveles de complejidad según la configuración
- Ser claras y concisas, enfocadas en conceptos importantes del código
- Insertarse en lugares estratégicos (justo antes del codigo relevante)
- Ser marcadas con un prefijo especial para identificarlas como comentarios de VibeTeacher
- El color del texto del comentario debe ser distintivo (ej. violeta suave) 

**Criterios de aceptación:**
- [ ] Las preguntas se insertan como comentarios con formato especial "// VibeTeacher: pregunta..."
- [ ] Las preguntas son específicas y relevantes al código detectado
- [ ] Las preguntas se generan según el nivel de dificultad configurado
- [ ] Las preguntas cubren diferentes aspectos: sintaxis, lógica, patrones, buenas prácticas
- [ ] El sistema evita preguntas repetitivas sobre conceptos ya aprendidos
- [ ] Los comentarios temporales no afectan la funcionalidad del código

---

**HU-05: Resaltado visual**
*Como sistema* quiero resaltar visualmente las líneas de código relacionadas con la pregunta educativa para que el usuario identifique fácilmente el contexto.

**Descripción detallada:**
El sistema debe aplicar resaltado visual al código relevante para cada pregunta educativa. El resaltado debe:

- Destacar las líneas específicas de código que la pregunta está evaluando
- Usar colores y estilos visuales consistentes y no intrusivos
- Ser removible automáticamente cuando la pregunta es respondida
- Coexistir con otros resaltados del editor sin conflictos
- Ser configurable (desactivable por usuarios con daltonismo o preferencias visuales)

**Criterios de aceptación:**
- [ ] Las líneas de código relevantes se resaltan con un color distintivo (ej. violeta suave)
- [ ] El resaltado aparece automáticamente con la inserción de la pregunta
- [ ] El resaltado se elimina automáticamente al responder correctamente
- [ ] El resaltado no interfiere con la sintaxis highlight de VS Code
- [ ] Existe opción para desactivar el resaltado en configuración
- [ ] El resaltado funciona en todos los tipos de archivo soportados



**HU-06: Validación de respuestas**
*Como sistema* quiero validar si la respuesta del usuario es correcta usando IA para determinar si realmente entendió el concepto.

**Descripción detallada:**
El sistema debe validar las respuestas del usuario comparándolas con respuestas correctas esperadas. La validación debe:

- Usar IA para evaluar la semántica de la respuesta, no solo la coincidencia exacta
- Considerar respuestas parcialmente correctas con feedback específico
- Proporcionar explicaciones detalladas cuando la respuesta es incorrecta
- Registrar el resultado para estadísticas de aprendizaje
- Tolerar variaciones en la redacción mientras el concepto sea correcto

**Criterios de aceptación:**
- [ ] El sistema valida respuestas con IA (ej. GPT-4 API local)
- [ ] Las respuestas se evalúan semánticamente, no literalmente
- [ ] Se proporciona feedback específico para respuestas incorrectas
- [ ] Las respuestas correctas reciben confirmación y explicación
- [ ] El sistema maneja tiempo de espera razonable (< 3 segundos)
- [ ] Existe fallback de validación offline básica si la IA no responde (buscar explicacion de que vendria a ser el fallback)
- [ ] Los resultados se registran para análisis de progreso

### Tipos de Pausas Educativas

**HU-08: Code Annotation Challenge**
*Como usuario* quiero responder preguntas sobre qué hace una línea específica del código generado para demostrar que entiendo su funcionamiento.

**Descripción detallada:**
Este tipo de pausa consiste en hacer preguntas específicas sobre el funcionamiento de líneas de código particulares. El sistema debe:

- Seleccionar líneas clave del código insertado por la IA y resaltarlas con un color violeta suave
- Generar preguntas sobre el propósito, lógica o resultado de esas líneas
- Enfocarse en conceptos importantes que el usuario debe comprender
- Evitar preguntas triviales o demasiado obvias
- La implementacion original de cursor/github copilot/claude no es alterada luego de la pausa de aprendizaje 
- Indicar claramente la zona donde se responde a la pregunta (para que la VibeTeacher extraiga la respuesta y la verifique)

**Ejemplos de preguntas:**
- "¿Qué hace esta línea `const result = data.filter(item => item.active)`?"
- "¿Por qué se usa `await` en esta llamada a la API?"
- "¿Qué patrón de diseño se está implementando aquí?"

**Ejemplo de visualizacion** **( Sobre el archivo donde se detecto que el modelo inserto codigo)**
<div className="space-y-4">
      {/* Campo de título (ahora de solo lectura) */}
      <div>
      /// VibeTeacher: Cual hace esta linea? 
      /// (esta linea encerrada es resaltada por el sistema con color violeta claro)
        <label htmlFor="titulo" className="block text-sm font-medium text-gray-700 mb-1">
          Título del documento <span className="text-red-500">*</span>
        </label>
        ///
        /// Introduzca su respuesta debajo entre los caracteres (mostrar caracteres de seapracion)
            Respuesta del usuario...
        ///
        <input
          type="text"
          id="titulo"
          name="titulo"
          value={formData.titulo}
          className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100 cursor-not-allowed"
          placeholder="Se extraerá automáticamente del nombre del archivo"
          disabled={true}
          required
        />
        <p className="text-xs text-gray-500 mt-1">
          El título se extrae automáticamente del nombre del archivo subido.
        </p>
      </div>

**Criterios de aceptación:**
- [ ] Las preguntas son específicas sobre líneas concretas de código (< 5 lineas)
- [ ] El sistema identifica las líneas más importantes para preguntar 
- [ ] Las preguntas cubren diferentes aspectos: propósito, funcionamiento, resultado
- [ ] Las respuestas se validan considerando múltiples explicaciones válidas
- [ ] Se evitan preguntas sobre sintaxis trivial o nombres obvios
- [ ] El sistema proporciona feedback educativo en todas las respuestas
- [ ] Las preguntas tienen dificultad apropiada según configuración
- [ ] El codigo original que implemento cursor/calude code/github copilot no sufre modificaciones al terminar la pausa
- [ ] El sistema extrae exitosamente la respuesta del codigo (seccion delimitada por los caracteres especiales)

---

**HU-09: Code Prediction**
*Como usuario* quiero completar partes del código que fueron ocultadas para demostrar que puedo anticipar la lógica correcta.

**Descripción detallada:**
El sistema debe ocultar partes estratégicas del código generado y pedir al usuario que las complete. Esto incluye:

- Ocultar parámetros clave en llamadas a funciones
- Ocultar condiciones en sentencias if/else
- Ocultar valores de retorno o asignaciones importantes
- Ocultar partes de bucles o iteraciones
- Etc
- La implementacion original de cursor/github copilot/claude no es alterada luego de la pausa de aprendizaje

**Ejemplo de visualizacion** **( Sobre el archivo donde se detecto que el modelo inserto codigo)**

/// VibeTeacher: Que falta en los parametros?:
@router.get("/{documento_id}/history", response_model=List[schemas.HistorialAcceso])
async def get_document_history(
    documento_id: int,
    page: int = Query(#######,#########,#######), <--- Se ocultano los parametros con los simbolos "#####" 
    page_size: int = Query(20, description="Tamaño de página", ge=1, le=100),
    current_user: models.Usuario = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):

**Criterios de aceptación:**
- [ ] El sistema oculta partes lógicas del código (no solo sintaxis)
- [ ] El usuario debe escribir el código faltante, no solo seleccionar opciones
- [ ] Se aceptan múltiples soluciones válidas si son lógicamente equivalentes
- [ ] El sistema proporciona pistas si el usuario lo solicita
- [ ] Se muestra el código completo correcto después de responder
- [ ] Las predicciones son progresivamente más difíciles según el nivel y la configuracion
- [ ] El sistema valida sintaxis y lógica de la respuesta del usuario 
- [ ] El codigo original que implemento cursor/calude code/github copilot no sufre modificaciones al terminar la pausa
- [ ] El sistema proporciona un boton para permitir "Validar la respuesta"

---

**HU-10: Code Assembly Puzzle** 
*Como usuario* quiero reordenar bloques de código desorganizados para demostrar que entiendo la estructura sintáctica correcta.

**Descripción detallada:**
El sistema presenta bloques de código desorganizados que el usuario debe reordenar correctamente. Esto incluye:

- Proporcionar al usuario un numero de lineas de codigo desordenadas para que copie y pegue en el orden correcto
- Dividir el código en bloques lógicos coherentes
- Desordenar aleatoriamente los bloques
- Proporcionar un espacio para pegar las lineas en el orden correcto señalizado claramente (marcado con caracteres que no interfieren con el lenguaje)
- Validar no solo el orden sino también la sintaxis resultante
- La implementacion original de cursor/github copilot/claude no es alterada luego de la pausa de aprendizaje

**Ejemplo:**
```typescript
// Bloques desorganizados:
// A) } catch (error) {
// B) try {
// C) console.log('Data fetched:', result);
// D) const result = await fetchData();
// E) }

// Seccion para pegar la respuesta:
-
-
-
-
-
//

// Orden correcto: B → D → C → A → E (oculto al principio, se muestra luego de responder y confirmar respuesta)
```

**Criterios de aceptación:**
- [ ] El código se divide en bloques lógicos coherentes
- [ ] Los bloques pueden ser reordenados mediante copiar y pegar
- [ ] El sistema valida el orden correcto basado en la sintaxis y lógica
- [ ] Existen múltiples niveles de dificultad (2-5 bloques, 5-10 bloques)
- [ ] El sistema muestra feedback instantáneo al completar y confimar la repsuesta
- [ ] Se permite revisar el código correcto después de fallar
- [ ] Los bloques mantienen indentación y formato original
- [ ] El codigo original que implemento cursor/calude code/github copilot no sufre modificaciones al terminar la pausa

### Gestión de Interfaz

**HU-11: Panel lateral persistente**
*Como usuario* quiero ver un panel lateral siempre visible con el progreso de aprendizaje y controles rápidos para gestionar la extensión.

**Descripción detallada:**
El panel lateral debe ser la interfaz principal de VibeTeacher, siempre accesible desde la barra lateral de VS Code. Debe contener:

- **Sección de estado:** Toggle principal para activar/desactivar
- **Estadísticas rápidas:** Pausas completadas hoy, precisión total, racha actual
- **Configuración rápida:** Botones para cambiar frecuencia y dificultad
- **Historial reciente:** Últimas 5 preguntas con sus resultados
- **Controles de sesión:** Reiniciar progreso, ver historial completo
- **Links a configuración:** Acceso rápido a configuración avanzada
- **Diseño simple:** El sidebar tiene un estilo simple, que encaja perfecto con el IDE y solo tiene detalles en colores violeta claro
- **Boton para confirmar respuesta:** Cuando el usaurio termina de contestar hace click en un boton para verificar su respuesta 

**Criterios de aceptación:**
- [ ] El panel está siempre visible en la barra lateral de VS Code cuando esta activa una pausa de estudio
- [ ] Los datos se actualizan en tiempo real sin recargar
- [ ] El diseño es limpio y no ocupa demasiado espacio horizontal
- [ ] Los elementos interactivos tienen estados visuales claros
- [ ] El panel persiste entre sesiones y recargas de VS Code
- [ ] Existe opción de colapsar/expandir secciones
- [ ] La información se presenta de forma jerárquica y fácil de escanear
- [ ] El estilo del sidebar utiliza el theme del IDE (oscuro/claro/etc)


---

**HU-12: Indicador visual de estado**
*Como usuario* quiero ver visualmente si VibeTeacher está activo, inactivo o procesando una pregunta para entender el estado actual.

**Descripción detallada:**
El sistema debe proporcionar indicadores visuales claros sobre su estado en múltiples lugares:

- **Icono en la barra de estado:** Cambia de color/ícono según el estado
- **Indicador en el panel lateral:** Badge o ícono principal
- **Notificaciones toast:** Para cambios de estado importantes
- **Indicadores en el editor:** Iconos cerca del código afectado

**Estados posibles:**
- 🟢 **Activo:** Funcionando normalmente, esperando código IA
- 🔴 **Inactivo:** Desactivado, no procesa código
- 🟡 **Procesando:** Analizando código o generando pregunta
- 🔵 **Pregunta activa:** Modal abierto esperando respuesta
- 🟠 **Error:** Problema con configuración o servicio IA

**Criterios de aceptación:**
- [ ] Existe indicador visual en la barra de estado de VS Code
- [ ] Los tooltips explican el significado de cada estado
- [ ] Las transiciones entre estados son suaves y claras
- [ ] El indicador principal es visible sin ser intrusivo
- [ ] Los estados se actualizan inmediatamente al cambiar
- [ ] Existe documentación sobre el significado de cada estado

---

**HU-13: Limpieza automática**
*Como sistema* quiero eliminar automáticamente los comentarios educativos y resaltados después de que el usuario responda correctamente para mantener el código limpio.

**Descripción detallada:**
El sistema debe mantener el código limpio eliminando todos los artefactos temporales de VibeTeacher cuando ya no son necesarios. Esto incluye:

- **Comentarios educativos:** Eliminar "// VibeTeacher: ..." después de responder correctamente
- **Resaltados:** Quitar decoraciones visuales del código
- **Marcadores temporales:** Limpiar bookmarks o indicadores temporales
- **Modales activos:** Cerrar modales cuando la pregunta se resuelve
- **Estado del editor:** Restaurar el estado original del editor

**Criterios de aceptación:**
- [ ] Los comentarios VibeTeacher se eliminan inmediatamente después de respuesta correcta
- [ ] Los resaltados desaparecen simultáneamente con los comentarios
- [ ] El código queda exactamente como estaba antes de la intervención de VibeTeacher
- [ ] La limpieza funciona incluso si hay múltiples preguntas activas
- [ ] No se eliminan comentarios originales del usuario, solo los de VibeTeacher
- [ ] El sistema puede revertir la limpieza si hay errores
- [ ] Existe configuración para mantener los comentarios por razones de debugging

### Sistema de Progreso

**HU-14: Registro de respuestas**
*Como sistema* quiero registrar las respuestas correctas e incorrectas del usuario para llevar un seguimiento básico de progreso.

**Descripción detallada:**
El sistema debe mantener un registro detallado de todas las interacciones del usuario con las pausas educativas. Los datos a registrar incluyen:

- **Información básica:** Timestamp, tipo de pregunta, respuesta del usuario, resultado
- **Contexto del código:** Lenguaje, tipo de archivo, línea afectada
- **Metadatos:** Tiempo de respuesta, nivel de dificultad, tipo de pausa
- **Progreso por concepto:** Trackeo de conceptos aprendidos y reforzados
- **Historial persistente:** Datos guardados entre sesiones

**Criterios de aceptación:**
- [ ] Cada respuesta se registra con timestamp y resultado exacto
- [ ] Se almacena el contexto del código asociado a cada pregunta
- [ ] Los datos persisten entre sesiones de VS Code
- [ ] Se mantiene estadísticas agregadas (diarias, semanales, mensuales)
- [ ] El registro es local y no requiere conexión a servicios externos
- [ ] Existe opción de limpiar el historial para proteger privacidad

---

**HU-15: Métricas de aprendizaje**
*Como usuario* quiero ver estadísticas básicas (pausas completadas, precisión, conceptos aprendidos) en el panel lateral para motivarme a seguir aprendiendo.

**Descripción detallada:**
El panel lateral debe mostrar métricas visuales que motiven al usuario y le permitan seguir su progreso. Las métricas incluyen:

- **Estadísticas de hoy:** Pausas completadas, precisión, tiempo promedio
- **Racha actual:** Días consecutivos usando VibeTeacher
- **Progreso semanal:** Gráfico simple de actividad
- **Conceptos dominados:** Lista de temas donde tiene buena precisión
- **Áreas de mejora:** Conceptos donde necesita más práctica
- **Logros desbloqueados:** Hitos básicos (primer día, 10 pausas, etc.)

**Criterios de aceptación:**
- [ ] Las estadísticas se actualizan en tiempo real
- [ ] Los datos se presentan visualmente con gráficos simples
- [ ] Existen filtros por período (hoy, esta semana, este mes)
- [ ] Las métricas incluyen tanto cuantitativas como cualitativas
- [ ] Se muestra progreso relativo (mejora respecto a períodos anteriores)
- [ ] La interfaz es motivadora pero no competitiva
- [ ] Los datos son fácilmente comprensibles sin necesidad de explicaciones
- [ ] Existe opción de compartir estadísticas básicas (opcional)

---

## 🔧 Características Técnicas del MVP

### Arquitectura Básica
- DocumentEditor: Modificación del archivo activo
- DecorationManager: Resaltado visual de código
- ModalProvider: Gestión de popups
- PersistentSidebar: UI lateral
- TextManipulator: Manipulación de comentarios temporales

### Integraciones
- VS Code Extension API
- Servicio de IA para validación de respuestas
- Sistema de detección de cambios en archivos

### Limitaciones del MVP
- Un solo idioma (español)
- 3 tipos de pausas educativas básicas
- Sin sistema de perfiles de usuario
- Sin integración con repositorios remotos
- Sin gamificación avanzada