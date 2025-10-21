# VibeTeacher 🎓

**Transforma el código generado por IA en oportunidades de aprendizaje activo**

VibeTeacher es una extensión de VS Code que introduce "pausas educativas" inteligentes durante el desarrollo asistido por IA. En lugar de simplemente copiar código generado por herramientas como Cursor, Copilot o ChatGPT, VibeTeacher te desafía a comprenderlo realmente mediante preguntas contextuales.

## ✨ Características Principales

- 🤖 **Detección Automática de Código IA**: Identifica cuando pegas o generas código con herramientas de IA
- 📝 **Preguntas Contextuales**: Genera preguntas específicas sobre el código detectado usando Claude AI
- 🎨 **Resaltado Visual**: Marca las líneas relevantes con colores distintivos
- ✅ **Validación Inteligente**: Evalúa tus respuestas semánticamente, no literalmente
- 📊 **Seguimiento de Progreso**: Estadísticas diarias, precisión y rachas de aprendizaje
- ⚙️ **Personalizable**: Ajusta dificultad y frecuencia según tu nivel

## 🚀 Inicio Rápido

1. **Instala la extensión** (ver [SETUP.md](./SETUP.md) para instrucciones detalladas)
2. **Configura tu Claude API key** en los settings de VS Code
3. **Activa VibeTeacher** desde el panel lateral
4. **Genera código con IA** y responde las preguntas que aparecen

## 📸 Ejemplo de Uso

### Panel Lateral

El panel muestra tu progreso, estadísticas y la pregunta activa actual.

### Pregunta en Código

```typescript
// VibeTeacher: ¿Qué hace esta línea y por qué se usa await?
// (Las líneas 45, 46 están resaltadas)
//
// >>> Respuesta:
// await pausa la ejecución hasta que la promesa se resuelva...
// <<<

const result = await fetchData();
```

## 🎯 Tipos de Pausas Educativas

### Code Annotation Challenge (MVP)

Responde preguntas sobre qué hace el código específico:

- "¿Qué hace esta línea?"
- "¿Por qué se usa este patrón?"
- "¿Cuál es el propósito de esta función?"

### Próximamente

- **Code Prediction**: Completa partes del código que fueron ocultadas
- **Code Assembly**: Reordena bloques de código desorganizados

## 📊 Estadísticas y Progreso

VibeTeacher rastrea tu aprendizaje:

- Pausas completadas por día
- Porcentaje de precisión
- Racha de días consecutivos
- Historial de respuestas recientes

## ⚙️ Configuración

```json
{
  "vibeteacher.claudeApiKey": "tu-api-key",
  "vibeteacher.difficulty": "medium", // easy, medium, hard
  "vibeteacher.quizFrequency": "medium", // low, medium, high
  "vibeteacher.highlightingEnabled": true
}
```

## 🛠️ Desarrollo

```bash
# Instalar dependencias
npm install

# Compilar
npm run compile

# Ejecutar tests
npm run test:unit

# Modo watch
npm run watch
```

## 📖 Documentación

- [Setup Guide](./SETUP.md) - Instrucciones detalladas de instalación
- [MVP Detailed](./docs/MVP-Detailed.md) - Especificación completa del MVP
- [Technology Stack](./docs/tecnology-stack.md) - Stack tecnológico

## 🤝 Contribuir

Las contribuciones son bienvenidas! Por favor:

1. Fork el proyecto
2. Crea una rama para tu feature (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

## 📝 Licencia

MIT License - ver [LICENSE](LICENSE) para más detalles

## 🙏 Agradecimientos

- Anthropic por la API de Claude
- La comunidad de VS Code por las excelentes herramientas de desarrollo

---

**¿Preguntas o sugerencias?** Abre un issue en GitHub

**¡Aprende mientras codificas! 🚀**
