// src/components/Vat.tsx
//
// Показ ПДВ на solimax.de (див. src/lib/vat.ts). На solimax.pl ці компоненти
// не рендеряться: кожне місце виклику загорнуте в IS_DE.
/* eslint-disable react-refresh/only-export-components */
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useLanguage } from "../lib/LanguageContext";
import { formatEur, plnToEur } from "../lib/money";
import { PRICES } from "../lib/prices.generated";
import { cartItemVat, normalizeCartPrice, type CartItem } from "../lib/CartContext";
import {
  VAT_COMBO_PARTS,
  VAT_NOTICE_KEY,
  labelWithAmount,
  parseEurLabel,
  setVatMode,
  shownEur,
  useVatMode,
  vatClassOf,
  vatLine,
  vatSummary,
  vatText,
  type VatClass,
  type VatPart,
  type VatSubject,
  type VatSummary,
} from "../lib/vat";

const stop = (e: MouseEvent) => {
  e.preventDefault();
  e.stopPropagation();
};

// ── ⓘ з поповером ─────────────────────────────────────────────────────────

export function VatInfo({ summary, render }: { summary: VatSummary; render: (eur: number) => string }) {
  const { language } = useLanguage();
  const mode = useVatMode();
  const tx = vatText(language);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number }>({ top: 0, left: 0 });
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const popRef = useRef<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    if (!open || !btnRef.current) return;
    const r = btnRef.current.getBoundingClientRect();
    const width = 288;
    const left = Math.max(8, Math.min(r.left - 16, window.innerWidth - width - 8));
    setPos({ top: r.bottom + 6, left });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      const t = e.target as Node;
      if (popRef.current?.contains(t) || btnRef.current?.contains(t)) return;
      setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const hide = () => setOpen(false);
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", esc);
    window.addEventListener("scroll", hide, { passive: true });
    window.addEventListener("resize", hide);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", esc);
      window.removeEventListener("scroll", hide);
      window.removeEventListener("resize", hide);
    };
  }, [open]);

  const zeroMode = mode === "pv0";

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        aria-label={tx.infoLabel}
        aria-expanded={open}
        data-vat-info
        onClick={(e) => {
          stop(e);
          setOpen((v) => !v);
        }}
        className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-slate-400 text-[10px] font-semibold leading-none text-slate-500 hover:border-slate-700 hover:text-slate-800"
      >
        i
      </button>
      {open &&
        createPortal(
          <div
            ref={popRef}
            role="dialog"
            data-vat-popover
            onClick={(e) => e.stopPropagation()}
            style={{ position: "fixed", top: pos.top, left: pos.left, width: 288 }}
            className="z-[80] rounded-xl border border-slate-200 bg-white p-3 text-left text-xs font-normal leading-relaxed text-slate-600 shadow-xl"
          >
            <p>
              {zeroMode ? tx.popZero : tx.popStd}{" "}
              <span className="font-semibold text-slate-900 whitespace-nowrap">
                {render(zeroMode ? summary.gross19 : summary.zeroAmount)}
              </span>
            </p>
            <button
              type="button"
              onClick={(e) => {
                stop(e);
                setVatMode(zeroMode ? "std19" : "pv0");
                setOpen(false);
              }}
              className="mt-2 font-medium text-yellow-700 underline underline-offset-2 hover:text-yellow-600"
            >
              {zeroMode ? tx.popZeroLink : tx.popStdLink}
            </button>
          </div>,
          document.body,
        )}
    </>
  );
}

// ── Підпис ставки під ціною ───────────────────────────────────────────────

