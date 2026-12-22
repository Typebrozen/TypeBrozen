// ======================================================
// Exam Configs
// ======================================================
// backspaceMode ke 4 possible values:
//   "full"              -> jitna chaho backspace karo
//   "none"              -> bilkul allowed nahi
//   "currentWordOnly"   -> sirf abhi wale word tak (Space/Enter dabate hi pichla word lock)
//   "currentPlusOneWord"-> current + 1 pichla word tak (UPSSSC)
//
// layouts: "inscript" = Mangal Inscript, "gail" = Mangal Remington GAIL,
//          "krutidev" = Kruti Dev 010 (Remington keys; DevLys 010 ki keys bhi wahi hain)
//
// scoreMethod:
//   "ssc"       -> E = Full + 0.5 x Half; Net = (gross shabd - E) / minute; Error % bhi
//   "upsssc"    -> E = Full + 0.5 x Half; pehli `freeMistakes` maaf, uske baad har galti par `penaltyWords` shabd kate
//   "cpct"      -> sirf SAHI shabd gine jate hain, galat shabd par koi deduction nahi
//   "rssbMarks" -> RSSB LDC: marks = sahi shabd x marksPerWord (max `maxMarks`), qualify = `qualifyMarks`
//   "ahcMarks"  -> Allahabad HC: pehle `passageWords` shabd hi gine jate hain; marks = sahi shabd x marksPerWord
//   "rsmssb"    -> purana hisaab (ab koi exam use nahi karta)
//
// passRule (optional): result screen par PASS/FAIL dikhane ke liye.
//   minNetWpm (zaroori) + optional: maxErrorPercent (ek hi limit), ya
//   maxErrorPercentUR / maxErrorPercentOther (category ke hisaab se alag)
//
// ------------------------------------------------------
// VERIFIED (Dec 2026):
//   SSC CHSL  10 min · Hindi sirf Mangal · 30 wpm · Full = 1, Half = 0.5 (SSC guideline).
//             Error limit UR 7% / baaki 10% ek secondary source se.
//   CPCT      15 min · Hindi 20 NWPM · InScript ya GAIL · backspace allowed · sahi shabd / minute.
//   RRB NTPC  2026 me typist posts ka typing test HATA diya gaya (RBE 82/2026, 07.10.2026).
//   UPSSSC    5 min · Hindi 25 WPM · InScript ya Kruti Dev 010 · backspace current + 1 pichla word ·
//             E = F + 0.5 H; pehli 5 galtiyan maaf, uske baad har galti par 5 shabd.
//   RSSB LDC / Jr. Assistant (pehle RSMSSB)  10 min · DevLys/Kruti Dev 010 · 400 shabd ·
//             marks = sahi shabd x 0.0625 (25 me se) · qualify 9 marks · Space/Enter par pichla shabd lock.
//   RSSB Informatics Assistant  15 min · Hindi 20 CWPM · DevLys 010 (scoring par sources me takraav).
//   BSSC Inter Level  10 min · Hindi 30 WPM · Mangal: InScript ya GAIL · backspace allowed · Full/Half mistake.
//   BSSC Stenographer 10 min · Hindi 30 WPM (300 shabd) · Mangal, SIRF GAIL · typing me max 1.5% error.
//   Allahabad HC (Junior Assistant)  10 min · Hindi 25 WPM net · Mangal, SIRF InScript (notice me verbatim) ·
//             250 shabd ka paragraph · 25 marks · har galti = 1 FULL mistake (half nahi) = 0.1 mark ·
//             har bhasha me kam se kam 10/25 marks. Backspace ka rule saaf nahi mila.
//   Patna HC (Computer Operator-cum-Typist)  10 min · Hindi 30 WPM (300 shabd) · Mangal, SIRF Remington GAIL
//             (notice PHC/02/2026 me likha) · Hindi me kam se kam 85% accuracy. Backspace ka rule saaf nahi mila.
//   Rajasthan HC (LDC / JJA / JA)  Hindi speed test 5 min · SIRF Kruti Dev 010 · kam se kam 8,000 KDPH
//             (= 26.67 WPM) · backspace sirf maujooda shabd. Marks ka exact formula nahi mila.
// ======================================================

