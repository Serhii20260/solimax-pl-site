// solimax.de — «Vertrag hier widerrufen» (Widerrufsfunktion, EU-RL 2023/2673, § 356a BGB).
//
// Відправка: той самий публічний ендпоінт лідів, що й форми контактів
// (POST {API}/consultant/lead), з source "widerruf_de" і даними в meta.
// Окремого ендпоінта для відкликання в бекенді немає. Підтвердження
// отримання клієнтові на e-mail (довготривалий носій) бекенд надсилає сам для
// source "widerruf_de" (solimax-pl-backend-site, services/widerrufConfirmation.js;
// стан — у Lead.meta.widerrufConfirmation). Окремого сховища відкликань немає —
// запис у таблиці Lead.
// Якщо запит не вдався, показуємо запасний варіант: лист на info@solimax.de
// з уже заповненим текстом.
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { apiUrl } from "../../lib/api";
import { COMPANY_DE } from "../../lib/site";

type Status = "idle" | "sending" | "done" | "error";

const inputClass =
  "w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 focus:border-yellow-500 focus:outline-none focus:ring-2 focus:ring-yellow-200";

export default function VertragWiderrufen() {
  const [name, setName] = useState("");
  const [orderNumber, setOrderNumber] = useState("");
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");
  const [receivedAt, setReceivedAt] = useState("");

  const declaration = `Hiermit widerrufe ich den von mir abgeschlossenen Vertrag (Bestell-/Vertragsnummer: ${orderNumber || "—"}).`;
  const mailto =
    `mailto:${COMPANY_DE.email}?subject=${encodeURIComponent(`Widerruf – Bestellung ${orderNumber}`)}` +
    `&body=${encodeURIComponent(`${declaration}\n\nName: ${name}\nE-Mail: ${email}\nDatum: ${new Date().toLocaleDateString("de-DE")}`)}`;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (!name.trim() || !orderNumber.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Bitte füllen Sie alle Felder aus und geben Sie eine gültige E-Mail-Adresse an.");
      return;
    }
    setStatus("sending");
    const now = new Date();
    try {
      const res = await fetch(apiUrl("/consultant/lead"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          phone: "",
          email: email.trim(),
          productType: "pv",
          packageName: "Widerruf",
          message: declaration,
          // Widerruf ist keine Einwilligung: die Verarbeitung beruht auf Art. 6 Abs. 1 lit. c DSGVO.
          consentRODO: false,
          source: "widerruf_de",
          meta: JSON.stringify({
            form: "widerruf",
            site: "de",
            orderNumber: orderNumber.trim(),
            declaredAt: now.toISOString(),
          }),
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setReceivedAt(now.toLocaleString("de-DE", { dateStyle: "medium", timeStyle: "short" }));
      setStatus("done");
    } catch {
      setStatus("error");
    }
  };

  return (
    <main className="bg-white text-slate-900 min-h-screen">
      <div className="mx-auto max-w-2xl px-6 py-16 md:py-20">
        <h1 className="text-3xl font-semibold mb-3">Vertrag hier widerrufen</h1>
        <p className="text-slate-600 mb-8">
          Hier können Sie den Widerruf eines mit der {COMPANY_DE.name} geschlossenen Vertrags erklären.
          Einzelheiten finden Sie in unserer{" "}
          <Link to="/widerrufsbelehrung" className="underline hover:no-underline">Widerrufsbelehrung</Link>.
        </p>

        {status === "done" ? (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 space-y-2" role="status">
            <p className="font-semibold text-emerald-900">Ihr Widerruf ist bei uns eingegangen.</p>
            <p className="text-sm text-emerald-900">
              Eingang: {receivedAt}. Bestell-/Vertragsnummer: {orderNumber}. Wir bestätigen Ihnen den Eingang
              zusätzlich an {email}.
            </p>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-5" noValidate>
            <div>
              <label htmlFor="wr-name" className="block text-sm font-medium text-slate-700 mb-1">Name *</label>
              <input id="wr-name" className={inputClass} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />
            </div>
            <div>
              <label htmlFor="wr-order" className="block text-sm font-medium text-slate-700 mb-1">Bestell- oder Vertragsnummer *</label>
              <input id="wr-order" className={inputClass} value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)} required />
            </div>
            <div>
              <label htmlFor="wr-email" className="block text-sm font-medium text-slate-700 mb-1">E-Mail-Adresse für die Eingangsbestätigung *</label>
              <input id="wr-email" type="email" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
            </div>
            <p className="text-sm text-slate-500">{declaration}</p>
            {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
            <button
              type="submit"
              disabled={status === "sending"}
              className="rounded-xl bg-slate-900 px-6 py-3 font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {status === "sending" ? "Wird gesendet…" : "Widerruf bestätigen"}
            </button>
            {status === "error" && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900" role="alert">
                Die Übermittlung ist leider fehlgeschlagen. Bitte senden Sie Ihren Widerruf per E-Mail:{" "}
                <a href={mailto} className="font-medium underline">Widerruf per E-Mail senden</a>{" "}
                (an {COMPANY_DE.email}).
              </div>
            )}
            <p className="text-xs text-slate-400">
              Ihre Angaben verarbeiten wir ausschließlich zur Bearbeitung Ihres Widerrufs
              (Art. 6 Abs. 1 lit. c DSGVO). Weitere Informationen: <Link to="/datenschutz" className="underline">Datenschutzerklärung</Link>.
            </p>
          </form>
        )}
      </div>
    </main>
  );
}
