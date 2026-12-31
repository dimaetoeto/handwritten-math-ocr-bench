// Scoring that does not depend on how a formula was typed.

/** Brings LaTeX and plain text to one spelling: no spaces, no \\left, ASCII signs, \\frac{a}{b} as (a)/(b). */
export const normalize = (text) => {
  let t = String(text ?? '').replace(/\\left|\\right|\\displaystyle|\\[,;:! ]|\$/g, '').replace(/\s+/g, '');
  t = t.replace(/\\leq?(?![a-z])|≤/g, '<=').replace(/\\geq?(?![a-z])|≥/g, '>=').replace(/\\cdot|\\times|·|×/g, '*').replace(/[−–]/g, '-');
  for (let previous = ''; previous !== t;) {
    previous = t;
    t = t.replace(/\\d?frac\{([^{}]*)\}\{([^{}]*)\}/g, '($1)/($2)').replace(/\\sqrt\{([^{}]*)\}/g, 'sqrt($1)');
    t = t.replace(/([\^_])\{([^{}])\}/g, '$1$2').replace(/([\^_])\{([^{}]*)\}/g, '$1($2)');
  }
  return t;
};

/** Number of single-character edits between two strings. */
export const distance = (a, b) => {
  let row = Array.from({length: b.length + 1}, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next.push(Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)));
    row = next;
  }
  return row[b.length];
};

export const quantile = (values, q) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))];
};

/** A sample without a formula is correct only when the engine stays silent. */
export const judge = (sample, text) => {
  if (!sample.latex) return {exact: !String(text ?? '').trim(), edits: null};
  const edits = distance(normalize(text), normalize(sample.latex));
  return {exact: edits === 0, edits};
};