export const EXAM_CONFIGS = {
  ssc: {
    label: "SSC CHSL",
    fullName: "SSC CHSL (LDC / JSA) — Hindi typing",
    durationSeconds: 10 * 60,
    backspaceMode: "full",
    layouts: ["inscript", "gail"],
    contentCategories: ["general"],
    scoreMethod: "ssc",
    passRule: {
      minNetWpm: 30,
      maxErrorPercentUR: 7,
      maxErrorPercentOther: 10,
    },
  },
  rrbntpc: {
    label: "RRB NTPC (2025 pattern)",
    fullName: "RRB NTPC — पुराना pattern (2026 में typing test हटाया गया: RBE 82/2026)",
    durationSeconds: 10 * 60,
    backspaceMode: "none",
    layouts: ["krutidev", "gail"],
    contentCategories: ["railway", "general"],
    scoreMethod: "ssc",
  },
  cpct: {
    label: "CPCT",
    fullName: "CPCT (MP Govt.)",
    durationSeconds: 15 * 60,
    backspaceMode: "full",
    layouts: ["gail", "inscript"],
    contentCategories: ["general", "revenue"],
    scoreMethod: "cpct",
    passRule: {
      minNetWpm: 20,
    },
  },
  upsssc: {
    label: "UPSSSC",
    fullName: "UPSSSC Junior Assistant",
    durationSeconds: 5 * 60,
    backspaceMode: "currentPlusOneWord",
    layouts: ["krutidev", "inscript"],
    contentCategories: ["general", "revenue"],
    scoreMethod: "upsssc",
    scoring: {
      freeMistakes: 5,
      penaltyWords: 5,
    },
    passRule: {
      minNetWpm: 25,
    },
  },
  rsmssb: {
    label: "RSSB LDC / Jr. Assistant",
    fullName: "RSSB (Rajasthan, पहले RSMSSB) LDC Grade-II / Junior Assistant — Hindi speed test",
    durationSeconds: 10 * 60,
    backspaceMode: "currentWordOnly",
    layouts: ["krutidev"],
    contentCategories: ["revenue", "general"],
    scoreMethod: "rssbMarks",
    scoring: {
      marksPerWord: 0.0625,
      maxMarks: 25,
      qualifyMarks: 9,
    },
  },
  rssbia: {
    label: "RSSB Informatics Assistant",
    fullName: "RSSB (Rajasthan) Informatics Assistant — Hindi typing",
    durationSeconds: 15 * 60,
    backspaceMode: "currentWordOnly",
    layouts: ["krutidev"],
    contentCategories: ["revenue", "general"],
    scoreMethod: "cpct",
    passRule: {
      minNetWpm: 20,
    },
  },
  bssc: {
    label: "BSSC Inter Level",
    fullName: "BSSC Inter Level (Bihar) — LDC / Typist, Hindi typing",
    durationSeconds: 10 * 60,
    backspaceMode: "full",
    layouts: ["inscript", "gail"],
    contentCategories: ["general", "revenue"],
    scoreMethod: "ssc",
    passRule: {
      minNetWpm: 30,
    },
  },
  bsscsteno: {
    label: "BSSC Stenographer",
    fullName: "BSSC Stenographer / Steno-Typist Gr-III — Hindi typing (sirf GAIL)",
    durationSeconds: 10 * 60,
    backspaceMode: "full",
    layouts: ["gail"],
    contentCategories: ["general", "court"],
    scoreMethod: "ssc",
    passRule: {
      minNetWpm: 30,
      maxErrorPercent: 1.5,
    },
  },
  allahabadhc: {
    label: "Allahabad HC",
    fullName: "Allahabad High Court Junior Assistant — Hindi typing (sirf InScript)",
    durationSeconds: 10 * 60,
    backspaceMode: "full",
    layouts: ["inscript"],
    contentCategories: ["court", "general"],
    scoreMethod: "ahcMarks",
    scoring: {
      passageWords: 250,
      marksPerWord: 0.1,
      maxMarks: 25,
      qualifyMarks: 10,
    },
    passRule: {
      minNetWpm: 25,
    },
  },
  patnahc: {
    label: "Patna HC",
    fullName: "Patna High Court Computer Operator-cum-Typist — Hindi typing (sirf GAIL)",
    durationSeconds: 10 * 60,
    backspaceMode: "full",
    layouts: ["gail"],
    contentCategories: ["court", "general"],
    scoreMethod: "ssc",
    passRule: {
      minNetWpm: 30,
      maxErrorPercent: 15, // 85% accuracy chahiye = max 15% error
    },
  },
  rajasthanhc: {
    label: "Rajasthan HC",
    fullName: "Rajasthan High Court LDC / JJA / JA — Hindi speed test (Kruti Dev 010)",
    durationSeconds: 5 * 60,
    backspaceMode: "currentWordOnly",
    layouts: ["krutidev"],
    contentCategories: ["court", "general"],
    scoreMethod: "ssc",
    passRule: {
      minNetWpm: 26.67, // 8,000 KDPH = 26.67 WPM
    },
  },
};