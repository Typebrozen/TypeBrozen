// ======================================================
// Exam Configs
// ======================================================
// backspaceMode ke 4 possible values:
//   "full"              -> jitna chaho backspace karo
//   "none"              -> bilkul allowed nahi
//   "currentWordOnly"   -> sirf abhi wale word tak (RSMSSB, Rajasthan HC)
//   "currentPlusOneWord"-> current + 1 pichla word tak (UPSSSC)
//
// layouts: "inscript" = Mangal Inscript, "gail" = Mangal Remington GAIL,
//          "krutidev" = Kruti Dev 010 (Remington keys)
//
// scoreMethod:
//   "ssc"    -> SSC jaisa: galat shabd = 1 full mistake (shabd ke hisaab se kata jata hai)
//   "cpct"   -> CPCT: sirf SAHI shabd gine jate hain, galat shabd par koi deduction nahi
//   "rsmssb" -> purana RSMSSB hisaab
//
// passRule (optional): result screen par PASS/FAIL dikhane ke liye.
//   minNetWpm (zaroori), maxErrorPercentUR / maxErrorPercentOther (optional)
//
// ------------------------------------------------------
// VERIFIED (Dec 2026):
//   SSC CHSL  10 min · Hindi sirf Mangal font · 30 wpm · galat shabd = 1 full mistake
//             (SSC "Revised guidelines for evaluation of typing test" — ssc.gov.in)
//             Error limit UR 7% / baaki 10% ek secondary source se.
//   CPCT      15 min · Hindi 20 NWPM · Mangal Unicode, InScript ya Remington GAIL ·
//             backspace allowed · NWPM = sahi shabd / minute (galat shabd par deduction nahi).
//             (Official rulebook portal tak seedha nahi pahuncha — kai practice sites ek jaisa
//              batati hain; ek site alag formula batati hai.)
//   RRB NTPC  2026 me typist posts ka typing test HATA diya gaya (RBE 82/2026, 07.10.2026).
//             Ye entry sirf purane (2025) pattern ki practice ke liye hai.
//
// Baaki exams (UPSSSC, RSMSSB, BSSC, High Courts) abhi official notice se
// milana baaki hai — unke rules practice sites se liye gaye hain.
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