// src/components/LegalMarkdown.tsx
//
// Мінімальний рендер правових текстів solimax.de (src/content/de/*.md).
// Тексти — копії затверджених чернеток /opt/yadro-core/docs/sajt-de/*.md без
// прихованих приміток <!-- … -->. Підтримується рівно те, що в них є:
// # / ## заголовки, абзаци, **жирний**, списки «* », рядки «– », «---».
//
// Розрив рядка: у чернетках адреси й контакти записані короткими рядками
// (кожен — окремий рядок на сторінці), а довгі абзаци перенесені вручну на
// ~115 символах. Тому короткий рядок (< 70 символів) закінчується <br>, а
// довгий зливається з наступним пробілом.
//
// Заповнювачі у квадратних дужках великими літерами ([VOR SHOP-START …])
// підсвічуються жовтим — це незаповнені місця, а не текст для клієнта.
import type { ReactNode } from "react";

const SHORT_LINE = 70;

function inline(text: string, keyPrefix: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\*\*([^*]+)\*\*|(\[[A-ZÄÖÜ][A-ZÄÖÜ \-–,.]{3,}[^\]]*\])|(https:\/\/solimax\.de)|([\w.+-]+@[\w-]+\.[a-z]{2,})/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const key = `${keyPrefix}-${i++}`;
    if (m[1]) out.push(<strong key={key} className="font-semibold text-slate-900">{m[1]}</strong>);
    else if (m[2]) out.push(<mark key={key} className="bg-yellow-100 text-slate-800 rounded px-0.5">{m[2]}</mark>);
    else if (m[3]) out.push(<span key={key}>{m[3]}</span>);
    else if (m[4]) out.push(<a key={key} href={`mailto:${m[4]}`} className="underline hover:no-underline">{m[4]}</a>);
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

function paragraphLines(lines: string[], keyPrefix: string): ReactNode[] {
  const out: ReactNode[] = [];
  lines.forEach((raw, idx) => {
    const line = raw.trim();
    out.push(...inline(line, `${keyPrefix}-${idx}`));
    if (idx < lines.length - 1) {
      out.push(line.length < SHORT_LINE ? <br key={`${keyPrefix}-br-${idx}`} /> : " ");
    }
  });
  return out;
}

type Block =
  | { kind: "h1" | "h2"; text: string }
  | { kind: "p"; lines: string[] }
  | { kind: "ul"; items: string[][] }
  | { kind: "hr" };

function parse(md: string): Block[] {
  const blocks: Block[] = [];
  const chunks = md.replace(/\r\n/g, "\n").split(/\n\s*\n/);
  for (const chunk of chunks) {
    const lines = chunk.split("\n").filter((l) => l.trim() !== "");
    if (lines.length === 0) continue;
    if (lines.length === 1 && /^---+$/.test(lines[0].trim())) { blocks.push({ kind: "hr" }); continue; }
    if (lines[0].startsWith("# ")) { blocks.push({ kind: "h1", text: lines[0].slice(2).trim() }); lines.shift(); }
    else if (lines[0].startsWith("## ")) { blocks.push({ kind: "h2", text: lines[0].slice(3).trim() }); lines.shift(); }
    if (lines.length === 0) continue;
    if (lines[0].startsWith("* ")) {
      const items: string[][] = [];
      for (const l of lines) {
        if (l.startsWith("* ")) items.push([l.slice(2)]);
        else if (items.length) items[items.length - 1].push(l);
      }
      blocks.push({ kind: "ul", items });
    } else {
      blocks.push({ kind: "p", lines });
    }
  }
  return blocks;
}

export default function LegalMarkdown({ source, children }: { source: string; children?: ReactNode }) {
  const blocks = parse(source);
  return (
    <main className="bg-white text-slate-900 min-h-screen">
      <div className="mx-auto max-w-3xl px-6 py-16 md:py-20">
        <article className="space-y-5 text-slate-700 leading-relaxed">
          {blocks.map((b, i) => {
            const key = `b${i}`;
            switch (b.kind) {
              case "h1":
                return <h1 key={key} className="text-3xl font-semibold text-slate-900 mb-6">{b.text}</h1>;
              case "h2":
                return <h2 key={key} className="text-lg font-semibold text-slate-900 pt-4">{b.text}</h2>;
              case "hr":
                return <hr key={key} className="border-slate-100" />;
              case "ul":
                return (
                  <ul key={key} className="list-disc pl-6 space-y-2">
                    {b.items.map((it, j) => <li key={`${key}-${j}`}>{paragraphLines(it.map((l) => l.trim()).join(" ").split("\n"), `${key}-${j}`)}</li>)}
                  </ul>
                );
              default:
                return <p key={key}>{paragraphLines(b.lines, key)}</p>;
            }
          })}
          {children}
        </article>
      </div>
    </main>
  );
}
