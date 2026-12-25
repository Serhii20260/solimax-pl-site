// src/lib/vat.ts
//
// ПДВ (MwSt.) на solimax.de — ЄДИНЕ місце, де визначається, з якою ставкою
// показується ціна. На solimax.pl цей модуль не використовується: усі місця,
// що його кличуть, загорнуті в IS_DE.
//
// Суми з каталогу (після перерахунку в EUR, money.ts) — це НЕТТО. Для показу:
//
//   клас    що це                                   показ
//   ─────   ─────────────────────────────────────   ──────────────────────────────
//   pv0     § 12 Abs. 3 UStG: PV-установки для      режим «0 %»: нетто = ціна,
//           дому до 30 kWp, модулі, інвертори,      «inkl. 0 % MwSt.» + ⓘ;
//           накопичувачі, балконні системи та       режим «19 %»: брутто 19 %
//           їхні суттєві компоненти (кабелі,
//           лічильник керування енергією)
//   std19   теплові насоси, wallbox / карпорти з    завжди брутто 19 %,
//           зарядкою авто, портативні станції без    «inkl. 19 % MwSt.»
//           модуля, аксесуари поза PV (smart plug)
//   b2b     бізнес-установки (категорія business,   нетто, «netto zzgl. MwSt. ·
//           > 30 kWp, комерційний карпорт)          nur für Gewerbekunden»
//
// Правила класифікації — функція vatClassOf нижче, по категорії/підкатегорії/
// kWp з даних; slug-таблиця лише для місць, де категорії під рукою немає.
//
// Брутто: grossEur(net) = roundEur(net × 1,19) — те саме правило округлення,
// що й у money.ts (≥ 1000 € до 10 €, менше — до 1 €), застосоване до брутто.

import { useSyncExternalStore } from "react";
import { formatEur, roundEur } from "./money";

export type VatClass = "pv0" | "std19" | "b2b";
export type VatMode = "pv0" | "std19";

export const VAT_STANDARD_RATE = 0.19;

/** Брутто з 19 % за правилом округлення DE. */
export const grossEur = (netEur: number): number => roundEur(netEur * (1 + VAT_STANDARD_RATE));

// ── Класифікація ──────────────────────────────────────────────────────────

export interface VatSubject {
  slug?: string | null;
  id?: string | null;
  category?: string | null;
  subcategory?: string | null;
  title?: string | null;
}

/** Межа § 12 Abs. 3 UStG (Bruttoleistung laut Marktstammdatenregister). */
export const PV0_MAX_KWP = 30;

/** Аксесуари Anker, що НЕ є компонентом PV-установки. */
const NON_PV_ACCESSORIES = new Set(["smart-plug"]);

/** Портативні станції, що продаються комплектом із сонячним модулем. */
const POWERSTATION_WITH_MODULE = new Set(["c800"]);

/**
 * Підкатегорії товарів Anker — на випадок, коли під рукою тільки slug
 * (наприклад, старий кошик). Джерело — таблиця Package (category anker_product).
 */
const ANKER_SUBCATEGORY: Record<string, string> = {
  "sb2-e1600-ac": "balcony",
  "sb3-e2700-pro": "balcony",
  fs20: "panel",
  rs40p: "panel",
  rs50s: "panel",
  bp1600: "accessory",
  bp2700: "accessory",
  "schuko-cable": "accessory",
  "smart-meter": "accessory",
  "smart-plug": "accessory",
  "solar-cable": "accessory",
  bp3800: "powerstation",
  c1000: "powerstation",
  c800: "powerstation",
  f3000: "powerstation",
  f3800: "powerstation",
};

const kwpFromSlug = (slug: string): number | null => {
  const m = slug.match(/(\d+(?:[.,]\d+)?)\s*kw/i);
  return m ? Number(m[1].replace(",", ".")) : null;
};

