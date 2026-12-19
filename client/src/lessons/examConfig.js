// ======================================================
// Exam Configs
// ======================================================
// backspaceMode ke 4 possible values:
//   "full"              -> jitna chaho backspace karo
//   "none"              -> bilkul allowed nahi (RRB NTPC)
//   "currentWordOnly"   -> sirf abhi wale word tak (RSMSSB, Rajasthan HC)
//   "currentPlusOneWord"-> current + 1 pichla word tak (UPSSSC)
//
// layouts: "inscript" = Mangal Inscript, "gail" = Mangal Remington GAIL,
//          "krutidev" = Kruti Dev 010 (Remington keys)
//
// passRule (optional): result screen par PASS/FAIL dikhane ke liye.
//   Abhi sirf SSC CHSL ke liye bhara hai. Baaki exams ke liye tab jodenge
//   jab unka official notice se milan ho jaye.
//
// ------------------------------------------------------
// SSC CHSL (verified Dec 2026):
//   - 10 min, Hindi 30 wpm (~9,000 key depressions/hour)
//   - Hindi sirf Mangal font (2026 notice, para 13.9.13.7 viii)
//   - Evaluation: SSC "Revised guidelines for evaluation of Typing Test" —
//     galat shabd = 1 full mistake
//   - Error limit: UR 7%, baaki 10% (ek secondary source se; official 2026 notice me
//     limit chhapi nahi hai) — result screen par "check official notice" likha hai
//   - Backspace: zyadatar sources "allowed" kehte hain
//
// Baaki exams (CPCT, RRB, UPSSSC, RSMSSB, BSSC, High Courts) abhi
// official notice se milana baaki hai — rules practice sites se liye gaye hain.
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
    passRule: {
      minNetWpm: 30,
      maxErrorPercentUR: 7,
      maxErrorPercentOther: 10,
    },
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