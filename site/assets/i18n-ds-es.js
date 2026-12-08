// Manent public site: Spanish (es) Design System page pack.
// Strict CSP: registers with window.ManentI18n.registerPage; zero network calls, zero inline styles, zero banned words.
(() => {
  "use strict";

  window.ManentI18n?.registerPage("es", "ds", {
    meta: {
      title: "Sistema de diseño Manent — Marca, 24 temas y tipografía",
      description:
        "Monograma M de Manent, 24 temas de estudio, tipografía en cinco escrituras, controles propios, reglas RTL y cuidado visual.",
    },
    text: {
      "ds.brand.bgAccent": "Acento",
      "ds.brand.bgDesk": "Escritorio",
      "ds.brand.bgPaper": "Papel",
      "ds.brand.c1Body":
        "Astas emparejadas de 8,5 px con una ranura arquitectónica de 4 px que separa el pliego de tinta de la barra viva de enfoque. Nítido desde favicons de 16 px hasta Docks de escritorio y sellos impresos de 1 bit.",
      "ds.brand.c1Pill": "Asta de 8,5 px · Ranura de 4 px",
      "ds.brand.c1Title": "Monograma «M» encuadernado",
      "ds.brand.c2Body":
        "Logotipo tipográfico independiente: una M óptica de 6,8 px con una ranura interior ajustada de 2,6 px calibrada sobre Inter SemiBold para que la barra de acento encaje de forma inconfundible en el carácter.",
      "ds.brand.c2Pill": "M óptica de 6,8 px · Ranura de 2,6 px",
      "ds.brand.c2Title": "Ligadura de monograma",
      "ds.brand.c3Body":
        "Sitúa la marca «M» encuadernada sobre el texto Manent en tinta de archivo y el lema latino, evitando repetir la doble barra en insignias verticales y colofones de portada.",
      "ds.brand.c3Pill": "Composición vertical · Colofón",
      "ds.brand.c3Title": "Composición apilada",
      "ds.brand.h2.a": "Encuadernado en tinta.",
      "ds.brand.h2.b": "Anclado por un cursor vivo.",
      "ds.brand.intro":
        "Nacido de scripta manent: pliegos de archivo encuadernados y anclados por un cursor vertical vivo y un lomo de revisión. Dentro de la app, el pilar adopta la paleta de tu estudio; en los recursos externos se mantiene en Azul Estudio canónico.",
      "ds.brand.kicker": "Identidad de marca",
      "ds.brand.scaleBody":
        "Verificado en cada tamaño real de distribución — comprueba la legibilidad sobre fondos de Escritorio, Papel y Acento sólido.",
      "ds.brand.scaleTitle": "Escala óptica de la «M» encuadernada",
      "ds.comp.btnBody":
        "Cuatro jerarquías claras con anillos de enfoque de alto contraste para teclado en las 48 variantes de tema y en Windows Forced Colours.",
      "ds.comp.btnDanger": "Mover a la Papelera",
      "ds.comp.btnHint": "Pulsa Tab para probar",
      "ds.comp.btnPrimary": "Guardar borrador",
      "ds.comp.btnQuiet": "Cancelar",
      "ds.comp.btnSecondary": "Exportar PDF",
      "ds.comp.btnTitle": "Botones y anillo de enfoque",
      "ds.comp.groupTitle": "Componentes base",
      "ds.comp.pillOffline": "Sin conexión",
      "ds.comp.pillReview": "Por revisar",
      "ds.comp.pillSynced": "Sincronizado",
      "ds.comp.searchEmpty": "Ningún elemento coincide",
      "ds.comp.searchHint": "Prueba árabe o latino",
      "ds.comp.searchLabel": "Filtrar elementos de muestra",
      "ds.comp.searchStatusInit": "4 de 4 elementos mostrados",
      "ds.comp.searchTitle": "Búsqueda normalizada del estudio",
      "ds.comp.segDraft": "Borrador",
      "ds.comp.segHint": "Pulsa cualquier estado",
      "ds.comp.segHistory": "Historial",
      "ds.comp.segNotes": "Notas",
      "ds.comp.segReadoutInit": "Editando borrador activo · 54 líneas/página",
      "ds.comp.segTitle": "Control segmentado e insignias de estado",
      "ds.comp.statusReadoutInit": "Sincronizado · 2 guionistas conectados",
      "ds.credits.head": "game-icons.net · Emblemas de Joyas ocultas",
      "ds.credits.thAuthor": "Autor",
      "ds.credits.thIcons": "Iconos incluidos",
      "ds.credits.thLicence": "Licencia",
      "ds.cta.backOverview": "← Volver al resumen",
      "ds.cta.compareLink": "Comparar 11 herramientas →",
      "ds.cta.copy":
        "Cada versión de escritorio incluye cinco idiomas (English, العربية, فارسی, Français y Español), calendarios gregoriano, solar persa y lunar islámico, los 24 temas de estudio, paginación PDF invariable, guardado sin conexión y uso local sin cuenta. Personaliza tu sala sin alterar un solo salto de línea.",
      "ds.cta.deckFootL":
        "Las 48 variantes superan los mínimos de contraste WCAG 2.2 AA.",
      "ds.cta.deckFootR": "0 cookies",
      "ds.cta.eyebrow": "Apache 2.0 · Los 24 temas incluidos",
      "ds.cta.h2.a": "Escribe en tu propia sala —",
      "ds.cta.h2.b": "calibrada para cada hora del día.",
      "ds.cta.ref1": "ADR 0078 · Marca y 24 temas de estudio",
      "ds.cta.ref2": "Hoja canónica de tokens",
      "ds.cta.ref3": "Guía del sistema de diseño",
      "ds.cta.ref4Sub": "104 filas documentadas · fuentes oficiales",
      "ds.cta.ref4Title": "Comparar Manent frente a 11 herramientas",
      "ds.cta.specsHead": "Especificaciones fuente",
      "ds.cta.starCopy":
        "Pon una estrella a Manent en GitHub para guardar el sistema a mano y seguir las próximas versiones.",
      "ds.cta.starLead": "Cada token y paleta de esta página es Apache 2.0.",
      "ds.custom.calBody":
        "Una sola fecha ISO canónica guardada en disco, presentada con precisión en calendario gregoriano, solar persa o lunar islámico mientras los códigos horarios mantienen dígitos occidentales 0–9.",
      "ds.custom.calGreg": "Gregoriano",
      "ds.custom.calHint": "3 calendarios",
      "ds.custom.calLunar": "Lunar islámico",
      "ds.custom.calSolar": "Solar persa",
      "ds.custom.calTitle": "Muestra de fecha multicalendario",
      "ds.custom.groupTitle": "Controles propios de estudio de Manent",
      "ds.custom.prompterBody":
        "Ligado cursivo árabe con interlineado 1,55 y guía visual en ámbar señal que sigue el borde reflejado de lectura en el cristal del teleprónter.",
      "ds.custom.prompterHint": "Cambiar sentido o espejo",
      "ds.custom.prompterLtr": "LTR latino",
      "ds.custom.prompterMirror": "Espejo de cristal",
      "ds.custom.prompterRtl": "RTL árabe",
      "ds.custom.prompterTitle": "Cristal de teleprónter de emisión",
      "ds.custom.revBlue": "Azul",
      "ds.custom.revBuff": "Crema",
      "ds.custom.revCherry": "Cereza",
      "ds.custom.revGoldenrod": "Dorado",
      "ds.custom.revGreen": "Verde",
      "ds.custom.revPink": "Rosa",
      "ds.custom.revReadoutInit":
        "Revisión Azul (2 de 9) · El asterisco marca las líneas modificadas en 12A",
      "ds.custom.revSalmon": "Salmón",
      "ds.custom.revWhite": "Blanco",
      "ds.custom.revYellow": "Amarillo",
      "ds.eye.h2.a": "Suave con la vista de madrugada,",
      "ds.eye.h2.b": "calibrado a contraste AAA.",
      "ds.eye.intro":
        "Cada paleta incluye modo Claro y Oscuro y cumple el mismo estándar de ergonomía visual — comprobado en directo desde los tokens de tu tema activo.",
      "ds.eye.kicker": "Salud visual",
      "ds.eye.printBtn": "Previsualizar papel blanco de impresión / PDF",
      "ds.eye.proofHead": "47. EXT. ESTACIÓN DEL FUNICULAR — DÍA",
      "ds.eye.proofNote":
        "Márgenes, saltos de línea y número de páginas permanecen idénticos en los 24 temas; impresión y PDF siempre salen sobre papel blanco de archivo.",
      "ds.eye.proofSub":
        "Calculado en tiempo real desde los tokens CSS activos de la paleta elegida.",
      "ds.eye.proofTitle": "Prueba viva de contraste y papel de impresión",
      "ds.eye.r1Body":
        "Los modos oscuros nunca combinan fondos #000000 puros con texto #ffffff puro, evitando el halo luminoso en sesiones nocturnas.",
      "ds.eye.r1Title": "Cero halo en modo oscuro",
      "ds.eye.r2Body":
        "Las superficies oscuras limitan la emisión azul de onda corta, mientras que los temas claros emplean sustratos cálidos de archivo en lugar de blanco azulado deslumbrante.",
      "ds.eye.r2Title": "Baja dispersión azul nocturna",
      "ds.eye.r3Body":
        "Los temas solo cambian el color y sutiles emblemas. Márgenes, saltos de línea y páginas permanecen idénticos en cualquier pantalla, .mn-pages se aísla en LTR bajo interfaz RTL, y la impresión o el PDF siempre usan papel blanco de archivo.",
      "ds.eye.r3Title": "Invariancia de paginación e impresión",
      "ds.eye.r4Body":
        "Cada paleta cede sin condiciones ante prefers-contrast: more, Windows forced-colors: active y prefers-reduced-motion: reduce.",
      "ds.eye.r4Title": "La accesibilidad del sistema manda",
      "ds.hero.ctaDownload": "Descargar Manent",
      "ds.hero.ctaThemes": "Explorar los 24 temas",
      "ds.hero.h1.a": "Hecho para sesiones largas,",
      "ds.hero.h1.b": "amable con la vista.",
      "ds.hero.lede":
        "Cada superficie, proporción del monograma, paleta de estudio y transición en Manent obedece a una sola regla: cuidar la vista durante sesiones largas sin mover jamás un salto de línea en la página.",
      "ds.hero.matL": "VISTA PREVIA DE TEMA EN DIRECTO",
      "ds.hero.matR":
        "CAMBIA CUALQUIER TEMA ABAJO — TODA ESTA PÁGINA SE ADAPTA EN VIVO",
      "ds.hero.slug": "MARCA · 24 TEMAS DE ESTUDIO · 5 IDIOMAS · SALUD VISUAL",
      "ds.nav.brand": "Marca",
      "ds.nav.eyeHealth": "Salud visual",
      "ds.nav.rtl": "Idioma y RTL",
      "ds.nav.rules": "Reglas y créditos",
      "ds.nav.sections": "Secciones",
      "ds.nav.surfaces": "Componentes",
      "ds.nav.themes": "24 temas",
      "ds.nav.typography": "Tipografía",
      "ds.rtl.btnLtr": "LTR · English / FR / ES",
      "ds.rtl.btnRtl": "RTL · العربية / فارسی",
      "ds.rtl.crumbDraft": "Episodio 04",
      "ds.rtl.crumbRoom": "Sala de guionistas",
      "ds.rtl.h2.a": "La interfaz se refleja con limpieza.",
      "ds.rtl.h2.b": "Las páginas impresas quedan fijas.",
      "ds.rtl.intro":
        "Cambiar al árabe o al persa refleja navegación, barras laterales, rellenos lógicos y flechas direccionales — mientras las hojas de guion bloqueadas, marcas, atajos y códigos horarios permanecen fijos.",
      "ds.rtl.kicker": "Idioma y RTL",
      "ds.rtl.lockedBody":
        "Las hojas paginadas de guion, la ligadura M encuadernada, los atajos de teclado, los códigos hexadecimales y los códigos horarios de emisión permanecen estrictamente en LTR.",
      "ds.rtl.lockedTitle": "Permanece físicamente fijo",
      "ds.rtl.mirroredBody":
        "Barras laterales, rellenos y bordes lógicos, listas en orden de lectura, flechas de submenú e iconos direccionales se invierten con naturalidad según el idioma activo.",
      "ds.rtl.mirroredTitle": "Se refleja con el idioma",
      "ds.rtl.p1Body":
        "Las fechas, los recuentos de escena y la prosa editorial en persa usan cifras persas nativas ۰–۹.",
      "ds.rtl.p1Head": "Cifras en prosa persa",
      "ds.rtl.p2Body":
        "La interfaz árabe del Golfo, los códigos horarios, los números de página y las relaciones de contraste conservan cifras occidentales 0–9 en todo momento.",
      "ds.rtl.p2Head": "Árabe del Golfo y relojes de emisión",
      "ds.rtl.p3Body":
        "IBM Plex Sans Arabic y Vazirmatn Variable vienen incluidas sin conexión y solo se cargan cuando su escritura está activa.",
      "ds.rtl.p3Head": "Fuentes bajo demanda por escritura",
      "ds.rtl.readoutLtr":
        "Sentido: Izquierda a derecha · Inicio lógico a la izquierda",
      "ds.rtl.sbLibrary": "Biblioteca",
      "ds.rtl.sbNotes": "Notas",
      "ds.rtl.sbScenes": "Escenas",
      "ds.rtl.submenuExport": "Submenú de exportación",
      "ds.rules.c1Body":
        "Todos los colores literales viven en packages/ui/src/theme.css — nunca dispersos por componentes ni fijados dentro de los motores de maquetación.",
      "ds.rules.c1Head": "Una sola hoja de tokens",
      "ds.rules.c2Body":
        "El tema y la polaridad que elijas quedan solo en tu equipo y nunca alteran la pantalla de tus compañeros ni las páginas exportadas.",
      "ds.rules.c2Head": "Aislamiento personal del tema",
      "ds.rules.c3Body":
        "Cada capa superpuesta — incluida la paleta inteligente ⌘K, menús, avisos y diálogos — se adapta automáticamente a los 24 temas y a los modos de contraste o movimiento del sistema.",
      "ds.rules.c3Head": "Paridad de capas y ⌘K",
      "ds.rules.c4Body":
        "El paquete @manent/i18n de capa 0, <DirectionProvider> de Base UI, envoltorios stock-rtl sin bloqueo de hash, un único reflejo .mn-dir-icon y las fuentes locales IBM Plex Sans Arabic y Vazirmatn Variable (0 KB en carga latina) impulsan inglés, árabe del Golfo (RTL), persa (RTL), francés y español junto a calendarios gregoriano, solar persa y lunar islámico sin tocar primitivas stock/ selladas.",
      "ds.rules.c4Head": "Cinco idiomas, RTL y tipografía multicalendario",
      "ds.rules.c5Body":
        "Los 24 emblemas coleccionables de Joyas ocultas proceden de game-icons.net bajo licencia Creative Commons Attribution 3.0 (CC BY 3.0).",
      "ds.rules.c5Head": "Atribución abierta de emblemas",
      "ds.rules.contractTitle": "Contrato arquitectónico",
      "ds.rules.h2.a": "Una sola fuente de verdad.",
      "ds.rules.h2.b": "Atribución abierta.",
      "ds.rules.kicker": "Arquitectura y créditos",
      "ds.scene.overview": "SD · RESUMEN",
      "ds.sheet.active": "Activo:",
      "ds.sheet.stamp": "SISTEMA DE DISEÑO",
      "ds.surfaces.c1Body":
        "Barra de ventana nativa a juego con el tema en macOS, Windows y Linux, con controles limpios integrados.",
      "ds.surfaces.c1Hint": "Pulsa el estado",
      "ds.surfaces.c1Title": "Barra de título de escritorio de 36 px",
      "ds.surfaces.c2Body":
        "Aparece sobre selecciones del manuscrito para estilos, aperturas de capítulo, notas al pie y formatos editoriales junto a las guías cuadradas de 0 px para notas de sala.",
      "ds.surfaces.c2Hint": "Activa opciones",
      "ds.surfaces.c2Title": "Barra flotante de libro y notas de sala",
      "ds.surfaces.c4Body":
        "El seguimiento de vista y las insignias de color de revisión WGA conservan plena legibilidad en todas las paletas y en alto contraste.",
      "ds.surfaces.c4Hint": "Elige un color",
      "ds.surfaces.c4Title":
        "Tira de 9 colores de revisión WGA y Seguimiento discreto",
      "ds.surfaces.chipFootnote": "Nota al pie [1]",
      "ds.surfaces.ghostRail": "Volver a esc. 14 · Sala de poleas",
      "ds.surfaces.h2.a": "Interfaz real,",
      "ds.surfaces.h2.b": "sin saltos en la página.",
      "ds.surfaces.intro":
        "Cambia cualquiera de los 24 temas arriba o prueba los controles abajo. Los componentes base y los instrumentos propios de Manent se adaptan con calma sin desplazar un solo píxel.",
      "ds.surfaces.kicker": "Componentes y controles",
      "ds.surfaces.notePrivateBody":
        "Nunca sale de la sala de guionistas ni se imprime en el PDF.",
      "ds.surfaces.notePrivateHead": "[[ Nota Solo guionistas ]]",
      "ds.surfaces.notePublicBody":
        "Recorta el segundo golpe antes de la campana del vagón.",
      "ds.surfaces.notePublicHead": "@mateo · Ronda de estudio",
      "ds.surfaces.revChipInit": "Rev. Azul · 12A",
      "ds.surfaces.statusInit": "Sin conexión · Guardado en este equipo",
      "ds.tel.activeTheme": "Tema activo",
      "ds.tel.contrast": "Contraste del papel",
      "ds.tel.count24": "24 temas",
      "ds.tel.invariant": "Saltos de línea invariables",
      "ds.tel.iris": "Iris radial de 420 ms",
      "ds.tel.library": "Biblioteca de paletas",
      "ds.tel.paperInk": "Tinta / Papel",
      "ds.tel.polarity": "Polaridad",
      "ds.tel.shift": "Desplazamiento",
      "ds.tel.skins48": "48 variantes calibradas",
      "ds.tel.source": "Tokens abiertos · Apache 2.0",
      "ds.tel.winTitle": "Variante activa del estudio",
      "ds.themes.dualPolarity": "Doble polaridad",
      "ds.themes.gemsInit": "Joyas ocultas: Activadas",
      "ds.themes.h2.a": "Veinticuatro salas.",
      "ds.themes.h2.b": "Cuarenta y ocho variantes calibradas.",
      "ds.themes.intro":
        "Prueba el selector de Apariencia de Manent aquí mismo. Cambiar entre Oscuro y Claro despliega un iris radial de 420 ms desde la vista previa pulsada; probar cualquiera de las 24 paletas aplica un fundido tonal sereno de 220 ms. Dentro de la app, los 24 nombres, subtítulos y lemas de estudio están adaptados para English, العربية, فارسی, Français y Español.",
      "ds.themes.kicker": "24 temas de estudio",
      "ds.themes.proofBody": "La lluvia azota el tragaluz de hierro y cristal.",
      "ds.themes.proofHead": "14 INT. SALA DE POLEAS — NOCHE",
      "ds.themes.surprise": "Sorpréndeme",
      "ds.typo.h2.a": "Cinco escrituras,",
      "ds.typo.h2.b": "un mismo pulso sereno.",
      "ds.typo.intro":
        "Alterna entre los cinco idiomas incluidos en Manent para comprobar en vivo la combinación tipográfica, el espaciado óptico, la puntuación y el criterio de cifras. Las fuentes árabe y persa solo se cargan cuando las eliges.",
      "ds.typo.kicker": "Tipografía",
      "ds.typo.ladderTitle": "Escala tipográfica y roles del estudio",
      "ds.typo.r1Role": "Titular",
      "ds.typo.r1Sample": "Escribe donde quieras.",
      "ds.typo.r1Spec": "Inter 650 · compacto",
      "ds.typo.r2Role": "Encabezado de sección",
      "ds.typo.r2Sample": "Cuando el guion llega al set.",
      "ds.typo.r2Spec": "Inter 620",
      "ds.typo.r3Role": "Interfaz y notas",
      "ds.typo.r3Sample": "Recorta el segundo golpe antes de la campana.",
      "ds.typo.r3Spec": "Inter / IBM Plex Arabic / Vazirmatn",
      "ds.typo.r4Role": "Monoespaciada de guion",
      "ds.typo.r4Sample": "18 INT. SALA DE POLEAS - NOCHE",
      "ds.typo.r4Spec": "Courier Prime · 12 pt · 54 líneas/página",
      "ds.typo.r5Role": "Serif de libro",
      "ds.typo.r5Sample": "En la alta montaña el aire llega limpio y seco.",
      "ds.typo.r5Spec": "Source Serif 4 · óptica",
    },
    attr: {
      "ds.brand.scaleBgAria": "Fondo de prueba de la escala óptica",
      "ds.brand.scaleStageAria":
        "Tamaños ópticos de la M encuadernada de 16 px a 64 px",
      "ds.comp.searchPlaceholder": "Buscar guiones, escenas o العربية / فارسی…",
      "ds.comp.segAria": "Modo de panel del estudio",
      "ds.credits.tableAria": "Tabla de atribución CC BY 3.0 de game-icons.net",
      "ds.custom.calAria": "Sistema de calendario",
      "ds.custom.prompterDirAria": "Sentido de escritura del teleprónter",
      "ds.custom.revAria": "Colores de revisión WGA",
      "ds.masthead.toLight": "Cambiar a modo claro",
      "ds.rtl.dirAria": "Previsualizar sentido de la interfaz",
      "ds.scene.brand": "SD. 01 · MARCA",
      "ds.scene.cta": "SD · PROBAR MANENT",
      "ds.scene.eyeHealth": "SD. 06 · SALUD VISUAL",
      "ds.scene.overview": "SD · RESUMEN",
      "ds.scene.rtl": "SD. 05 · IDIOMA Y RTL",
      "ds.scene.rules": "SD. 07 · REGLAS",
      "ds.scene.surfaces": "SD. 04 · COMPONENTES",
      "ds.scene.themes": "SD. 02 · 24 TEMAS",
      "ds.scene.typography": "SD. 03 · TIPOGRAFÍA",
      "ds.surfaces.c2Aria":
        "Controles de la barra flotante de formato de libro",
      "ds.themes.darkModeAria": "Modo oscuro",
      "ds.themes.filterAria": "Filtrar temas de estudio",
      "ds.themes.gridAria": "Tema de la aplicación",
      "ds.themes.lightModeAria": "Modo claro",
      "ds.typo.scriptsAria": "Muestra de escritura",
    },
    ui: {
      "dsjs.theme.studio.tagline":
        "Papel de archivo cálido y enfoque cobalto nítido.",
      "dsjs.theme.hyperdrive.tagline":
        "Índigo galáctico profundo, oro de latón y pergamino de soles gemelos.",
      "dsjs.theme.starfleet.tagline":
        "Marfil de puente, ámbar de telemetría cálido y ribete bígaro.",
      "dsjs.theme.celluloid.tagline":
        "Ocre del desierto, ámbar de tungsteno y carbón de 70 mm.",
      "dsjs.theme.viridian.tagline":
        "Pizarra menta arquitectónica y precisión de medianoche.",
      "dsjs.theme.marquee.tagline":
        "Azul marino vitral y oro cálido de focos de escena.",
      "dsjs.theme.newsdesk.tagline":
        "Claridad de agencia y naranja señal disciplinado al aire.",
      "dsjs.theme.breakingdesk.tagline":
        "Pizarra azul noche electoral y celeste nítido de emisión.",
      "dsjs.theme.broadsheet.tagline":
        "Papel prensa rosado suave, tinta profunda y carbón de imprenta.",
      "dsjs.theme.telegraph.tagline":
        "Marfil de teletipo, verde bosque de cable y fósforo esmeralda.",
      "dsjs.theme.sylvan.tagline":
        "Pergamino iluminado, verde musgo y filigrana de oro antiguo.",
      "dsjs.theme.clothbound.tagline":
        "Crema de lino cosido, azul Prusia de biblioteca y plata dorada de archivo.",
      "dsjs.theme.ambercourt.tagline":
        "Alabastro soleado, heráldica ámbar tostado y granate obsidiana.",
      "dsjs.theme.seaandink.tagline":
        "Pergamino salino, pizarra de tormenta atlántica y oro de sextante.",
      "dsjs.theme.copperplate.tagline":
        "Pliego de archivo, tinta de nogal y verde herrumbre oxidado.",
      "dsjs.theme.proscenium.tagline":
        "Programa de papel algodón, carmesí terciopelo y espresso cálido de teatro.",
      "dsjs.theme.globetimber.tagline":
        "Roble inglés soleado, papel de trapo y latón a la luz de velas.",
      "dsjs.theme.velvetbox.tagline":
        "Seda champán, ciruela real de ópera y oro bruñido.",
      "dsjs.theme.soundbooth.tagline":
        "Nogal acústico, cobre de vúmetro y lino sereno de estudio.",
      "dsjs.theme.reeltoreel.tagline":
        "Aluminio cepillado, carbón de cinta magnética y cobre de vúmetro.",
      "dsjs.theme.nightfreq.tagline":
        "Pizarra lavanda crepuscular, índigo de torre nocturna y fósforo menta.",
      "dsjs.theme.chiaroscuro.tagline":
        "Tinta obsidiana, oro antiguo bruñido y pergamino alabastro.",
      "dsjs.theme.nocturne.tagline":
        "Índigo de luna, verde mar espectral y pergamino curtido.",
      "dsjs.theme.nightwire.tagline":
        "Obsidiana bajo lluvia, cian calibrado y ámbar de sodio.",
      "dsjs.switchLight": "Cambiar a modo claro",
      "dsjs.switchDark": "Cambiar a modo oscuro",
      "dsjs.gradeLarge": "AA grande",
      "dsjs.gradeCalibrated": "{grade} · Verificado",
      "dsjs.whisperQuote": "«{text}»",
      "dsjs.gemsOn": "Joyas ocultas: Activadas",
      "dsjs.gemsOff": "Joyas ocultas: Desactivadas",
      "dsjs.exploredTally": "{done} de {total} explorados",
      "dsjs.swatch.desk": "Escritorio",
      "dsjs.swatch.raised": "Elevado",
      "dsjs.swatch.paper": "Papel",
      "dsjs.swatch.accent": "Acento",
      "dsjs.copySwatchAria": "Copiar {label} {hex}",
      "dsjs.copiedSwatch": "Copiado {hex} ({label})",
      "dsjs.contrast.paperInk": "Tinta / Papel",
      "dsjs.contrast.uiDesk": "Texto UI / Escritorio",
      "dsjs.contrast.accentPaper": "Acento / Papel",
      "dsjs.contrast.onAccent": "Sobre acento / Acento",
      "dsjs.typo.meta.en": "Inglés · LTR · Sans variable 100–900 · SIL OFL 1.1",
      "dsjs.typo.meta.fr":
        "Francés · LTR · Acentos completos (Œ, Ÿ, « ») · SIL OFL 1.1",
      "dsjs.typo.meta.es":
        "Español · LTR · Diacríticos completos (Ñ, ¿, ¡) · SIL OFL 1.1",
      "dsjs.typo.meta.ar":
        "Árabe · RTL · Cuatro pesos calibrados · Cifras \u20660–9\u2069 · \u2066SIL OFL 1.1\u2069",
      "dsjs.typo.meta.fa":
        "Persa · RTL · Variable \u2066100–900\u2069 · Medio espacio y ۰–۹ · \u2066SIL OFL 1.1\u2069",
      "dsjs.typo.metrics.en":
        "Interlineado 1,5 · Cifras tabulares · Inter + Source Serif 4",
      "dsjs.typo.metrics.fr":
        "Interlineado 1,5 · Aire extra para mayúsculas acentuadas · Espacio fino",
      "dsjs.typo.metrics.es":
        "Interlineado 1,5 · Aire extra para mayúsculas acentuadas · Signos ¿¡",
      "dsjs.typo.metrics.ar":
        "Interlineado 1,65 · Ligado cursivo continuo · Diacríticos completos",
      "dsjs.typo.metrics.fa":
        "Interlineado 1,7 · Ligado cursivo continuo · Persa ۰–۹ junto a \u206618:00\u2069 LTR",
      "dsjs.seg.draft":
        "Vista Borrador · Página completa de guion y enfoque en el cursor",
      "dsjs.seg.notes":
        "Columna de Notas · Hilos al margen junto a la línea sin mover la paginación",
      "dsjs.seg.history":
        "Historial de versiones · Línea de tiempo de solo lectura con esquema de cambios",
      "dsjs.status.synced":
        "Sincronizado · Guardado en tu equipo y al día con la sala",
      "dsjs.status.offline":
        "Sin conexión · Sigue escribiendo; tus cambios esperan en disco hasta reconectar",
      "dsjs.status.review":
        "Por revisar · Dos ediciones solapadas lado a lado, sin descartar nada",
      "dsjs.specSynced": "Sincronizado · 2 guionistas",
      "dsjs.specOffline": "Sin conexión · Guardado en este equipo",
      "dsjs.comp.matches": "{shown} de {total} mostrados",
      "dsjs.comp.noMatch": "Ningún control del estudio coincidió",
      "dsjs.bookActive": "Activos: {labels}",
      "dsjs.bookNone": "Sin ajustes de libro activos",
      "dsjs.revBadge": "Rev. {color} · 12A",
      "dsjs.revBadgeWhite": "Borrador Blanco · 12",
      "dsjs.revReadoutWhite":
        "Borrador de producción Blanco · Páginas maestras bloqueadas, sin marcas",
      "dsjs.revReadout":
        "Revisión {color} ({order} de 9) · El asterisco marca líneas modificadas en 12A",
      "dsjs.cal.weekSat": "La semana empieza en sábado",
      "dsjs.cal.weekSun": "La semana empieza en domingo",
      "dsjs.cal.weekMon": "La semana empieza en lunes",
      "dsjs.cal.ummNote":
        "Las fechas tabulares de Umm al-Qura pueden variar en un día según el avistamiento lunar local.",
      "dsjs.prompter.mirror": "Espejo de cristal",
      "dsjs.prompter.mirrored": "En espejo",
      "dsjs.prompter.readoutLtr":
        "Texto de emisión LTR · Guía visual en el borde izquierdo de lectura",
      "dsjs.prompter.readoutRtl":
        "Texto cursivo RTL (interlineado 1,55) · Guía visual en el borde derecho",
      "dsjs.prompter.readoutMirrored":
        "Espejo divisor activo · La guía visual sigue el borde reflejado de lectura",
      "dsjs.bidi.readoutLtr":
        "Interfaz en LTR · Cambia a RTL para ver qué se refleja y qué queda fijo",
      "dsjs.bidi.readoutRtl":
        "Interfaz reflejada a RTL · Hoja impresa, ligadura, \u2066⌘K\u2069, hex y hora siguen en LTR",
      "dsjs.palGroup": "Herramientas de página",
      "dsjs.palSurprise": "Tema de estudio aleatorio",
      "dsjs.palHiddenGems": "Joyas ocultas",
      "dsjs.palExploreAll": "Explorar los 24 temas",
      "dsjs.palTypography": "Muestra tipográfica en 5 escrituras",
      "dsjs.palLanguageRtl": "Banco de idioma y reflejo RTL",
    },
  });
})();
