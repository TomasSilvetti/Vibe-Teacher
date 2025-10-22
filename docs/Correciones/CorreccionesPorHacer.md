## Features por hacer

- [x] Cuando la IA genera multiples archivos y multiples implementaciones de codigo nuevas, vamos a acumular el codigo implementado por la IA y luego de forma aleatoria se elegira uno de los archivos, el sistema automaticamente abrira el archivo y generara la pregunta sobre algun codigo nuevo que se añadio.
- [x] Implementar la deteccion automatica de la respuesta una vez que el usuario escriba la palabra clave "..." (tres puntos seguidos) para indicar que ya respondio la pregunta.
- [x] Implementar la opcion de omitir la pregunta escribiendo la palabra clave "omitir" (sin comillas) para indicar que el usuario quiere omitir la pregunta.
- [ x ] Implementar una nueva logica para que si la IA genera codigo en multiples archivos, la pregunta de vibe teacher pueda ser generada en cualquiera de los archivos de forma aleatoria, en vez de solo el ultimo archivo que se agrego y luego redirigir al usuario al archivo donde se encuentra la pregunta generada.


### Bugs

- [ x ] La funcionalidad de escribir omitir para omitir la pregunta tiene errores
- [ x ] El highlight de los textos que el usuario debe leer para responder se esta resaltando mal, esta pasando que se resaltan una linea por debajo de donde deberia estar resaltado
- [ ] El contador de pausas del sidebar esta contando muchas mas pausas de las que en realidad se estan realizando

### Funcionales

### Visuales

- [ x ] Boton switch para activar vibeteacher esta desalineado cuando el tamaño del sidebar es pequeño
- [ x ] Cambiar el color del texto de la pregunta generada a un color violeta. (el texto del comentario)
- [x] El color violeta de la pregunta que inserta vibeteacher y el estilo que resalta el codigo relacionado a la pregunta desaparecen si se cambia de archivo y se vuelve al archivo donde se encuentra la pregunta generada, deberia mantenerse los archivos aunque abra otro archivo y vuelva al que tiene la pregunta generada.
