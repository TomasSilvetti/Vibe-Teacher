## Contexto

- cuando la IA inserta un codigo a eso le llamamos un "fragmento"
- Un fragmento se divide a su vez en "porciones" (una porcion es una parte del fragmento que se puede explicar por separado)

## Investigar

- [ ] Investigar si se puede hacer que la extension cargue mas rapido. Cuales son las cosas que hacen que una extension cargue lento (para considerar a futuro que errores no debemos cometer)
- [ ] Investigar si podemos hacer que las explicaciones del modo study se muestren mas rapido

## Features por hacer


- Con la nueva logica de division de fragmentos en porciones fijas, el usuario debe poder configurar la cantidad de porciones que se explican por sesion (Una sesion incluye todos los fragmentos que fueron insertados por la IA en el ultimo prompt+respuesta)
  - [ ] Las opciones para esta configuracion seran:
    1. Todas las porciones incluidas en el fragmento se explican
    2. La mitad de las porciones incluidas en el fragmento se explican
    3. Una sola porcion por fragmento se explica

### Bugs
- [ ] En el modo estudio con cada actualizacion del editor se "auto-selecciona" la opcion de mostrar todas las porciones, no se mantiene la configuracion que eligio el usuario, y probablemente esto es lo que genera el problema de que se realiza el paso a paso por todas las porciones indiscriminadamente

- [ ] En algunos pasos los comentarios tardan mucho tiempo en aparecer, vamos a camiar la logica de llamada a la API para que pida el comentario explicativo para las primeras 2 porciones inmediatamente antes de iniciar el study walktrough y si el usuario efectivamente inicia el modo study el sistema hace la segunda llamada para los siguientes 5 pasos en forma de batch, y apenas recibe la respuesta de esa llamada hace la ultima llamada para obtener los comentarios explicativos del resto de porciones que falten para completar todos los pasos. De esta forma los comentarios generados se guardan en memoria y se muestran instantaneamente en el momento que se necesitan

- [ ] Todo comentario insertado por Vibe teacher debe ser eliminado si se cierra el IDE.
- [ ] Si se finaliza el estudio y se estaba insertando un comentario puede quedar resaltado y no poder sacarlo, agregar boton para limpiar todos los comentarios y resaltados de VibeTeacher.


#### Modo Review

#### Modo Study
