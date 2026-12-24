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
//   "mphcMarks" -> MP High Court (JJA / Assistant Gr-3): marks = maxMarks - 0.5 x (galat + chhoote shabd) - 0.1 x Backspace presses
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
//   Allahabad HC (Junior Assistant)  10 min · Hindi 25 WPM net · SIRF InScript · 250 shabd · 25 marks ·
//             har galti = 1 full mistake = 0.1 mark · har bhasha me kam se kam 10/25 marks.
//   Patna HC (Computer Operator-cum-Typist)  10 min · Hindi 30 WPM (300 shabd) · SIRF Remington GAIL ·
//             Hindi me kam se kam 85% accuracy.
//   Rajasthan HC (LDC / JJA / JA)  Hindi speed test 5 min · SIRF Kruti Dev 010 · kam se kam 8,000 KDPH
//             (= 26.67 WPM) · backspace sirf maujooda shabd. Marks ka exact formula nahi mila.
//   MP High Court JJA (2024 advt, 818/Exam/2024)  Hindi 300 shabd, 10 min, 40 marks · Mangal, Remington GAIL ·
//             evaluation CPCT criteria se · har galat/chhoota shabd 0.50 marks, har Backspace press 0.10 marks ·
//             backspace allowed (unrestricted) · fixed WPM / qualifying marks advertisement me nahi di gayi
//             (kuch sites 20/40 marks batati hain — notice se alag).
//   MP High Court Assistant Grade-3 (advt 614/2026, 1174 posts)  Hindi skill test ~350 shabd, 10 min, 50 marks ·
//             SIRF Remington GAIL · unrestricted mode (Delete/Arrow/Mouse band, sirf Backspace) ·
//             har galat/chhoota shabd 0.50 marks, har Backspace press 0.10 marks · skill test hi final merit tay karta hai ·
//             qualifying: UR/OBC 55% (27.5), EWS 49.5%, SC 45%, ST/PwD 40% (kai secondary sources se, notice se milayein).
//
// Delhi High Court JJA/Restorer (2026): sirf ENGLISH typing (35 WPM, 10 min, characters with space,
// 3% mistakes, qualifying) — Hindi typing nahi hai, isliye Hindi Exam Mode me nahi jodi gayi.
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
  mphcjja: {
    label: "MP High Court JJA",
    fullName: "MP High Court Junior Judicial Assistant — Hindi typing (sirf GAIL)",
    durationSeconds: 10 * 60,
    backspaceMode: "full",
    layouts: ["gail"],
    contentCategories: ["court", "general"],
    scoreMethod: "mphcMarks",
    scoring: {
      passageWords: 300,
      maxMarks: 40,
      perWrongWord: 0.5,
      perBackspace: 0.1,
    },
  },
  mphcag3: {
    label: "MP HC Assistant Gr-3",
    fullName: "MP High Court Assistant Grade-III (2026) — Hindi typing skill test (sirf GAIL)",
    durationSeconds: 10 * 60,
    backspaceMode: "full",
    layouts: ["gail"],
    contentCategories: ["court", "general"],
    scoreMethod: "mphcMarks",
    scoring: {
      passageWords: 350,
      maxMarks: 50,
      perWrongWord: 0.5,
      perBackspace: 0.1,
      qualifyMarks: 27.5, // UR / OBC: 55% of 50. Baaki categories result note me likhi hain
    },
  },
};