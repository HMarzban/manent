import { expect, test } from "bun:test";
import { loadCoreLocale, resolveWhyNot } from "../src/index.ts";

test("zoom-limit whyNot resolves across ar, fa, fr, es for both NBSP and ASCII space inputs", async () => {
  const expected = {
    ar: {
      min: "غير متاح عند 50%",
      max: "غير متاح عند 300%",
    },
    fa: {
      min: "در بزرگ‌نمایی ۵۰٪ در دسترس نیست",
      max: "در بزرگ‌نمایی ۳۰۰٪ در دسترس نیست",
    },
    fr: {
      min: "indisponible à 50\u00a0%",
      max: "indisponible à 300\u00a0%",
    },
    es: {
      min: "no está disponible al 50\u00a0%",
      max: "no está disponible al 300\u00a0%",
    },
  } as const;

  for (const locale of ["ar", "fa", "fr", "es"] as const) {
    const overlay = await loadCoreLocale(locale);
    expect(resolveWhyNot(overlay, "isn't available at 50\u00a0%")).toBe(
      expected[locale].min,
    );
    expect(resolveWhyNot(overlay, "isn't available at 50 %")).toBe(
      expected[locale].min,
    );
    expect(resolveWhyNot(overlay, "isn't available at 300\u00a0%")).toBe(
      expected[locale].max,
    );
    expect(resolveWhyNot(overlay, "isn't available at 300 %")).toBe(
      expected[locale].max,
    );
  }
});

test("dynamic waitingReason whyNot resolves singular, dual and plural across ar, fa, fr, es", async () => {
  const ar = await loadCoreLocale("ar");
  const fa = await loadCoreLocale("fa");
  const fr = await loadCoreLocale("fr");
  const es = await loadCoreLocale("es");

  const oneEn = "needs this device's 1 waiting change synced first";
  const twoEn = "needs this device's 2 waiting changes synced first";
  const manyEn = "needs this device's 1,200 waiting changes synced first";

  expect([
    resolveWhyNot(ar, oneEn),
    resolveWhyNot(ar, twoEn),
    resolveWhyNot(ar, manyEn),
  ]).toEqual([
    "يتطلب مزامنة تغيير واحد قيد الانتظار على هذا الجهاز أولاً",
    "يتطلب مزامنة تغييرين قيد الانتظار على هذا الجهاز أولاً",
    "يتطلب مزامنة 1,200 تغيير قيد الانتظار على هذا الجهاز أولاً",
  ]);

  expect([
    resolveWhyNot(fa, oneEn),
    resolveWhyNot(fa, twoEn),
    resolveWhyNot(fa, manyEn),
  ]).toEqual([
    "نیازمند همگام‌سازی ۱ تغییر در انتظار روی این دستگاه است",
    "نیازمند همگام‌سازی ۲ تغییر در انتظار روی این دستگاه است",
    "نیازمند همگام‌سازی ۱٬۲۰۰ تغییر در انتظار روی این دستگاه است",
  ]);

  expect([
    resolveWhyNot(fr, oneEn),
    resolveWhyNot(fr, twoEn),
    resolveWhyNot(fr, manyEn),
  ]).toEqual([
    "nécessite d’abord la synchronisation de 1 modification en attente sur cet appareil",
    "nécessite d’abord la synchronisation des 2 modifications en attente sur cet appareil",
    "nécessite d’abord la synchronisation des 1\u202f200 modifications en attente sur cet appareil",
  ]);

  expect([
    resolveWhyNot(es, oneEn),
    resolveWhyNot(es, twoEn),
    resolveWhyNot(es, manyEn),
  ]).toEqual([
    "requiere sincronizar primero 1 cambio pendiente de este dispositivo",
    "requiere sincronizar primero 2 cambios pendientes de este dispositivo",
    "requiere sincronizar primero 1200 cambios pendientes de este dispositivo",
  ]);
});

test("dynamic driver caret whyNot resolves speaker names natively across ar, fa, fr, es", async () => {
  const ar = await loadCoreLocale("ar");
  const fa = await loadCoreLocale("fa");
  const fr = await loadCoreLocale("fr");
  const es = await loadCoreLocale("es");

  expect(resolveWhyNot(ar, "needs Dana's caret in a speech")).toBe(
    "يتطلب وجود مؤشر \u2068Dana\u2069 داخل حوار",
  );
  expect(resolveWhyNot(fa, "needs Dana's caret in a speech")).toBe(
    "نیازمند قرار گرفتن مکان‌نمای \u2068Dana\u2069 در یک دیالوگ است",
  );
  expect(resolveWhyNot(fr, "needs Dana's caret in a speech")).toBe(
    "nécessite le curseur de Dana dans une réplique",
  );
  expect(resolveWhyNot(fr, "needs Ana's caret in a speech")).toBe(
    "nécessite le curseur d’Ana dans une réplique",
  );
  expect(resolveWhyNot(es, "needs Dana's caret in a speech")).toBe(
    "requiere el cursor de Dana en una intervención",
  );
});
