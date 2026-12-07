// Traducciones al español de comandos de escaleta, teleprónter, biblioteca, Ink, gráficos y ajustes booleanos.
import type { CommandOverlay } from "../../types.ts";

export const ES_COMMANDS_BROADCAST: Readonly<Record<string, CommandOverlay>> =
  Object.freeze({
    "library.newScript": Object.freeze({ label: "Nuevo guion" }),
    "library.newProject": Object.freeze({ label: "Nuevo proyecto" }),
    "library.exportProject": Object.freeze({ label: "Exportar…" }),
    "library.newFolder": Object.freeze({
      label: "Nueva carpeta",
      keywords: ["carpeta"],
    }),
    "library.renameFolder": Object.freeze({ label: "Cambiar nombre" }),
    "library.moveToFolder": Object.freeze({ label: "Mover a carpeta" }),
    "library.favourite": Object.freeze({
      label: "Favorito",
      keywords: ["favorito", "destacado"],
    }),
    "library.restore": Object.freeze({ label: "Restaurar" }),
    "library.search": Object.freeze({ label: "Buscar en este espacio" }),
    "workspace.settings": Object.freeze({
      label: "Ajustes del espacio de trabajo",
      keywords: [
        "espacio de trabajo",
        "ajustes",
        "personas",
        "notificaciones",
        "api",
        "emisión",
        "mos",
        "teleprónter",
        "webhook",
        "slack",
      ],
    }),
    "timing.exclude": Object.freeze({
      label: "Excluir del tiempo",
      keywords: ["tiempos", "duración"],
    }),
    "timing.include": Object.freeze({
      label: "Incluir en el tiempo",
      keywords: ["tiempos", "duración"],
    }),
    "rundown.addRow": Object.freeze({
      label: "Añadir fila",
      keywords: ["escaleta", "fila"],
    }),
    "rundown.addHeaderRow": Object.freeze({
      label: "Añadir fila de encabezado",
      keywords: ["escaleta", "encabezado", "sección"],
    }),
    "rundown.deleteRows": Object.freeze({
      label: "Eliminar",
      keywords: ["escaleta", "quitar", "fila"],
    }),
    "rundown.moveUp": Object.freeze({
      label: "Subir",
      keywords: ["escaleta", "reordenar", "fila"],
    }),
    "rundown.moveDown": Object.freeze({
      label: "Bajar",
      keywords: ["escaleta", "reordenar", "fila"],
    }),
    "rundown.copyRows": Object.freeze({
      label: "Copiar",
      keywords: ["escaleta", "fila"],
    }),
    "rundown.pasteRows": Object.freeze({
      label: "Pegar",
      keywords: ["escaleta", "fila"],
    }),
    "rundown.openBeside": Object.freeze({
      label: "Abrir al lado",
      keywords: ["escaleta", "noticia", "guion"],
    }),
    "rundown.importRows": Object.freeze({
      label: "Importar filas desde guion",
      keywords: ["escaleta", "bloque", "dividir"],
    }),
    "rundown.splitBySlug": Object.freeze({
      label: "Dividir en filas por bloque",
    }),
    "rundown.startScript": Object.freeze({
      label: "Crear un guion",
      keywords: ["escaleta", "noticia", "segmento"],
    }),
    "rundown.previousValue": Object.freeze({
      label: "Valor anterior",
      keywords: ["escaleta", "celda", "historial"],
    }),
    "rundown.restorePrevious": Object.freeze({
      label: "Restaurar",
      keywords: ["escaleta", "anterior", "celda"],
    }),
    "rundown.columns": Object.freeze({
      label: "Columnas",
      keywords: ["escaleta", "ocultar", "mostrar"],
    }),
    "rundown.new": Object.freeze({
      label: "Nueva escaleta",
      keywords: ["escaleta", "programa", "noticias"],
    }),
    "rundown.leaveUnnumbered": Object.freeze({
      label: "Dejar sin numerar",
      keywords: ["escaleta", "fila", "número"],
    }),
    "rundown.numberRow": Object.freeze({
      label: "Numerar esta fila",
      keywords: ["escaleta", "fila", "número"],
    }),
    "prompter.send": Object.freeze({
      label: "Enviar al teleprónter",
      keywords: ["teleprónter", "prónter", "enviar"],
    }),
    "prompter.sendPrevious": Object.freeze({
      label: "Enviar anterior",
      keywords: ["teleprónter", "prónter"],
    }),
    "prompter.files": Object.freeze({ label: "Archivos de teleprónter…" }),
    "prompter.reopenFiles": Object.freeze({
      label: "Archivos de teleprónter…",
    }),
    "prompter.stopFiles": Object.freeze({ label: "Detener" }),
    "prompter.takeControl": Object.freeze({
      label: "Tomar control",
      keywords: ["teleprónter", "control", "desplazamiento"],
    }),
    "prompter.takeOver": Object.freeze({ label: "Asumir el control" }),
    "prompter.stopControlling": Object.freeze({
      label: "Dejar de controlar",
      keywords: ["teleprónter", "control", "detener"],
    }),
    "prompter.jumpHere": Object.freeze({
      label: "Llevar el teleprónter aquí",
      keywords: ["teleprónter", "saltar", "desplazamiento"],
    }),
    "ink.play": Object.freeze({
      label: "Reproducir",
      keywords: ["ink", "juego", "reproductor", "probar"],
    }),
    "ink.playFromHere": Object.freeze({
      label: "Reproducir desde aquí",
      keywords: ["ink", "juego", "nodo", "escena", "reproductor"],
    }),
    "ink.back": Object.freeze({
      label: "Atrás",
      keywords: ["ink", "juego", "reproductor"],
    }),
    "ink.restart": Object.freeze({
      label: "Reiniciar",
      keywords: ["ink", "juego", "reproductor"],
    }),
    "script.renameCharacter": Object.freeze({
      label: "Renombrar personaje",
      keywords: ["personaje", "nombre", "reemplazar"],
    }),
    "readAloud.start": Object.freeze({
      label: "Leer en voz alta",
      keywords: ["voz", "escuchar", "lectura", "tts"],
    }),
    "readAloud.stop": Object.freeze({ label: "Detener" }),
    "script.goal": Object.freeze({
      label: "Meta",
      keywords: [
        "meta de escritura",
        "diaria",
        "objetivo",
        "páginas",
        "palabras",
      ],
    }),
    "sprint.start": Object.freeze({
      label: "Iniciar sesión cronometrada",
      keywords: ["temporizador", "sprint", "cuenta regresiva", "minutos"],
    }),
    "sprint.end": Object.freeze({ label: "Terminar" }),
    "script.numbers": Object.freeze({
      label: "Cifras",
      keywords: [
        "conteos",
        "páginas",
        "escenas",
        "duración",
        "personajes",
        "diálogo",
      ],
    }),
    "script.reports": Object.freeze({
      label: "Informes…",
      keywords: [
        "informe de personajes",
        "informe de escenas",
        "informe de locaciones",
        "csv",
        "pdf",
        "desglose",
        "líneas de regrabación",
      ],
    }),
    "graphics.insertImage": Object.freeze({
      label: "Insertar imagen",
      keywords: ["gráfico", "imagen"],
    }),
    "graphics.insertLowerThird": Object.freeze({
      label: "Insertar rótulo inferior",
      keywords: [
        "gráfico",
        "rótulo",
        "pleca",
        "faldón",
        "chyron",
        "tercio inferior",
      ],
    }),
    "graphics.insertOts": Object.freeze({
      label: "Insertar sobre el hombro",
      keywords: ["gráfico", "recuadro", "hombro", "ots"],
    }),
    "graphics.insertFullScreen": Object.freeze({
      label: "Insertar pantalla completa",
      keywords: ["gráfico", "pantalla completa"],
    }),
    "template.save": Object.freeze({ label: "Guardar plantilla…" }),
    "setting._turnOn": Object.freeze({ label: "activar" }),
    "setting._turnOff": Object.freeze({ label: "desactivar" }),
    "setting.writing.typewriterScrolling": Object.freeze({
      label: "Desplazamiento de máquina de escribir: activar",
      labelActive: "Desplazamiento de máquina de escribir: desactivar",
    }),
    "setting.writing.checkSpelling": Object.freeze({
      label: "Revisar ortografía al escribir: activar",
      labelActive: "Revisar ortografía al escribir: desactivar",
    }),
    "setting.writing.showCursors": Object.freeze({
      label: "Mostrar cursores de otras personas: activar",
      labelActive: "Mostrar cursores de otras personas: desactivar",
    }),
    "setting.appearance.whitePage": Object.freeze({
      label: "Página blanca en tema oscuro: activar",
      labelActive: "Página blanca en tema oscuro: desactivar",
    }),
    "setting.appearance.gems": Object.freeze({
      label: "Emblemas ocultos de los temas: activar",
      labelActive: "Emblemas ocultos de los temas: desactivar",
    }),
    "setting.appearance.autoByFormat": Object.freeze({
      label: "Adaptar al formato de cada proyecto: activar",
      labelActive: "Adaptar al formato de cada proyecto: desactivar",
    }),
    "setting.script.moresAtBreaks": Object.freeze({
      label: "(MORE) y (CONT'D) en saltos de página: activar",
      labelActive: "(MORE) y (CONT'D) en saltos de página: desactivar",
    }),
    "setting.script.sameSpeakerContd": Object.freeze({
      label: "(CONT'D) del mismo personaje: activar",
      labelActive: "(CONT'D) del mismo personaje: desactivar",
    }),
    "setting.script.sceneContinued": Object.freeze({
      label: "CONTINUED de escena: activar",
      labelActive: "CONTINUED de escena: desactivar",
    }),
    "setting.script.mirrorMargins": Object.freeze({
      label: "Márgenes izquierdo y derecho: activar",
      labelActive: "Márgenes izquierdo y derecho: desactivar",
    }),
    "setting.script.rectoChapters": Object.freeze({
      label: "Empezar capítulos en página derecha: activar",
      labelActive: "Empezar capítulos en página derecha: desactivar",
    }),
    "setting.script.includeToc": Object.freeze({
      label: "Índice de contenidos: activar",
      labelActive: "Índice de contenidos: desactivar",
    }),
    "setting.script.tocSubheadings": Object.freeze({
      label: "Incluir subtítulos en el índice: activar",
      labelActive: "Incluir subtítulos en el índice: desactivar",
    }),
  });
