// src/lib/money.ts
//
// Гроші на сайті. Усі ціни в джерелі (каталог, API, калькулятор) — у PLN нетто.
// На solimax.pl цей модуль нічого не змінює: функції повертають рівно той
// самий текст, що й раніше. На solimax.de суми перераховуються в EUR.
//
// !!! УВАГА: ЦІНИ DE — ТЕСТОВІ !!!
// Курс 4.25 PLN = 1 EUR — тестовий, не погоджений власником, і перерахунок
// не враховує німецьку собівартість, монтаж чи податки. Справжній прайс DE
// має прийти з окремого каталогу (price-source для DE), тоді цей перерахунок
// треба прибрати.

import { IS_DE } from "./site";
import { NETTO_SUFFIX } from "./prices.generated";

/** ТЕСТОВИЙ курс для DE-збірки. Не використовувати для реальних пропозицій. */
export const DE_TEST_PLN_PER_EUR = 4.25;

/** Позначка для коду й тестів: ціни DE — тестові. */
export const DE_PRICES_ARE_TEST_VALUES = true;

/** Правило округлення сум DE: ≥ 1000 € — до 10 €, менше — до 1 €. */
export function roundEur(eur: number): number {
  return Math.abs(eur) >= 1000 ? Math.round(eur / 10) * 10 : Math.round(eur);
}

/** PLN -> EUR за тестовим курсом; ≥ 1000 € округлюємо до 10 €, менше — до 1 €. */
export function plnToEur(pln: number): number {
  return roundEur(pln / DE_TEST_PLN_PER_EUR);
}

/** EUR -> PLN (для введених користувачем сум у калькуляторі DE). */
export function eurToPln(eur: number): number {
  return eur * DE_TEST_PLN_PER_EUR;
}

/** Число з API/каталогу в PLN -> EUR на DE; на PL без змін. */
export function amountForSite<T extends number | string | null | undefined>(pln: T): T {
  if (!IS_DE || pln === null || pln === undefined || pln === "") return pln;
  const n = typeof pln === "number" ? pln : Number(String(pln).replace(/\s/g, "").replace(",", "."));
  return (Number.isFinite(n) ? plnToEur(n) : pln) as T;
}

/** Німецький формат: «10.020 €». Нерозривні пробіли замінюються звичайними. */
export function formatEur(eur: number, fractionDigits = 0): string {
  return (
    eur
      .toLocaleString("de-DE", { minimumFractionDigits: fractionDigits, maximumFractionDigits: fractionDigits })
      .replace(/\u00a0/g, " ") + " €"
  );
}

/** Суфікс нетто-ціни. PL: «netto + VAT» / «net + VAT»; DE: «netto zzgl. MwSt.» / «net + VAT». */
export function netSuffix(lang?: string): string {
  if (IS_DE) return lang === "en" ? "net + VAT" : "netto zzgl. MwSt.";
  return lang === "en" ? NETTO_SUFFIX.en : NETTO_SUFFIX.pl;
}

/**
 * Сума з PLN для показу. На PL — через переданий форматер (щоб вивід лишився
 * байт-у-байт тим самим, що був у конкретному місці), на DE — EUR.
 */
export function moneyFromPln(pln: number, plFormat: (n: number) => string): string {
  return IS_DE ? formatEur(plnToEur(pln)) : plFormat(pln);
}

const parsePlAmount = (raw: string): number => {
  const compact = raw.replace(/[\s\u00a0]/g, "");
  // «42000,00» — десяткова кома; «35,200» — кома тисяч (англ. підписи).
  if (/,\d{2}$/.test(compact)) return Number(compact.replace(/\./g, "").replace(",", "."));
  return Number(compact.replace(/[,.]/g, ""));
};

/**
 * Перетворює готовий PLN-підпис (з каталогу, API чи словника) у DE-підпис:
 * «54 500 zł netto + VAT» -> «12.820 € netto zzgl. MwSt.», «PLN 45,000» -> «10.590 €».
 * На PL повертає текст без змін.
 */
export function localizePriceText<T extends string | null | undefined>(text: T, lang?: string): T {
  if (!IS_DE || !text) return text;
  const toEur = (raw: string) => formatEur(plnToEur(parsePlAmount(raw)));
  const out = String(text)
    .replace(/(\d{1,3}(?:[ \u00a0.,]\d{3})*(?:,\d{2})?)\s*zł/g, (_, n: string) => toEur(n))
    .replace(/PLN\s*(~?)\s*(\d{1,3}(?:[ \u00a0.,]\d{3})*(?:,\d{2})?)/g, (_, tilde: string, n: string) => `${tilde}${toEur(n)}`)
    .replace(/(\d{1,3}(?:[ \u00a0.,]\d{3})*(?:,\d{2})?)\s*PLN/g, (_, n: string) => toEur(n))
    // Без lang мову підпису зберігаємо: «netto + VAT» (pl) -> німецький, «net + VAT» (en) -> як є.
    .replace(/\bnetto \+ VAT\b/g, lang === "en" ? "net + VAT" : "netto zzgl. MwSt.")
    .replace(/\bnet \+ VAT\b/g, lang && lang !== "en" ? "netto zzgl. MwSt." : "net + VAT")
    .replace(/\bzł\b/g, "€");
  return out as T;
}
