---
titulo: "Huella Urbana"
resumen: "PWA geoespacial para mascotas perdidas, tránsito y adopción en Ushuaia, con verificación de imágenes por visión por computadora en el propio servidor."
rol: "Backend · módulo de fichas, publicaciones e imágenes (equipo de 3)"
stack: ["Python", "Django", "PostgreSQL", "PostGIS", "onnxruntime", "HTMX", "Docker", "Caddy"]
estado: "En producción · en desarrollo activo"
demo: "https://huella.alope.ar/"
repo: "https://github.com/cbeltran90/Huella-Urbana"
contexto: "Laboratorio de Desarrollo de Software, 2026"
destacado: true
orden: 1
---

## El problema

En Ushuaia, la información sobre animales perdidos, sueltos o en adopción circula por grupos de mensajería y redes sociales. Ahí se pierde en pocos días, no queda en ningún mapa y no deja historial. Además, el circuito de rescate depende de hogares de tránsito voluntarios que no tienen un canal formal ni reconocimiento.

## La solución

Huella Urbana es una aplicación web progresiva organizada alrededor de un mapa colaborativo. Cada animal tiene una **ficha única** que lo acompaña en sus cuatro estados (registrado, sin responsable, en adopción y en tránsito) y acumula todas sus publicaciones. Así queda el rastro histórico del animal. Cuando alguien publica un extravío o un hallazgo, el sistema busca fichas parecidas para reunir al animal con su familia.

El sistema está en producción en un VPS propio de 1 GB de RAM, sin servicios pagos.

## Cómo trabajamos

Somos un equipo de 3. Hicimos en conjunto el análisis, la elicitación de requerimientos (validados con organizaciones proteccionistas y áreas municipales), 66 casos de uso, el diagrama entidad-relación, la arquitectura y los prototipos de pantallas.

Después dividimos el desarrollo en módulos verticales, cada uno dueño de sus tablas. Las funciones compartidas se acordaron como contratos antes de programar, y trabajamos con PRs chicos revisados por otra persona, CI con tests y despliegue continuo.

## Mi parte: fichas, publicaciones e imágenes

Implementé 9 casos de uso del núcleo del sistema (unas 105 horas estimadas), del que dependen los otros dos módulos. Programé con asistentes de IA: partía de los casos de uso y del diagrama entidad-relación, revisaba cada cambio y lo validaba con tests y con el CI del equipo.

- **Pipeline de verificación de imágenes.** Cada foto se re-codifica y se le borra el EXIF, que puede contener el GPS exacto de un domicilio. Calcula un hash SHA-256 y un hash perceptual para detectar repetidas, y un modelo MobileNetV2 en ONNX marca las fotos sin animal y guarda su vector de características. Una foto dudosa no se rechaza: queda oculta hasta que la revisa un moderador.
- **Búsqueda de coincidencias.** Al publicar, el sistema filtra fichas candidatas por especie y atributos y las ordena por similitud visual (coseno entre embeddings, con un umbral configurable). El autor elige una, quien corresponde confirma y las fichas se fusionan.
- **Máquina de estados de la ficha.** `cambiar_estado` aplica una tabla con las 15 transiciones permitidas y resuelve las publicaciones asociadas en cada cambio. La usan los módulos de tránsito y adopción.
- **Asistentes de publicación** de extravío (5 pasos) y hallazgo (4 pasos), con HTMX. En los extravíos, el domicilio siempre se muestra desplazado.
- **Alta, edición y baja de fichas** con hasta 5 fotos, filtro de texto ofensivo y ficha privada por defecto.
- **Vinculación y desvinculación** de publicaciones con fichas, y alta directa en adopción.

## Decisiones técnicas

- **onnxruntime en CPU en lugar de PyTorch o TensorFlow:** corre en un VPS de 1 GB sin GPU y sin sumar gigas de dependencias. La sesión del modelo se carga una vez por proceso y la comparten los hilos de Gunicorn.
- **Verificación sincrónica con degradación elegante:** si la verificación falla o tarda más de 10 segundos, la foto se guarda igual, sin marca. Nunca bloquea a quien publica desde la calle.
- **Comparación por atributos + parecido visual, con confirmación humana:** la reidentificación automática de animales es un problema de investigación abierto, así que el sistema propone y una persona decide.
- **Una tabla de transiciones en lugar de condicionales dispersos:** sumar casos de uso no obliga a reescribir la lógica de estados, y cada transición tiene su test parametrizado.
- **PostGIS** para las consultas espaciales con índices, y **sin broker ni Redis:** las tareas periódicas son comandos idempotentes que dispara el cron.