export function vatClassOf(subject: VatSubject | string): VatClass {
  const s: VatSubject = typeof subject === "string" ? { slug: subject } : subject;
  const slug = String(s.slug || s.id || "").toLowerCase();
  const category = String(s.category || "").toLowerCase();
  const subcategory = String(s.subcategory || ANKER_SUBCATEGORY[slug] || "").toLowerCase();

  // Бізнес: юридична особа / комерційна будівля — пільга не застосовується.
  if (category === "business" || /^biznes-|business/.test(slug)) return "b2b";

  // Карпорти: у комплекті wallbox / DC-зарядка авто.
  if (category === "carport" || slug.startsWith("carport-")) return "std19";

  // Теплові насоси й опалення.
  if (category === "heatpumps" || category === "heating" || /^(daikin|vaillant)-/.test(slug)) return "std19";

  // Товари Anker.
  if (category === "anker_product" || subcategory) {
    if (subcategory === "balcony" || subcategory === "panel") return "pv0";
    if (subcategory === "accessory") return NON_PV_ACCESSORIES.has(slug) ? "std19" : "pv0";
    if (subcategory === "powerstation") {
      return POWERSTATION_WITH_MODULE.has(slug) || /solar\s?(modul|panel)/i.test(String(s.title || "")) ? "pv0" : "std19";
    }
  }

  // PV-установки для дому.
  if (category === "home" || /^(bazik|premium|anker-x1|anker-smart|dom-standard|dom-premium)/.test(slug)) {
    const kwp = kwpFromSlug(slug);
    return kwp !== null && kwp > PV0_MAX_KWP ? "b2b" : "pv0";
  }

  // Невідоме — консервативно 19 %: ціна для клієнта ніколи не занижена.
  return "std19";
}

/** Комплекти з частин різних класів (головна «Für Zuhause»: PV + тепловий насос). */
export const VAT_COMBO_PARTS: Record<string, string[]> = {
  "dom-heatpump": ["bazik-8kw", "vaillant-12kw"],
};

// ── Режим показу (перемикач «0 % (PV) | 19 %») ────────────────────────────

const MODE_KEY = "solimax_vat_mode";
export const VAT_NOTICE_KEY = "solimax_vat_notice_seen";

const readMode = (): VatMode => {
  try {
    return localStorage.getItem(MODE_KEY) === "std19" ? "std19" : "pv0";
  } catch {
    return "pv0";
  }
};

let currentMode: VatMode = typeof window === "undefined" ? "pv0" : readMode();
const listeners = new Set<() => void>();

export const getVatMode = (): VatMode => currentMode;

