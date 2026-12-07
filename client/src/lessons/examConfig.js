// ======================================================
// Exam Configs
// ======================================================
// backspaceMode ke 4 possible values:
//   "full"              -> jitna chaho backspace karo (CPCT, BSSC, SSC CHSL, Patna/Allahabad HC)
//   "none"              -> bilkul allowed nahi (RRB NTPC)
//   "currentWordOnly"   -> sirf abhi wale word tak (RSMSSB, Rajasthan HC)
//   "currentPlusOneWord"-> current + 1 pichla word tak (UPSSSC)
//
// layouts: array hai kyunki kai exams 1+ layout allow karte hain.
//   1 layout  -> exam select karte hi seedha chapter list khulegi
//   2+ layout -> pehle "layout choose karo" screen aayega
//   "inscript" = Mangal (Unicode) Inscript
//   "gail"     = Mangal (Unicode) Remington GAIL
//   "krutidev" = Kruti Dev 010 / DevLys 010 (non-Unicode, Remington keys)
//
// contentCategories: contentBank.ts se kaunse paragraphs is exam
// ke liye dikhengi, category ke through.
//
// ------------------------------------------------------
// VERIFIED (Dec 2026) — har exam ka duration / backspace / layout kai alag
// sources (exam notices ko quote karne wali purani aur popular typing sites,
// MAP_IT FAQ, TypingHub jo notice ke para number deta hai) se milaya gaya.
// Phir bhi har exam ka OFFICIAL NOTIFICATION final hai — rules har bharti me
// badal sakte hain.
//
//  CPCT      15 min · backspace allowed ("unrestricted") · Remington GAIL ya Inscript (Unicode).
//  SSC CHSL  10 min · Hindi sirf MANGAL font (CHSL 2026 notice, 07.09.2026, para 13.9.13;
//            Kruti Dev ab non-qualification) · layout Inscript ya Remington GAIL.
//            Backspace: zyadatar sources "allowed" kehte hain (kuch purani sites "disabled").
//            SSC CGL ka typing test (DEST) sirf English hai, Steno me transcription hota hai —
//            isliye ye entry CHSL (LDC/JSA) ki hai.
//  RRB NTPC  10 min · backspace/delete band · Kruti Dev ya Mangal font; TCS iON par
//            Mangal ke saath Remington GAIL milta hai (Inscript nahi — 2 sources),
//            baaki sources layout confirm nahi karte.
//  UPSSSC    5 min · backspace current + 1 pichla word · Kruti Dev 010 (Remington) ya Mangal Inscript.
//  RSMSSB    15 min · backspace sirf current word (Space ke baad lock) · DevLys 010 /
//            Kruti Dev 010 font, Remington keys (Unicode GAIL nahi).
//  BSSC      10 min · backspace allowed · Mangal font, Inscript ya Remington GAIL.
//  High Court har court ka apna rule hai, isliye ab alag-alag entries hain:
//            Allahabad HC -> Mangal Inscript only; Patna HC -> Mangal Remington GAIL only;
//            Rajasthan HC -> Kruti Dev 010 (single-word backspace).
// ======================================================

export const EXAM_CONFIGS = {
  cpct: {
    label: "CPCT",
    fullName: "CPCT (MP Govt.)",
    durationSeconds: 15 * 60,
    backspaceMode: "full",
    layouts: ["gail", "inscript"],
    contentCategories: ["general", "revenue"],
    scoreMethod: "ssc",
  },
  ssc: {
    label: "SSC CHSL",
    fullName: "SSC CHSL (LDC / JSA) — Hindi typing",
    durationSeconds: 10 * 60,
    backspaceMode: "full",
    layouts: ["inscript", "gail"],
    contentCategories: ["general"],
    scoreMethod: "ssc",
  },
  rrbntpc: {
    label: "RRB NTPC",
    fullName: "Railway RRB NTPC (Junior Clerk / Typist)",
    durationSeconds: 10 * 60,
    backspaceMode: "none",
    layouts: ["krutidev", "gail"],
    contentCategories: ["railway", "general"],
    scoreMethod: "ssc",
  },
  upsssc: {
    label: "UPSSSC",
    fullName: "UPSSSC Junior Assistant",
    durationSeconds: 5 * 60,
    backspaceMode: "currentPlusOneWord",
    layouts: ["krutidev", "inscript"],
    contentCategories: ["general", "revenue"],
    scoreMethod: "ssc",
  },
  rsmssb: {
    label: "RSMSSB",
    fullName: "RSMSSB Informatics Assistant (Rajasthan)",
    durationSeconds: 15 * 60,
    backspaceMode: "currentWordOnly",
    layouts: ["krutidev"],
    contentCategories: ["revenue", "general"],
    scoreMethod: "rsmssb",
  },
  bssc: {
    label: "BSSC",
    fullName: "BSSC Inter Level (Bihar)",
    durationSeconds: 10 * 60,
    backspaceMode: "full",
    layouts: ["inscript", "gail"],
    contentCategories: ["general", "revenue"],
    scoreMethod: "ssc",
  },
  allahabadhc: {
    label: "Allahabad HC",
    fullName: "Allahabad High Court (Junior Assistant) / UP Courts",
    durationSeconds: 10 * 60,
    backspaceMode: "full",
    layouts: ["inscript"],
    contentCategories: ["court", "general"],
    scoreMethod: "ssc",
  },
  patnahc: {
    label: "Patna HC",
    fullName: "Patna High Court (Computer Operator-cum-Typist)",
    durationSeconds: 10 * 60,
    backspaceMode: "full",
    layouts: ["gail"],
    contentCategories: ["court", "general"],
    scoreMethod: "ssc",
  },
  rajasthanhc: {
    label: "Rajasthan HC",
    fullName: "Rajasthan High Court (LDC / JJA / Clerk Gr-II)",
    durationSeconds: 10 * 60,
    backspaceMode: "currentWordOnly",
    layouts: ["krutidev"],
    contentCategories: ["court", "general"],
    scoreMethod: "ssc",
  },
};