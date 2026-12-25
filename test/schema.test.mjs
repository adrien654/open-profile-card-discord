// Profile validation (shared by the server and the browser). Run: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeProfile, safeUrl, parseSpotify, parseLyrics, defaultProfile } from '../public/js/schema.js';

const withSection = (type, data) => ({ ...defaultProfile('x'), sections: [{ id: 'block01', type, on: true, data }] });
const section = (p, opts) => sanitizeProfile(p, 'x', null, opts).sections[0].data;

test('safeUrl: accepted, completed or refused addresses', () => {
  assert.equal(safeUrl('https://a.com/b'), 'https://a.com/b');
  assert.equal(safeUrl('my-site.com/me'), 'https://my-site.com/me');
  assert.equal(safeUrl('mailto:a@b.com'), 'mailto:a@b.com');
  for (const bad of ['', '  ', 'example', 'javascript:alert(1)', 'data:text/html,x', 'https://u:p@a.com', 'a@b.com', null, 3]) assert.equal(safeUrl(bad), '', String(bad));
});

test('quiz: the right answer follows the list when an empty answer is left out', () => {
  const p = withSection('quiz', { questions: [{ q: 'Q', options: ['', 'A', 'B'], answer: 1 }, { q: 'Q2', options: ['A', 'B', ''], answer: 2 }] });
  assert.deepEqual(section(p).questions, [{ q: 'Q', options: ['A', 'B'], answer: 0 }]); // Q2: empty right answer, unfinished question
  assert.equal(section(p, { drafts: true }).questions.length, 2);
});

test('poll: each answer keeps its number', () => {
  assert.deepEqual(section(withSection('poll', { question: 'Q', options: ['A', 'B', 'C'] })).ids, [0, 1, 2]); // old format
  assert.deepEqual(section(withSection('poll', { question: 'Q', options: ['A', '', 'C'], ids: [0, 1, 7] })), { question: 'Q', options: ['A', 'C'], ids: [0, 7] });
  const { ids } = section(withSection('poll', { question: 'Q', options: ['A', 'B', 'C'], ids: [5, 5, 'x'] }));
  assert.equal(new Set(ids).size, 3);
});

test('drafts: kept for the owner, left out for visitors', () => {
  const p = { ...defaultProfile('x'), links: [{ id: 'link01', kind: 'app', app: 'github', url: '', label: 'Me' }, { id: 'link02', kind: 'custom', url: 'not an address', label: 'Site' }] };
  assert.equal(sanitizeProfile(p, 'x').links.length, 0);
  assert.deepEqual(sanitizeProfile(p, 'x', null, { drafts: true }).links.map((l) => l.url), ['', 'not an address']);
});

test('an invalid profile becomes a complete profile', () => {
  for (const bad of [null, [], 'x', 3, { card: null, links: 'x', sections: [null, { type: 'unknown' }] }]) {
    const p = sanitizeProfile(bad, 'me');
    assert.equal(p.v, 1); assert.equal(p.name, 'me'); assert.deepEqual(p.sections, []);
    assert.deepEqual(sanitizeProfile(p, 'me'), p); // stable
  }
});

test('Spotify and lyrics', () => {
  const id = '4aawyAB9vmqN3uQ7FjRGTy';
  for (const s of [`https://open.spotify.com/intl-fr/album/${id}?si=1`, `spotify:album:${id}`, `<iframe src="https://open.spotify.com/embed/album/${id}"></iframe>`]) assert.deepEqual(parseSpotify(s), { type: 'album', id });
  assert.equal(parseSpotify('https://example.com'), null);
  assert.deepEqual(parseLyrics('[00:12.5] b\nno time\n[00:01] a'), [{ t: 1000, line: 'a' }, { t: 12500, line: 'b' }]);
});
