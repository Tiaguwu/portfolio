---
titulo: "Simuladores de Sistemas Operativos"
resumen: "Cuatro simuladores web que explican paso a paso 23 algoritmos de planificación, memoria y disco, hechos para la cátedra de Sistemas Operativos de la UNTDF."
rol: "Proyecto individual · diseño, desarrollo y tests"
stack: ["Python", "Flask", "pytest", "JavaScript", "anime.js"]
estado: "Terminado · criterios en revisión con la cátedra"
demo: "" # TODO: si algún día lo publicás online
repo: "https://github.com/Tiaguwu/planificador-so"
contexto: "Sistemas Operativos, UNTDF"
destacado: true
orden: 2
---

## El problema

Los algoritmos de Sistemas Operativos se suelen practicar a mano, con tablas y diagramas de Gantt. El resultado final se puede verificar, pero cuesta ver **por qué** el algoritmo tomó cada decisión, y comparar varios algoritmos con los mismos datos lleva mucho tiempo. <!-- TODO: confirmar o ajustar con tu experiencia en la materia -->

## La solución

Desarrollé cuatro simuladores web, pensados para que la cátedra de Sistemas Operativos de la UNTDF los use en clase en los próximos años. Trabajé con asistentes de IA: yo definí las reglas de cada algoritmo y los resultados esperados, y revisé y probé cada cambio.

| Simulador | Tema | Algoritmos |
| --- | --- | --- |
| schedsim | Planificación de procesos | FCFS, Prioridad, Round Robin, SPN, SRTN |
| memsim | Particiones dinámicas | First, best, next y worst-fit |
| vmsim | Memoria virtual y TLB | Óptimo, FIFO, LRU, Reloj y Reloj mejorado |
| discosim | Planificación de disco | FIFO, LIFO, SSTF, SCAN, C-SCAN, LOOK, C-LOOK, N-STEP-SCAN y F-SCAN |

Todos siguen el mismo esquema: la simulación avanza paso a paso y, en cada paso, muestra el estado del sistema y **el motivo de la decisión**. Abajo aparece el gráfico completo (Gantt, mapa de memoria, tabla de marcos o recorrido del brazo), con el futuro atenuado. Además, se pueden comparar todos los algoritmos con los mismos datos y hay ejemplos preparados para mostrar en clase cuándo conviene cada uno.

## Decisiones técnicas

- **Lógica separada de la interfaz:** cada simulador es un paquete de Python puro, con su motor, sus métricas y sus salidas. La web solo consume JSON, así que la misma lógica alimenta la página y el programa de terminal que pide la consigna.
- **Un Blueprint de Flask por simulador,** montado en un servidor común con una portada. Sumar un simulador nuevo no toca a los demás.
- **Funciona sin internet:** anime.js viene incluida en el proyecto, porque en un aula no siempre hay buena conexión.
- **Criterios documentados:** cada regla que la consigna no define (por ejemplo, el orden de los eventos en un mismo tick o cómo se desempata) está escrita en el README, y las dudosas quedan marcadas como pendientes de confirmar con la cátedra.

## Desafíos

### Convertir una consigna ambigua en reglas exactas

**El problema.** Un simulador no puede "más o menos": tiene que decidir qué pasa primero si en el mismo tick un proceso termina, otro vuelve de E/S y llega uno nuevo. La consigna fija algunas de esas reglas, pero no todas, y un detalle mal interpretado cambia todos los resultados.

**Qué hice.** Separé las reglas fijadas por la consigna de las decisiones del proyecto y las documenté una por una: el orden de las transiciones en un tick, cuándo se paga cada tiempo del sistema operativo y los desempates de cada política. Las que podían interpretarse de más de una forma quedaron marcadas para confirmar con la cátedra, en lugar de esconderlas en el código.

**El resultado.** Cualquier docente puede leer exactamente cómo razona el simulador y pedir un cambio puntual sin tener que adivinar qué hace el código.

### Tests en los que se pueda confiar

**El problema.** Si el simulador da un resultado distinto al de la pizarra, alguien tiene que estar equivocado, y para un alumno no puede ser el simulador.

**Qué hice.** Diseñé los casos de prueba antes de implementar: resolví a mano los ejercicios, muchos de ellos de parciales, para obtener los resultados esperados y ver qué algoritmo convenía en cada caso. Con esos resultados, la IA escribió el código de los tests y yo verifiqué que comprobaran lo que había calculado. También los ejemplos para clase tienen tests: si un cambio en un algoritmo hace que un ejemplo deje de ganar, el test avisa.

**El resultado.** 499 tests que corren en menos de un segundo y cubren los cuatro simuladores, apoyados en resultados que calculé y entiendo.

## Estado y próximos pasos

Los cuatro simuladores están terminados. Quedan algunos criterios por confirmar con la cátedra (por ejemplo, los detalles del algoritmo del Reloj y el modelo de tiempos de disco). El próximo proyecto en la misma línea es un simulador de concurrencia.

<!-- TODO: GIF de una simulación paso a paso -->
<!-- ![Planificación de procesos paso a paso](./img/schedsim.gif) -->
