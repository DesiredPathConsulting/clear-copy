// Register-specific threshold configs for prose-check decision logic.
// Penalty multipliers are universal (em dashes are em dashes regardless of
// register). Threshold values vary because legal prose runs longer / denser
// / less readable than marketing prose, and the same draft should not get
// flagged identically in both registers.
//
// Default export is the legal config, preserving backwards compatibility
// with callers that don't specify a register.

export const LEGAL_THRESHOLDS = {
  // Sentence-length stdev: very uniform = AI tell
  STDEV_LOW_FAIL: 4.0,
  STDEV_LOW_WARN: 6.0,

  // Mean sentence length
  MEAN_HIGH_FAIL: 24,
  MEAN_HIGH_WARN: 22,
  MEAN_LOW: 10,         // legal prose runs long; sub-10 mean is suspect

  // Flesch reading ease
  FLESCH_LOW: 30,
  FLESCH_EXTREME: -10,
  BODY_FLESCH_MIN: 200,

  // Abstract-noun ratio (per 100 words)
  ABSTRACT_HIGH_EXTREME: 15,
  ABSTRACT_HIGH_FAIL: 7,
  ABSTRACT_HIGH_WARN: 5,

  // Penalty multipliers (universal; same across registers)
  PEN_LONG_SENTENCE: 2,
  PEN_PREP_CHAIN: 1,
  PEN_HEDGE: 3,
  PEN_REPEATED_SHAPE: 2,
  PEN_OPENER_VARIANCE: 5,
  PEN_VOCAB: 1,
  VOCAB_CAP: 10,
  PEN_CURLY: 1,
  CURLY_CAP: 3,

  // Verdict tier cutoffs
  PASS_MIN: 75,
  WARN_MIN: 50,
};

export const MARKETING_THRESHOLDS = {
  // Marketing prose has shorter, more varied sentences. The same stdev floor
  // applies (uniform = AI tell in any register).
  STDEV_LOW_FAIL: 4.0,
  STDEV_LOW_WARN: 6.0,

  // Marketing register runs shorter sentences. Legal "borderline" thresholds
  // become "definitely too long" here; marketing prose averaging > 18 starts
  // to drag, > 22 reads as legal.
  MEAN_HIGH_FAIL: 22,
  MEAN_HIGH_WARN: 18,
  MEAN_LOW: 7,          // hero / CTA / tile copy can run very short legitimately

  // Marketing should be more readable than legal. Flesch < 40 is a real flag
  // here, not a register artifact.
  FLESCH_LOW: 40,
  FLESCH_EXTREME: -10,
  BODY_FLESCH_MIN: 200,

  // Marketing prose carries less abstract-noun load than legal. Lower targets.
  ABSTRACT_HIGH_EXTREME: 12,
  ABSTRACT_HIGH_FAIL: 6,
  ABSTRACT_HIGH_WARN: 4,

  // Penalty multipliers (universal)
  PEN_LONG_SENTENCE: 2,
  PEN_PREP_CHAIN: 1,
  PEN_HEDGE: 3,
  PEN_REPEATED_SHAPE: 2,
  PEN_OPENER_VARIANCE: 5,
  PEN_VOCAB: 1,
  VOCAB_CAP: 10,
  PEN_CURLY: 1,
  CURLY_CAP: 3,

  // Verdict tier cutoffs
  PASS_MIN: 75,
  WARN_MIN: 50,
};

export const REGISTERS = {
  legal: LEGAL_THRESHOLDS,
  marketing: MARKETING_THRESHOLDS,
};

export function thresholdsFor(register) {
  if (!register) return LEGAL_THRESHOLDS;
  const config = REGISTERS[register];
  if (!config) {
    throw new Error(`Unknown register: ${register}. Known: ${Object.keys(REGISTERS).join(', ')}`);
  }
  return config;
}
