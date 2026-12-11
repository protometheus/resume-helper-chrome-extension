const HEADINGS = /^\s*(work\s+)?(experience|education|skills|projects|summary|certifications)\s*:?\s*$/gim;
const DATE_RANGE = /\b((jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+)?(19|20)\d{2}\s*[-–—]\s*((19|20)\d{2}|present|current)/gi;
const EMAIL = /[\w.+-]+@[\w-]+\.[\w.]+/;
const PHONE = /(\+?\d[\d\s().-]{8,}\d)/;
const BULLET = /^\s*[•*\-–▪◦]\s+\S/gm;

export const RESUME_THRESHOLD = 5;

function count(text, regex) {
  return (text.match(regex) || []).length;
}

export function resumeScore(text) {
  if (typeof text !== 'string' || text.length < 200) return 0;
  const headings = Math.min(count(text, HEADINGS), 4);
  const dates = Math.min(count(text, DATE_RANGE), 3);
  const contact = EMAIL.test(text) || PHONE.test(text) ? 1 : 0;
  const lines = text.split('\n').filter((l) => l.trim()).length || 1;
  const bullets = count(text, BULLET) / lines >= 0.15 ? 1 : 0;
  return headings * 1.5 + dates + contact + bullets;
}

export function looksLikeResume(text) {
  return resumeScore(text) >= RESUME_THRESHOLD;
}
