// Manent public site: Spanish (es) Compare page pack.
// Strict CSP: registers with window.ManentI18n.registerPage; zero network calls, zero inline styles, zero banned words.
(() => {
  "use strict";

  window.ManentI18n?.registerPage("es", "compare", {
    meta: {
      title: "Manent frente a 11 apps de guion y escritura (2026)",
      description:
        "Manent frente a ocho apps de guion, un editor de texto y dos sistemas de redacción, función por función con fuentes oficiales. Rev. 28 nov 2026.",
    },
    text: {
      "cmp.cat.browserIntro":
        "Servicios centrados en el navegador con plan gratuito y suscripciones, con los guiones alojados en la nube del proveedor. WriterDuet, Arc Studio y Celtx son servicios en línea sin número de versión; cada uno se revisó tal como estaba ese día.",
      "cmp.cat.browserSlug": "APPS EN NAVEGADOR · 3 HERRAMIENTAS",
      "cmp.cat.count12": "12 funciones",
      "cmp.cat.count23": "23 funciones",
      "cmp.cat.desktopIntro":
        "Aplicaciones de pago instaladas en el equipo que trabajan con archivos locales, a menudo con complemento en la nube o móvil. Versiones revisadas: Final Draft 13.5.1, con Final Draft Cloud y Final Draft Go; Fade In 5.0.15, con Fade In Access; Highland Pro 3.4.1.",
      "cmp.cat.desktopSlug": "APPS DE ESCRITORIO · 3 HERRAMIENTAS",
      "cmp.cat.docsIntro":
        "Procesadores de texto a los que recurren muchas salas de guionistas; no incluyen formatos de guion propios. Google Docs es un servicio alojado sin número de versión.",
      "cmp.cat.docsSlug": "EDITORES DE TEXTO · 1 HERRAMIENTA",
      "cmp.cat.newsroomIntro":
        "Sistemas empresariales de escaletas e informativos para televisión y radio; se comparan solo en las filas donde coinciden. Versiones revisadas: Avid MediaCentral 2026.4; Octopus 13.",
      "cmp.cat.newsroomSlug": "SISTEMAS DE REDACCIÓN · 2 HERRAMIENTAS",
      "cmp.cat.newsroomTitle": "Sistemas de redacción",
      "cmp.cat.ossIntro":
        "Aplicaciones de escritorio con código fuente publicado (una totalmente abierta y otra de núcleo abierto). Versiones revisadas: Trelby 2.4.16.2 (octubre de 2025); Story Architect 0.8.4 (octubre de 2026).",
      "cmp.cat.ossSlug": "CÓDIGO ABIERTO · 2 HERRAMIENTAS",
      "cmp.cta.backOverview": "← Volver al resumen",
      "cmp.cta.copy":
        "Los instaladores v0.1.1 no están firmados. El selector de idioma inicial y los estudios de prueba localizados solo están en la versión preliminar compilada desde el código fuente.",
      "cmp.cta.deckFoot": "¿Viste un cambio en la web de un proveedor?",
      "cmp.cta.deckHead": "De un vistazo · Por qué cambian las salas",
      "cmp.cta.eyebrow": "Apache 2.0 · Estudio local gratis · Nube prevista",
      "cmp.cta.h2.a": "Pruébalo con tu propio guion —",
      "cmp.cta.h2.b": "gratis, sin conexión y libre.",
      "cmp.cta.offlinePill": "100 % listo sin conexión",
      "cmp.cta.p1Body":
        "En una prueba D-small, el servidor conservó todos los cambios confirmados tras 200 paradas forzadas. No se probaron cortes eléctricos.",
      "cmp.cta.p1Title": "Prueba de conservación en el servidor",
      "cmp.cta.p2Body":
        "Apache 2.0, servidor autoalojable y cero entrenamiento con tus guiones.",
      "cmp.cta.p2Title": "Cero IA y cero encierro",
      "cmp.cta.p3Body":
        "Cine, TV, teatro, libros, videojuegos, Ink y escaletas de redacción por MOS.",
      "cmp.cta.p3Title": "8 formatos y escaletas",
      "cmp.cta.p4Body":
        "PDF para guiones de izquierda a derecha (LTR), FDX, Fountain, Word, EPUB 3 y Markdown. La importación puede cambiar los saltos de página.",
      "cmp.cta.p4Title": "Formatos sin conexión",
      "cmp.cta.reportLink": "Avísanos en GitHub →",
      "cmp.cta.starCopy":
        "Una estrella en GitHub ayuda a que una alternativa independiente y abierta siga siendo fácil de encontrar.",
      "cmp.cta.starLead": "¿Te resultó útil esta comparativa?",
      "cmp.empty.cat":
        "Ninguna fila de esta categoría coincide con el filtro activo.",
      "cmp.empty.global":
        "Ninguna fila coincide con el filtro actual en las cinco categorías.",
      "cmp.empty.reset": "Restablecer filtros",
      "cmp.hero.checked":
        "Comprobado el 28 de noviembre de 2026 en las páginas oficiales de cada proveedor cuando fueron accesibles; los productos evolucionan.",
      "cmp.hero.h1.a": "Once herramientas,",
      "cmp.hero.h1.b": "revisadas una por una.",
      "cmp.hero.issueLink":
        "¿Detectaste un dato desactualizado? Abre un aviso en GitHub →",
      "cmp.hero.lede":
        "Ocho apps de guion, un editor de texto y dos sistemas de redacción, cada uno frente a Manent. Abre cualquier celda para leer su nota y la fuente oficial.",
      "cmp.hero.matL": "DE UN VISTAZO · 5 GARANTÍAS CLAVE · 4 CATEGORÍAS",
      "cmp.hero.matR": "CADA CELDA DETALLADA ABAJO CITA SU FUENTE OFICIAL",
      "cmp.hero.slug": "COMPARATIVA CON FUENTES OFICIALES · 11 HERRAMIENTAS",
      "cmp.hero.summaryLink": "Resumen en la página uno →",
      "cmp.leftOut.count": "5 productos",
      "cmp.leftOut.intro":
        "Solo se comparan productos vendidos o mantenidos actualmente.",
      "cmp.leftOut.l1":
        "KIT Scenarist: su soporte finalizó en 2023; en su lugar se compara su sucesor, Story Architect.",
      "cmp.leftOut.l2":
        "Highland 2: ya no está a la venta; en su lugar se compara Highland Pro.",
      "cmp.leftOut.l3":
        "La app de escritorio de Celtx y Celtx Script para Mac: discontinuadas en 2013 y retiradas el 4 de enero de 2023; en su lugar se compara el servicio actual Celtx en la nube.",
      "cmp.leftOut.l4":
        "AP ENPS: las páginas oficiales de AP no pudieron leerse, por lo que casi ninguna celda pudo contrastarse con el proveedor; queda fuera hasta que puedan verificarse.",
      "cmp.leftOut.l5":
        "Ross Inception: no se encontró ninguna página de producto vigente.",
      "cmp.leftOut.shortLink": "Leer la versión resumida en el inicio →",
      "cmp.leftOut.slug": "ALCANCE · EXCLUIDOS O DISCONTINUADOS",
      "cmp.leftOut.title": "Qué quedó fuera y por qué",
      "cmp.leftOut.trademarks":
        "Los nombres de producto son marcas registradas de sus respectivos titulares y se citan aquí solo para identificar los programas comparados. Manent no está afiliado con ninguno de ellos.",
      "cmp.legend.disputed":
        "Las fuentes discrepan; la nota recoge ambas versiones.",
      "cmp.legend.no": "No incluido.",
      "cmp.legend.paid": "Solo con un servicio o plan de pago adicional.",
      "cmp.legend.partly": "En parte, o solo en una parte del producto.",
      "cmp.legend.unstated": "Ninguna fuente actual lo indica.",
      "cmp.legend.yes": "El producto lo incluye.",
      "cmp.n.001":
        "Usa la aplicación de escritorio en Mac, Windows o Linux. Instala la aplicación web desde localhost para trabajar sin conexión. El navegador puede borrar los datos. Un segundo equipo por HTTP en una red privada necesita el servidor en línea.",
      "cmp.n.002":
        "Final Draft 13 escritorio: macOS 12+ y Windows 10+ (la página de producto indica Windows 11). Final Draft Cloud: navegadores web (Chrome, Edge, Safari, Firefox), lo que según el proveedor cubre también Linux y Android. Final Draft Go: iPhone e iPad (iOS 16+). Sin app nativa para Linux ni Android.",
      "cmp.n.003":
        "App de escritorio: Windows 7+, macOS 10.10+ (Intel/Apple Silicon) y Linux de 64 bits (.deb/.rpm/.tar.gz). Web, iPhone/iPad y Android: solo mediante Fade In Access en navegador (instalable en la pantalla de inicio), no como app móvil nativa.",
      "cmp.n.004":
        "Mac (macOS 13+), iPad, iPhone (iOS/iPadOS 26+) y Apple Vision; sin editor para Windows, Linux, Android ni web. Fling comparte una página web de lectura y comentarios con lectores.",
      "cmp.n.005":
        "App de escritorio y servidor autoalojado gratuitos bajo Apache 2.0; sin cuenta en local. Se prevén espacios alojados opcionales y soporte local.",
      "cmp.n.006":
        "Licencia perpetua de FD13 anunciada en 249,99 USD (en oferta 199,99 USD) para dos equipos. Final Draft Suite (FD13 + Cloud): 99,99 USD/año (oferta Black Friday 69,99 USD el primer año) o 16,99 USD/mes, prueba de 5 días. Actualización: 99,99 USD (según extracto de búsqueda). Final Draft Go: suscripción dentro de la app de 3,99 USD/mes o 19,99 USD/año.",
      "cmp.n.007":
        "Licencia de escritorio de 79,95 USD (rebajada desde 99,95 USD), «las actualizaciones de Fade In son gratuitas», válida en los equipos Windows/Mac/Linux del comprador; en la Mac App Store cuesta 89,99 USD (solo Mac). Fade In Access: 9,95 USD/mes o 99,95 USD/año según su panel de precios. La demo gratuita añade marca de agua y carece de colaboración en tiempo real.",
      "cmp.n.008":
        "9,99 USD/mes o 59,99 USD/año tras una prueba gratuita de 30 días; una sola suscripción cubre todas las plataformas. Si caduca la suscripción, la app sigue abriendo, imprimiendo y exportando. El desarrollador indica que es gratuita para estudiantes universitarios.",
      "cmp.n.009": "Licencia Apache 2.0.",
      "cmp.n.010": "Software comercial privativo; sin código fuente publicado.",
      "cmp.n.011":
        "Licencia privativa para uso individual; código fuente no publicado. Su formato nativo es el formato abierto Open Screenplay Format basado en XML.",
      "cmp.n.012":
        "Aplicación privativa (© 2026 Quote-Unquote LLC). El formato de texto plano Fountain creado por el mismo equipo es una especificación abierta, pero el código fuente de la app no está publicado.",
      "cmp.n.013":
        "Escribe sin conexión en el escritorio o instala la aplicación web desde localhost. El navegador puede borrar datos. Un segundo ordenador en una red privada por HTTP necesita el servidor en línea.",
      "cmp.n.014":
        "La app de escritorio funciona sin conexión tras un primer inicio de sesión en línea. Final Draft Cloud (Writer/Vault) requiere internet; Vault Sync Utility sincroniza una carpeta local con la nube (solo subida por defecto). FD Go guarda archivos localmente mediante la app Archivos de iOS.",
      "cmp.n.015":
        "La app de escritorio no requiere cuenta y guarda documentos en el equipo; Fade In Access (nube) es opcional. El comportamiento sin conexión de Access no está documentado.",
      "cmp.n.016":
        "Aplicación nativa completa sobre archivos locales; la sincronización con iCloud es opcional. Las notas de versión corrigen el estado de suscripción sin conexión. /Lookup y Fling requieren conexión.",
      "cmp.n.017":
        "Usa guiones de ejemplo en una red privada de confianza. Cualquiera que se conecte puede elegir cualquier identidad de prueba, incluso la del propietario. Cursores identificados, Seguir, Seguimiento discreto en Escenas (guía discontinua y banda Volver a … en vistas de Lista y Tarjetas), cuadrículas de escaleta en vivo de solo lectura Puede ver y Puede comentar, comentarios y sugerencias, en vivo o combinados tras trabajar sin conexión, incluidos en el servidor autoalojado Apache 2.0.",
      "cmp.n.018":
        "Colaboración en FD13: el anfitrión comparte un ID de sesión y cualquier número de usuarios de FD13 edita el guion o Beat Board en tiempo real, con lista de participantes, marcas de color por persona y chat. Todos deben ejecutar exactamente la misma versión y compilación de FD. Final Draft Cloud describe su compartición como «colaboración asíncrona». FD Go no lista colaboración.",
      "cmp.n.019":
        "Fade In Access permite trabajar en documentos compartidos «por separado o al mismo tiempo»; no se documentan indicadores de presencia. La antigua colaboración en tiempo real por sesiones (mediante servidor del proveedor sin copia almacenada) está obsoleta, aunque puede reactivarse en Preferencias.",
      "cmp.n.020":
        "No se describe coedición simultánea en la página del producto; la sincronización por iCloud es para los dispositivos propios de un mismo autor.",
      "cmp.n.021":
        "Los guiones de izquierda a derecha comparten el diseño del editor, la impresión y el PDF. Importarlos puede cambiar los saltos de página.",
      "cmp.n.022":
        "El proveedor afirma que FD13 «pagina y formatea automáticamente tu guion según los estándares de la industria»; no se encontró ninguna afirmación de paginación idéntica entre FD13, Cloud Writer, FD Go y PDF. Cloud Writer no puede abrir archivos con páginas bloqueadas ni revisiones.",
      "cmp.n.023":
        "El proveedor declara que «Fade In Access actualmente no pagina exactamente igual que la versión de escritorio» y recomienda escritorio para maquetación precisa; la numeración y el bloqueo de escritorio se conservan (sin mostrarse) en Access y reaparecen al imprimir o exportar PDF.",
      "cmp.n.024":
        "El proveedor no afirma que los saltos o el recuento de páginas coincidan entre dispositivos y PDF. El editor es de texto plano (Fountain/Markdown) y la vista previa produce el PDF; se indica que la exportación .docx mantiene colores de revisión «que coinciden con el PDF».",
      "cmp.n.025":
        "Páginas y escenas bloqueadas, páginas A, colores, asteriscos, Emitir y Retirar, Separatas PDF y Probar primero en una copia.",
      "cmp.n.026":
        "FD13 escritorio cuenta con páginas bloqueadas (el desborde pasa a páginas A, p. ej. 3A), juegos de revisión con colores estándar WGA, páginas PDF en color y marcas de revisión (asterisco por defecto). No disponible en Final Draft Cloud Writer; FD Go permite cambiar y ver juegos de revisión.",
      "cmp.n.027":
        "Bloqueo de páginas y escenas, escenas omitidas, colores de página de revisión (juego estándar con nombres editables) y marcas en el margen (asterisco por defecto); el diálogo de impresión acepta páginas A como 100A y A101B.",
      "cmp.n.028":
        "El modo Revisión registra cambios «con color y estrellas al margen» (colores y asteriscos). No se documentan páginas bloqueadas ni páginas A; la propia guía de migración del proveedor señala que las páginas bloqueadas y revisiones en color se trabajan mejor en Final Draft o Fade In.",
      "cmp.n.029":
        "Cada sesión y borrador con nombre, Cambios desde, restauración de una escena o del guion completo, más Historial de escaleta completo (En la cuadrícula, Lado a lado, Tal como estaba, insignias de cambio independientes del color y restauración total o por fila con copias «Antes de restaurar» y protección de ventana de emisión).",
      "cmp.n.030":
        "FD13: autoguardado y copia automática de archivos .fdx con marca horaria (1000 copias por defecto). Final Draft Cloud: versiones horarias automáticas con restauración e instantáneas con nombre (solo en Cloud, no en FD13 ni en FD Go).",
      "cmp.n.031":
        "Escritorio: autoguardado, copia de seguridad opcional de versiones anteriores y Documento > Comparar con versión anterior. El historial completo de versiones forma parte del servicio de pago Fade In Access.",
      "cmp.n.032":
        "Incluye copias de seguridad (añadidas a iOS en 3.3; el desarrollador menciona «nuevas funciones sólidas de respaldo»). No se encontraron instantáneas con nombre, borradores nombrados ni un visor de restauración de versiones documentado.",
      "cmp.n.033":
        "Compila capítulos de un libro. No se ha medido la escritura en libros de 2000 páginas.",
      "cmp.n.034":
        "Proveedor: «no existe un límite formal de páginas», pero FD está diseñado para extensiones de cine y TV; si un guion mucho más largo presenta inconvenientes, recomienda dividirlo en varios archivos. El almacenamiento de Cloud Vault es de 1 GB sin opción de ampliación.",
      "cmp.n.035":
        "No se hallaron límites de páginas declarados ni notas de rendimiento para documentos extensos.",
      "cmp.n.036":
        "No se hallaron topes de páginas ni notas de rendimiento para documentos extensos.",
      "cmp.n.037":
        "Índice de temporada y tabla de episodios con guionista, etapa, fecha de entrega multicalendario (gregoriano, solar persa, lunar islámico) y páginas, tablero de serie y notas por rondas.",
      "cmp.n.038":
        "No se encontró gestor de series o episodios en FD13. Los «Proyectos» de Final Draft Cloud Vault agrupan borradores y archivos en una carpeta; las plantillas de FD incluyen Biblia de serie y los encabezados admiten número de episodio.",
      "cmp.n.039":
        "No se encontró gestión de episodios, series ni agrupación multiproyecto en las funciones, base de conocimiento o notas de versión del proveedor.",
      "cmp.n.040":
        "No se encontró agrupación de varios guiones por serie o episodio. {{SERIES}} es un contador numérico autoincremental, no un gestor de series. El constructor de portada incluye un campo de Episodio.",
      "cmp.n.041":
        "Cine, multicámara, obra de teatro, manuscrito, animación, variedades, guion de videojuego e Ink, además de escritura continua RTL árabe/persa (script.direction), tipografía francesa/española (U+202F, «»), escaletas de Programa y Noticias con plantillas reutilizables (Guardar plantilla… como predeterminada o compartida, Ajustes del proyecto → Plantillas) e imágenes y rótulos en línea (Imagen, Faldón, Sobre el hombro, Pantalla completa) con altura ajustable, pies editables en página y selección directa.",
      "cmp.n.042":
        "Las plantillas incluyen guion de cine (EE. UU., BBC, otros idiomas), televisión a una cámara, comedia multicámara, comedia grabada BBC, teatro (varias, incluido musical de Broadway), novela gráfica/cómic, manuscrito de novela, pódcast e ImmersivePlay; no figuran plantillas AV a dos columnas ni de noticias (lista tomada del artículo de plantillas de FD12).",
      "cmp.n.043":
        "Plantillas integradas para cine, televisión y teatro; guiones de radio y multimedia descargables; plantillas personalizadas. No se indican multicámara, animación, videojuegos/interactivo, prosa, AV a dos columnas ni noticias.",
      "cmp.n.044":
        "14 plantillas: Guion de cine, Multicámara, Obra de teatro, Novela gráfica, Novela, Manuscrito y formatos Markdown (como MLA y Diario). No se hallaron plantillas AV a dos columnas, videojuegos/interactivo ni noticias.",
      "cmp.n.045":
        "Entrada y salida, conservando notas, diálogo dual, números de escena, marcas de revisión e imágenes/rótulos en línea. También importa Fountain (con reglas para árabe, persa, francés y español), PDF con texto, Word (.docx con bidi RTL de ida y vuelta), Markdown (.md) y texto plano, y exporta EPUB 3 (.epub con lomo RTL nativo), Word (.docx con w:bidi/w:rtl nativo) y Markdown (.md) para libros simples o por partes; los archivos .fdr antiguos se reconocen con pasos para guardarlos como .fdx.",
      "cmp.n.046":
        "Formato nativo: abre y guarda .fdx (ambos). Cloud Writer abre archivos .fdx guardados en FD13 solo si no contienen funciones avanzadas (revisiones, páginas bloqueadas, control de cambios, alternativas, etiquetas o imágenes). FD Go edita archivos .fdx de FD13.",
      "cmp.n.047":
        "Ambos: abre, edita y guarda .fdx (y abre archivos .fdr antiguos); la fidelidad de ida y vuelta con FDX mejoró en las versiones 5.0.12 a 5.0.14.",
      "cmp.n.048":
        "Importa y exporta Final Draft .fdx. También importa archivos de Movie Magic Screenwriter (3.4.0) y convierte PDFs de guion («PDF Melting»).",
      "cmp.n.049":
        "Entrada y salida (incluidas proyecciones de gráficos y rótulos en línea); el texto Fountain pegado se convierte en elementos de guion.",
      "cmp.n.050":
        "Proveedor: «Final Draft no puede abrir ni importar archivos .fountain ni .spmd»; el texto Fountain solo entra guardándolo como .txt plano e importándolo. No se encontró exportación a Fountain.",
      "cmp.n.051":
        "Fountain figura entre los formatos admitidos en la página de funciones y las notas de versión mencionan un editor Fountain integrado; la lista de apps del proyecto Fountain indica que Fade In «importa y exporta documentos Fountain».",
      "cmp.n.052":
        "Importa y exporta; Fountain es el formato nativo dentro de los archivos .highland, y los archivos .fountain planos pueden editarse directamente.",
      "cmp.n.053":
        "Los guiones de izquierda a derecha comparten el diseño en pantalla y PDF. Para libros en árabe y persa usa Word o EPUB 3. El PDF paginado y la impresión RTL quedan pendientes del motor v4.",
      "cmp.n.054":
        "Guardar como PDF en FD13 (PDF con colores personalizados y páginas de revisión en color), Cloud (Guardar PDF en Vault) y FD Go. FD13/12 también puede importar PDF.",
      "cmp.n.055":
        "«Salida directa a PDF», incluidos colores de revisión y copias por lotes con marca de agua; la versión demo añade su propia marca de agua.",
      "cmp.n.056":
        "Exportación a PDF desde la vista previa, más impresión, .docx (3.3.6) y exportación de escenas individuales (3.4.0).",
      "cmp.n.057":
        "Comentarios compartidos con @menciones y rondas estructuradas, notas privadas aparte [[ Solo guionistas, sugerencias, líneas alternativas y enlaces de lectura con marca de agua.",
      "cmp.n.058":
        "ScriptNotes en FD13, FD Go y Cloud Writer; en Cloud las notas llevan autoría y admiten respuestas; usuarios sin suscripción pueden recibir acceso de Revisor para leer y añadir ScriptNotes.",
      "cmp.n.059":
        "Notas adhesivas, notas y marcadores en el Navegador, además de etiquetas de producción personalizables.",
      "cmp.n.060":
        "Notas y sinopsis en línea, más tarjetas de comentarios en el panel Shelf.",
      "cmp.n.061":
        "Sin funciones que escriban por ti; tus palabras nunca se usan para entrenar IA.",
      "cmp.n.062":
        "No se hallaron funciones de escritura con IA en las páginas de producto ni en el centro de ayuda. Política de entrenamiento (actualizada el 18-11-2026): «Como no tenemos acceso a los datos de tu guion, no los utilizamos para ninguna actividad relacionada con Inteligencia Artificial (IA), como el entrenamiento de sistemas de IA en ninguna capacidad». La página Cloud indica almacenamiento «protegido frente al raspado de IA».",
      "cmp.n.063":
        "No se encontraron funciones de IA; la integración con Grammarly se retiró en 5.0.11 (27-03-2026). No se halló política de entrenamiento. Términos de Fade In Access (31-03-2025): «No reclamamos derechos de propiedad intelectual sobre el material que usas o creas… Tus Materiales siguen siendo tuyos» y solo el usuario (y a quienes dé credenciales) tiene acceso.",
      "cmp.n.064":
        "Ninguna función se describe como IA. /Lookup ofrece «definiciones, rimas y datos del mundo»; según la página de privacidad sus consultas «pueden ir a un servicio externo», y el proveedor señala «No conservamos el texto de las consultas ni las respuestas». No indica su motor interno ni se encontró política de entrenamiento; la página de privacidad afirma «Tu obra nunca toca nuestros servidores».",
      "cmp.n.065":
        "Los guiones se guardan en local. En la versión preliminar desde el código fuente, cada perfil tiene su propia copia. Se exportan los guiones de este perfil guardados aquí, con los borradores con nombre y las imágenes disponibles. Se excluyen los esquemas, el historial completo y los proyectos con escaletas. Exporta cada escaleta por separado.",
      "cmp.n.066":
        "Los archivos de escritorio son .fdx locales; los archivos Cloud residen en el Vault del proveedor (descargables por archivo o proyecto; se borran 30 días después de vencer la suscripción). Términos (23-02-2026): «Conservas la propiedad de cualquier contenido que envíes». Las sesiones de colaboración pasan por AWS sin almacenarse en servidores, según el proveedor.",
      "cmp.n.067":
        "Escritorio guarda archivos locales en un formato XML abierto (OSF) y exporta FDX, Fountain, DOCX, RTF, PDF y más. Access almacena el material cifrado en Canadá o EE. UU.; eliminar la cuenta borra los materiales. Términos: «Tus Materiales siguen siendo tuyos».",
      "cmp.n.068":
        "Archivos locales .highland (paquete TextBundle comprimido con texto plano) en tu equipo o iCloud. Exporta a Fountain, FDX, PDF y docx, incluso tras vencer la suscripción. Privacidad: «Tu obra es tuya» y «No guardamos copias».",
      "cmp.n.069":
        "Interfaz en cinco idiomas (inglés, árabe del Golfo RTL, persa RTL, francés y español) con calendarios gregoriano, solar persa y lunar islámico, enlace WCAG 2.4.1 Ir al contenido, navegación centrada en el teclado con paleta inteligente bilingüe ⌘K (ajustes en el sitio, saltos directos a paneles y Preferencias, filtros de ámbito), atajos seguros en AZERTY/árabe y soporte para lector de pantalla auditado con axe en los cinco idiomas y al 200 % de zoom (aún sin pruebas con personas usuarias de lector de pantalla).",
      "cmp.n.070":
        "Informe de conformidad de accesibilidad publicado (VPAT 2.4) para Final Draft 12, fechado el 29-09-2022, probado con NVDA, JAWS y VoiceOver: «soporte parcial en conjunto». Las notas de FD 13.5.0 mencionan mejoras con JAWS en Windows. No se halló informe para FD13.",
      "cmp.n.071":
        "No se halló declaración de accesibilidad ni VPAT en fadeinpro.com; la ficha de la Mac App Store indica que el desarrollador aún no ha señalado qué funciones de accesibilidad admite la app. Incluye lectura en voz alta Table Read.",
      "cmp.n.072":
        "Sin declaración de accesibilidad ni VPAT, y la App Store indica que «El desarrollador aún no ha señalado qué funciones de accesibilidad admite esta app». Las notas de versión citan mejoras de VoiceOver (3.3.4, 3.4.0).",
      "cmp.n.073":
        "Un solo programa servidor ejecutado en una máquina accesible para tu sala, con roles para editar, comentar o leer (incluidas escaletas en vivo de solo lectura Puede ver) y puente opcional de emisión MOS 2.8.5 / Autoscript WinPlus-IP.",
      "cmp.n.074":
        "App de escritorio sin servidor propio; Final Draft Cloud solo lo aloja el proveedor.",
      "cmp.n.075":
        "App de escritorio sin servidor propio; Fade In Access y el antiguo servidor de colaboración los gestiona el proveedor.",
      "cmp.n.076": "app de escritorio, sin servidor",
      "cmp.n.077":
        "Rutas de solo lectura /api/v1/{folder,lines,fdx,ink} con claves mk_ revocables por espacio (sin exponer nunca Privado ni Papelera), más avisos fiables de comentarios hacia Webhook, Slack y correo por Resend.",
      "cmp.n.078":
        "App de escritorio sin API REST de espacio ni avisos salientes por webhook o Slack documentados.",
      "cmp.n.079":
        "App local de escritorio; no se documenta API REST de espacio ni avisos salientes por webhook o Slack.",
      "cmp.n.080":
        "Búsqueda de texto completo en todo el espacio (type:, folder:, after:, before:, frases) con normalización ortográfica árabe y persa, paleta inteligente bilingüe ⌘K (acciones contextuales, saltos rápidos, filtros de ámbito y búsqueda en texto), búsqueda local sin conexión en escritorio, carpetas anidadas, Favoritos personales, carpeta Privado y Papelera recuperable de 30 días.",
      "cmp.n.081":
        "Depende de las carpetas, el buscador y la Papelera del sistema operativo para archivos locales, en lugar de una biblioteca compartida con Papelera de 30 días.",
      "cmp.n.082":
        "Depende de las carpetas, el buscador y la Papelera del sistema operativo para archivos locales.",
      "cmp.n.083":
        "Depende de carpetas del Finder en macOS, búsqueda de Spotlight y Papelera para archivos locales.",
      "cmp.n.084":
        "Renombrar personaje en un solo deshacer, modo Enfoque, Leer en voz alta, metas diarias y sesiones cronometradas, Detalles → Cifras, informes CSV y PDF de personajes, escenas y localizaciones, y CSV de líneas de retoma para animación.",
      "cmp.n.085":
        "Informes integrados de escenas, personajes, reparto, localizaciones y estadísticas, renombrado de personajes y dictado / lectura en voz alta en escritorio.",
      "cmp.n.086":
        "Informes integrados de escenas, reparto, localizaciones, diálogo y estadísticas, además de herramientas de renombrado de personajes.",
      "cmp.n.087":
        "Incluye análisis de género, metas/sesiones y herramientas de enfoque; no se indican informes CSV/PDF de producción de escenas, localizaciones ni retomas de animación.",
      "cmp.n.088":
        "Compilador Ink integrado en Web Worker con avisos en línea, Probar al lado interactivo para Guion de videojuego e Ink (repetición, marcas visitadas en el margen, edición viva de Variables), exportación a .ink y JSON compilado de Ink, más exportaciones JSON y XML de diálogos de juego con IDs estables.",
      "cmp.n.089":
        "No se documenta compilador/reproductor Ink integrado ni exportación JSON/XML de líneas de videojuego con IDs estables.",
      "cmp.n.090":
        "Navegador web; app de escritorio para Mac (Universal), Windows y Linux de 32/64 bits (planes de pago); app iOS/iPadOS (App Store, requiere iOS 13+); app Android (existe ficha en Google Play; versión y fecha no legibles).",
      "cmp.n.091":
        "Navegador web (Online Studio en navegadores de escritorio y móvil). App web Celtx Screenplay para Windows y Android, instalable en iPhone mediante Safari. Sin app nativa para Mac, iOS ni Linux; la app de Mac se retiró en 2023.",
      "cmp.n.092":
        "Gratis (3 proyectos); Plus 9,99 USD/mes o 89,88 USD/año; Pro 11,99 USD/mes o 107,88 USD/año; Premium 13,99 USD/mes o 125,88 USD/año (en pago anual mostrado como 7,49 / 8,99 / 10,49 USD al mes). La corrección con IA vía ScreenplayProof se paga por guion (20 USD, o 30 USD con reformateo).",
      "cmp.n.093":
        "Gratis 0 USD (2 guiones, marca de agua en PDF, solo navegador); Essentials 69 USD/año (apps de escritorio e iOS, guiones ilimitados); Pro 99 USD/año (invitar colaboradores, historial, revisiones, escaletas, formatos propios); prueba Pro de 7 días; complementos de IA comprados con créditos. La App Store lista una compra Pro de 99,99 USD e indica que iOS exige suscripción Pro anual, mientras que la web incluye iPhone e iPad en Essentials.",
      "cmp.n.094":
        "Gratis (1 proyecto). Por mes con facturación anual: Writer 11,24 USD, Writer Pro 18,74 USD, Team desde 44,99 USD (3-15 miembros). Planes educativos y estudiantiles: consultar con ventas. Los precios mensuales se cargan dinámicamente y no se capturaron.",
      "cmp.n.095":
        "Software privativo; no se halló código fuente publicado ni licencia de código abierto.",
      "cmp.n.096":
        "Privativo; los Términos establecen que el servicio y sus funciones «son y seguirán siendo propiedad exclusiva de Arc Studio».",
      "cmp.n.097":
        "El producto actual es SaaS privativo. El software clásico de escritorio (2.9.7 y anteriores) se discontinuó en 2013 y ya no se ofrece.",
      "cmp.n.098":
        "Las ediciones sin conexión se sincronizan después: la app de escritorio guarda los cambios en memoria local y el navegador en caché hasta reconectar; cerrar sesión borra los datos locales no sincronizados. Los precios listan «Escritura sin conexión con sincronización automática» desde Plus. El proveedor describe WriterSolo como «totalmente sin conexión, basado en archivos» (FAQ 2018) y «solo sin conexión» (política de privacidad actual).",
      "cmp.n.099":
        "Las ediciones sin conexión se sincronizan después: la edición sin conexión «solo está pensada para la app, no para la versión de navegador» (en navegador solo para cortes intermitentes); los cambios se guardan localmente y se sincronizan al volver; «las funciones avanzadas no estarán disponibles». La app de escritorio exige Essentials o Pro.",
      "cmp.n.100":
        "El modo sin conexión de Online Studio se retiró el 19 de septiembre de 2023. La app Celtx Screenplay (solo guiones de Cine y TV) indica «trabaja sin conexión y sincroniza después». Studio conserva una caché local en el navegador cuando se interrumpe un guardado en la nube.",
      "cmp.n.101":
        "Coescritura en tiempo real con colaboradores ilimitados; presencia mediante avatares por documento y resaltado de color en la línea del cursor de cada participante, más ir al usuario y desplazamiento espejo; chat de texto y vídeo. Invitar editores requiere Plus o superior; el plan Gratis permite invitar solo lectura y unirse a proyectos.",
      "cmp.n.102":
        "Coescritura en tiempo real con texto codificado por color según el guionista y avatares en la barra superior; chat de guion, llamadas Zoom y ramas privadas con fusión. Invitar colaboradores requiere Pro; colaborar funciona en Gratis y los invitados pueden unirse a guiones sueltos sin cuenta.",
      "cmp.n.103":
        "«Escritura simultánea en tiempo real y con presencia» con cursores y avatares de colaboradores en Online Studio desde navegador de escritorio. El plan gratuito lista «Colaboración en tiempo real con indicador de presencia».",
      "cmp.n.104":
        "El proveedor afirma que WriterDuet «ofrece recuentos de páginas idénticos en todos los dispositivos y en PDF» (artículo de blog de 2018, actualizado en 2019); no comprobado de forma independiente.",
      "cmp.n.105":
        "El proveedor indica que los guiones siguen estándares de la industria; no se halló ninguna afirmación de que los saltos y el recuento de páginas coincidan entre dispositivos y PDF.",
      "cmp.n.106":
        "El proveedor señala que los guiones siguen las normas Academy Nicholl, pero no garantiza identidad de páginas entre dispositivos. Los guiones enviados mediante el «Diálogo de impresión simplificado» (p. ej. texto no latino) usan la impresión del navegador y pueden requerir ajustes de paginación.",
      "cmp.n.107":
        "Plan Pro: bloquear páginas con páginas A (el desborde pasa a 2A; volver a bloquear crea 1AA, 2AA), números de línea bloqueables, Omitir escena, colores de texto y papel con colores de producción predefinidos (Azul, Rosa, Dorado), asteriscos en el margen derecho y exportación PDF solo de páginas revisadas.",
      "cmp.n.108":
        "Bloqueo de páginas (Ajustes > Producción > Bloquear páginas), revisiones en color sobre instantáneas, marcas de cambio («estrellas») en el margen derecho y seguimiento retroactivo frente a cualquier borrador; la numeración de páginas A no se describe en la web. La gestión de revisiones es función Pro.",
      "cmp.n.109":
        "El modo Revisión (solo Cine y TV, planes de pago seleccionados) incluye colores estándar de revisión, asteriscos al imprimir en líneas modificadas, múltiples juegos de revisión y números de escena bloqueados con escenas A (1A, 1B). No se documentan páginas bloqueadas ni páginas A.",
      "cmp.n.110":
        "Plan Premium: Time Machine con instantáneas automáticas y manuales de solo lectura, vista en panel dividido y copia a documento editable; el historial por línea y el «Historial infinito de líneas y documentos» figuran solo en Premium.",
      "cmp.n.111":
        "Plan Pro: instantáneas automáticas tras diez minutos sin actividad, instantáneas con nombre y revisiones en color, historial completo, comparación de cualquier borrador con restauración de texto cortado y borradores alternativos/ramas con fusión.",
      "cmp.n.112":
        "Historial automático con versiones con nombre y favoritas; Restaurar está reservado a suscriptores (solo lectura en Gratis). Los borradores de guion con nombre corresponden a planes de pago.",
      "cmp.n.113":
        "El proveedor afirma que el plan gratuito no tiene «marcas de agua ni límites de páginas»; no se encontró límite de extensión ni notas de rendimiento para guiones muy largos.",
      "cmp.n.114":
        "El plan gratuito está limitado a 2 guiones; no se encontró límite de extensión ni notas de rendimiento para guiones muy largos.",
      "cmp.n.115":
        "El plan gratuito indica «Páginas ilimitadas (Cine y TV y Teatro)». No se encontraron notas de rendimiento para guiones muy largos.",
      "cmp.n.116":
        "Flujo episódico: un proyecto agrupa un documento por episodio en carpetas con portadas y recursos; exportación multidocumento a un solo PDF. Tener varios documentos por proyecto exige un plan de pago.",
      "cmp.n.117":
        "Proyectos y carpetas; proyectos «Serie de TV con esquema» con escaleta de temporada y biblia vinculadas a guiones y esquemas por episodio. La página de precios lista esquemas de temporada en Pro «con 2 colaboradores»; Showrunner Edition añade gestión de sala (bajo demostración).",
      "cmp.n.118":
        "Proyectos episódicos para Cine y TV, Teatro y AV multicolumna, con catálogo maestro, reparto y equipo, presupuesto y plan de rodaje entre episodios (Writer Pro y superiores).",
      "cmp.n.119":
        "Plantillas: cine, teatro (EE. UU., Reino Unido, compacto), comedia multicámara y una cámara, audiovisual a dos columnas (e invertido), realidad virtual, libro, novela gráfica, radio/pódcast, guion RTL y árabe, notas; plantillas propias en Pro. No figuran plantillas específicas de videojuegos ramificados ni noticias.",
      "cmp.n.120":
        "Plantillas de elementos para cine y televisión (con cortes de acto); elementos y plantillas personalizadas en Pro. No se hallaron plantillas oficiales de teatro, multicámara, AV, prosa, interactivo ni noticias en la web.",
      "cmp.n.121":
        "Editores actuales: guion de Cine y TV, Teatro (americano/internacional) y AV multicolumna. Videojuegos va aparte en el producto Gem. Cómic, radioteatro, sketch, novela y AV dos columnas clásicos pasaron a solo descarga en mayo de 2022. No se hallaron plantillas de multicámara, animación ni noticias.",
      "cmp.n.122":
        "Importa y exporta Final Draft .fdx (exportación con o sin notas); disponible en el plan gratuito.",
      "cmp.n.123":
        "Importa y exporta Final Draft .fdx (no importa imágenes incluidas en FDX); la exportación viene en el plan gratuito.",
      "cmp.n.124":
        "Solo importación (.fdx). Las exportaciones de guion documentadas son PDF, .txt y .fountain.",
      "cmp.n.125":
        "Importa y exporta .fountain; al pegar texto Fountain también lo convierte.",
      "cmp.n.126":
        "Importa archivos de texto/Fountain y exporta como Fountain/Texto; exportación incluida en Gratis.",
      "cmp.n.127":
        "Importa .fountain; «Exportar guion» escribe archivos .txt o .fountain.",
      "cmp.n.128":
        "Exportación PDF con opciones de notas y comentarios, solo páginas revisadas o páginas/escenas concretas; también importa PDF; seguridad y marcas de agua PDF en Pro.",
      "cmp.n.129":
        "Exportación PDF en todos los planes, con marca de agua en Gratis; también admite importación PDF; las entradas de historial y comparaciones pueden exportarse como PDF.",
      "cmp.n.130":
        "Imprimir/Descargar PDF en todos los planes; marcas de agua, revisiones en color y listados de escenas o personajes en planes de pago.",
      "cmp.n.131":
        "Comentarios en línea con respuestas, @menciones, adjuntos, colores, resolución, filtros y exportación en PDF; disponible en todos los planes.",
      "cmp.n.132":
        "Comentarios con respuestas, @menciones, etiquetas propias, resolución y ordenación; incluido en Gratis; enlaces de revisión en Pro.",
      "cmp.n.133":
        "Comentarios anclados al texto con respuestas, colores, @menciones, resolver/reabrir y resúmenes diarios por correo. El plan gratuito está limitado a 5 comentarios y no permite imprimirlos.",
      "cmp.n.134":
        "Servicios de pago con LLM: ScreenplayProof (corrección con IA, 20/30 USD por guion), ScreenplayIQ, ScreenplayChat y PitchTrailer. Política de privacidad: «Nosotros no entrenamos IA, y … las políticas de nuestros proveedores de modelos restringen el uso de los datos enviados para entrenar sus modelos. Solo enviamos tus datos a recursos LLM si utilizas nuestros servicios con LLM».",
      "cmp.n.135":
        "IA opcional pagada con créditos en Essentials y Pro: Lectura de mesa, imágenes de personajes e historia, asistente de investigación, asignación automática de voces, desgloses y sinopsis de escenas. Privacidad: «No permitimos que nuestros proveedores de IA usen el Contenido del Cliente para entrenar sus modelos fundacionales o de propósito general». Sus preguntas de IA añaden que las instrucciones de imagen pueden usarse para entrenar modelos.",
      "cmp.n.136":
        "Nube del proveedor (Firebase, AWS) por defecto, con respaldos automáticos externos en disco duro, Dropbox, Google Drive o correo en hasta 12 formatos; exportación completa de proyecto .wdz en todos los planes. Términos: «Conservas todos tus derechos de propiedad previos sobre tus guiones», concediendo a WriterDuet licencia no exclusiva para prestar el servicio.",
      "cmp.n.137":
        "Nube del proveedor primero, con copias locales (solo app de escritorio) y respaldos opcionales en Google Drive; Términos: «Puedes exportar tus datos en cualquier momento» y «Conservas todos tus derechos sobre cualquier contenido que envíes», otorgando a Arc Studio «el derecho a mostrar dicho contenido».",
      "cmp.n.138":
        "Nube del proveedor (infraestructura Amazon). La exportación es guion por guion (PDF, .txt/.fountain); no se halló herramienta para exportar toda la cuenta de una vez. Términos: «No adquirimos derecho, título ni interés … sobre Tus Datos»; los datos permanecen exportables 30 días tras cancelar.",
      "cmp.n.139":
        "No se encontró declaración de accesibilidad, VPAT ni documentación de lector de pantalla; la ficha en App Store indica que el desarrollador «aún no ha señalado qué funciones de accesibilidad admite esta app».",
      "cmp.n.140":
        "VPAT 2.4 publicado (WCAG 2.0/2.1 A y AA) para Celtx Studio, fechado en septiembre de 2026 mediante evaluación interna. Señala soporte parcial en varios criterios, por ejemplo 2.1.1 Teclado: «los editores de guion no admiten por completo el control por teclado».",
      "cmp.n.141":
        "Servicio alojado en la nube; no ofrece servidor autoalojado en precios ni ayuda. WriterSolo es una app local basada en archivos sin servidor.",
      "cmp.n.142":
        "La página Showrunner Edition afirma «Listo para empresas: ejecuta Arc Studio en tu propia infraestructura con pleno control de tu propiedad intelectual» (solo mediante ventas/demo; sin documentación pública de autoalojamiento).",
      "cmp.n.143":
        "Solo SaaS; no se halló opción autoalojada en las páginas de precios ni legales.",
      "cmp.n.144":
        "No se halló guía pública de API REST de espacio ni de avisos de comentarios por webhook o Slack en las páginas vigentes.",
      "cmp.n.145":
        "No se halló guía pública de API REST de espacio ni de avisos de comentarios por webhook o Slack en las páginas vigentes de precios o producto.",
      "cmp.n.146":
        "Ofrece carpetas de portafolio y Papelera en línea; no se indica búsqueda local sin conexión de texto completo en todo un espacio.",
      "cmp.n.147":
        "Espacios y carpetas de proyecto en la nube; no se indica búsqueda de texto completo sin conexión en todo el espacio.",
      "cmp.n.148":
        "Carpetas de estudio y proyectos archivados en la nube; no ofrece búsqueda sin conexión de texto completo en el espacio.",
      "cmp.n.149":
        "Incluye informes de guion, metas/estadísticas y lectura en voz alta en planes de pago.",
      "cmp.n.150":
        "Modo enfoque e informes de guion en planes de pago; no se indica exportación CSV de líneas de retoma para animación.",
      "cmp.n.151":
        "Desglose de guion e informes de producción en planes de pago; no se indican herramientas de escritura sin conexión ni CSV de retomas para animación.",
      "cmp.n.152":
        "Ofrece aparte una herramienta de guion interactivo para Videojuegos y RV en planes de pago; no se documenta compilador ni reproductor Ink integrado.",
      "cmp.n.153":
        "Windows, Linux (Fedora, Debian/Ubuntu, Flatpak, tar.gz) y macOS mediante el paquete PyPI de v2.4; sin web, iOS ni Android.",
      "cmp.n.154":
        "Escritorio Windows, macOS y Linux; móvil iOS/iPadOS y Android (v0.2.0); sin app web.",
      "cmp.n.155": "Gratuita («¡Es gratis!»); sin planes de pago.",
      "cmp.n.156":
        "Gratis 0 USD; Pro 4,17 USD/mes facturado anualmente o 150 USD de por vida; Creator 8,34 USD/mes facturado anualmente; 50 % de descuento educativo; paquetes de créditos IA de 10 a 100 USD.",
      "cmp.n.157":
        "GPL-2.0 (metadatos de licencia en GitHub); código en GitHub.",
      "cmp.n.158":
        "El repositorio público es GPL-3.0, pero su README advierte que enlaza submódulos privados para la nube y funciones comerciales; las prestaciones Pro/Creator son de pago.",
      "cmp.n.159":
        "App de escritorio sobre archivos locales; aplicación completa sin conexión (sin funciones en línea documentadas).",
      "cmp.n.160":
        "App de escritorio con archivos locales de proyecto («Guardar en archivo local»); el comportamiento sin conexión de proyectos en la nube no está documentado.",
      "cmp.n.161":
        "No lista funciones de colaboración; aplicación de escritorio monousuario.",
      "cmp.n.162":
        "El plan Creator lista «Colaboración en tiempo real» y almacenamiento en la nube; roles de coautoría Editor, Comentarista y Lector; no se documentan cursores ni presencia.",
      "cmp.n.163":
        "El proveedor afirma que «garantiza formato y paginación correctos» y «se comporta de forma idéntica en todas las plataformas produciendo exactamente el mismo resultado»; motor de PDF integrado.",
      "cmp.n.164":
        "No se encontró ninguna afirmación del proveedor de que la paginación coincida entre dispositivos y PDF.",
      "cmp.n.165":
        "No se documentan marcas de revisión, colores, páginas bloqueadas ni páginas A; el manual ofrece Herramientas/Comparar guiones (PDF de partes cambiadas) y números de escena opcionales en PDF.",
      "cmp.n.166":
        "El código fuente muestra un «Modo revisión» con niveles de color y marcas de asterisco en PDF, además de números de escena bloqueables; no se hallaron páginas bloqueadas ni páginas A, ni aparece descrito en la ayuda.",
      "cmp.n.167":
        "Sin borradores ni instantáneas; Comparar guiones permite contrastar dos archivos.",
      "cmp.n.168":
        "Múltiples borradores dentro de un proyecto (README); un «Modo historial de cambios del documento» figura previsto para 0.9.X.",
      "cmp.n.169":
        "Sin límites declarados; el manual sugiere ampliar el intervalo de autopaginación en equipos lentos.",
      "cmp.n.170": "No se encontraron límites declarados.",
      "cmp.n.171":
        "Permite abrir varios guiones en pestañas; no se documenta agrupación por serie ni episodios.",
      "cmp.n.172":
        "Proyectos de serie de TV con «Todos los episodios dentro de un mismo proyecto»; artículo de ayuda sobre proyectos multiepisodio.",
      "cmp.n.173": "Solo guion cinematográfico.",
      "cmp.n.174":
        "Cine, serie de TV, teatro, novela, además de cómic, audioficción, presentación y texto libre; no se encontraron multicámara, videojuegos/interactivo, AV a dos columnas ni noticias.",
      "cmp.n.175": "Importa y exporta Final Draft XML.",
      "cmp.n.176": "Importa desde Final Draft y exporta FDX.",
      "cmp.n.177": "Importa y exporta Fountain.",
      "cmp.n.178": "Importa .fountain y exporta Fountain.",
      "cmp.n.179":
        "Motor de PDF integrado y configurable con incrustación de fuentes y PDFs con marca de agua.",
      "cmp.n.180":
        "Exportación a PDF con marca de agua opcional, marcas de revisión y números de escena; también DOCX.",
      "cmp.n.181":
        "Elemento en línea «Nota» dentro del guion, que puede omitirse o recuadrarse en PDF; sin comentarios en hilos.",
      "cmp.n.182":
        "Modo revisión: comentarios con respuesta y resolución, resaltados de texto y fondo; comentar entre coautores exige suscripción Creator.",
      "cmp.n.183":
        "No se hallaron funciones de IA ni política de entrenamiento (no aplica).",
      "cmp.n.184":
        "Asistente de IA (parafrasear, ampliar, acortar, resumir, traducir, redactar sinopsis o novela) mediante créditos de pago; la portada cita «tecnología ChatGPT». Política de entrenamiento no encontrada: ni el acuerdo de usuario ni la política de privacidad mencionan la IA.",
      "cmp.n.185":
        "Archivos locales .trelby en el equipo del usuario; sin nube del proveedor; exporta a PDF, FDX, Fountain, RTF, HTML y texto.",
      "cmp.n.186":
        "Archivos locales .starc o nube del proveedor (Creator); exporta DOCX/PDF/FDX/Fountain; términos: «Eres dueño de todo lo que creas con STARC».",
      "cmp.n.187":
        "No se halló declaración de accesibilidad ni documentación de lector de pantalla.",
      "cmp.n.188":
        "No se halló declaración de accesibilidad ni documentación de lector de pantalla; la ayuda incluye un artículo sobre escalado de interfaz.",
      "cmp.n.189":
        "La nube es un servicio del proveedor; el README indica que los submódulos de nube son privados.",
      "cmp.n.190":
        "App de escritorio local independiente sin API REST de espacio ni avisos salientes.",
      "cmp.n.191":
        "No se documenta API REST pública de espacio ni avisos salientes por webhook o Slack en el repositorio.",
      "cmp.n.192":
        "Depende de las carpetas, el buscador y la Papelera del sistema operativo para archivos locales.",
      "cmp.n.193":
        "Árbol local de proyecto con navegación interna; no se indican filtros compartidos de búsqueda de texto completo ni retención de Papelera de 30 días.",
      "cmp.n.194":
        "Incluye informes PDF de escenas, localizaciones, personajes y diálogos; no incluye lectura en voz alta, sesiones cronometradas ni CSV de retomas para animación.",
      "cmp.n.195":
        "Incluye estadísticas de guion y sesiones de escritura; no se indica CSV de líneas de retoma para animación.",
      "cmp.n.196":
        "App de escritorio solo para guion de cine; sin compilador/reproductor Ink ni exportación de líneas de videojuego.",
      "cmp.n.197":
        "Web (cualquier escritorio mediante navegador) más apps Android e iOS/iPadOS; sin app nativa para Mac, Windows ni Linux.",
      "cmp.n.198":
        "Gratis con cuenta de Google; Workspace Starter 5,90 £, Standard 11,80 £ y Plus 18,40 £ por usuario/mes con cobro mensual (mostrado en libras según la región consultada); Enterprise bajo presupuesto.",
      "cmp.n.199": "Servicio alojado privativo.",
      "cmp.n.200":
        "Las ediciones sin conexión se sincronizan después: permite crear, ver y editar sin conexión en Chrome o Edge con la extensión Docs Offline, o en apps móviles en archivos marcados «Disponible sin conexión».",
      "cmp.n.201":
        "«Varias personas pueden trabajar en el mismo documento al mismo tiempo»; guías de terceros describen cursores nombrados por color, aunque no figuran en las páginas consultadas de Google.",
      "cmp.n.202":
        "No se halló ninguna afirmación del proveedor sobre paginación idéntica entre dispositivos y PDF.",
      "cmp.n.203":
        "Sin páginas bloqueadas, páginas A, colores de revisión ni marcas de revisión.",
      "cmp.n.204":
        "Historial de versiones con restauración; hasta 40 versiones con nombre por documento.",
      "cmp.n.205":
        "Límite declarado: «Hasta 1,02 millones de caracteres»; archivos de texto convertidos hasta 50 MB.",
      "cmp.n.206":
        "Sin función de series ni episodios; solo almacenamiento general en Drive.",
      "cmp.n.207":
        "Procesador de texto general; sin formatos nativos de guion (existen complementos de terceros en Marketplace, no contabilizados aquí).",
      "cmp.n.208":
        "Sin importación ni exportación nativa de FDX (solo mediante complementos de terceros, no contabilizados).",
      "cmp.n.209":
        "Sin soporte nativo de Fountain; exporta Markdown pero no Fountain (existen complementos de terceros, no contabilizados).",
      "cmp.n.210": "Exporta PDF, DOCX, ODT, RTF, TXT, HTML, EPUB y Markdown.",
      "cmp.n.211":
        "Comentarios con emojis y asignación de tareas; modo Sugerencias para aceptar o rechazar cambios.",
      "cmp.n.212":
        "Gemini en Docs (escribir, editar y crear documentos, imágenes o audio) en planes Workspace y Google AI; Google señala que «Workspace no usa datos de clientes para entrenar modelos sin permiso o instrucción previa»; en planes Google AI afirma que Gemini «no usa tu contenido para entrenar ni mejorar Gemini ni otros modelos de IA generativa».",
      "cmp.n.213":
        "Almacenado en la nube de Google; descarga en múltiples formatos y exportación mediante Google Takeout; términos: «Tu contenido sigue siendo tuyo».",
      "cmp.n.214":
        "Soporte documentado para lectores de pantalla (ChromeVox, NVDA, JAWS, VoiceOver con Chrome) y modo braille.",
      "cmp.n.215":
        "Alojado únicamente por Google; no existe edición autoalojada.",
      "cmp.n.216":
        "API REST de Google Docs y avisos push de Drive, además de notificaciones de comentarios por correo.",
      "cmp.n.217":
        "Google Drive ofrece búsqueda de texto completo, carpetas anidadas, destacados y Papelera de 30 días en línea.",
      "cmp.n.218":
        "Solo recuento general de palabras; sin informes de personajes, escenas, localizaciones ni retomas de animación.",
      "cmp.n.219":
        "Editor general de documentos; sin compilador/reproductor Ink ni exportación JSON/XML de diálogos de videojuego con IDs estables.",
      "cmp.n.220":
        "Cronometraje por velocidad de lectura, tiempos de entrada y regreso, y margen de exceso o defecto al segundo; plantillas reutilizables de Programa y Noticias (Guardar plantilla… como predeterminada o compartida, limpieza pura de fechas, tiempos, valores previos, comentarios y marcas de revisión, IDs nuevos en Nueva escaleta / Nuevo guion, Ajustes del proyecto → Plantillas), cuadrículas en vivo de solo lectura Puede ver y Puede comentar, e Historial de escaleta completo (En la cuadrícula, Lado a lado, Tal como estaba, insignias independientes del color y restauración total o por fila con copias «Antes de restaurar» y protección de ventana de emisión).",
      "cmp.n.221":
        "Proveedor: «Construye escaletas, ajusta tiempos, sal al aire y aplica cambios en tiempo real». La guía MediaCentral UX describe un reloj de exceso/margen en iNEWS (extracto de búsqueda); un manual de iNEWS muestra campos de tiempo de regreso y acumulado. El cálculo por velocidad de lectura no se verificó en páginas vigentes.",
      "cmp.n.222":
        "Las páginas oficiales prometen «Gestión potente de escaletas» sincronizadas «desde la planificación hasta la emisión», pero no se encontró descripción de duraciones, regreso, exceso/margen ni velocidad de lectura.",
      "cmp.n.223":
        "Puente directo MOS 2.8.5 y Autoscript WinPlus-IP (Ajustes del espacio → Emisión y puente LAN MOS de escritorio; verificado contra un simulador MOS determinista, aún sin probar en hardware físico de estudio), además de una ventana de Teleprónter con desplazamiento remoto, tipografía cursiva árabe/RTL, guía espejo RTL, turnos arbitrados por servidor (Tomar el control, Asumir el control, Dejar de controlar), barra de transporte de escaleta acoplada, Seguir / Desplazamiento libre, pausa ante corte de señal, Tamaño de texto, Oscuro, Espejo, latido de 1 s, aviso Señal perdida a los 3 s, envío manual en ventana de emisión, Enviar anterior y carpeta local de archivos de teleprónter (run-order.txt y NN-<slug>.txt en UTF-8, UTF-8 con BOM, Windows-1252 o Windows-1256).",
      "cmp.n.224":
        "Proveedor: integra la escaleta «con automatización de estudio, teleprónters, gráficos y servidores de emisión»; las especificaciones listan un MOS Gateway (máximo dos dispositivos por pasarela). Teleprónters de terceros anuncian integración con iNEWS. No se halló teleprónter propio de Avid.",
      "cmp.n.225":
        "Funciona con sistemas de teleprónter de cinco fabricantes nombrados; los cambios de guion llegan al prónter sin resincronización manual. Declara conectividad MOS y API. No se halló teleprónter propio de Octopus.",
      "cmp.n.226":
        "Bloqueo a nivel de noticia: un bloqueo de edición en el cuerpo y otro segmentado en los campos del Story Form, de modo que dos personas pueden editar ficha y texto de una misma noticia mientras otros la consultan. Existen también bloqueos simples y de clave. No se describe coedición simultánea del mismo cuerpo ni indicadores de presencia.",
      "cmp.n.227":
        "Afirmación del proveedor: el cliente web ofrece «edición de guiones multiusuario en tiempo real» y se enlaza con el cliente de escritorio «para una colaboración total»; «sincronización instantánea en todos los dispositivos y equipos». No describe indicadores de presencia ni bloqueos.",
      "cmp.n.228":
        "Cliente de escritorio en Windows 11 (64 bits); web mediante MediaCentral | Cloud UX (Chrome en Windows y macOS, licencia aparte); apps iOS/iPadOS de Cloud UX; la app móvil Wolftech Go figura en la página del producto. No figura cliente nativo para macOS ni Linux; el servidor corre sobre Ubuntu 24.04 LTS desde 2026.4.",
      "cmp.n.229":
        "Cliente web «totalmente adaptable y optimizado para teléfonos y tabletas», «sin instalación»; el cliente de escritorio está hecho en Java y opera en red local (TV News Check, 2024). El proveedor no especifica los sistemas operativos de escritorio.",
      "cmp.n.230":
        "Sin precios públicos; venta empresarial bajo presupuesto. La página cita contratos de «suscripción» y «SaaS»; las especificaciones exigen una licencia por servidor más licencias de servidor/cliente Cloud UX para el cliente web.",
      "cmp.n.231":
        "Proveedor: «Suscripción o licencia única» con plan de pagos por redacción. Sin precios públicos; cotización mediante ventas.",
      "cmp.n.232":
        "Solo redundancia en servidor: las especificaciones describen red espejo y configuraciones multiservidor (incluidas triple servidor ABC). No se halló modo cliente sin conexión ni caché local.",
      "cmp.n.233":
        "No se halló modo sin conexión, caché local, respaldo ni recuperación ante cortes en las páginas oficiales.",
      "cmp.n.234":
        "Software comercial privativo; no se halló código fuente publicado.",
      "cmp.n.235":
        "Se especifican servidores locales (hardware certificado Ubuntu, RAID, red espejo); MediaCentral corre en hardware dedicado o VMware. También se citan suscripciones SaaS/nube.",
      "cmp.n.236":
        "Proveedor: «Despliegue en la nube, local o híbrido: siempre a tu elección»; ecosistema de IA «tanto en la nube como en local».",
      "cmp.n.237":
        "Página de redacción: «Automatiza tareas con IA» (2026.4); MediaCentral lista transcripción automática, identificación de locutores, detección de objetos/escenas, resúmenes con IA y traducción local. Política de entrenamiento no encontrada.",
      "cmp.n.238":
        "Servicios nombrados: Agentic Workflows (Octopus MCP), AI Assistant, Contextual AI, Story Context vía SOM y Virtual News Presenter. El proveedor afirma que la IA puede correr en infraestructura propia «sin transferencias ocultas de datos ni exposición a terceros»; The Desk (2026) señala que los administradores eligen qué modelos pueden usar los periodistas. Política de entrenamiento no encontrada (la política de privacidad omite la IA).",
      "cmp.n.239":
        "Noticias de emisión con Story Form (metadatos), cuerpo y lista de entradas, organizadas en colas de escaleta; el texto de Wolftech Story puede importarse a los guiones. No se indica formato AV a dos columnas.",
      "cmp.n.240":
        "Flujos centrados en noticia o en escaleta para TV, radio, web y redes sociales; noticias, guiones, escaletas, asignaciones y agencias. No se indica formato AV a dos columnas.",
      "cmp.n.241":
        "MediaCentral ofrece APIs empresariales para integradores con licencia; no se indican claves de API autoservicio ni webhooks de comentarios para Slack o correo en páginas públicas.",
      "cmp.n.242":
        "Las páginas públicas describen integraciones de emisión y flujos MOS; no se indican API REST autoservicio ni avisos de comentarios por webhook o Slack.",
      "cmp.n.243":
        "Búsqueda de MediaCentral en servidor y colas de directorio de redacción; no se indica búsqueda de texto completo sin conexión en escritorio.",
      "cmp.n.244":
        "Carpetas de redacción y búsqueda en servidor para noticias y escaletas; no se indica búsqueda de texto completo sin conexión en escritorio.",
      "cmp.n.245":
        "Las páginas del proveedor dicen En parte: navegador web, macOS (Intel y Apple Silicon), Windows, iPhone e iPad. Sin app para Linux (solo navegador) ni para Android («Por ahora no»; Chrome en Android funciona sin soporte prolongado sin conexión).",
      "cmp.n.246":
        "Otra fuente discrepa: Capterra incluye Android entre las plataformas admitidas (extracto de búsqueda).",
      "cmp.n.247":
        "Las páginas del proveedor dicen No: no aparecen funciones de IA en sus páginas de producto, precios ni ayuda. La sección legal (términos, privacidad, subencargados) no menciona la IA ni el entrenamiento con contenido del usuario: política de entrenamiento no encontrada.",
      "cmp.n.248":
        "Otra fuente discrepa: un listado de terceros describe a Celtx con redacción asistida por IA (solo extracto de búsqueda, no confirmado por el proveedor).",
      "cmp.nav.browser": "Navegador",
      "cmp.nav.desktop": "Escritorio",
      "cmp.nav.leftOut": "Excluidos",
      "cmp.nav.newsroom": "Redacción",
      "cmp.nav.oss": "Código abierto",
      "cmp.ov.caption":
        "Lo que suele ofrecer cada categoría. Cada aplicación tiene sus matices.",
      "cmp.ov.footR": "104 filas documentadas · 335 citas oficiales",
      "cmp.ov.winCrumb": "· 11 herramientas abajo",
      "cmp.ov.winTitle": "Matriz ejecutiva comparativa",
      "cmp.rail.byKind": "Por categoría",
      "cmp.rail.diffOnly": "Solo diferencias",
      "cmp.rail.expandAll": "Desplegar todas las notas",
      "cmp.rail.searchLabel": "Filtrar filas de funciones",
      "cmp.row.accessibility": "Declaración de accesibilidad",
      "cmp.row.ai": "Funciones de IA y entrenamiento con tus textos",
      "cmp.row.api": "API REST pública y avisos",
      "cmp.row.comments": "Comentarios y notas",
      "cmp.row.fdx": "Importar y exportar FDX",
      "cmp.row.formats": "Formatos",
      "cmp.row.fountain": "Importar y exportar Fountain",
      "cmp.row.history": "Historial de versiones y restauración",
      "cmp.row.ink": "Reproductor Ink en vivo y datos de videojuego",
      "cmp.row.longDocs": "Documentos muy extensos",
      "cmp.row.openSource": "Código abierto y licencia",
      "cmp.row.ownership": "Propiedad de datos y exportación",
      "cmp.row.pdf": "Exportación PDF",
      "cmp.row.platforms": "Plataformas",
      "cmp.row.priceModel": "Modelo de precio",
      "cmp.row.prompter": "Teleprónter",
      "cmp.row.realtime": "Colaboración en tiempo real",
      "cmp.row.rundownTiming": "Cronometraje de escaleta",
      "cmp.row.search": "Búsqueda en espacio, carpetas y Papelera",
      "cmp.row.selfHost": "Autoalojamiento",
      "cmp.row.series": "Series y episodios",
      "cmp.row.writingTools": "Herramientas de escritura e informes",
      "cmp.scene.overview": "CMP · RESUMEN",
      "cmp.sheet.stamp": "COMPARAR · 11 APPS",
      "cmp.table.feature": "Función",
      "cmp.val.disputed": "En disputa",
      "cmp.val.eight": "Ocho",
      "cmp.val.free": "Gratis",
      "cmp.val.freeApache": "Gratis (Apache 2.0)",
      "cmp.val.freePaidTiers": "Gratis + planes de pago",
      "cmp.val.none": "Ninguno",
      "cmp.val.oneTimeSub": "Pago único + suscripción",
      "cmp.val.paidAddon": "Complemento de pago",
      "cmp.val.sub": "Suscripción",
    },
    attr: {
      "cmp.cat.browserTableAria":
        "Tabla comparativa de apps de guion en navegador",
      "cmp.cat.desktopTableAria":
        "Tabla comparativa de apps de guion de escritorio",
      "cmp.cat.docsTableAria": "Tabla comparativa de editores de texto",
      "cmp.cat.newsroomTableAria": "Tabla comparativa de sistemas de redacción",
      "cmp.cat.ossTableAria": "Tabla comparativa de apps de guion libres",
      "cmp.ov.tableAria": "Matriz resumen por categoría de herramienta",
      "cmp.rail.searchPlaceholder":
        "Filtrar funciones o notas (p. ej. sin conexión, EPUB, MOS, revisiones, IA)…",
      "cmp.scene.browser": "CMP. 02 · NAVEGADOR",
      "cmp.scene.cta": "CMP · PROBAR MANENT",
      "cmp.scene.desktop": "CMP. 01 · ESCRITORIO",
      "cmp.scene.editors": "CMP. 04 · EDITORES",
      "cmp.scene.leftOut": "CMP. 06 · EXCLUIDOS",
      "cmp.scene.newsroom": "CMP. 05 · REDACCIÓN",
      "cmp.scene.oss": "CMP. 03 · CÓDIGO ABIERTO",
      "cmp.scene.overview": "CMP · RESUMEN",
    },
    ui: {
      "cmpjs.rowsAll": "{total} filas en 5 categorías",
      "cmpjs.rowsShowing": "Mostrando {shown} de {total} filas",
      "cmpjs.expandTableNotes": "Desplegar todas las notas de esta tabla",
      "cmpjs.collapseTableNotes": "Contraer notas de esta tabla",
      "cmpjs.expandAllNotes": "Desplegar todas las notas",
      "cmpjs.collapseNotes": "Contraer notas",
      "cmpjs.collapseAllNotes": "Contraer todas las notas",
      "cmpjs.catMatching": "{visible} / {total} coincidentes",
      "cmpjs.catFeatures": "{total} funciones",
      "cmpjs.palGroup": "Herramientas de página",
      "cmpjs.palFilter": "Filtrar filas de funciones",
      "cmpjs.palDiffOnly": "Solo diferencias",
      "cmpjs.palNotesHint": "{count} notas",
    },
  });
})();
