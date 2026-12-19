// ======================================================
// Content Resolver — category ke paragraphs ko sahi LAYOUT
// ke hisaab se resolve karta hai.
// ======================================================
// Content Bank mein sab kuch Unicode Hindi mein hai. Ye file
// wahi content leke, exam ke selected layout ke hisaab se
// display-ready text banati hai:
//   - "inscript" ya "gail" mode  -> Unicode text jaisa hai waisa
//   - "krutidev" mode            -> uni2kru() se convert karke
// ======================================================

import { CONTENT_BANK, ContentCategory, ContentEntry } from "./contentBank";
import { uni2kru } from "../engine/uni2kru";

export type ExamLayout = "inscript" | "gail" | "krutidev";

export interface ResolvedChapter {
  id: string;
  title: string;
  text: string; // display-ready — already sahi layout ke liye convert ho chuka
}

function toDisplayText(unicodeText: string, layout: ExamLayout): string {
  if (layout === "krutidev") {
    return uni2kru(unicodeText);
  }
  // inscript aur gail dono Unicode hi rakhte hain.
  return unicodeText;
}

// Chapter-list screen ke liye title: entry me title ho to wahi, warna pehle 5 shabd.
function titleFor(entry: ContentEntry, layout: ExamLayout): string {
  if (entry.title) return toDisplayText(entry.title, layout);
  const firstWords = entry.text.split(/\s+/).slice(0, 5).join(" ");
  return toDisplayText(firstWords, layout) + "...";
}

export function resolveChapters(
  categories: ContentCategory[],
  layout: ExamLayout
): ResolvedChapter[] {
  const matched = CONTENT_BANK.filter((entry) =>
    entry.categories.some((c) => categories.includes(c))
  );

  return matched.map((entry) => ({
    id: entry.id,
    title: titleFor(entry, layout),
    text: toDisplayText(entry.text, layout),
  }));
}