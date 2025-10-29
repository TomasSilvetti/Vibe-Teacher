## Contexto

- cuando la IA inserta un codigo a eso le llamamos un "fragmento"
- Un fragmento se divide a su vez en "porciones" (una porcion es una parte del fragmento que se puede explicar por separado)

## Investigar

- [ ] Investigar si se puede hacer que la extension cargue mas rapido. Cuales son las cosas que hacen que una extension cargue lento (para considerar a futuro que errores no debemos cometer)
- [ ] Investigar si podemos hacer que las explicaciones del modo study se muestren mas rapido

## Features por hacer

### Bugs

- [ ] Prioridad Baja: En algunos pasos los comentarios tardan mucho tiempo en aparecer, vamos a camiar la logica de llamada a la API para que pida el comentario explicativo para las primeras 2 porciones inmediatamente antes de iniciar el study walktrough y los guarda en memoria, luego si el usuario efectivamente inicia el study wlaktrough el sistema hace la segunda llamada a la API para los siguientes 5 pasos en forma de batch, y apenas recibe la respuesta de esa llamada hace la ultima llamada para obtener los comentarios explicativos del resto de porciones que falten para completar todos los pasos. De esta forma los comentarios generados se guardan en memoria y se muestran instantaneamente en el momento que se necesitan

- [ ] Si se finaliza el estudio y se estaba insertando un comentario puede quedar resaltado y no poder sacarlo, agregar boton en el sidebar para limpiar todos los comentarios y resaltados de VibeTeacher.

#### Modo Review

#### Modo Study
