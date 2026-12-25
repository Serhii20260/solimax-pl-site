// src/components/CookieBanner.tsx
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useLanguage } from "../lib/LanguageContext";
import { IS_DE } from "../lib/site";

// «Cookie-Einstellungen» у футері solimax.de знову відкриває банер.
const COOKIE_SETTINGS_EVENT = "solimax:cookie-settings";
// eslint-disable-next-line react-refresh/only-export-components
export const openCookieSettings = () => window.dispatchEvent(new Event(COOKIE_SETTINGS_EVENT));

export default function CookieBanner() {
  const [visible, setVisible] = useState(false);
  const { t } = useLanguage();

  useEffect(() => {
    const consent = localStorage.getItem("cookie-consent");
    if (!consent) setVisible(true);
    const reopen = () => setVisible(true);
    window.addEventListener(COOKIE_SETTINGS_EVENT, reopen);
    return () => window.removeEventListener(COOKIE_SETTINGS_EVENT, reopen);
  }, []);

  if (!visible) return null;

  // solimax.de: смуга про ПДВ (components/Vat.tsx) чекає на вибір у цьому банері.
  const announce = () => {
    if (IS_DE) window.dispatchEvent(new Event("solimax:cookie-choice"));
  };

  const accept = () => {
    localStorage.setItem("cookie-consent", "accepted");
    setVisible(false);
    announce();
  };

  const decline = () => {
    localStorage.setItem("cookie-consent", "declined");
    setVisible(false);
    announce();
  };

  return (
    <div className="fixed bottom-4 left-4 right-4 z-[70]">
      <div className="mx-auto max-w-4xl rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl sm:p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="space-y-2 text-sm text-slate-700">
            <h2 className="text-base font-semibold text-slate-900">{t.cookieBannerTitle}</h2>
            <p className="leading-relaxed">
              {t.cookieBannerTextBeforePrivacy}{" "}
              <Link to={IS_DE ? "/datenschutz" : "/polityka-konfidentsiinosti"} className="font-medium text-yellow-700 underline underline-offset-2 hover:text-yellow-600">
                {t.cookieBannerPrivacyLink}
              </Link>{" "}
              {t.cookieBannerTextBetweenLinks}{" "}
              <Link to="/cookies" className="font-medium text-yellow-700 underline underline-offset-2 hover:text-yellow-600">
                {t.cookieBannerCookiesLink}
              </Link>
              .
            </p>
          </div>

          <div className="flex shrink-0 flex-col gap-2 sm:flex-row md:pt-7">
            <button
              onClick={decline}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              {t.cookieBannerDecline}
            </button>
            <button
              onClick={accept}
              className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              {t.cookieBannerAccept}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
