<!-- 97480c60-7ba7-49d6-b6c4-6599c8d50e25 7fc99cdb-ff78-4471-8e84-464d040419d2 -->
# Cambiar color de comentarios VibeTeacher a violeta

## Resumen

Modificar el sistema de decoraciones para aplicar un color violeta a todos los comentarios insertados por VibeTeacher, incluyendo el símbolo de comentario y todo el texto.

## Implementación

### 1. Crear nuevo tipo de decoración para comentarios

**Archivo:** `src/ui/decorations/DecorationManager.ts`

- Agregar una nueva propiedad `commentDecorationType` para manejar las decoraciones de los comentarios de VibeTeacher
- Crear la decoración con color violeta (`#9333EA` para tema claro, `#C084FC` para tema oscuro)
- La decoración debe aplicarse a toda la línea de texto, incluyendo el prefijo de comentario

### 2. Agregar método para decorar comentarios

**Archivo:** `src/ui/decorations/DecorationManager.ts`

- Crear método `decorateCommentBlock(document: vscode.TextDocument, startLine: number, endLine: number): void`
- Este método aplicará el color violeta a todas las líneas del comentario de VibeTeacher
- Mantener registro de las decoraciones activas en el mapa existente

### 3. Integrar decoración al insertar comentarios

**Archivo:** `src/services/quiz/AnnotationChallenge.ts`

En el método `createChallenge()`, después de insertar el comentario (línea 103-107):

- Llamar a `decorationManager.decorateCommentBlock()` para aplicar el color violeta
- Pasar el documento, línea de inicio y calcular la línea final basándose en `insertedLines`

### 4. Limpiar decoraciones al remover comentarios

**Archivo:** `src/services/quiz/AnnotationChallenge.ts`

En el método `cleanupChallenge()` (línea 334-373):

- Asegurar que las decoraciones de comentarios también se limpien junto con los highlights
- El método `clearHighlights()` existente debe manejar ambos tipos de decoraciones

### 5. Actualizar método de limpieza

**Archivo:** `src/ui/decorations/DecorationManager.ts`

- Modificar `clearHighlights()` para también limpiar las decoraciones de comentarios
- Asegurar que `dispose()` limpie ambos tipos de decoración

### To-dos

- [ ] Crear nuevo tipo de decoración con color violeta en DecorationManager
- [ ] Agregar método decorateCommentBlock() para aplicar decoración a comentarios
- [ ] Llamar decorateCommentBlock() después de insertar comentario en AnnotationChallenge
- [ ] Actualizar cleanup para remover decoraciones de comentarios