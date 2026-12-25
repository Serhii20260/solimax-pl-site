// src/lib/site.ts
//
// Єдина точка, де живе різниця між сайтами solimax.pl і solimax.de.
// Варіант обирається на збірці змінною VITE_SITE ('pl' за замовчуванням):
//
//   npm run build                 -> solimax.pl, base /pl/, API /pl-api
//   VITE_SITE=de npm run build    -> solimax.de, base /de/, API /de-api
//
// Без VITE_SITE усе поводиться рівно так, як до появи цього модуля.
// Константи статичні, тож Rollup викидає гілки іншого сайту зі збірки.

export type SiteId = "pl" | "de";

export const SITE: SiteId = import.meta.env.VITE_SITE === "de" ? "de" : "pl";
export const IS_DE = SITE === "de";
export const IS_PL = !IS_DE;

/** База шляху ('/pl/' або '/de/') — з vite.config.ts через import.meta.env.BASE_URL. */
export const BASE_URL: string = import.meta.env.BASE_URL;

/** Шлях до файлу з public/: asset('hero.webp') -> '/pl/hero.webp' | '/de/hero.webp'. */
export const asset = (file: string): string => `${BASE_URL}${file.replace(/^\/+/, "")}`;

/**
 * Базовий шлях API у продакшні. Для DE nginx має проксувати /de-api/ на той самий
 * бекенд, що й /pl-api/ (див. DEPLOY.md, розділ «solimax.de»).
 */
export const API_BASE_PROD = IS_DE ? "/de-api" : "/pl-api";

/**
 * solimax.de: тарифи для калькулятора (EUR/kWh). Модель калькулятора рахує в PLN,
 * тому CalculatorWizard переводить їх тим самим тестовим курсом, що й суми (money.ts).
 *  - elecPriceEurPerKwh: середня ціна електроенергії для домогосподарств, BDEW
 *    Strompreisanalyse 2026 — 37,3 ct/kWh (округлено до 0,37 €). Власної цифри немає.
 *  - exportCreditEurPerKwh: EEG-Einspeisevergütung Teileinspeisung ≤ 10 kWp
 *    (~7,8 ct/kWh у 2026; зменшується на 1 % кожні пів року).
 * На solimax.pl не використовується (там — польські значення в калькуляторі).
 */
export const ENERGY_DE = {
  elecPriceEurPerKwh: 0.37,
  exportCreditEurPerKwh: 0.078,
} as const;

/** Телефон, що показується як основний контакт. */
export const CONTACT_PHONE = IS_DE
  ? { display: "+48 71 811 20 11", tel: "+48718112011" } // ТИМЧАСОВИЙ тестовий номер для DE
  : { display: "+48 732 071 337", tel: "+48732071337" };

export const CONTACT_EMAIL = IS_DE ? "info@solimax.de" : "info@solimax.pl";
export const SITE_DOMAIN = IS_DE ? "solimax.de" : "solimax.pl";

/** Реквізити німецької фірми (Impressum, Datenschutz, AGB, Widerruf). */
export const COMPANY_DE = {
  name: "Solimax UG (haftungsbeschränkt)",
  street: "Kolonnenstraße 8",
  zipCity: "10827 Berlin",
  country: "Deutschland",
  managingDirector: "Yuliia Herasymliuk",
  registerCourt: "Amtsgericht Charlottenburg",
  registerNumber: "HRB 294537 B",
  vatId: "beantragt",
  phone: CONTACT_PHONE.display,
  phoneTel: CONTACT_PHONE.tel,
  email: "info@solimax.de",
  website: "https://solimax.de",
} as const;
