# VibeTeacher - Setup Guide

## 🚀 Instalación y Configuración

### Requisitos Previos

- VS Code 1.85.0 o superior
- Node.js 18 o superior
- Una API key de Claude (Anthropic)

### Instalación

1. **Clonar el repositorio:**

```bash
git clone https://github.com/yourusername/vibeteacher.git
cd vibeteacher
```

2. **Instalar dependencias:**

```bash
npm install
```

3. **Compilar la extensión:**

```bash
npm run compile
```

4. **Ejecutar en modo desarrollo:**
   - Presiona `F5` en VS Code para abrir una nueva ventana con la extensión cargada
   - O usa el comando `Debug: Start Debugging` desde la paleta de comandos

### Configuración Inicial

#### 1. Obtener API Key de Claude

1. Ve a [https://console.anthropic.com/](https://console.anthropic.com/)
3. Crea una cuenta o inicia sesión
4. Ve a "API Keys" en el menú
5. Crea una nueva API key
6. Copia la key (la necesitarás en el siguiente paso)

#### 2. Configurar la API Key en VS Code

1. Abre VS Code Settings (`Ctrl+,` o `Cmd+,`)
2. Busca "VibeTeacher"
3. Pega tu API key en el campo "Claude API Key"

**Alternativamente, puedes configurarlo via JSON:**

```json
{
  "vibeteacher.claudeApiKey": "tu-api-key-aqui",
  "vibeteacher.difficulty": "medium",
  "vibeteacher.quizFrequency": "medium",
  "vibeteacher.highlightingEnabled": true
}
```

### Uso Básico

#### 1. Activar VibeTeacher

1. Abre el panel lateral de VibeTeacher (icono 🎓 en la barra lateral)
2. Haz clic en el toggle para activar la extensión
3. El logo cambiará a color violeta cuando esté activo

#### 2. Generar Código con IA

Usa cualquier herramienta de IA para generar código:

- **Cursor**: Usa Ctrl+K para generar código
- **GitHub Copilot**: Acepta sugerencias con Tab
- **Copiar desde ChatGPT/Claude**: Pega código generado por IA

#### 3. Responder Preguntas

Cuando VibeTeacher detecte código de IA:

1. Se insertará un comentario con una pregunta educativa
2. Las líneas relevantes se resaltarán en violeta
3. Escribe tu respuesta en la sección marcada:
   ```
   // >>> Respuesta:
   // Tu respuesta aquí...
   // <<<
   ```
4. Haz clic en "Validar Respuesta" en el panel lateral
5. Recibirás feedback inmediato

#### 4. Ver Estadísticas

El panel lateral muestra:

- **Pausas completadas hoy**
- **Precisión** (% de respuestas correctas)
- **Racha** (días consecutivos usando VibeTeacher)
- **Actividad reciente** (últimas 5 preguntas)

### Configuración Avanzada

#### Ajustar Dificultad

En el panel lateral, selecciona el nivel de dificultad:

- **Básico**: Preguntas sobre sintaxis y funcionamiento básico
- **Intermedio**: Preguntas sobre lógica y flujo de control
- **Avanzado**: Preguntas sobre patrones, optimización y mejores prácticas

#### Ajustar Frecuencia

Controla con qué frecuencia aparecen las pausas educativas:

- **Baja**: Menos interrupciones
- **Media**: Balance entre aprendizaje y productividad
- **Alta**: Máximo aprendizaje

#### Deshabilitar Resaltado Visual

Si prefieres no ver el resaltado de código:

```json
{
  "vibeteacher.highlightingEnabled": false
}
```

### Comandos Disponibles

- `VibeTeacher: Toggle Activation` - Activar/desactivar la extensión
- `VibeTeacher: Validate Answer` - Validar respuesta actual

### Atajos de Teclado

Puedes configurar atajos personalizados en VS Code:

```json
{
  "key": "ctrl+shift+v",
  "command": "vibeteacher.validateAnswer"
}
```

### Troubleshooting

#### La extensión no detecta código de IA

- Verifica que VibeTeacher esté activado (logo violeta)
- Asegúrate de estar pegando/generando >5 líneas de código
- Revisa que el archivo no esté en la lista de exclusiones (.md, .json, etc.)

#### Error al validar respuestas

- Verifica que tu Claude API key esté configurada correctamente
- Revisa que tengas créditos disponibles en tu cuenta de Anthropic
- Comprueba tu conexión a internet

#### Las preguntas no aparecen

- Asegúrate de que el código detectado sea significativo (no solo comentarios)
- Verifica que hayas escrito una respuesta antes de validar
- Revisa la consola de desarrollador (`Help > Toggle Developer Tools`)

### Desarrollo

#### Ejecutar Tests

```bash
npm run test:unit
```

#### Compilar en Modo Watch

```bash
npm run watch
```

#### Generar Package

```bash
vsce package
```

### Soporte

Si encuentras problemas:

1. Revisa la consola de desarrollador de VS Code
2. Abre un issue en GitHub con:
   - Versión de VS Code
   - Logs de error
   - Pasos para reproducir el problema

### Privacidad

- Todos los datos se almacenan localmente en VS Code
- Las preguntas y respuestas se envían a la API de Claude para validación
- No se comparte información con terceros
- Puedes limpiar tu historial en cualquier momento desde la configuración

### Próximas Funcionalidades

- [ ] Code Prediction Challenge (completar código oculto)
- [ ] Code Assembly Puzzle (reordenar bloques)
- [ ] Soporte para más idiomas (actualmente solo español)
- [ ] Gamificación y logros
- [ ] Exportar estadísticas

---

**¡Disfruta aprendiendo con VibeTeacher! 🎓✨**
