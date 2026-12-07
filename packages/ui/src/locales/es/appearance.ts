// Textos en español de identidad de marca, categorías de estudio, formatos y la Vitrina.
import type { UiWordTables } from "../../i18n-react/catalog.ts";
import { fmtCount } from "./helpers.ts";

export const ES_BRAND: UiWordTables["brand"] = Object.freeze({
  name: "Manent",
  ligatureTail: "anent",
  motto: "Scripta manent",
  tagline: "Escribe donde quieras. No pierdas nada.",
});

export const ES_STUDIO_CATEGORY_LABELS: UiWordTables["studioCategoryLabels"] =
  Object.freeze({
    all: "Todos",
    film: "Cine",
    tv: "TV y programas",
    news: "Noticias",
    books: "Libros",
    stage: "Obra de teatro",
    podcast: "Pódcast",
    games: "Videojuegos",
  });

export const ES_FORMAT_PALETTE_LABELS: UiWordTables["formatPaletteLabels"] =
  Object.freeze({
    screenplay: "Guion de cine",
    multicam: "Multicámara",
    stage: "Obra de teatro",
    manuscript: "Manuscrito",
    animation: "Animación",
    variety: "Variedades y pódcast",
    game: "Guion de juego",
    ink: "Ink",
    show: "Escaleta de programa",
    news: "Escaleta de noticias",
  });

export const ES_APPEARANCE_STUDIO: UiWordTables["appearanceStudio"] =
  Object.freeze({
    schemeHeading: "Tema",
    schemeLead: "Elige cómo se presenta Manent en tu escritorio.",
    darkMode: "Oscuro",
    lightMode: "Claro",
    followSystem: "Seguir al sistema",
    manualScheme: (label: string): string => `Manual (${label})`,
    whitePageLabel: "Página blanca en tema oscuro",
    whitePageLead: "Hoja de papel clara sobre un escritorio oscuro.",
    whitePageLightHint: "Se aplica cuando el tema Oscuro está activo.",
    gemsLabel: "Emblemas ocultos de los temas",
    gemsLead: "Emblemas sutiles de colección y breves susurros de género.",
    paletteHeading: "Tema de la aplicación",
    paletteLead:
      "Calibrado para sesiones largas: superficies sin reflejos, contraste constante y oscuros suaves.",
    filterLabel: "Filtrar temas por categoría",
    proofHeading: "Escena 14",
    proofSelected: "Seleccionado",
    proofComment: "Comentario",
    proofAdded: "Añadido",
    proofRemoved: "Eliminado",
    autoFormatLabel: "Adaptar al formato de cada proyecto",
    autoFormatLead:
      "Cambia de tema automáticamente según el tipo de guion que abras.",
    formatMapHeading: "Tema para cada formato",
    projectOverridesHeading: "Temas personales por proyecto",
    projectOverridesNote:
      "Solo para ti — las demás personas conservan su propio tema.",
    projectOverridesEmpty:
      "Todos los proyectos siguen actualmente el tema de su formato.",
    matchFormatAction: "Seguir formato",
    iconCreditsHeading: "Créditos de iconos",
    iconCreditsLead:
      "Emblemas ocultos de los temas procedentes de game-icons.net bajo licencia CC BY 3.0.",
    iconCreditsToggle: "Mostrar créditos de iconos",
    paginationGuarantee:
      "Los temas cambian solo los colores y emblemas sutiles — los saltos de línea, márgenes y conteos de páginas permanecen idénticos en todos los temas, y la impresión siempre usa papel blanco de archivo.",
    newProjectThemeHint: (themeName: string): string => `Tema: ${themeName}`,
    gemTrigger: (themeName: string): string => `Emblema oculto de ${themeName}`,
    gemReplay: "Reproducir de nuevo",
    gemOpenAppearance: "Cambiar tema",
    gemApplyTheme: "Aplicar tema",
    gemPrevious: "Tema anterior",
    gemNext: "Tema siguiente",
    gemSoundOn: "Sonido activado",
    gemSoundOff: "Sonido desactivado",
    gemKeptCount: (kept: number, total: number): string =>
      kept >= total
        ? `Los ${fmtCount(total)} coleccionados`
        : `${fmtCount(kept)} de ${fmtCount(total)} coleccionados`,
    gemClose: "Cerrar",
    gemEdition: (index: number, total: number): string =>
      `${String(index).padStart(2, "0")} / ${String(total).padStart(2, "0")}`,
    gemCredit: (author: string): string => `${author} · CC BY 3.0`,
  });
