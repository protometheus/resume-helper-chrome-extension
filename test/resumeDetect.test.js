import test from 'node:test';
import assert from 'node:assert/strict';
import { looksLikeResume, resumeScore } from '../src/resumeDetect.js';

const RESUME = `Jane Doe
jane@example.com | 555-123-4567

Experience
Acme Corp, Engineer  Jan 2020 - Present
• Built APIs serving 2M requests a day
• Led a team of four engineers
Initech  2016 - 2019
• Reduced build time by 40 percent

Education
State University, BS Computer Science

Skills
Go, JavaScript, SQL`;

test('a resume scores above the threshold', () => {
  assert.equal(looksLikeResume(RESUME), true);
});

test('prose and short text are not resumes', () => {
  const prose = 'The quick brown fox jumps over the lazy dog. '.repeat(20);
  assert.equal(looksLikeResume(prose), false);
  assert.equal(resumeScore('Experience Education Skills'), 0);
  assert.equal(resumeScore(null), 0);
});
