### STUDY WALKTROUGH: Nueva feature para que el usuario pueda aprender, funciona de la siguiente manera:
1) El usuario le pide a la IA que desarrolle una nueva funcionalidad en su app
2) La IA genera el codigo para implementar la nueva funcionalidad (multiple archivos, diferentes lenguajes, etc)
3) VibeTeacher detecta los nuevos cambios realizados por la IA para tener como contexto
4) El usuario hace click en el sidebar en un boton "Start Study"
5) VibeTeacher lleva al usuario fragmento por fragmento de lo que implemento la IA, resaltando el codigo y explicando que hace ese codigo que esta resaltado con un comentario
6) El usuario tendra un atajo para pasar a la siguiente explicacion
7) Cuando el usuario realiza el atajo para pasar a la siguiente explicacion, VibeTeacher abre el nuevo archivo (si el archivo actual ya no tiene mas que explicar) y resalta el nuevo codigo ingresando una explicacion para el nuevo codigo resaltado y asi sucesivamente 

#### Seccion Study walktrough en el sidebar, elementos visuales:
- Boton switch para activar/Desactivar la deteccion de fragmentos nuevos en el codigo mientras Study walktrough esta activo.
- Recuadro que muestra la cantidad de nuevos "fragmentos detectados", los fragmentos detectados son las nuevas implementaciones que hizo la IA mientras Study walktrough esta activo.
- Boton "Start Walktrough" Para iniciar el study Walktorugh, la cantidad de pasos que hara el study walktrough sera la cantidad de fragmentos detectados.
- Durante el study walktrough deben mostrarse lo siguiente en el sidebar:
    - Boton "Next" para pasar al siguiente fragmento
    - Boton "Previous" para volver al fragmento anterior
    - Boton "Finish Walktrough" para finalizar el study walktrough

    - Boton "Ask for detail" para detallar el fragmento en el que se encuentra activa una "explicacion"
    - Debajo del boton "Ask for detail" debe mostrarse un input para que el usuario ingrese el tema, pregunta, linea de codigo, parametro, etc sobre el que quiere mas detalles.
        - Cuando "Ask for detail" esta activo, el boton "Ask for detail" Se convierte en "More detail" y el input se encuentra limpio para que el usuario ingrese mas preguntas que pueda tener.
        - Cuando "Ask for detail" esta activo el boton Los tres botones "Next", "Previous" y "Finish Walktrough" se convierten en "Continue walktrough" para reanudar el study walktrough desde donde se quedo.
         


#### Flujos alternativos (Segunda para de la implementacion):
Flujo alternativo 1:
1) El usuario quiere que se detalle aun mas el fragmento en el que se encuentra activa una "explicacion"
2) El usuario se dirige al sidebar de VibeTeacher y en la seccion "Ask for detail" Ingresa el tema, pregunta, linea de codigo, parametro, etc sobre el que quiere mas detalles y hace click en "Ask for detail"
3) VibeTeacher guarda el progreso de la explicacion concurrente que estaba haciendo para retomar luego de la pausa para poder explicar lo que el usuario pidio que detalle lo que le pidio el usuario
4) VibeTeacher agrega una nueva explicacion mas detallada sobre lo que el usuario pidio
5) Luego de que el usuario este satisfecho con todas las explicaciones, hace click en "continue Study" para seguir con las explicaciones anteriores que estaba realizando.

Durante

Consideraciones:
- El usuario puede iterar n veces, haciendo cuantas preguntas quiera sobre distintos temas, es decir puede pedir mas y mas detalle sobre un fragmento o preguntar cosas relacionadas y  tambien debe poder volver a la "study walktrough" desde donde lo dejo.