export function setVatMode(mode: VatMode): void {
  currentMode = mode;
  try {
    localStorage.setItem(MODE_KEY, mode);
  } catch {
    /* приватний режим — лишається в пам'яті */
  }
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export const useVatMode = (): VatMode => useSyncExternalStore(subscribe, getVatMode, getVatMode);

// ── Розрахунок показу ─────────────────────────────────────────────────────

export interface VatPart {
  netEur: number; // нетто за одиницю
  cls: VatClass;
  qty?: number; // кількість (кошик); брутто округлюється за одиницю, потім × qty
}

/** Що показуємо для однієї частини: нетто (0 % або b2b) чи брутто 19 %. */
export const shownEur = (netEur: number, cls: VatClass, mode: VatMode): number =>
  cls === "b2b" || (cls === "pv0" && mode === "pv0") ? netEur : grossEur(netEur);

export type VatKind = "zero" | "std" | "net" | "mixed" | "partNet";

export interface VatSummary {
  amount: number; // сума для показу
  kind: VatKind; // який підпис під ціною
  hasPv0: boolean; // чи є частина з правом на 0 % (тоді показуємо ⓘ)
  gross19: number; // та сама сума, якби PV-частини були з 19 %
  zeroAmount: number; // та сама сума, якби PV-частини були з 0 %
}

export function vatSummary(parts: VatPart[], mode: VatMode): VatSummary {
  let amount = 0;
  let gross19 = 0;
  let zeroAmount = 0;
  const rates = new Set<string>();
  for (const p of parts) {
    const q = p.qty ?? 1;
    amount += shownEur(p.netEur, p.cls, mode) * q;
    gross19 += shownEur(p.netEur, p.cls, "std19") * q;
    zeroAmount += shownEur(p.netEur, p.cls, "pv0") * q;
    rates.add(p.cls === "b2b" ? "net" : p.cls === "pv0" && mode === "pv0" ? "0" : "19");
  }
  let kind: VatKind;
  if (rates.size <= 1) kind = rates.has("net") ? "net" : rates.has("0") ? "zero" : "std";
  else kind = rates.has("net") ? "partNet" : "mixed";
  return { amount, kind, hasPv0: parts.some((p) => p.cls === "pv0"), gross19, zeroAmount };
}

// ── Тексти ────────────────────────────────────────────────────────────────

type VatLang = "de" | "en";
const lg = (lang?: string): VatLang => (lang === "en" ? "en" : "de");

const TEXT = {
  de: {
    zero: "inkl. 0 % MwSt.",
    std: "inkl. 19 % MwSt.",
    net: "netto zzgl. MwSt. · nur für Gewerbekunden",
    mixed: "inkl. MwSt. (PV 0 %, sonst 19 %)",
    partNet: "inkl. MwSt.; Gewerbeanteil netto zzgl. MwSt.",
    infoLabel: "Hinweis zur Umsatzsteuer",
    popZero:
      "Nullsteuersatz nach § 12 Abs. 3 UStG für Betreiber von PV-Anlagen auf oder in der Nähe von Wohngebäuden (bzw. begünstigten Gebäuden) bis 30 kWp. Nicht berechtigt? Preis inkl. 19 % MwSt.:",
    popZeroLink: "19 % für alle Preise anzeigen",
    popStd:
      "Angezeigt wird der Preis inkl. 19 % MwSt. Betreiber von PV-Anlagen bis 30 kWp auf oder in der Nähe von Wohngebäuden (bzw. begünstigten Gebäuden) zahlen nach § 12 Abs. 3 UStG 0 % MwSt.:",
    popStdLink: "0 % für PV-Preise anzeigen",
    switchLabel: "MwSt.:",
    switchZero: "0 % (PV)",
    switchStd: "19 %",
    notice: "Preise für PV-Anlagen inkl. 0 % MwSt. (§ 12 Abs. 3 UStG). Nicht berechtigt?",
    noticeLink: "19 % anzeigen",
    close: "Schließen",
    declaration:
      "Ich bestätige, dass ich Betreiber der PV-Anlage bin und die Voraussetzungen des § 12 Abs. 3 UStG erfüllt sind (Wohngebäude bzw. begünstigtes Gebäude, installierte Bruttoleistung laut Marktstammdatenregister max. 30 kWp).",
    declarationMissing: "Bitte bestätigen Sie die Voraussetzungen für den Nullsteuersatz oder wechseln Sie auf 19 % MwSt.",
  },
  en: {
    zero: "incl. 0% VAT",
    std: "incl. 19% VAT",
    net: "net excl. VAT · business customers only",
    mixed: "incl. VAT (PV 0%, other 19%)",
    partNet: "incl. VAT; business items net excl. VAT",
    infoLabel: "VAT information",
    popZero:
      "Zero VAT rate under § 12(3) UStG for operators of PV systems on or near residential buildings (or eligible buildings) up to 30 kWp. Not eligible? Price incl. 19% VAT:",
    popZeroLink: "Show 19% for all prices",
    popStd:
      "This price includes 19% VAT. Operators of PV systems up to 30 kWp on or near residential buildings (or eligible buildings) pay 0% VAT under § 12(3) UStG:",
    popStdLink: "Show 0% for PV prices",
    switchLabel: "VAT:",
    switchZero: "0% (PV)",
    switchStd: "19%",
    notice: "Prices for PV systems incl. 0% VAT (§ 12(3) UStG). Not eligible?",
    noticeLink: "Show 19%",
    close: "Close",
    declaration:
      "I confirm that I am the operator of the PV system and that the requirements of § 12(3) UStG are met (residential or eligible building, installed gross capacity per the Marktstammdatenregister max. 30 kWp).",
    declarationMissing: "Please confirm the requirements for the zero VAT rate or switch to 19% VAT.",
  },
} as const;

export const vatText = (lang?: string) => TEXT[lg(lang)];

export const vatLine = (kind: VatKind, lang?: string): string => vatText(lang)[kind];

// ── Підписи з каталогу ────────────────────────────────────────────────────
//
// Готовий DE-підпис («ab 10.020 € / 4 Stk. netto zzgl. MwSt.») розбираємо на
// префікс, суму й решту, прибираємо нетто-суфікс: ставку тепер каже окремий
// рядок під ціною.

const AMOUNT_RE = /(\d{1,3}(?:\.\d{3})+|\d+) €/;
const NET_SUFFIX_RE = /\s*(?:netto zzgl\. MwSt\.|net \+ VAT)\s*$/;

export interface ParsedLabel {
  before: string;
  netEur: number;
  after: string;
}

export function parseEurLabel(label: string | null | undefined): ParsedLabel | null {
  if (!label) return null;
  const clean = label.replace(NET_SUFFIX_RE, "");
  const m = clean.match(AMOUNT_RE);
  if (!m || m.index === undefined) return null;
  return {
    before: clean.slice(0, m.index),
    netEur: Number(m[1].replace(/\./g, "")),
    after: clean.slice(m.index + m[0].length),
  };
}

export const labelWithAmount = (p: ParsedLabel, eur: number): string => `${p.before}${formatEur(eur)}${p.after}`;
