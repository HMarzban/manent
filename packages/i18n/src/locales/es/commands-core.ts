// Traducciones al español de comandos base: aplicación, edición, vista, elementos, formato, archivos, historial y producción.
import type { CommandOverlay } from "../../types.ts";

export const ES_COMMANDS_CORE: Readonly<Record<string, CommandOverlay>> =
  Object.freeze({
    "app.palette": Object.freeze({
      label: "Comandos",
      keywords: ["paleta", "buscar comandos"],
    }),
    "app.goTo": Object.freeze({
      label: "Ir a",
      keywords: ["saltar", "página", "escena"],
    }),
    "app.preferences": Object.freeze({
      label: "Preferencias",
      keywords: ["ajustes", "opciones", "configuración"],
    }),
    "app.shortcuts": Object.freeze({
      label: "Atajos de teclado",
      keywords: ["atajos", "teclado", "preferencias teclado"],
    }),
    "app.aiPledge": Object.freeze({
      label: "Compromiso sobre IA",
      keywords: ["ia", "privacidad", "compromiso"],
    }),
    "app.benchmarkReport": Object.freeze({
      label: "Informe de rendimiento",
      keywords: ["rendimiento", "tiempos", "métricas"],
    }),
    "app.nextRegion": Object.freeze({ label: "Siguiente región" }),
    "app.previousRegion": Object.freeze({ label: "Región anterior" }),
    "app.library": Object.freeze({
      label: "Biblioteca",
      keywords: ["inicio", "proyectos"],
    }),
    "app.syncCentre": Object.freeze({
      label: "Centro de sincronización",
      keywords: ["sincronización", "pendientes", "sin conexión"],
    }),
    "app.signInToSync": Object.freeze({
      label: "Iniciar sesión para sincronizar",
      keywords: ["cuenta", "sesión", "sincronizar"],
    }),
    "app.switchPerson": Object.freeze({
      label: "Cambiar de persona",
      keywords: ["perfil", "usuario", "persona"],
    }),
    "app.reloadToUpdate": Object.freeze({
      label: "Recargar para actualizar",
      keywords: ["actualizar", "recargar"],
    }),
    "app.install": Object.freeze({
      label: "Instalar Manent",
      keywords: ["instalar", "aplicación", "pwa"],
    }),
    "app.preferencesWriting": Object.freeze({
      label: "Preferencias: Escritura",
      keywords: ["escritura", "ortografía", "máquina de escribir"],
    }),
    "app.preferencesAppearance": Object.freeze({
      label: "Preferencias: Apariencia",
      keywords: ["apariencia", "tema", "paleta", "colores"],
    }),
    "app.preferencesLanguage": Object.freeze({
      label: "Preferencias: Idioma",
      keywords: [
        "idioma",
        "lengua",
        "español",
        "espanol",
        "language",
        "locale",
      ],
    }),
    "app.preferencesAccount": Object.freeze({
      label: "Preferencias: Cuenta",
      keywords: ["cuenta", "sincronizar", "iniciar sesión"],
    }),
    "app.preferencesDevice": Object.freeze({
      label: "Preferencias: Este navegador",
      labelActive: "Preferencias: Este dispositivo",
      keywords: [
        "dispositivo",
        "navegador",
        "almacenamiento",
        "acerca de",
        "actualizaciones",
      ],
    }),
    "app.openInBrowser": Object.freeze({ label: "Abrir en el navegador" }),
    "app.signOut": Object.freeze({
      label: "Cerrar sesión",
      keywords: ["salir", "cuenta"],
    }),
    "edit.undo": Object.freeze({ label: "Deshacer" }),
    "edit.redo": Object.freeze({ label: "Rehacer" }),
    "edit.find": Object.freeze({
      label: "Buscar",
      keywords: ["reemplazar", "buscar"],
    }),
    "settings.undo": Object.freeze({ label: "Deshacer" }),
    "view.leftPanel": Object.freeze({ label: "Panel izquierdo" }),
    "view.sidePanel": Object.freeze({ label: "Panel lateral" }),
    "view.scenes": Object.freeze({
      label: "Escenas",
      keywords: ["escenas", "capítulos", "nodos", "esquema"],
    }),
    "view.cuts": Object.freeze({
      label: "Descartes",
      keywords: ["descartes", "recortes", "fragmentos"],
    }),
    "view.details": Object.freeze({
      label: "Detalles",
      keywords: ["detalles", "propiedades", "información"],
    }),
    "view.comments": Object.freeze({
      label: "Comentarios",
      keywords: ["comentarios", "notas", "hilos"],
    }),
    "view.pages": Object.freeze({ label: "Páginas" }),
    "view.pageView": Object.freeze({ label: "Vista de página" }),
    "view.reflow": Object.freeze({
      label: "Vista continua",
      keywords: ["fluida", "continua", "sin páginas"],
    }),
    "view.formattingBar": Object.freeze({
      label: "Barra de formato",
      keywords: ["barra de libro", "barra de estilo", "formato"],
    }),
    "view.ruler": Object.freeze({ label: "Regla" }),
    "view.zoomIn": Object.freeze({ label: "Acercar" }),
    "view.zoomOut": Object.freeze({ label: "Alejar" }),
    "view.zoomFitWidth": Object.freeze({ label: "Zoom: Ajustar al ancho" }),
    "view.zoom50": Object.freeze({ label: "Zoom: 50\u00A0%" }),
    "view.zoom75": Object.freeze({ label: "Zoom: 75\u00A0%" }),
    "view.zoom100": Object.freeze({ label: "Zoom: 100\u00A0%" }),
    "view.zoom125": Object.freeze({ label: "Zoom: 125\u00A0%" }),
    "view.zoom150": Object.freeze({ label: "Zoom: 150\u00A0%" }),
    "view.zoom200": Object.freeze({ label: "Zoom: 200\u00A0%" }),
    "view.zoom300": Object.freeze({ label: "Zoom: 300\u00A0%" }),
    "view.marks.collated": Object.freeze({
      label: "Marcas de revisión: Intercaladas",
    }),
    "view.marks.this_revision": Object.freeze({
      label: "Marcas de revisión: Solo esta revisión",
    }),
    "view.marks.all": Object.freeze({
      label: "Marcas de revisión: Todas las revisiones",
    }),
    "view.marks.since_full_draft": Object.freeze({
      label: "Marcas de revisión: Desde el último borrador completo",
    }),
    "view.marks.none": Object.freeze({ label: "Marcas de revisión: Ninguna" }),
    "view.colourRevised": Object.freeze({
      label: "Colorear páginas revisadas",
    }),
    "view.presentToRoom": Object.freeze({ label: "Presentar en la sala" }),
    "view.presentOnPrompter": Object.freeze({
      label: "Presentar en el teleprónter",
      keywords: ["teleprónter", "prónter"],
    }),
    "view.focusMode": Object.freeze({
      label: "Modo enfoque",
      keywords: ["distracción", "paneles", "ocultar paneles"],
    }),
    "doc.scriptSettings": Object.freeze({ label: "Ajustes del guion" }),
    "doc.rename": Object.freeze({ label: "Cambiar nombre" }),
    "doc.linesPerPage": Object.freeze({
      label: "Líneas por página",
      keywords: ["altura de página", "longitud", "líneas"],
    }),
    "doc.export": Object.freeze({
      label: "Exportar…",
      keywords: ["pdf", "descargar", "guardar como", "epub", "docx"],
    }),
    "doc.print": Object.freeze({ label: "Imprimir…" }),
    "doc.duplicate": Object.freeze({
      label: "Duplicar",
      keywords: ["copiar", "copia"],
    }),
    "doc.duplicateVersion": Object.freeze({ label: "Duplicar" }),
    "doc.openBeside": Object.freeze({ label: "Abrir al lado" }),
    "doc.copyLink": Object.freeze({
      label: "Copiar enlace",
      keywords: ["url", "dirección", "enlace"],
    }),
    "doc.moveToTrash": Object.freeze({
      label: "Mover a la Papelera",
      keywords: ["papelera", "eliminar", "borrar"],
    }),
    "format.element": Object.freeze({
      label: "Elemento",
      keywords: ["tipo de bloque", "tipo de línea"],
    }),
    "element.sceneHeading": Object.freeze({
      label: "Encabezado de escena",
      keywords: ["slugline", "encabezado", "int", "ext"],
    }),
    "element.action": Object.freeze({ label: "Acción" }),
    "element.character": Object.freeze({ label: "Personaje" }),
    "element.parenthetical": Object.freeze({ label: "Paréntesis" }),
    "element.dialogue": Object.freeze({ label: "Diálogo" }),
    "element.transition": Object.freeze({ label: "Transición" }),
    "element.shot": Object.freeze({ label: "Plano" }),
    "element.section": Object.freeze({ label: "Sección" }),
    "element.newAct": Object.freeze({ label: "Nuevo acto" }),
    "element.general": Object.freeze({ label: "General" }),
    "element.endOfAct": Object.freeze({ label: "Fin de acto" }),
    "element.emote": Object.freeze({ label: "Expresión" }),
    "element.camera": Object.freeze({ label: "Cámara" }),
    "element.engineDirection": Object.freeze({
      label: "Instrucción de motor",
    }),
    "format.dualDialogue": Object.freeze({ label: "Diálogo doble" }),
    "format.pageBreak": Object.freeze({ label: "Salto de página" }),
    "format.bold": Object.freeze({ label: "Negrita" }),
    "format.italic": Object.freeze({ label: "Cursiva" }),
    "format.underline": Object.freeze({ label: "Subrayado" }),
    "format.strike": Object.freeze({ label: "Tachado" }),
    "format.caps": Object.freeze({ label: "Mayúsculas" }),
    "format.superscript": Object.freeze({
      label: "Superíndice",
      keywords: ["nota al pie", "exponente"],
    }),
    "format.subscript": Object.freeze({
      label: "Subíndice",
      keywords: ["fórmula", "química"],
    }),
    "format.clearFormatting": Object.freeze({
      label: "Quitar estilo",
      keywords: ["limpiar", "restablecer estilo", "texto sin formato"],
    }),
    "format.alignLeft": Object.freeze({ label: "Alinear a la izquierda" }),
    "format.alignCenter": Object.freeze({ label: "Centrar" }),
    "format.alignRight": Object.freeze({ label: "Alinear a la derecha" }),
    "format.spaceBefore": Object.freeze({ label: "Espacio anterior" }),
    "format.colour.none": Object.freeze({ label: "Color de texto: Ninguno" }),
    "format.colour.red": Object.freeze({ label: "Color de texto: Rojo" }),
    "format.colour.orange": Object.freeze({ label: "Color de texto: Naranja" }),
    "format.colour.green": Object.freeze({ label: "Color de texto: Verde" }),
    "format.colour.blue": Object.freeze({ label: "Color de texto: Azul" }),
    "format.colour.violet": Object.freeze({ label: "Color de texto: Violeta" }),
    "format.highlight.none": Object.freeze({ label: "Resaltado: Ninguno" }),
    "format.highlight.yellow": Object.freeze({ label: "Resaltado: Amarillo" }),
    "format.highlight.green": Object.freeze({ label: "Resaltado: Verde" }),
    "format.highlight.pink": Object.freeze({ label: "Resaltado: Rosa" }),
    "format.highlight.orange": Object.freeze({ label: "Resaltado: Naranja" }),
    "format.highlight.violet": Object.freeze({ label: "Resaltado: Violeta" }),
    "format.titlePage": Object.freeze({ label: "Portada" }),
    "nav.nextScene": Object.freeze({ label: "Escena siguiente" }),
    "nav.previousScene": Object.freeze({ label: "Escena anterior" }),
    "nav.whereAmI": Object.freeze({ label: "¿Dónde estoy?" }),
    "file.import": Object.freeze({
      label: "Importar…",
      keywords: ["fdx", "fountain", "final draft", "importar", "archivo"],
    }),
    "file.open": Object.freeze({
      label: "Abrir…",
      keywords: ["abrir", "fdx", "fountain", "archivo"],
    }),
    "file.importAgain": Object.freeze({
      label: "Importar de nuevo como guion nuevo",
    }),
    "history.open": Object.freeze({
      label: "Historial",
      keywords: ["historial de versiones", "versiones", "línea de tiempo"],
    }),
    "history.review": Object.freeze({ label: "Revisar" }),
    "review.undo": Object.freeze({ label: "Deshacer" }),
    "demo.tour": Object.freeze({
      label: "Recorrido",
      keywords: ["tour", "demo", "guía"],
    }),
    "history.markVersion": Object.freeze({
      label: "Marcar una versión",
      keywords: ["instantánea", "copia de seguridad", "versión"],
    }),
    "history.nameDraft": Object.freeze({ label: "Nombrar este borrador…" }),
    "history.changesSince": Object.freeze({
      label: "Cambios desde",
      keywords: ["comparar", "diferencias", "novedades"],
    }),
    "history.hideChanges": Object.freeze({ label: "Ocultar" }),
    "history.showSinceOpened": Object.freeze({ label: "Mostrar" }),
    "history.dismissSinceOpened": Object.freeze({ label: "Cerrar" }),
    "history.backToWorking": Object.freeze({ label: "Volver a En curso" }),
    "history.nextChange": Object.freeze({ label: "Siguiente cambio" }),
    "history.previousChange": Object.freeze({ label: "Cambio anterior" }),
    "history.restore": Object.freeze({
      label: "Restaurar",
      keywords: ["revertir", "recuperar"],
    }),
    "history.restoreScene": Object.freeze({ label: "Restaurar esta escena" }),
    "history.restoreBefore": Object.freeze({
      label: "Restaurar «Antes de restaurar»",
    }),
    "history.seeWhatChanged": Object.freeze({ label: "Ver qué cambió" }),
    "history.openRecoveredBeside": Object.freeze({ label: "Abrir al lado" }),
    "history.whoWrote": Object.freeze({ label: "¿Quién escribió esto?" }),
    "history.sinceLastRead": Object.freeze({
      label: "Cambios desde tu última lectura",
    }),
    "history.copyLink": Object.freeze({ label: "Copiar enlace" }),
    "production.lock": Object.freeze({
      label: "Bloquear para producción…",
      keywords: ["emitir", "páginas azules", "revisión", "bloquear"],
    }),
    "production.issue": Object.freeze({
      label: "Emitir revisión…",
      keywords: ["emitir", "revisión", "producción"],
    }),
    "production.recall": Object.freeze({
      label: "Retirar revisión…",
      keywords: ["retirar", "revisión", "corregir"],
    }),
    "production.markRevised": Object.freeze({ label: "Marcar como revisado" }),
    "production.clearRevised": Object.freeze({
      label: "Quitar marca de revisión",
    }),
    "production.lockPages": Object.freeze({
      label: "Bloquear o desbloquear números de página",
    }),
    "production.lockAPages": Object.freeze({ label: "Bloquear páginas A" }),
    "production.renumber": Object.freeze({ label: "Renumerar" }),
    "production.omitScene": Object.freeze({ label: "Omitir escena" }),
    "production.bringBackScene": Object.freeze({ label: "Recuperar escena" }),
    "production.changeLayout": Object.freeze({
      label: "Cambiar maquetación…",
    }),
    "production.unlock": Object.freeze({ label: "Desbloquear…" }),
    "production.end": Object.freeze({ label: "Finalizar producción…" }),
    "production.includeInSides": Object.freeze({
      label: "Incluir en separatas…",
      keywords: ["separatas", "páginas de rodaje", "sides"],
    }),
  });
