const HEADINGS = new Set([
  'summary', 'professional summary', 'profile', 'objective', 'experience', 'work experience',
  'professional experience', 'employment history', 'work history', 'education', 'skills',
  'technical skills', 'projects', 'personal projects', 'certifications',
]);
const EDGES = /^[\s:|•*#=_-]+|[\s:|•*#=_-]+$/g;

function headingOf(line) {
  const name = line.split(':')[0].replace(EDGES, '').toLowerCase();
  return HEADINGS.has(name) ? name.charAt(0).toUpperCase() + name.slice(1) : '';
}

// The nearest section heading at or above the line holding the offset, or '' when there is none.
export function sectionAt(text, offset) {
  const end = text.indexOf('\n', offset);
  const lines = text.slice(0, end < 0 ? text.length : end).split('\n');
  for (let i = lines.length - 1; i >= 0; i -= 1) {
    const name = headingOf(lines[i]);
    if (name) return name;
  }
  return '';
}