## Desafíos

### Visión por computadora en un servidor de 1 GB de RAM

**El problema.** Queríamos detectar fotos sin animal y fotos repetidas, pero el sistema corre en un VPS de 1 GB de RAM y sin GPU. Los frameworks habituales (PyTorch, TensorFlow) pesan gigas, y cada proceso de Gunicorn que cargara su propia copia del modelo multiplicaría el consumo de memoria.

**Qué hice.** En equipo elegimos onnxruntime en CPU con MobileNetV2, un modelo liviano con licencia permisiva, y yo implementé el módulo. La sesión se carga una sola vez por proceso, de forma diferida y protegida con un lock, y la comparten todos los hilos de Gunicorn. Una sola pasada por el modelo da a la vez el vector para comparar parecidos y la detección de animal. Además, la verificación nunca bloquea a quien publica: si el modelo falta, falla o tarda más de 10 segundos, la foto se guarda igual, sin marca.

**El resultado.** La verificación funciona en producción con los recursos que tenemos, sin servicios pagos y sin mandar fotos de los usuarios a terceros.

### Reconocer al mismo animal en dos fotos distintas

**El problema.** El objetivo central es reunir a un animal perdido con su familia. Pero reconocer automáticamente que dos fotos muestran al mismo perro es un problema de investigación abierto, sin una solución lista para usar.

**Qué hice.** En lugar de prometer una identificación automática, en el análisis definimos un sistema que propone y deja decidir a una persona, y yo lo implementé. Primero filtra candidatas por especie y atributos, después las ordena por similitud visual con un umbral configurable, y al final confirma quien corresponde: el responsable de la ficha, quien tiene al animal o un moderador. Las fichas privadas se muestran solo con foto y atributos básicos.

**El resultado y lo que aprendí.** El flujo funciona de punta a punta, con datos de demostración para probarlo. Al integrarlo aparecieron casos que no habíamos previsto: confirmar sobre una publicación suelta y fusionar fichas que tienen una adopción en curso. Eso me llevó a planificar una única función `fusionar_fichas` con todas las reglas, que van a reutilizar también la moderación de duplicados.

### Notificaciones sin infraestructura extra (decisión de equipo)

**El problema.** Necesitábamos avisar a los usuarios aunque tuvieran la aplicación cerrada, por ejemplo ante una alerta sanitaria. La primera idea fue usar el service worker del navegador también para cachear contenido y funcionar sin conexión, pero eso sumaba mucha complejidad para un equipo sin experiencia en frontend.

**Qué decidimos.** Limitamos el service worker a recibir push (Web Push con claves VAPID, sin servicios de terceros) y dejamos el modo sin conexión como mejora futura. Cada aviso se guarda en una tabla que es a la vez cola de envío y centro de notificaciones. Un comando que corre por cron cada minuto envía los pendientes, reintenta los fallidos y borra las suscripciones inválidas. El centro de notificaciones se actualiza con polling de HTMX cada 30 segundos, en lugar de WebSockets.

**El resultado.** Sin broker, sin Redis y sin un servidor extra: un reinicio no pierde ningún aviso, porque el estado vive en la base, y una alerta masiva no traba la página de quien la publica.

## Estado y próximos pasos

En producción. Tengo 12 casos de uso más en desarrollo: avistamientos de animales peligrosos y de fauna silvestre, reporte y resolución de publicaciones, detección y fusión de fichas duplicadas y el proceso diario que pasa a adopción a los animales sin responsable después de 30 días.

<!-- TODO: capturas -->
<!-- ![Asistente de publicación de extravío](./img/huella-extravio.png) -->
<!-- ![Candidatas ordenadas por similitud visual](./img/huella-coincidencias.png) -->
