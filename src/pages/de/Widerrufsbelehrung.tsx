// solimax.de — Widerrufsbelehrung + Muster-Widerrufsformular (текст: src/content/de/widerrufsbelehrung.md)
import { Link } from "react-router-dom";
import LegalMarkdown from "../../components/LegalMarkdown";
import source from "../../content/de/widerrufsbelehrung.md?raw";

export default function Widerrufsbelehrung() {
  return (
    <LegalMarkdown source={source}>
      <div className="mt-10 rounded-2xl border border-slate-200 bg-slate-50 p-5">
        <p className="font-semibold text-slate-900">Widerruf online erklären</p>
        <p className="mt-1 text-sm">
          Sie können den Widerruf auch direkt über unsere Widerrufsfunktion erklären:{" "}
          <Link to="/vertrag-widerrufen" className="font-medium text-yellow-700 underline hover:text-yellow-600">
            Vertrag hier widerrufen
          </Link>
        </p>
      </div>
    </LegalMarkdown>
  );
}
