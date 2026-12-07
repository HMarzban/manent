// Traducciones al español de comandos de colaboración, escritura, sala, serie, tablero, esquema y copias.
import type { CommandOverlay } from "../../types.ts";

export const ES_COMMANDS_STUDIO: Readonly<Record<string, CommandOverlay>> =
  Object.freeze({
    "comment.add": Object.freeze({
      label: "Comentario",
      keywords: ["comentario", "comentar"],
    }),
    "comment.onScene": Object.freeze({
      label: "Comentar esta escena",
      keywords: ["comentario", "escena"],
    }),
    "comment.onScript": Object.freeze({
      label: "Comentar el guion",
      keywords: ["comentario", "guion"],
    }),
    "note.add": Object.freeze({
      label: "Nota de guionista",
      keywords: ["nota", "solo guionistas"],
    }),
    "writing.forEveryone": Object.freeze({ label: "Escritura: Para todos" }),
    "writing.asSuggestions": Object.freeze({
      label: "Escritura: Como sugerencias",
      keywords: ["sugerir", "sugerencias"],
    }),
    "writing.privately": Object.freeze({
      label: "Escritura: En privado",
      keywords: ["mi borrador", "privado"],
    }),
    "writing.stopSuggestions": Object.freeze({ label: "Detener" }),
    "writing.handIn": Object.freeze({
      label: "Entregar…",
      keywords: ["entregar", "fusionar"],
    }),
    "writing.restoreBeforeHandIn": Object.freeze({
      label: "Restaurar «Antes de entregar»",
    }),
    "writing.seeHandedIn": Object.freeze({ label: "Ver qué cambió" }),
    "alternate.show": Object.freeze({
      label: "Alternativas",
      keywords: ["alternativas", "réplicas"],
    }),
    "alternate.add": Object.freeze({ label: "Añadir alternativa" }),
    "material.moveToCuts": Object.freeze({
      label: "Mover a descartes",
      keywords: ["descartes", "recortes", "cortar"],
    }),
    "scene.moveUp": Object.freeze({ label: "Subir escena" }),
    "scene.moveDown": Object.freeze({ label: "Bajar escena" }),
    "room.follow": Object.freeze({ label: "Seguir" }),
    "room.stopFollowing": Object.freeze({ label: "Dejar de seguir" }),
    "room.takeKeys": Object.freeze({
      label: "Tomar el control",
      keywords: ["sala", "guiar", "presentar"],
    }),
    "room.pitch": Object.freeze({
      label: "Proponer línea…",
      keywords: ["sala", "sugerir", "proponer", "línea"],
    }),
    "share.open": Object.freeze({ label: "Compartir…" }),
    "draft.send": Object.freeze({
      label: "Enviar borrador…",
      keywords: ["compartir", "lectores", "borrador", "pdf"],
    }),
    "draft.copyLink": Object.freeze({ label: "Copiar enlace del borrador" }),
    "project.openSettings": Object.freeze({
      label: "Ajustes del proyecto",
      keywords: ["proyecto", "ajustes"],
    }),
    "project.readRate": Object.freeze({
      label: "Velocidad de lectura",
      keywords: ["tiempos", "velocidad", "ritmo", "caracteres por segundo"],
    }),
    "project.targetPages": Object.freeze({
      label: "Extensión objetivo",
      keywords: ["páginas objetivo", "duración del episodio"],
    }),
    "series.openBoard": Object.freeze({
      label: "Tablero",
      keywords: ["tablero", "serie", "episodios", "tramas", "tarjetas"],
    }),
    "name.useListed": Object.freeze({
      label: "Usar la grafía del proyecto",
    }),
    "name.addToProject": Object.freeze({ label: "Añadir a nombres" }),
    "checks.open": Object.freeze({
      label: "Revisiones",
      keywords: ["revisiones", "verificación", "ortografía", "revisar"],
    }),
    "board.addStoryline": Object.freeze({
      label: "Añadir trama",
      keywords: ["trama", "fila"],
    }),
    "board.addCard": Object.freeze({
      label: "Añadir tarjeta",
      keywords: ["tarjeta", "golpe", "beat"],
    }),
    "board.linkScene": Object.freeze({
      label: "Vincular a escena",
      keywords: ["escena", "vincular", "enlace"],
    }),
    "board.moveCardUp": Object.freeze({
      label: "Subir tarjeta",
      keywords: ["mover", "tarjeta", "arriba"],
    }),
    "board.moveCardDown": Object.freeze({
      label: "Bajar tarjeta",
      keywords: ["mover", "tarjeta", "abajo"],
    }),
    "board.moveCardLeft": Object.freeze({
      label: "Mover tarjeta al episodio anterior",
      keywords: ["mover", "tarjeta", "izquierda", "episodio", "anterior"],
    }),
    "board.moveCardRight": Object.freeze({
      label: "Mover tarjeta al episodio siguiente",
      keywords: ["mover", "tarjeta", "derecha", "episodio", "siguiente"],
    }),
    "board.print": Object.freeze({
      label: "Imprimir tablero",
      keywords: ["imprimir", "muro", "tablero", "horizontal", "pdf"],
    }),
    "outline.startScript": Object.freeze({
      label: "Iniciar guion desde el esquema",
      keywords: ["golpes", "encabezados", "sinopsis", "esquema"],
    }),
    "roomLog.link": Object.freeze({
      label: "Vincular a golpe dramático o escena",
    }),
    "roomLog.unlink": Object.freeze({ label: "Quitar vínculo" }),
    "copy.openCopyBeside": Object.freeze({ label: "Abrir al lado" }),
    "copy.startFilm": Object.freeze({
      label: "Crear una película a partir de esto…",
      keywords: ["película", "crear desde", "copia"],
    }),
    "copy.startEpisode": Object.freeze({
      label: "Crear un episodio a partir de esto…",
      keywords: ["episodio", "serie", "crear desde", "copia"],
    }),
    "copy.startStagePlay": Object.freeze({
      label: "Crear una obra de teatro a partir de esto…",
      keywords: ["obra de teatro", "teatro", "crear desde", "copia"],
    }),
  });
