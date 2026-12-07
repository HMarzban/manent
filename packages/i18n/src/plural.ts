// CLDR plural category selection over cached Intl.PluralRules instances.
import type { LocaleId, PluralForm, PluralForms } from "./types.ts";

const RULES_CACHE = new Map<LocaleId, Intl.PluralRules>();

function pluralRulesFor(locale: LocaleId): Intl.PluralRules {
  let rules = RULES_CACHE.get(locale);
  if (rules === undefined) {
    rules = new Intl.PluralRules(locale);
    RULES_CACHE.set(locale, rules);
  }
  return rules;
}

function renderForm(form: PluralForm, countText: string): string {
  return typeof form === "function" ? form(countText) : form;
}

/** Selects the CLDR plural form for `n` in `locale` (all 6 forms for `ar`, 0→`one` for `fr`, standard for `en`/`es`). */
export function selectPlural(
  locale: LocaleId,
  n: number,
  forms: PluralForms,
  formatCount: (value: number) => string,
): string {
  const category = pluralRulesFor(locale).select(n);
  const chosen: PluralForm =
    category === "zero"
      ? (forms.zero ?? forms.other)
      : category === "one"
        ? forms.one
        : category === "two"
          ? (forms.two ?? forms.other)
          : category === "few"
            ? (forms.few ?? forms.other)
            : category === "many"
              ? (forms.many ?? forms.other)
              : forms.other;
  return renderForm(chosen, formatCount(n));
}
