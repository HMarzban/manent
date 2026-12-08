// Manent public site: Spanish (es) native locale pack.
// Strict CSP: registers with window.ManentI18n; zero network calls, zero inline styles, zero banned words.
(() => {
  "use strict";

  window.ManentI18n?.register("es", {
    meta: {
      title: "Manent — App libre de guiones y libros sin conexión",
      description:
        "App libre para guiones y libros de cine, TV, teatro, videojuegos y noticias. Escribe en vivo o sin conexión con páginas idénticas y 24 temas.",
      title404: "Página no encontrada — Manent",
      description404:
        "No se encontró esta página en el sitio de Manent. Vuelve a la página uno o compara Manent con otras herramientas de guion.",
    },
    text: {
      "compare.allLink":
        "Ver todas las aplicaciones, comprobadas el 28 de noviembre de 2026 →",
      "compare.col.browser": "Apps de guion en navegador",
      "compare.col.desktop": "Apps de guion de escritorio",
      "compare.col.docs": "Editores de texto",
      "compare.col.oss": "Apps de guion libres",
      "compare.eyebrow": "Cómo se compara",
      "compare.legend":
        "✓ Sí · ◐ En parte · — No · ? Sin indicar — Lo que suele ofrecer cada tipo de herramienta. Cada aplicación varía.",
      "compare.mark.no": "No",
      "compare.mark.partly": "En parte",
      "compare.mark.unstated": "Sin indicar",
      "compare.mark.yes": "Sí",
      "compare.r1.name": "Funciona sin conexión",
      "compare.r1.sub": "Por completo, en 2 de los otros 4 tipos",
      "compare.r2.name": "Escribir juntos en vivo",
      "compare.r2.sub": "Por completo, en 2 de los 4",
      "compare.r3.name": "Mismas páginas en cada dispositivo y en el PDF",
      "compare.r3.sub": "Por completo, en ninguno de los 4",
      "compare.r4.name": "Revisiones de producción",
      "compare.r4.sub": "Por completo, en 1 de los 4",
      "compare.r5.name": "Gratuita y de código abierto",
      "compare.r5.sub": "En 1 de los 4",
      "compare.title":
        "Las apps de escritorio te permiten escribir sin conexión. Las de navegador, trabajar en equipo. Manent hace ambas cosas.",
      "deck.c1.bench":
        "Probado a fondo: el servidor se detuvo a mitad de frase 200 veces seguidas en un pequeño contenedor Linux (D-small: 1 procesador, 1 GB de RAM, clientes simulados) y se perdieron 0 actualizaciones confirmadas.",
      "deck.c1.benchLink": "Informe de pruebas →",
      "deck.c1.body":
        "Cada pulsación se guarda en tu dispositivo antes de tocar la red. Pierde la señal en un tren o desconecta el cable a mitad de frase: los cambios esperan en el disco y se combinan carácter a carácter al volver. Las colisiones reales esperan en Para revisar para que nunca se descarte nada en silencio.",
      "deck.c1.btnKills": "2. 200 cortes de servidor",
      "deck.c1.btnOffline": "1. Tren sin señal",
      "deck.c1.footL":
        "Disco local primero · Pulsa Tren sin señal o 200 cortes de servidor",
      "deck.c1.footR": "Texto recuperado a salvo",
      "deck.c1.matL": "CENTRO DE SINCRONIZACIÓN LOCAL · SQLITE WAL",
      "deck.c1.matR": "D-SMALL · 0 / 200 PERDIDOS",
      "deck.c1.receipt":
        "340 cambios sincronizados · 2 pasajes se solapan — revisar",
      "deck.c1.slug": "EXT. CUALQUIER LUGAR — SIN CONEXIÓN",
      "deck.c1.title": "Guardado antes de viajar.",
      "deck.c2.body1":
        "Escribe en vivo con cursores identificados en diez colores distinguibles, rondas de comentarios estructuradas, notas privadas Solo guionistas, sugerencias y copias privadas con Entregar en un clic. Avanza por el guion sin perder el cursor: Seguir fantasma desliza un riel discontinuo por la lista de Escenas y muestra una banda Volver a … en un clic.",
      "deck.c2.body2":
        "Proyecta el guion en el monitor de la sala con la ventana Sala limpia, pasa el teclado con Tomar el teclado y propón réplicas alternativas sobre la marcha.",
      "deck.c2.footL":
        "Desplaza el guion o pulsa una escena para mover Seguir fantasma",
      "deck.c2.footR": "Vistas de Lista y Tarjetas",
      "deck.c2.matL": "SEGUIR FANTASMA · TOMAR EL TECLADO · ALTERNATIVAS",
      "deck.c2.matR": "SALA EN VIVO",
      "deck.c2.slug": "INT. SALA DE GUIONISTAS — EN VIVO",
      "deck.c2.takeKeys": "Tomar el teclado",
      "deck.c2.title": "Un guion. Toda la sala.",
      "deck.c3.body1":
        "Pantalla, impresión y PDF comparten un único motor de maquetación determinista fijado a tu guion. Mac, Windows, Linux o navegador: cada (MÁS), (CONT.) y salto de página cae exactamente en la misma línea.",
      "deck.c3.body2":
        "Las actualizaciones de paginación nunca alteran en silencio un guion en producción: solo pasas al nuevo motor cuando eliges Actualizar motor de maquetación.",
      "deck.c3.exact": "Coincidencia exacta",
      "deck.c3.footL":
        "US Letter · 54 líneas/página · 0 px de desvío entre pantalla y PDF",
      "deck.c3.footR": "Motor v2 fijado",
      "deck.c3.matL": "PANTALLA DEL EDITOR ↔ PDF BLANCO DE IMPRESIÓN",
      "deck.c3.matR": "0 PX DE DESVÍO",
      "deck.c3.slug": "PAGINACIÓN ÓPTICA 1:1",
      "deck.c3.title": "La página 47 es la página 47. En todas partes.",
      "deck.c3.winTitle": "Prueba de paginación",
      "deck.eyebrow": "02 // Pensado para la noche antes del cierre",
      "deck.h2.a": "Firme cuando la sala",
      "deck.h2.b": "se acelera.",
      "deck.sub":
        "Las apps de escritorio te mantienen sin conexión. Las de navegador permiten escribir en equipo. Tres garantías que se cumplen a la vez en cada guion que abres.",
      "dl.allReleases":
        "Todas las versiones, binarios de servidor y sumas SHA-256",
      "dl.copy": "Copiar",
      "dl.deckHead": "PANEL DE ARRANQUE DEL ESTUDIO",
      "dl.dev.s1Body":
        "Instala Bun 1.4.5+ y los paquetes si faltan, prepara tres espacios en inglés con los ocho formatos (además de cuatro estudios nativos bajo demanda en árabe, persa, francés y español) y abre http://localhost:4747. Elige idioma en el paso 1, prueba el recorrido en vivo, entra como Sam o Dana en dos pestañas o arranca en una Biblioteca limpia.",
      "dl.dev.s1Title": "Clona y arranca en local",
      "dl.dev.s2Body":
        "Ejecútalo en una segunda terminal mientras corre la demo para compilar y abrir la aplicación de escritorio Electrobun conectada a tu servidor local.",
      "dl.dev.s2Title": "Abre la app de escritorio local",
      "dl.dev.s3Body":
        "Entra en la misma sala desde otro equipo de tu red o activa Sin conexión en la barra de demo (o corta el Wi-Fi) para probar el guardado local y la combinación al reconectar.",
      "dl.dev.s3Title": "Prueba el modo sin conexión y LAN",
      "dl.dev.s4Body":
        "Ejecuta las siete comprobaciones estáticas y toda la batería paralela de pruebas unitarias en cerca de un minuto (usa bun run verify:fast mientras iteras).",
      "dl.dev.s4Title": "Ejecuta la puerta de verificación",
      "dl.dev.summary": "Guía local para desarrolladores",
      "dl.dev.walkthrough": "Recorrido local completo →",
      "dl.downloadZip": "Descargar ZIP",
      "dl.eyebrow": "Apache 2.0 · Escritorio gratuito y servidor propio",
      "dl.fact1":
        "Empieza en una Biblioteca vacía en la página 1, explora la demo en inglés con seis guionistas y 93 pasos guiados, o cambia al instante a cuatro estudios nativos (árabe, persa, francés y español) con páginas bloqueadas, escaletas, libros e Ink jugable.",
      "dl.fact1Head": "Escritorio de estudio por idioma y demo en 5 idiomas.",
      "dl.fact2":
        "Ejecuta Manent en localhost o en tu servidor HTTPS para instalarlo en cualquier navegador; como el navegador puede vaciar su almacenamiento, usa la app de escritorio para copias duraderas en disco y respaldos en un clic con Exportar todo en este dispositivo….",
      "dl.fact2Head": "App web sin conexión autoalojada.",
      "dl.h2.a": "Cada mundo empieza",
      "dl.h2.b": "en la página uno.",
      "dl.proof1": "Sin cuenta para empezar a escribir en local",
      "dl.proof2": "SQLite 100 % sin conexión en disco",
      "dl.proof3": "Cero escritura ni entrenamiento de IA",
      "dl.proof4": "PDF, FDX, EPUB 3, Word y Markdown",
      "dl.sendPhone": "Enviar esta página a mi ordenador",
      "dl.starCopy":
        "Si Manent encaja con tu sala, una estrella en GitHub ayuda a que otros guionistas lo descubran.",
      "dl.starLead": "Independiente, local primero y Apache 2.0.",
      "dl.sub":
        "Un estudio de escritorio para Mac, Windows y Linux con barra adaptada a tu tema. Cada guion queda guardado en tu disco: sin conexión por defecto, en vivo cuando la sala se reúne.",
      "dl.termFootA": "Instala automáticamente",
      "dl.termFootB":
        "y abre http://localhost:4747 · Sin make: bun run demo · ¿Sin git?",
      "dl.termLabel": "Ejecutar en local desde el código · Solo Git",
      "dl.unsigned.linux":
        "Descomprime el archivo (por ejemplo tar -xzf Manent-*.tar.gz) y ejecuta el instalador o abre Manent desde la carpeta extraída. Manent necesita GTK 3, WebKitGTK 4.1 y la biblioteca Ayatana app-indicator.",
      "dl.unsigned.mac":
        "Abre la imagen de disco y arrastra primero Manent a Aplicaciones (no lo abras directamente dentro de la imagen); luego expúlsala y abre Manent desde Aplicaciones. Si macOS avisa de que no puede verificar la app, ve a Ajustes del Sistema → Privacidad y seguridad, baja y pulsa Abrir de todos modos. Solo se hace una vez.",
      "dl.unsigned.summary": "Primer inicio: guía para la app sin firma",
      "dl.unsigned.why":
        "Los instaladores de Manent todavía no llevan un certificado comercial de pago; cada línea del código fuente con el que se compilan es pública en GitHub.",
      "dl.unsigned.whyHead": "Por qué aparece el aviso.",
      "dl.unsigned.win":
        "Descomprime primero el archivo ZIP y luego ejecuta el instalador que contiene. Si aparece la ventana azul «Windows protegió su PC», pulsa Más información y después Ejecutar de todas formas. Solo se hace una vez.",
      "faq.a1":
        "Sí. Escribir, borradores, Cambios desde, restaurar, exportar y la búsqueda de texto completo en escritorio funcionan sin conexión, y todo lo pendiente sale en cuanto vuelves. Si lo sirves desde localhost o un servidor HTTPS propio, la app web también puede instalarse y abrirse sin conexión en el navegador, aunque el navegador puede borrar su almacenamiento y Manent te avisa con claridad cuando un guion vive solo allí; la app de escritorio guarda cada guion de forma duradera en tu disco y te permite ejecutar Exportar todo en este dispositivo… siempre que quieras un archivo local completo.",
      "faq.a10":
        "Sí. Elige Empezar en un espacio limpio al abrir (o en Preferencias → Este dispositivo) para ir directo a tu propia Biblioteca vacía sin guiones ni perfiles de demo; siempre puedes volver a abrir la sala de ejemplo y el recorrido guiado cuando quieras explorar un flujo.",
      "faq.a2":
        "Manent combina todo lo posible, carácter a carácter. Cuando dos ediciones chocan de verdad en la misma frase, ambas versiones esperan en Para revisar y tú eliges: mantener la combinación, usar la tuya o usar la suya. Cualquier texto que no pueda colocarse se conserva como Texto recuperado.",
      "faq.a3":
        "No siempre página por página; ninguna pareja de programas maqueta de manera idéntica. Lo que Manent garantiza es que sus propias páginas coinciden en cada dispositivo y en su PDF, y al importar te indica si cambió el recuento.",
      "faq.a4":
        "Sí. Ejecuta el servidor de Manent en una máquina accesible para tu sala y todos escriben en el mismo guion o siguen una escaleta en vivo de Programa o Noticias, con roles para editar, comentar o solo leer (incluidas cuadrículas en vivo de solo lectura Puede ver y Puede comentar), permisos por proyecto Puede también (emitir revisiones, bloquear páginas, editar escaletas o enviar al teleprónter) y enlaces de lectura con marca de agua.",
      "faq.a5":
        "La app de escritorio funciona en Mac, Windows y Linux, totalmente sin conexión, guardando cada guion en tu disco. Manent también funciona en cualquier navegador actual de ordenador — y servido desde localhost o HTTPS propio puede instalarse como app web sin conexión (con almacenamiento del navegador, así que usa la app de escritorio para copias duraderas en disco). En un teléfono, un enlace de borrador se abre para leer con sus páginas reales.",
      "faq.a6.l1":
        "Permitirte escribir en un teléfono; allí los guiones son para leer.",
      "faq.a6.l2":
        "Operar reproducción de vídeo o mezcladores gráficos de plató; controla ventanas de Teleprónter con desplazamiento remoto y se comunica directamente con teleprónters externos por MOS 2.8.5 y Autoscript WinPlus-IP (además del puente LAN MOS de escritorio), verificado contra un simulador MOS determinista y aún sin probar en hardware físico de estudio.",
      "faq.a6.l3":
        "Hacer planes de rodaje, presupuestos ni órdenes del día; entrega un archivo limpio a esas herramientas.",
      "faq.a6.rtl":
        "Manent incluye hoy interfaz en cinco idiomas (inglés, árabe del Golfo RTL, persa RTL, francés y español), motor de tres calendarios (gregoriano, solar persa y lunar islámico), escritura continua RTL para árabe y persa (script.direction), exportación nativa EPUB 3 RTL y Word (.docx) de ida y vuelta, búsqueda normalizada en árabe y persa, y teleprónter de emisión RTL en vivo; el PDF/impresión paginado de derecha a izquierda y los pliegos de libro con lomo derecho esperan al futuro Motor de maquetación v4 opcional.",
      "faq.a6.rtlHead": "Guiones de derecha a izquierda:",
      "faq.a7":
        "Suelta un archivo Final Draft .fdx, Fountain (.fountain), Word (.docx, incluidos documentos RTL), Markdown (.md), PDF con texto o texto plano sobre la Biblioteca, o usa Importar…: funciona tanto en navegador como sin conexión en escritorio. Manent conserva notas, diálogo dual, números de escena y marcas de revisión de .fdx y Fountain, y resume en una línea qué se trajo y si cambió el número de páginas. Los archivos antiguos Final Draft .fdr no se leen directamente; si sueltas uno, Manent lo reconoce y te explica cómo guardarlo como .fdx en Final Draft 8 o posterior. Puedes exportar en cualquier momento a .fdx, Fountain, Word (.docx con bidi RTL nativo), EPUB 3 (.epub con progresión de lomo RTL nativa), Markdown (.md), PDF o un archivo ZIP completo del proyecto.",
      "faq.a8":
        "Sí. El servidor de Manent es un único proceso Bun y SQLite (publicado también como binario independiente en cada versión) que puedes correr en tu equipo o red privada. Quien administra el espacio puede crear claves de API mk_ revocables de solo lectura para la API REST /api/v1/ — listar carpetas, leer líneas, exportar .fdx o descargar Ink compilado en JSON sin exponer nunca Papelera ni guiones Privados —, activar avisos de comentarios y @menciones hacia webhooks propios, Slack o correo por Resend, y configurar Ajustes del espacio → Emisión para teleprónters externos MOS 2.8.5 y Autoscript WinPlus-IP (o el puente LAN MOS de escritorio; verificado contra un simulador MOS determinista, aún sin probar en hardware físico de estudio).",
      "faq.a9":
        "Sí. Escribe una novela completa o un ensayo de hasta 2.000 páginas en un solo documento (o compila varias partes), alterna entre manuscrito Courier estándar y maquetación Libro opcional (Source Serif 4 integrado, tamaños de bolsillo, márgenes espejados, capítulos en página impar, índice, pliegos enfrentados y notas al pie en línea), pasa las Comprobaciones de libro y exporta PDF listo para imprenta, EPUB 3 (.epub), Word (.docx) o Markdown (.md) sin pérdidas y sin conexión.",
      "faq.eyebrow": "Preguntas",
      "faq.h2.a": "Lo que preguntan los guionistas.",
      "faq.h2.b": "Respuestas directas.",
      "faq.k1": "01 / 10 · SIN CONEXIÓN Y DISCO",
      "faq.k10": "10 / 10 · PRIMER INICIO",
      "faq.k2": "02 / 10 · CRDT Y COMBINACIÓN",
      "faq.k3": "03 / 10 · PAGINACIÓN 1:1",
      "faq.k4": "04 / 10 · SALA DE GUIONISTAS",
      "faq.k5": "05 / 10 · PLATAFORMAS Y WEB",
      "faq.k6": "06 / 10 · LÍMITES CLAROS",
      "faq.k7": "07 / 10 · IMPORTAR Y EXPORTAR",
      "faq.k8": "08 / 10 · AUTOALOJAMIENTO Y API",
      "faq.k9": "09 / 10 · LIBROS EXTENSOS",
      "faq.link10": "Descargar o probar la demo ↓",
      "faq.link2": "Probar el Centro de sincronización ↑",
      "faq.link3": "Ver paridad 1:1 con PDF ↑",
      "faq.link4": "Explorar la sala de guionistas ↑",
      "faq.link5": "Ver instaladores de escritorio ↓",
      "faq.link6": "Comparar 11 herramientas →",
      "faq.link7": "Probar el inspector de importación ↑",
      "faq.link8": "Leer la guía de la API REST →",
      "faq.link9": "Abrir el estudio de Libro Motor 3 ↑",
      "faq.next": "Siguiente →",
      "faq.prev": "← Anterior",
      "faq.q1": "¿De verdad funciona sin conexión?",
      "faq.q10": "¿Puedo empezar con un espacio vacío en lugar de la demo?",
      "faq.q2": "¿Qué ocurre si dos personas cambian la misma línea?",
      "faq.q3": "¿Mi número de páginas coincidirá con mi app actual?",
      "faq.q4": "¿Puede usarlo toda la sala a la vez?",
      "faq.q5": "¿En qué ordenadores funciona?",
      "faq.q6": "¿Qué no hace Manent?",
      "faq.q7":
        "¿Cómo paso mis guiones desde Final Draft, Fountain, Word o PDF?",
      "faq.q8":
        "¿Podemos alojar Manent en nuestro servidor y conectarlo al estudio?",
      "faq.q9": "¿Puedo escribir y publicar libros además de guiones?",
      "faq.t1": "Local primero",
      "faq.t10": "Modo limpio",
      "faq.t2": "Para revisar",
      "faq.t3": "Motor versionado",
      "faq.t4": "En vivo y roles",
      "faq.t6": "Alcance claro",
      "faq.t7": "Archivos abiertos",
      "faq.t9": "Motor 3",
      "footer.backTop": "Volver arriba ↑",
      "footer.benchReport": "Informe de pruebas",
      "footer.changelog": "Registro de cambios",
      "footer.col.docs": "Documentación",
      "footer.col.oss": "Código abierto",
      "footer.col.product": "Producto",
      "footer.docsOverview": "Resumen de documentación",
      "footer.issues": "Incidencias y sugerencias",
      "footer.license": "Licencia Apache 2.0",
      "footer.notice": "Aviso de derechos",
      "footer.noticeParen": "(aviso de derechos)",
      "footer.privacy":
        "No instala cookies, no carga nada de sitios externos y solo recuerda tu idioma, pestaña, tema de estudio y preferencia de animación en este navegador.",
      "footer.releaseNotes": "Notas de versión",
      "footer.source": "Código en GitHub",
      "footer.tagline":
        "Estudio libre para guiones y libros. Local primero, páginas invariables y cero escritura de IA.",
      "hero.alsoOs": "También para Windows y Linux",
      "hero.forOs": "para Mac, Windows o Linux",
      "hero.h1.a": "Escribe donde quieras.",
      "hero.h1.b": "No pierdas nada.",
      "hero.lede":
        "Escribe a solas o con toda tu sala — en vivo por red o en un tren sin señal. Cada palabra se guarda antes en tu disco, cada página coincide con el PDF y tus guiones siguen siendo tuyos.",
      "hero.phoneNote":
        "Manent se instala en Mac, Windows y Linux. Abre esta página en tu ordenador o lee cualquier borrador compartido desde el teléfono.",
      "hero.slug":
        "ESCENA 001 · CINE · TV · TEATRO · LIBROS · VIDEOJUEGOS · NOTICIAS",
      "hero.trust.i18n": "5 idiomas y RTL",
      "hero.trust.kills": "0 cambios perdidos en 200 cortes",
      "hero.trust.local": "Local primero",
      "hero.trust.noAccount": "Sin cuenta para empezar",
      "hero.trust.noAi": "Sin IA de escritura",
      "hero.trust.oss": "Código abierto Apache 2.0",
      "hero.watch": "Ver en 105 segundos",
      "hero.win.commands": "Comandos",
      "hero.win.crumb": "‹ Biblioteca",
      "hero.win.elAction": "Acción",
      "hero.win.elCharacter": "Personaje",
      "hero.win.elCycle": "Alternar",
      "hero.win.elDialogue": "Diálogo",
      "hero.win.elDual": "Dual",
      "hero.win.elHeading": "Encabezado",
      "hero.win.elLabel": "Elemento",
      "hero.win.elParen": "Acotación",
      "hero.win.footHint":
        "Pulsa un elemento o Tab para reformatear en directo",
      "hero.win.offline": "Sin conexión",
      "hero.win.online": "En línea",
      "hero.win.saved": "Guardado · Sincronizado",
      "lang.cal.gregory": "Gregoriano",
      "lang.eyebrow": "05 // Cinco idiomas, tres calendarios, una sala",
      "lang.footMeta":
        "@manent/i18n sin dependencias · Calendarios ICU a mediodía UTC · ISO 8601 canónico",
      "lang.h2.a": "Cinco idiomas.",
      "lang.h2.b": "Una sala.",
      "lang.matL": "MESA DE ESTUDIO GLOBAL · 5 IDIOMAS · 3 CALENDARIOS",
      "lang.matR": "0 KB DE FUENTES RTL EN CARGA LATINA",
      "lang.pill": "4 estudios nativos bajo demanda",
      "lang.prompterHint":
        "MOS simulado verificado · Interlineado cursivo 1.55",
      "lang.searchLabel":
        "Probar normalización de búsqueda en árabe, persa y latino",
      "lang.sub":
        "La interfaz se refleja con limpieza al árabe del Golfo y al persa mientras las hojas impresas permanecen invariables. Cambia de estudio nativo, recorre una fecha de emisión en calendario gregoriano, solar persa y lunar islámico, o prueba aquí mismo el teleprónter RTL y la búsqueda normalizada.",
      "nav.brandHome": ", página de inicio",
      "nav.brandTop": ", volver arriba",
      "nav.compare": "Comparar",
      "nav.designSystem": "Sistema de diseño",
      "nav.download": "Descargar",
      "nav.language": "Idioma",
      "nav.onThisPage": "En esta página",
      "nav.overview": "Resumen",
      "nav.paletteSr": "Paleta de comandos",
      "nav.pauseMotion": "Pausar animaciones",
      "nav.skip": "Ir al contenido",
      "nav.star": "Estrella en GitHub",
      "notFound.backHome": "Volver a la página uno",
      "notFound.compare": "Cómo se compara",
      "notFound.download": "O descarga Manent para Mac, Windows o Linux →",
      "notFound.h1.a": "Esta página se cortó",
      "notFound.h1.b": "en un borrador anterior.",
      "notFound.lede":
        "Puede que el enlace sea antiguo o que falte una letra en la dirección. El resto del guion — y el estudio libre que hay detrás — sigue aquí mismo.",
      "notFound.slug": "ESCENA 404 // OMITIDA",
      "prod.call1.body":
        "Probar primero en una copia previsualiza el bloqueo junto al original. El desborde crea 12A mientras la página 13 sigue siendo 13, los asteriscos se limpian al deshacer, los encabezados se imprimen en palabras, Separatas PDF tacha las escenas no seleccionadas, las escenas omitidas conservan su número y Retirar revierte una emisión reciente en 24 horas.",
      "prod.call1.receipt":
        "Mientras estabas sin conexión, Priya emitió Azul. Tus cambios desde entonces quedan marcados en Rosa.",
      "prod.call1.title": "Bloquea las páginas. Emite Azul. Sigue escribiendo.",
      "prod.call2.body":
        "Cada sesión, borrador con nombre (⌘⇧S) y emisión de producción se abre en un Historial de versiones de solo lectura con Minimapa de cambios. Compara En la página, Lado a lado, Tal como estaba, comprueba Quién escribió esto o abre el Historial de escaleta (En la cuadrícula, Lado a lado, Tal como estaba): tu borrador actual siempre se conserva como «Antes de restaurar».",
      "prod.call2.title": "Cada borrador a salvo. Cualquier línea de vuelta.",
      "prod.eyebrow": "04 // Cierre de producción y viaje en el tiempo",
      "prod.h2.a": "Cuando el guion llega al set,",
      "prod.h2.b": "nada se descuadra.",
      "prod.hist.footR": "No destructivo · Se guarda «Antes de restaurar»",
      "prod.hist.kRundown": "Historial de escaleta",
      "prod.hist.kScript": "Guion",
      "prod.hist.mAswas": "Tal como estaba",
      "prod.hist.matL":
        "HISTORIAL DE VERSIONES Y ESCALETAS DE SOLO LECTURA · MINIMAPA",
      "prod.hist.mPage": "En la página",
      "prod.hist.mSide": "Lado a lado",
      "prod.hist.roBadge": "Solo lectura",
      "prod.hist.winTitle": "Historial de versiones",
      "prod.rev.btnOmit": "Omitir esc. 18",
      "prod.rev.btnSides": "Separatas PDF",
      "prod.rev.btnUndo": "Deshacer línea añadida",
      "prod.rev.matL": "REVISIONES WGA EN 9 COLORES · GEOMETRÍA COURIER REAL",
      "prod.rev.matR": "LA PÁGINA 13 SIGUE SIENDO 13",
      "prod.tab.hist": "Historial de versiones (solo lectura)",
      "prod.tab.rev": "Revisiones bloqueadas (9 colores WGA)",
      "rail.01": "01 Inicio",
      "rail.02": "02 Garantías",
      "rail.03": "03 Formatos",
      "rail.04": "04 Producción",
      "rail.05": "05 Idiomas",
      "rail.06": "06 Estudio",
      "rail.07": "07 Código abierto",
      "rail.08": "08 Preguntas",
      "rail.09": "09 Descargar",
      "ribbon.a1": "Escribe donde quieras",
      "ribbon.a2": "No pierdas nada",
      "ribbon.a3": "La página 47 es la página 47",
      "ribbon.a4": "Ocho formatos",
      "ribbon.a5": "Cero escritura de IA",
      "scene.notFound": "ESC. 404 · OMITIDA",
      "scene.opening": "ESC. 01 · INICIO",
      "secondary.backOverview": "Leer el resumen en español →",
      "secondary.englishNote":
        "Esta referencia técnica está actualmente en inglés. El resumen completo está disponible en español.",
      "sheet.animations": "Animaciones",
      "sheet.appearance": "Apariencia del estudio",
      "sheet.explore": "Explorar Manent",
      "sheet.s01": "Inicio",
      "sheet.s02": "Garantías",
      "sheet.s03": "Formatos",
      "sheet.s04": "Producción",
      "sheet.s05": "Idiomas",
      "sheet.s06": "Estudio",
      "sheet.s07": "Código abierto",
      "sheet.s08": "Preguntas",
      "sheet.s09": "Descargar",
      "sheet.search": "Buscar o ir a…",
      "sheet.stampOverview": "RESUMEN",
      "studio.api.body":
        "Concede permisos Puede también por proyecto (Emitir, Bloquear, Teleprónter) sin ceder la propiedad, crea claves mk_ revocables de solo lectura para /api/v1/, envía avisos de @menciones a webhooks, Slack o Resend, y abre guiones con manent://.",
      "studio.api.chip1": "Puede también: Emitir · Bloquear · Prónter",
      "studio.api.link": "Guía de la API →",
      "studio.api.title": "API REST abierta, avisos y permisos",
      "studio.api.winTitle": "API REST de solo lectura",
      "studio.eyebrow":
        "06 // Archivos, paleta de comandos, API REST y 24 temas",
      "studio.files.body":
        "Importación sin conexión de .fdx, Fountain, .docx (también RTL), .md, PDF con texto y texto plano — conservando notas, diálogo dual y marcas de revisión, y reconociendo archivos antiguos .fdr con los pasos para guardarlos como .fdx. Exporta PDF (con U+202F y Ÿ en francés), EPUB 3 RTL nativo, Word (.docx) RTL de ida y vuelta, Markdown, FDX, JSON/XML o un archivo ZIP completo del proyecto.",
      "studio.files.footR": "Exportar todo en este dispositivo…",
      "studio.files.title": "Trae tus guiones. Llévalos a cualquier parte.",
      "studio.h2.a": "Herramientas en silencio.",
      "studio.h2.b": "Hasta el segundo en que las necesitas.",
      "studio.palette.body":
        "Búsqueda bilingüe con ⌘K sobre más de 314 comandos, ajustes numéricos directos (lines 52, target 110), saltos exactos con page 12 y búsqueda FTS5 sin conexión normalizada para árabe y persa (type:, folder:, after:) en carpetas anidadas, Favoritos, Privado y Papelera de 30 días.",
      "studio.palette.btn": "Abrir vista previa en vivo de ⌘K →",
      "studio.palette.cap":
        "Captura de la demo: pulsar ⌘K muestra acciones contextuales, Ir al personaje y conmutadores en vivo de Ajustes aquí.",
      "studio.palette.title": "Paleta inteligente ⌘K y búsqueda sin conexión",
      "studio.prism.explore": "Explorar los 24 temas →",
      "studio.prism.eyebrow": "24 temas de estudio calibrados",
      "studio.prism.note":
        "Superficies sin halo, suelos de contraste AA/AAA y nombres transcreados en cinco idiomas. El papel impreso permanece blanco y aislado en LTR; ningún salto de línea se mueve.",
      "studio.prism.title":
        "Cambia todo el ambiente del estudio. Sin mover un solo salto de línea.",
      "theme.all24": "Los 24 temas →",
      "theme.dark": "Oscuro",
      "theme.heading": "Tema del estudio",
      "theme.light": "Claro",
      "theme.pagesInvariant": "Las páginas no cambian",
      "watch.c1": "Guion",
      "watch.c2": "Sala en vivo",
      "watch.c3": "Sin conexión",
      "watch.c4": "Revisiones",
      "watch.c5": "Estudio de libro",
      "watch.c6": "Juego e Ink",
      "watch.c7": "Redacción",
      "watch.c8": "24 temas",
      "watch.meta": "105 s · Demo real · Con audio",
      "watch.note":
        "Una grabación real de la demo de Manent (1 de diciembre de 2026): escritura de guion, coescritura en vivo, sincronización sin conexión, navegación con ⌘K, revisiones azules bloqueadas, maquetación Libro, Ink interactivo, escaleta de redacción en directo y 24 temas de estudio — 105 segundos, con música suave.",
      "watch.soundOn": "Sonido activado",
      "watch.title":
        "Un solo estudio para guiones, libros, juegos y salas en vivo",
      "watch.tr1":
        "Sobre páginas US Letter nítidas, Tab y Enter fluyen de acción a personaje y diálogo, y ⌘D coloca dos parlamentos simultáneos en Diálogo dual coincidiendo línea por línea con el PDF exportado.",
      "watch.tr2":
        "Dana Reyes y Sam Okafor abren 204 The Ferry lado a lado. Dana escribe un paso para CAL y deja una nota al margen; cada palabra y comentario aparece en vivo en la página de Sam.",
      "watch.tr3":
        "Sam pasa a modo sin conexión sin ventanas emergentes ni bloqueos, sigue escribiendo en local mientras sus líneas esperan y al reconectar cada cambio aterriza limpio en la página de Dana con los mismos saltos de página.",
      "watch.tr4":
        "Sin tocar el ratón, ⌘K salta directo a The Long Night y abre el panel de Escenas, mostrando páginas azules bloqueadas con asteriscos al margen (*) y el enlace Volver a esc. 1 de Seguir fantasma.",
      "watch.tr5":
        "Saltando con ⌘K a The Salt Almanac, activar la maquetación Libro compone el manuscrito en Source Serif 4 con formatos de bolsillo y abre los pliegos enfrentados listos para exportar a PDF o EPUB 3.",
      "watch.tr6":
        "Saltando con ⌘K a The Keeper's Logbook, Probar al lado ejecuta ramas interactivas junto al guion Ink, iluminando marcas visitadas en el margen, actualizando variables en vivo y recompilando cambios en el acto.",
      "watch.tr7":
        "En Lannick One News, los tiempos en vivo de Emisión, Objetivo y Margen se recalculan al variar duraciones, reteniendo cambios tardíos dentro de la ventana de emisión hasta pulsar Enviar al teleprónter.",
      "watch.tr8":
        "Pulsar ⌘K para recorrer los 24 temas calibrados de Manent cambia el color del escritorio sin mover ni una línea de tus páginas, cerrando con Escribe donde quieras. No pierdas nada.",
      "watch.transcript": "Transcripción completa",
      "write.books.b1":
        "Escribe hasta 2.000 páginas en un documento o compila varias partes, alternando entre manuscrito Courier a doble espacio y el Motor de maquetación Libro 3 opcional con Source Serif 4 integrado, tamaños de bolsillo, márgenes espejados y una barra flotante de formato.",
      "write.books.b1Head": "Redacción",
      "write.books.b2":
        "Reordena capítulos junto a la página con Seguir fantasma y su banda Volver a …, controla metas de palabras por capítulo, notas al pie numeradas en línea y Comprobaciones de libro sin conexión.",
      "write.books.b2Head": "Revisión",
      "write.books.b3":
        "Revisa pliegos enfrentados con aperturas de capítulo en página impar, portada, preliminares, cierre e índice automático — y exporta PDF, EPUB 3 RTL nativo, Word (.docx) RTL de ida y vuelta o Markdown sin pérdidas, todo sin conexión.",
      "write.books.b3Head": "Publicación",
      "write.books.bench":
        "Página 1.788 de 2.000 — dentro del 3,9 % respecto a la página 1 (D-modest, dispersión p50; 10,1 ms p50 a 120 páginas).",
      "write.books.benchLink": "Cómo se midió →",
      "write.books.btnChecks": "Comprobaciones (4/4)",
      "write.books.footR": "Capítulo 12 · 4.210 palabras",
      "write.books.for": "Para novelistas y autores de obra extensa",
      "write.books.matL": "ESTUDIO DE LIBRO · MOTOR DE MAQUETACIÓN 3",
      "write.books.matR": "SOURCE SERIF 4 · PLIEGOS ENFRENTADOS",
      "write.books.mBook": "Libro (Motor 3)",
      "write.books.mManuscript": "Manuscrito",
      "write.books.oDrop": "Capitular",
      "write.books.oIndent": "Sangría",
      "write.books.oRaised": "Inicial alzada",
      "write.books.title":
        "Un manuscrito entero — o un libro maquetado — en un solo documento.",
      "write.books.vSingle": "Sencilla",
      "write.books.vSpread": "Pliego",
      "write.eyebrow": "03 // Ocho formatos, dos escaletas",
      "write.film.b1":
        "Avanza entre encabezados, acción, diálogo y diálogo dual con Tab y Enter; guarda Líneas alternativas, una bandeja de Cortes recuperable y Renombrar personaje en un solo deshacer.",
      "write.film.b1Head": "Escritura",
      "write.film.b2":
        "Despeja todos los paneles con el modo Enfoque, escucha el ritmo con Leer en voz alta y revisa cifras del guion, octavos e informes CSV/PDF de personajes, escenas y localizaciones.",
      "write.film.b2Head": "Pulido",
      "write.film.b3":
        "Exporta PDF listo para imprenta, FDX o un enlace de lectura con marca de agua legible en el teléfono con páginas reales — registrado en el Historial cuando se abre.",
      "write.film.b3Head": "Envío",
      "write.film.btnCut": "Recuperar pasaje cortado",
      "write.film.btnDual": "Alternar diálogo dual",
      "write.film.c1": "Flujo con Tab / Enter",
      "write.film.c2": "Diálogo dual",
      "write.film.c3": "Alternativas y cortes",
      "write.film.c4": "Enlaces con marca de agua",
      "write.film.footL": "Guion · Flujo Tab/Enter · Paridad 1:1 con PDF",
      "write.film.footR": "PDF · FDX · Enlace de lectura",
      "write.film.for": "Para guionistas y directores independientes",
      "write.film.mAlts": "Alternativas y cortes",
      "write.film.matL": "ESTUDIO DE GUION · ENVIAR UN BORRADOR",
      "write.film.matR": "PÁGINA 23 DE 104",
      "write.film.mSend": "Enviar borrador",
      "write.film.mWrite": "Escribir",
      "write.film.title":
        "Escribe a toda velocidad. Envía un borrador con marca de agua en un paso.",
      "write.games.b1":
        "Indicaciones de Emoción, Cámara y Motor conviven con los elementos estándar mientras opciones, confluencias, condiciones y etiquetas se colorean al escribir.",
      "write.games.b1Head": "Escritura",
      "write.games.b2":
        "Prueba de forma interactiva tanto Guion de videojuego como Ink: compilador Ink en Web Worker en vivo con avisos en línea, marcas visitadas en el margen, edición en directo de Variables y enlaces públicos de lectura Ink sin registro (/r/<token>).",
      "write.games.b2Head": "Probar al lado unificado",
      "write.games.b3":
        "Exporta JSON o XML de Guion de videojuego con identificadores estables por bloque, .ink completo o JSON compilado de Ink, o CSV de líneas de retoma para animación desde el último borrador de grabación.",
      "write.games.b3Head": "Entrega",
      "write.games.btnBack": "Atrás",
      "write.games.btnRestart": "Reiniciar",
      "write.games.c1": "Ink en Web Worker",
      "write.games.c2": "Probar al lado",
      "write.games.c3": "IDs estables JSON / XML",
      "write.games.c4": "CSV de retomas",
      "write.games.footR": "Elige una rama o pulsa 1–3 · Exporta .ink / JSON",
      "write.games.for":
        "Para diseñadores narrativos, guionistas de videojuegos y equipos de animación",
      "write.games.matL": "PROBAR AL LADO · INK Y GUION DE VIDEOJUEGO",
      "write.games.matR": "PULSA 1–3 PARA RAMIFICAR",
      "write.games.mGame": "Guion de juego",
      "write.games.title":
        "Diálogos ramificados e Ink, compilados en vivo junto a la página.",
      "write.h2.a": "Ocho formatos. Dos escaletas.",
      "write.h2.b": "Un solo teclado.",
      "write.news.airHold":
        "Ventana de emisión activa — el teleprónter solo cambia al pulsar Enviar",
      "write.news.b1":
        "Crea escaletas de Programa o Noticias desde plantillas reutilizables (Guardar plantilla… y Ajustes del proyecto → Plantillas), inserta rótulos en línea Imagen, Faldón, Sobre el hombro y Pantalla completa, y cronometra al instante según velocidad de lectura y corchetes T=m:ss.",
      "write.news.b2":
        "Dirección sigue cuadrículas en vivo de solo lectura Puede ver y Puede comentar mientras Dur., Inicio y Regreso se recalculan al momento. Exporta PDF de escaleta, PDF de variedades a dos columnas, texto de teleprónter o JSON.",
      "write.news.b3":
        "Dentro de la ventana de emisión, los cambios esperan hasta pulsar Enviar (con Enviar anterior al instante). Controla ventanas remotas de Teleprónter con tipografía árabe/RTL, guía de espejo RTL y turnos de operador (Tomar el control, Relevar, Soltar control, Desplazamiento libre, pausa por corte de señal), exporta archivos UTF-8 con BOM y Windows-1256, o enlaza teleprónters externos por MOS 2.8.5 y Autoscript WinPlus-IP más puente LAN MOS de escritorio (verificado contra un simulador MOS determinista; aún sin probar en hardware físico de estudio).",
      "write.news.btnControl": "Tomar el control",
      "write.news.btnCut": "Recortar A4 (1:30 → 1:00)",
      "write.news.btnFree": "Desplazamiento libre",
      "write.news.btnMirror": "Espejo",
      "write.news.btnSend": "Enviar A3 al prónter",
      "write.news.footR": "Ventana de emisión segura",
      "write.news.for":
        "Para productores de informativos, guionistas de variedades y pódcasts",
      "write.news.matL": "ESCALETA EN DIRECTO Y TELEPRÓNTER",
      "write.news.title": "El guion, el reloj y el teleprónter van al unísono.",
      "write.stage.b1":
        "Nombres de personaje centrados, acotaciones entre paréntesis puestas por la maquetación y páginas iniciales de reparto y escenografía.",
      "write.stage.b1Head": "Geometría teatral real",
      "write.stage.b2":
        "Escucha las réplicas con Leer en voz alta, reúne notas de dirección en rondas e imprime Páginas nuevas de hoy con cada reescritura desde el ensayo del martes marcada con claridad.",
      "write.stage.b2Head": "Sala de ensayos",
      "write.stage.b3":
        "Abre el manuscrito original Junto a tu obra teatral, capítulo por capítulo, sin copiar y pegar entre ventanas.",
      "write.stage.b3Head": "Adaptar una novela",
      "write.stage.c1": "Personajes centrados",
      "write.stage.c2": "Paréntesis automáticos",
      "write.stage.c3": "PDF de páginas nuevas",
      "write.stage.c4": "Libro al lado",
      "write.stage.footL":
        "Mostrando páginas nuevas 14–15 desde el ensayo del martes",
      "write.stage.footR": "Imprimir PDF de páginas nuevas",
      "write.stage.for": "Para dramaturgos, directores y regidores de escena",
      "write.stage.matL": "OBRA DE TEATRO · JUEVES",
      "write.stage.matR": "PÁGINAS NUEVAS DE HOY: 14, 15",
      "write.stage.mBeside": "Libro al lado",
      "write.stage.mChanges": "Cambios de ensayo",
      "write.stage.mFull": "Borrador completo",
      "write.stage.title":
        "Obras maquetadas como teatro, no como guiones de cine disfrazados.",
      "write.stage.winTitle": "Jueves · Cambios desde el ensayo del martes",
      "write.sub":
        "Guion de cine, multicámara, obra de teatro, manuscrito, animación, variedades y pódcasts, guion de videojuego e Ink — más escaletas en directo de Programa y Noticias en su diseño real.",
      "write.tab.books": "Libros",
      "write.tab.film": "Cine",
      "write.tab.games": "Videojuegos y animación",
      "write.tab.news": "Noticias, variedades y pódcasts",
      "write.tab.stage": "Teatro",
      "write.tab.tv": "TV y salas",
      "write.tv.b1":
        "Traza cada arco en un Tablero de serie 2D por tramas y episodios, mantén escaletas de apoyo y notas de sala Junto a cada episodio y fija el canon en Nombres y datos.",
      "write.tv.b1Head": "Tablero de serie",
      "write.tv.b2":
        "Separa rondas de Estudio y Cadena de las notas Solo guionistas, pasa Comprobaciones antes de enviar y controla páginas de más desde un solo índice.",
      "write.tv.b2Head": "Rondas y comprobaciones",
      "write.tv.b3":
        "Proyecta el episodio en la ventana Sala limpia con Tomar el teclado mientras coordinación emite Azul sin frenar a la sala.",
      "write.tv.b3Head": "Sala y cierre",
      "write.tv.btnPromote": "Nombrar borrador: Estudio (Ep. 105)",
      "write.tv.c1": "Tablero de serie 2D",
      "write.tv.c2": "Esquema y notas al lado",
      "write.tv.c3": "Multicámara y drama",
      "write.tv.c4": "Nombres y datos",
      "write.tv.footL":
        "Pulsa cualquier fila o paso para ver Junto al guion y Comprobaciones",
      "write.tv.footR": "Listo para impresión apaisada",
      "write.tv.for":
        "Para showrunners, equipos de guion y coordinación de sala",
      "write.tv.matR": "ÍNDICE Y TABLERO DE SERIE",
      "write.tv.onDisk": "6 de 6 en disco",
      "write.tv.thEp": "Ep.",
      "write.tv.thPages": "Páginas",
      "write.tv.thStage": "Etapa",
      "write.tv.thStatus": "Estado",
      "write.tv.thTitle": "Título",
      "write.tv.title": "Dirige toda la temporada, no seis hojas de cálculo.",
      "write.tv.vBoard": "Tablero de serie",
      "write.tv.vIndex": "Índice de temporada",
      "yours.eyebrow": "07 // Código abierto, en tu disco",
      "yours.h2.a": "Tuyo para siempre.",
      "yours.h2.b": "Sin encierro. Sin entrenar IA.",
      "yours.p1.body":
        "Si el proyecto se detuviera mañana, tu copia seguiría funcionando: código fuente, formatos e instaladores de escritorio bajo Licencia Apache 2.0.",
      "yours.p1.title": "Cada línea a la vista",
      "yours.p2.body":
        "Elige primero tu idioma en el Escritorio de estudio: abre un Espacio limpio en la página 1, entra a la sala en inglés con seis personas y 93 pasos de recorrido, o abre cualquiera de los cuatro estudios nativos (استوديو الخليج, استودیو نگارش, Atelier Scénario, Estudio Guion) — con cero telemetría.",
      "yours.p2.title": "Espacio limpio o demo multilingüe",
      "yours.p3.body":
        "Cada guion permanece en tu dispositivo hasta que decidas compartirlo, con Exportar todo en este dispositivo… en un clic en cualquier momento.",
      "yours.p3.title": "En tu propio disco",
      "yours.pledge.body":
        "Manent no tiene funciones que escriban por ti: no produce escenas, diálogos, resúmenes ni sugerencias. Tus guiones nunca se utilizan para entrenar IA, ni por Manent ni por nadie que colabore con Manent.",
      "yours.pledge.foot":
        "Tal como figura en Manent, en Preferencias → Este dispositivo → Acerca de.",
      "yours.pledge.head": "Compromiso de IA y privacidad",
      "yours.pledge.m2": "Cero telemetría",
      "yours.pledge.m3": "Disco local primero",
      "yours.sub":
        "La app de escritorio y el servidor autoalojado son de código abierto bajo Licencia Apache 2.0: descarga y uso gratuitos, sin clave de licencia ni ataduras. Se prevén espacios alojados opcionales y soporte local para estudios.",
    },
    attr: {
      "compare.tableAria": "Tabla comparativa de funciones",
      "deck.c1.winAria":
        "Centro interactivo de sincronización sin conexión, prueba de 200 cortes y combinación en línea Para revisar",
      "deck.c2.winAria":
        "Sala de guionistas interactiva con Seguir fantasma desplazable, Tomar el teclado, líneas alternativas y comentario resoluble",
      "deck.c3.lppAria": "Líneas por página",
      "deck.c3.paperAria": "Tamaño de papel",
      "deck.c3.winAria":
        "Comparación interactiva de paridad de paginación entre pantalla y PDF blanco de archivo",
      "dl.proofAria": "Garantías de escritorio",
      "footer.docsAria": "Documentación",
      "footer.githubAria": "Repositorio en GitHub",
      "footer.navAria": "Pie de página",
      "footer.quickAria": "Enlaces rápidos",
      "footer.releasesAria": "Versiones en GitHub",
      "footer.watchAria": "Ver grabación de la demo de 105 segundos",
      "hero.trustAria": "Garantías principales",
      "hero.win.connAria": "Estado de conexión",
      "hero.win.elBarAria": "Selector de elemento de guion",
      "hero.win.writersAria": "Guionistas en la sala",
      "lang.benchAria":
        "Mesa interactiva de estudios en cinco idiomas, tres calendarios y teleprónter de emisión RTL",
      "lang.cal.hijriAria": "Calendario lunar islámico",
      "lang.cal.persianAria": "Calendario solar persa",
      "lang.calAria": "Sistema de calendario",
      "lang.castAria": "Laboratorio de emisión y búsqueda",
      "lang.dateNext": "Día siguiente",
      "lang.datePrev": "Día anterior",
      "lang.searchChipsAria": "Variantes de búsqueda de ejemplo",
      "lang.searchPlaceholder": "Prueba کتاب ها, الارشيف o scenario…",
      "lang.studiosAria": "Idioma del estudio de demo",
      "lang.viewAria": "Modo de vista previa de guion RTL",
      "lang.weekAria": "Tira de semana de emisión",
      "nav.closeMenu": "Cerrar menú de navegación",
      "nav.langAria": "Elegir idioma",
      "nav.langMenu": "Idioma de la interfaz",
      "nav.onThisPage": "En esta página",
      "nav.openMenu": "Abrir menú de navegación",
      "nav.primaryAria": "Principal",
      "nav.themeAria": "Elegir tema del estudio y esquema de color",
      "prod.hist.kindAria": "Tipo de documento del historial",
      "prod.hist.modeAria": "Modo de comparación",
      "prod.hist.winAria":
        "Vista previa dedicada de Historial de versiones de solo lectura, Minimapa e Historial de escaleta",
      "prod.rev.winAria":
        "Estudio de páginas bloqueadas, color de revisión, omitir escena y Separatas PDF",
      "prod.tabsAria": "Modo del estudio de producción e historial",
      "scene.download": "ESC. 09 · DESCARGAR",
      "scene.formats": "ESC. 03 · FORMATOS",
      "scene.guarantees": "ESC. 02 · GARANTÍAS",
      "scene.languages": "ESC. 05 · IDIOMAS",
      "scene.notFound": "ESC. 404 · OMITIDA",
      "scene.opening": "ESC. 01 · INICIO",
      "scene.openProof": "ESC. 07 · CÓDIGO ABIERTO",
      "scene.production": "ESC. 04 · PRODUCCIÓN",
      "scene.questions": "ESC. 08 · PREGUNTAS",
      "scene.studio": "ESC. 06 · ESTUDIO",
      "sheet.navAria": "Navegación móvil",
      "studio.api.winAria":
        "Explorador interactivo de rutas de la API REST de solo lectura de Manent",
      "studio.prism.catsAria": "Filtrar temas por categoría",
      "studio.prism.gridAria": "Los 24 temas calibrados de estudio de Manent",
      "studio.prism.schemeAria": "Modo de color del prisma",
      "theme.paletteAria": "Paleta del estudio",
      "theme.schemeAria": "Esquema de color",
      "watch.close": "Cerrar grabación",
      "write.books.engineAria": "Motor de maquetación",
      "write.books.openAria": "Apertura de capítulo",
      "write.books.trimAria": "Formato de libro",
      "write.books.viewAria": "Vista de página",
      "write.books.winAria":
        "Vista previa interactiva de Libro Motor 3 para The Salt Road",
      "write.film.chipsAria": "Capacidades de cine",
      "write.film.modeAria": "Modo de vista previa de cine",
      "write.film.winAria":
        "Vista previa interactiva del estudio de guion de cine",
      "write.games.chipsAria": "Capacidades de videojuegos",
      "write.games.fmtAria": "Formato de guion interactivo",
      "write.games.winAria":
        "Vista interactiva Probar al lado para Ink y Guion de videojuego",
      "write.news.winAria":
        "Consola interactiva de ventana de emisión y teleprónter remoto",
      "write.stage.chipsAria": "Capacidades de teatro",
      "write.stage.viewAria": "Vista de obra teatral",
      "write.stage.winAria":
        "Vista previa interactiva de cambios de ensayo y adaptación Libro al lado",
      "write.tabsAria": "Elige qué escribes",
      "write.tv.chipsAria": "Capacidades de TV y salas",
      "write.tv.viewAria": "Vista de estudio de TV",
      "write.tv.winAria":
        "Índice interactivo de temporada 1 y Tablero de serie 2D para Harbour Lights",
      "yours.pledge.metaAria": "Garantías de propiedad",
    },
    ui: {
      // Shared JS runtime strings (ui-keys.json)
      "ui.copy.done": "Copiado",
      "ui.copy.selected": "Seleccionado: pulsa Ctrl+C o ⌘C para copiar",
      "ui.copy.unable": "No se pudo copiar",
      "ui.dl.alsoFor": "También para {others}",
      "ui.dl.and": " y ",
      "ui.dl.forSystem": "para {name}",
      "ui.dl.getHandheld": "Obtener Manent",
      "ui.dl.phoneNote": "en tu ordenador",
      "ui.pal.close": "Cerrar paleta ",
      "ui.pal.compare": "Comparar 11 herramientas",
      "ui.pal.copiedDemo": "Se copió bun run demo",
      "ui.pal.copyDemo": "Copiar bun run demo",
      "ui.pal.ctxAria": "Contexto simulado del editor",
      "ui.pal.current": "Actual",
      "ui.pal.cyclePalette": "Cambiar paleta del estudio",
      "ui.pal.darkMode": "Modo oscuro",
      "ui.pal.designSystem": "Sistema de diseño y 24 temas",
      "ui.pal.docs": "Documentación",
      "ui.pal.download": "Descargar Manent",
      "ui.pal.emptyDemo":
        "Sin comandos coincidentes — prueba «lines 52», «page 12» o «dark»",
      "ui.pal.emptySite":
        "Sin coincidencias — prueba una sección, «compare», «themes» o «dark»",
      "ui.pal.groupActions": "Acciones",
      "ui.pal.groupAppearance": "Apariencia y movimiento",
      "ui.pal.groupLanguage": "Idioma",
      "ui.pal.groupPage": "En esta página",
      "ui.pal.groupPages": "Páginas",
      "ui.pal.hintMove": "mover",
      "ui.pal.hintRun": "ejecutar",
      "ui.pal.hintScope": "ámbito",
      "ui.pal.home": "Inicio",
      "ui.pal.listAria": "Elementos coincidentes",
      "ui.pal.overview": "Resumen",
      "ui.pal.pauseMotion": "Pausar animaciones",
      "ui.pal.placeholder404": "Ir a una página, cambiar tema o ejecutar…",
      "ui.pal.placeholderDemo":
        "Escribe un comando, ajuste (lines 52) o salto (page 12)…",
      "ui.pal.placeholderSite": "Ir a una sección, página, tema o herramienta…",
      "ui.pal.platforms": "Mac, Windows, Linux",
      "ui.pal.quickstart": "Inicio rápido",
      "ui.pal.recording": "Grabación",
      "ui.pal.runDemo": "Ejecutar: bun run demo",
      "ui.pal.scopeAll": "Todo",
      "ui.pal.scopeAppearance": "Apariencia",
      "ui.pal.scopeAria": "Ámbito de la paleta",
      "ui.pal.scopeCommands": "Comandos",
      "ui.pal.scopeGoto": "Ir a",
      "ui.pal.scopePage": "En esta página",
      "ui.pal.scopePages": "Páginas",
      "ui.pal.scopeScripts": "Guiones",
      "ui.pal.scopeSettings": "Ajustes",
      "ui.pal.scopeTools": "Herramientas",
      "ui.pal.star": "Estrella en GitHub",
      "ui.pal.statusDemo": "{status} · {count} mostrados",
      "ui.pal.statusMany": "{count} resultados",
      "ui.pal.statusOne": "{count} resultado",
      "ui.pal.title": "Paleta de comandos y navegación",
      "ui.pal.watch": "Ver en 105 segundos",
      "ui.scheme.dark": "oscuro",
      "ui.scheme.light": "claro",
      "ui.share.copied": "Enlace copiado",
      "ui.state.off": "Desactivado",
      "ui.state.on": "Activado",
      "ui.state.paused": "En pausa",
      "ui.theme.triggerTitle": "Tema: {name} ({scheme})",
      "ui.watch.enterFs": "Pantalla completa",
      "ui.watch.exitFs": "Salir de pantalla completa",
      "ui.watch.pause": "Pausar grabación",
      "ui.watch.play": "Reproducir grabación",
      "ui.watch.soundMuted": "Sonido silenciado",
      "ui.watch.soundOn": "Sonido activado",
      "ui.watch.timeOf": "{cur} de {dur}",

      // Global Studio Workbench strings (lab-ui-keys.json)
      "lab.applyLocale": "Ver este sitio en {autonym}",
      "lab.calNote":
        "Las fechas tabulares de Umm al-Qura pueden diferir en un día respecto al avistamiento lunar local.",
      "lab.mirror": "Espejo de cristal",
      "lab.mirrored": "En espejo",
      "lab.modePrompter": "Cristal del prónter",
      "lab.modeSearch": "Búsqueda inteligente",
      "lab.receiptFrench":
        "U+202F y Ÿ en PDF francés · 54 líneas/pág. · 0 px de desvío",
      "lab.receiptLatin":
        "Coincidencia PDF 1:1 · 54 líneas/pág. · 0 px de desvío",
      "lab.receiptPrint":
        "Interfaz: RTL · Papel: LTR invariable · 54 líneas/pág. · 0 px de desvío",
      "lab.receiptReflow":
        "Flujo continuo RTL · EPUB 3 (rtl) · Word .docx (w:bidi)",
      "lab.searchEmpty":
        "Escribe o elige una variante arriba para probar el plegado ortográfico.",
      "lab.searchNoMatch":
        "Ninguna línea del estudio coincidió — prueba una variante arriba.",
      "lab.traceDefault":
        "Plegado: أ/إ/آ→ا · ک/ك · ی/ي · harakat · tatweel · ZWNJ · acentos",
      "lab.traceMatched": "{count} coincidencia(s) · {rules}",
      "lab.viewPrint": "Papel invariable",
      "lab.viewReflow": "Flujo RTL",

      // 24-Theme Prism category filters
      "theme.cat.all": "Todos",
      "theme.cat.books": "Libros",
      "theme.cat.film": "Cine",
      "theme.cat.games": "Videojuegos",
      "theme.cat.news": "Noticias",
      "theme.cat.podcast": "Pódcast",
      "theme.cat.stage": "Teatro",
      "theme.cat.tv": "TV",

      // 24 calibrated Manent studio themes (verbatim from packages/i18n/src/locales/es/palettes.ts)
      "theme.studio.name": "Estudio",
      "theme.studio.badge": "Predeterminado",
      "theme.studio.whisper":
        "Dos broches, tres perforaciones y un primer borrador limpio.",
      "theme.hyperdrive.name": "Soles gemelos",
      "theme.hyperdrive.badge": "Cine",
      "theme.hyperdrive.whisper":
        "Hace mucho tiempo, en la primera página del borrador.",
      "theme.starfleet.name": "Bitácora estelar",
      "theme.starfleet.badge": "Cine",
      "theme.starfleet.whisper": "Fecha estelar de hoy. Borrador en curso.",
      "theme.celluloid.name": "Celuloide",
      "theme.celluloid.badge": "Cine",
      "theme.celluloid.whisper":
        "Sesenta y cinco milímetros, luz del desierto y un corte limpio antes del alba.",
      "theme.nightwire.name": "Ovejas eléctricas",
      "theme.nightwire.badge": "Cine y videojuegos",
      "theme.nightwire.whisper":
        "Lluvia en el cristal, cian calibrado y sueños serenos.",
      "theme.viridian.name": "Puerto frío",
      "theme.viridian.badge": "TV y programas",
      "theme.viridian.whisper": "Por favor, disfruta cada escena por igual.",
      "theme.marquee.name": "Cincuenta y tres",
      "theme.marquee.badge": "TV y programas",
      "theme.marquee.whisper":
        "Bajo la cúpula: tarjetas listas en cinco minutos.",
      "theme.newsdesk.name": "Titular",
      "theme.newsdesk.badge": "Noticias",
      "theme.newsdesk.whisper":
        "Al toque de la hora: texto preciso y pulso firme.",
      "theme.breakingdesk.name": "Mesa de última hora",
      "theme.breakingdesk.badge": "Noticias",
      "theme.breakingdesk.whisper":
        "Boletín listo: texto claro y manos firmes.",
      "theme.broadsheet.name": "Prensa clásica",
      "theme.broadsheet.badge": "Noticias",
      "theme.broadsheet.whisper":
        "Prensa en el escritorio: verificar dos veces, imprimir una.",
      "theme.telegraph.name": "Telégrafo",
      "theme.telegraph.badge": "Noticias",
      "theme.telegraph.whisper":
        "Repiqueteo del cable: hechos claros, párrafos limpios.",
      "theme.sylvan.name": "Frontera del Oeste",
      "theme.sylvan.badge": "Libros",
      "theme.sylvan.whisper":
        "La crónica fiel: luz ámbar, capítulo a capítulo.",
      "theme.clothbound.name": "Tela cosida",
      "theme.clothbound.badge": "Libros",
      "theme.clothbound.whisper":
        "Encuadernación cosida, bordes sin cortar y escritorio sereno.",
      "theme.ambercourt.name": "Corte de Ámbar",
      "theme.ambercourt.badge": "Libros",
      "theme.ambercourt.whisper":
        "Recorre el Laberinto con paso firme, página a página.",
      "theme.seaandink.name": "Mar y tinta",
      "theme.seaandink.badge": "Libros",
      "theme.seaandink.whisper":
        "Solo en el silencio la palabra: traza el confín lejano.",
      "theme.copperplate.name": "Calcografía",
      "theme.copperplate.badge": "Libros",
      "theme.copperplate.whisper":
        "Líneas firmes trazadas en tinta de archivo.",
      "theme.proscenium.name": "Luz de escenario",
      "theme.proscenium.badge": "Obra de teatro",
      "theme.proscenium.whisper":
        "La luz del escenario sigue encendida hasta el último telón.",
      "theme.globetimber.name": "Roble del Globo",
      "theme.globetimber.badge": "Obra de teatro",
      "theme.globetimber.whisper":
        "Tinta de pluma y luz de tarde sobre las tablas.",
      "theme.velvetbox.name": "Palco de terciopelo",
      "theme.velvetbox.badge": "Obra de teatro",
      "theme.velvetbox.whisper":
        "Obertura en dos tiempos: silencio en la platea.",
      "theme.soundbooth.name": "Cabina de voz",
      "theme.soundbooth.badge": "Pódcast",
      "theme.soundbooth.whisper":
        "Niveles estables en menos doce; silencio en cabina.",
      "theme.reeltoreel.name": "Cinta a cinta",
      "theme.reeltoreel.badge": "Pódcast",
      "theme.reeltoreel.whisper":
        "Quince pulgadas por segundo: cinta cálida, agujas firmes.",
      "theme.nightfreq.name": "Frecuencia nocturna",
      "theme.nightfreq.badge": "Pódcast",
      "theme.nightfreq.whisper":
        "Pasada la medianoche: fósforo sereno en el dial.",
      "theme.chiaroscuro.name": "Dado dorado",
      "theme.chiaroscuro.badge": "Videojuegos",
      "theme.chiaroscuro.whisper":
        "Papel cuadriculado, veinte caras y tinta en oro.",
      "theme.nocturne.name": "Encrucijada",
      "theme.nocturne.badge": "Videojuegos",
      "theme.nocturne.whisper":
        "A la luz del farol y la bruma marina, cada senda perdura.",
    },
  });
})();
