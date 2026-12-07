// Traducciones al español de los 13 punteros de búsqueda de Preferencias.
import type { PointerOverlay } from "../../types.ts";

export const ES_POINTERS: Readonly<Record<string, PointerOverlay>> =
  Object.freeze({
    "Paper size": Object.freeze({
      label: "Tamaño de papel",
      says: "Ajustes del guion — compartidos con todas las personas del guion",
      keywords: ["papel", "a4", "carta", "tamaño"],
    }),
    "Auto-save": Object.freeze({
      label: "Guardado automático",
      says: "Nada que configurar. Manent guarda cada pulsación en este dispositivo antes de enviarla. El estado junto al título indica dónde está tu trabajo.",
      keywords: ["guardado automático", "autoguardado", "guardar"],
    }),
    Backup: Object.freeze({
      label: "Copia de seguridad",
      says: "Nada que configurar. Cada pulsación se guarda en este dispositivo y los guiones sincronizados también están en el servidor. El estado junto al título indica dónde está tu trabajo.",
      keywords: ["copia de seguridad", "respaldo", "guardar"],
    }),
    Font: Object.freeze({
      label: "Tipografía",
      says: "Nada que configurar. Los guiones siempre usan Courier Prime para que las páginas se impriman tal como se ven. El tamaño de la interfaz cambia el texto alrededor de la página.",
      keywords: ["tipografía", "fuente", "letra", "courier"],
    }),
    "Auto-capitalise": Object.freeze({
      label: "Mayúsculas automáticas",
      says: "Nada que configurar. Manent conserva las letras tal como las escribes; el formato muestra un elemento en mayúsculas cuando la industria lo requiere.",
      keywords: ["mayúsculas", "automáticas", "capitalizar"],
    }),
    "Smart quotes": Object.freeze({
      label: "Comillas tipográficas",
      says: "Nada que configurar. Las comillas y los apóstrofos se conservan tal como los escribes para que coincidan con los archivos que importes y exportes.",
      keywords: ["comillas", "apóstrofos", "tipográficas"],
    }),
    Autocomplete: Object.freeze({
      label: "Autocompletado",
      says: "Nada que configurar. Los nombres, encabezados de escena y transiciones de tu guion se sugieren mientras escribes; Esc cierra la lista.",
      keywords: ["autocompletado", "sugerencias", "completar"],
    }),
    "Reduce motion": Object.freeze({
      label: "Reducir movimiento",
      says: "Nada que configurar. Manent sigue los ajustes de tu sistema: activa allí la reducción de movimiento.",
      keywords: [
        "reducir movimiento",
        "movimiento",
        "animaciones",
        "accesibilidad",
      ],
    }),
    Contrast: Object.freeze({
      label: "Contraste",
      says: "Nada que configurar. Manent sigue los ajustes de tu sistema: activa allí un mayor contraste.",
      keywords: ["contraste", "alto contraste", "accesibilidad"],
    }),
    "Date format": Object.freeze({
      label: "Formato de fecha",
      says: "Las fechas de un guion siguen el formato de fecha de su proyecto, en Ajustes del proyecto → Formato y estilo.",
      keywords: ["formato de fecha", "fechas"],
    }),
    Updates: Object.freeze({
      label: "Actualizaciones",
      says: Object.freeze({
        desktop:
          "Nada que configurar. Manent se actualiza solo la próxima vez que se abre; Este dispositivo muestra qué versión tienes y su canal.",
        web: "Nada que configurar. Manent se actualiza en cuanto se cierran todas las pestañas de Manent.",
      }),
      keywords: ["actualizaciones", "actualizar", "versión"],
    }),
    "Usage data": Object.freeze({
      label: "Datos de uso",
      says: "Nada que configurar. Manent no envía datos de uso.",
      keywords: ["datos de uso", "telemetría", "analítica", "privacidad"],
    }),
    Notifications: Object.freeze({
      label: "Notificaciones",
      says: "Nada que configurar aquí. Las personas propietarias del espacio de trabajo eligen adónde llegan los comentarios y menciones en Ajustes del espacio de trabajo → Notificaciones.",
      keywords: ["notificaciones", "correo", "menciones", "avisos"],
    }),
  });