export function VatLine({
  summary,
  render,
  className = "",
}: {
  summary: VatSummary;
  render: (eur: number) => string;
  className?: string;
}) {
  const { language } = useLanguage();
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-normal text-slate-500 ${className}`} data-vat-line>
      {vatLine(summary.kind, language)}
      {summary.hasPv0 && <VatInfo summary={summary} render={render} />}
    </span>
  );
}

// ── Ціна з каталогу (готовий підпис) ──────────────────────────────────────

type PriceProps = {
  label: string | null | undefined;
  subject?: VatSubject | string;
  cls?: VatClass;
  /** Для комплектів (VAT_COMBO_PARTS): частини з різними ставками. */
  comboSlug?: string;
  className?: string;
  wrapClassName?: string;
  lineClassName?: string;
  as?: "div" | "p" | "span";
  extra?: ReactNode;
};

function comboParts(slug: string): VatPart[] | null {
  const parts = VAT_COMBO_PARTS[slug];
  if (!parts) return null;
  const out: VatPart[] = [];
  for (const s of parts) {
    const netto = PRICES[s]?.netto;
    if (typeof netto !== "number") return null;
    out.push({ netEur: plnToEur(netto), cls: vatClassOf(s) });
  }
  return out;
}

export function VatPrice({
  label,
  subject,
  cls,
  comboSlug,
  className,
  wrapClassName = "",
  lineClassName = "",
  as: Tag = "div",
  extra,
}: PriceProps) {
  const mode = useVatMode();
  const parsed = parseEurLabel(label);
  if (!parsed) return label ? <Tag className={className}>{label}</Tag> : null;

  const parts: VatPart[] = (comboSlug && comboParts(comboSlug)) || [
    { netEur: parsed.netEur, cls: cls ?? vatClassOf(subject ?? "") },
  ];
  const summary = vatSummary(parts, mode);
  const render = (eur: number) => labelWithAmount(parsed, eur);

  return (
    <div className={`flex flex-col ${wrapClassName}`} data-vat-price>
      <Tag className={className}>{render(summary.amount)}</Tag>
      <VatLine summary={summary} render={render} className={lineClassName} />
      {extra}
    </div>
  );
}

/** Підпис для кошика: «1.630 € / 4 Stk.» без нетто-суфікса, сума за поточним режимом. */
export function vatLabelText(label: string, cls: VatClass, mode: ReturnType<typeof useVatMode>): string {
  const parsed = parseEurLabel(label);
  if (!parsed) return label;
  return labelWithAmount(parsed, vatSummary([{ netEur: parsed.netEur, cls }], mode).amount);
}

export const renderEur = (eur: number) => formatEur(eur);

// ── Перемикач «MwSt.: 0 % (PV) | 19 %» ────────────────────────────────────

export function VatModeSwitch({ className = "" }: { className?: string }) {
  const { language } = useLanguage();
  const mode = useVatMode();
  const tx = vatText(language);
  const btn = (active: boolean) =>
    `rounded-full px-2 py-1 text-xs font-medium transition-colors ${
      active ? "bg-slate-900 text-white" : "text-slate-500 hover:text-slate-900"
    }`;
  return (
    <div
      className={`flex items-center gap-1 rounded-full border border-slate-200 bg-white py-1 pl-2.5 pr-1 ${className}`}
      role="group"
      aria-label={tx.switchLabel}
      data-vat-switch
    >
      <span className="text-xs text-slate-500">{tx.switchLabel}</span>
      <button type="button" aria-pressed={mode === "pv0"} onClick={() => setVatMode("pv0")} className={btn(mode === "pv0")}>
        {tx.switchZero}
      </button>
      <button type="button" aria-pressed={mode === "std19"} onClick={() => setVatMode("std19")} className={btn(mode === "std19")}>
        {tx.switchStd}
      </button>
    </div>
  );
}

// ── Одноразова смуга внизу ────────────────────────────────────────────────
//
// З'являється лише ПІСЛЯ вибору в cookie-банері (щоб не накладатись на нього)
// і лише раз: закриття або перемикання на 19 % запам'ятовується.

export const COOKIE_CHOICE_EVENT = "solimax:cookie-choice";

export function VatNotice() {
  const { language } = useLanguage();
  const tx = vatText(language);
  const seen = () => {
    try {
      return Boolean(localStorage.getItem(VAT_NOTICE_KEY));
    } catch {
      return true;
    }
  };
  const cookieDone = () => {
    try {
      return Boolean(localStorage.getItem("cookie-consent"));
    } catch {
      return true;
    }
  };
  const mode = useVatMode();
  const [visible, setVisible] = useState(() => !seen() && cookieDone());

  useEffect(() => {
    const onChoice = () => setVisible(!seen());
    window.addEventListener(COOKIE_CHOICE_EVENT, onChoice);
    return () => window.removeEventListener(COOKIE_CHOICE_EVENT, onChoice);
  }, []);

  // Хто вже вибрав 19 %, тому підказка «19 % anzeigen» не потрібна.
  if (!visible || mode === "std19") return null;

  const dismiss = () => {
    try {
      localStorage.setItem(VAT_NOTICE_KEY, "1");
    } catch {
      /* ignore */
    }
    setVisible(false);
  };

  return (
    <div className="fixed inset-x-0 bottom-0 z-[60] border-t border-slate-200 bg-white/95 backdrop-blur" data-vat-notice>
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2 text-xs text-slate-600">
        <p className="flex-1">
          {tx.notice}{" "}
          <button
            type="button"
            onClick={() => {
              setVatMode("std19");
              dismiss();
            }}
            className="font-medium text-yellow-700 underline underline-offset-2 hover:text-yellow-600"
          >
            → {tx.noticeLink}
          </button>
        </p>
        <button
          type="button"
          onClick={dismiss}
          aria-label={tx.close}
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  );
}

// ── Кошик ─────────────────────────────────────────────────────────────────

export function useCartVat(cart: CartItem[]) {
  const mode = useVatMode();
  const parts: VatPart[] = [];
  for (const item of cart) {
    const price = normalizeCartPrice(item.price);
    if (price !== null) parts.push({ netEur: price, cls: cartItemVat(item), qty: item.quantity });
  }
  const summary = vatSummary(parts, mode);
  const unit = (item: CartItem): number | null => {
    const price = normalizeCartPrice(item.price);
    return price === null ? null : shownEur(price, cartItemVat(item), mode);
  };
  const unitLabel = (item: CartItem): string => vatLabelText(item.priceDisplay, cartItemVat(item), mode);
  const hasPv0 = cart.some((i) => cartItemVat(i) === "pv0");
  return { mode, summary, unit, unitLabel, hasPv0 };
}

/** Підсумок кошика: сума за режимом, підпис ставки, перемикач. */
export function CartVatTotal({
  cart,
  label,
  amountClassName,
  labelClassName,
}: {
  cart: CartItem[];
  label: string;
  amountClassName: string;
  labelClassName: string;
}) {
  const { summary } = useCartVat(cart);
  return (
    <div className="space-y-2" data-vat-cart-total>
      <div className="flex justify-between items-start gap-3">
        <span className={labelClassName}>{label}</span>
        <div className="flex flex-col items-end">
          <span className={amountClassName}>{formatEur(summary.amount)}</span>
          <VatLine summary={summary} render={renderEur} />
        </div>
      </div>
      <div className="flex justify-end">
        <VatModeSwitch />
      </div>
    </div>
  );
}
