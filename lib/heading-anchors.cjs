function createStableHeadingId(prefix) {
  const occurrences = new Map();
  return heading => {
    const normalized = String(heading).normalize('NFC').trim().replace(/\s+/g, ' ');
    let hash = 2166136261;
    for (const character of normalized) {
      hash ^= character.codePointAt(0);
      hash = Math.imul(hash, 16777619);
    }
    const base = `${prefix}-h${(hash >>> 0).toString(36)}`;
    const occurrence = (occurrences.get(base) || 0) + 1;
    occurrences.set(base, occurrence);
    return occurrence === 1 ? base : `${base}-${occurrence}`;
  };
}

module.exports = { createStableHeadingId };
