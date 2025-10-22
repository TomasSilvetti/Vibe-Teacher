<!-- ac895397-4d36-4b0a-adde-d40bb4a2dab1 e8f38902-267e-4b56-9a05-df40804158d7 -->
# Plan: Refactorizar Configuraciones del Sidebar con Botones

## Objetivo

Mejorar la UX del sidebar reemplazando los dropdowns por botones segmentados y consolidar las configuraciones de frecuencia y preguntas por sesión en una sola configuración.

## Cambios Principales

### 1. Eliminar configuración de frecuencia (quizFrequency)

- **package.json**: Eliminar la propiedad `vibeteacher.quizFrequency` de la configuración
- **SidebarProvider.ts**: Remover todas las referencias a `quizFrequency`/`frequency`:
- Línea 87-89: Eliminar handler de `config.quizFrequency`
- Línea 140: Eliminar del objeto de configuración enviado
- Línea 567-571: Eliminar el dropdown HTML de frecuencia
- Línea 678: Eliminar la referencia a `frequencySelect`
- Línea 721-728: Eliminar el event listener
- Línea 816: Eliminar la asignación de valor

### 2. Renombrar y consolidar questionsPerSession

- **package.json**: Actualizar la descripción para reflejar que controla la cantidad de preguntas
- Mantener los valores: low (1), medium (2), high (3)

### 3. Reemplazar todos los dropdowns por botones segmentados

#### HTML a reemplazar (líneas 556-587):

- Dificultad: 3 botones (Básico, Intermedio, Avanzado)
- Preguntas por sesión: 3 botones (1 pregunta, 2 preguntas, 3 preguntas)
- Generación de preguntas: 2 botones (Automática, Manual)

#### Estilos CSS a agregar:

- `.button-group`: Contenedor flex para los botones
- `.config-button`: Estilo base de botones
- `.config-button.active`: Estado activo con resaltado
- `.config-button:hover`: Estado hover

#### JavaScript (líneas 677-746):

- Eliminar referencias a los 3 dropdowns antiguos (mantener solo manualQuestionSection)
- Agregar event listener unificado para todos los botones con `querySelectorAll('.config-button')`
- Implementar lógica de toggle visual (agregar/quitar clase `active`)
- Enviar mensaje de actualización con la configuración correcta

#### Actualización del updateUI (líneas 814-844):

- Eliminar asignaciones de valor a dropdowns
- Agregar lógica para marcar botones activos basándose en la configuración recibida
- Mantener los logs de debug existentes

### 4. Mejorar logging de debug

- Agregar log cuando se hace click en un botón de configuración
- Incluir el valor completo de config en los logs para facilitar debugging

## Archivos a Modificar

1. **package.json** (líneas 55-64, 111-120)

- Eliminar configuración quizFrequency
- Actualizar descripción de questionsPerSession

2. **src/ui/sidebar/SidebarProvider.ts** (múltiples secciones)

- Remover lógica de quizFrequency
- Reemplazar HTML de dropdowns por botones
- Agregar estilos CSS para botones
- Refactorizar event listeners
- Actualizar función updateUI

## Beneficios Esperados

- Mejor feedback visual inmediato
- Eventos de click más confiables que eventos change
- UI más intuitiva y moderna
- Solución al problema de detección de cambio en modo manual
- Configuración más simple (una menos que mantener)

### To-dos

- [ ] Eliminar configuración quizFrequency de package.json y todas sus referencias en SidebarProvider.ts
- [ ] Reemplazar los 3 dropdowns por botones segmentados en el HTML del sidebar
- [ ] Agregar estilos CSS para .button-group, .config-button, .config-button.active y hover
- [ ] Reemplazar event listeners de dropdowns por listener unificado de botones con querySelectorAll
- [ ] Actualizar función updateUI para marcar botones activos en lugar de establecer valores de dropdown
- [ ] Mejorar logs de debug para incluir clicks en botones y configuración completa
- [ ] Probar que el cambio a modo manual ahora se detecta correctamente y muestra el botón