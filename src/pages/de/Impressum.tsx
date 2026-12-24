// solimax.de — Impressum (текст: src/content/de/impressum.md)
import LegalMarkdown from "../../components/LegalMarkdown";
import source from "../../content/de/impressum.md?raw";

export default function Impressum() {
  return <LegalMarkdown source={source} />;
}
