// Playable branching Ink story project for Estudio Guion: El faro de Punta Bruma.
import type { LocaleBlockSpec, LocaleProjectSpec } from "../types.ts";

const INK_LINES: readonly string[] = Object.freeze([
  "VAR confianza = 0",
  "VAR encendido_por_ti = false",
  "Faro de Punta Bruma, al caer la tarde antes de la tormenta. Elena Vargas ha cuidado esta linterna durante veintidós años.",
  "-> escalera",
  "",
  "=== escalera ===",
  "Subes los escalones de hierro en espiral. Arriba, el cristal aún está frío.",
  "* (tormenta) [Preguntar por la tormenta] -> bitacora",
  "* [Preguntar por qué sigue apagado] «Esperaba a alguien con buen pulso», responde Elena. «Esta noche conviene encenderlo a tiempo.»",
  "  -> bitacora",
  "",
  "=== bitacora ===",
  "Elena te entrega la bitácora encuadernada en lona gris.",
  "* [Leer la última entrada]",
  "  ~ confianza = confianza + 1",
  "  -> registro",
  "* [Cerrar la bitácora y subir a la linterna]",
  "  -> linterna",
  "",
  "=== registro ===",
  "La última línea está escrita a lápiz: «Viento sur. Linterna encendida 18:40. Dos destellos blancos cada quince segundos. Barco pesquero a salvo detrás del cabo.»",
  "{escalera.tormenta:«Esa fue nuestra tormenta más larga», recuerda Elena.|«Aquella noche aprendí a girar la lente a mano», dice Elena.}",
  "-> linterna",
  "",
  "=== linterna ===",
  "La lente de cristal llena el centro de la torre. Elena apoya la palma sobre el bronce tibio.",
  "* {confianza >= 1} [Accionar el interruptor tú mismo]",
  "  ~ encendido_por_ti = true",
  "  -> encendido",
  "* [Pedir a Elena que encienda la linterna]",
  "  -> encendido",
  "* [Esperar unos minutos más antes de encender]",
  "  -> calma",
  "",
  "=== encendido ===",
  "{encendido_por_ti:El interruptor cede con un chasquido firme y la torre vibra bajo tus pies.|La mano de Elena encuentra el interruptor sin mirar.}",
  "Un haz nítido barre la bahía entre la bruma. Uno. Dos. Luego la pausa exacta sobre el océano.",
  "«¡Listo!», dice Elena con una sonrisa serena. «Ahora los barcos ya saben dónde está el cabo.»",
  "-> END",
  "",
  "=== calma ===",
  "Elena asiente despacio y mira el horizonte. «Cinco minutos de cielo claro todavía nos alcanzan.»",
  "-> END",
]);

const INK_BLOCKS: readonly LocaleBlockSpec[] = Object.freeze(
  INK_LINES.map((text) => Object.freeze({ element: "ink_line", text })),
);

export const ES_INK_PROJECT: LocaleProjectSpec = Object.freeze({
  slug: "faro-punta-bruma",
  title: "El faro de Punta Bruma",
  kind: "game",
  createdByUserId: "sam",
  createdAt: "D−10 14:00",
  docs: Object.freeze([
    Object.freeze({
      suffix: "script",
      title: "El faro de Punta Bruma",
      kind: "ink",
      format: "ink",
      authorUserId: "sam",
      createdAt: "D−10 14:15",
      blocks: INK_BLOCKS,
      drafts: Object.freeze([
        Object.freeze({
          name: "Versión jugable",
          userId: "sam",
          at: "D−4 15:00",
        }),
      ]),
      comments: Object.freeze([
        Object.freeze({
          userId: "dana",
          at: "D−3 16:30",
          quote: "Faro de Punta Bruma, al caer la tarde antes de la tormenta.",
          body: "Todas las ramas compilan limpias y conducen al cierre de la torre.",
        }),
      ]),
    }),
  ]),
});
