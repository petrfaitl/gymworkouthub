import matter from 'gray-matter';
import { marked } from 'marked';
import { createInline } from '../src/templates/inline.js';
import { sportKeys } from '../src/sports.js';

export const META_KEYS = ['title', 'subtitle', 'sport', 'description', 'tags', 'duration', 'timerMinutes', 'facts'];
export const REQUIRED_META = ['title', 'sport', 'description'];

// Exercise fields, in the order they are written in the Markdown file.
export const EXERCISE_FIELDS = ['Sets', 'Load', 'Rest', 'Tag', 'Cue', 'Why', 'Equipment', 'Demo'];

const HTTPS_URL = /^https:\/\/[^\s<>"]+$/;
const FIELD_LINE = /^([A-Za-z]+):\s*(.*)$/s;

const plain = (text) => text.replace(/[*_`]/g, '').trim();

function distance(a, b) {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const temp = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = temp;
    }
  }
  return row[b.length];
}

const knownField = (key) => EXERCISE_FIELDS.find((f) => f.toLowerCase() === key.toLowerCase());
const similarField = (key) => EXERCISE_FIELDS.find((f) => distance(f.toLowerCase(), key.toLowerCase()) <= 1);

export function parseWorkout(markdown, { file = 'workout.md' } = {}) {
  const fail = (line, message) => {
    throw new Error(`${file}:${line}: ${message}`);
  };

  let parsed;
  try {
    parsed = matter(markdown);
  } catch (error) {
    throw new Error(`${file}:1: invalid front matter (${String(error.message).split('\n')[0]})`);
  }
  const data = parsed.data ?? {};
  const bodyOffset = markdown.split('\n').length - parsed.content.split('\n').length;
  const frontLines = markdown.split('\n').slice(0, bodyOffset);
  const keyLine = (key) => {
    const index = frontLines.findIndex((l) => l.startsWith(`${key}:`));
    return index === -1 ? 1 : index + 1;
  };

  if (Object.keys(data).length === 0) fail(1, 'missing front matter; start the file with --- title, sport and description ---');
  for (const key of Object.keys(data)) {
    if (!META_KEYS.includes(key)) fail(keyLine(key), `unknown front matter field "${key}"; allowed: ${META_KEYS.join(', ')}`);
  }
  for (const key of REQUIRED_META) {
    if (typeof data[key] !== 'string' || data[key].trim() === '') fail(keyLine(key), `front matter is missing required "${key}"`);
  }
  for (const key of ['subtitle', 'duration']) {
    if (data[key] !== undefined && typeof data[key] !== 'string') fail(keyLine(key), `"${key}" must be text`);
  }
  if (!sportKeys().includes(data.sport)) {
    fail(keyLine('sport'), `unknown sport "${data.sport}"; use ${sportKeys().join(', ')}`);
  }
  if (data.tags !== undefined && (!Array.isArray(data.tags) || data.tags.some((t) => typeof t !== 'string' || !t.trim()))) {
    fail(keyLine('tags'), '"tags" must be a list of words, e.g. tags: [Swimming, Youth]');
  }
  if (data.timerMinutes !== undefined && !(typeof data.timerMinutes === 'number' && data.timerMinutes > 0)) {
    fail(keyLine('timerMinutes'), '"timerMinutes" must be a positive number');
  }
  if (data.facts !== undefined) {
    const f = data.facts;
    if (f === null || typeof f !== 'object' || Array.isArray(f) || Object.values(f).some((v) => v === null || typeof v === 'object')) {
      fail(keyLine('facts'), '"facts" must be a list of "Name: value" pairs');
    }
  }

  const meta = {
    title: data.title.trim(),
    subtitle: data.subtitle?.trim() ?? '',
    sport: data.sport,
    description: data.description.trim(),
    tags: (data.tags ?? []).map((t) => t.trim()),
    duration: data.duration?.trim() ?? '',
    timerMinutes: data.timerMinutes ?? null,
    facts: Object.entries(data.facts ?? {}).map(([name, value]) => ({ name, value: String(value) })),
  };

  const rawInline = createInline();
  let line = 1;
  const inline = (text, at = line) => {
    try {
      return rawInline(text);
    } catch (error) {
      return fail(at, error.message);
    }
  };

  const workout = { meta, intro: [], sections: [], exerciseCount: 0 };
  let section = null;
  let item = null; // open ### heading: { title, line, fields, blocks }

  const closeItem = () => {
    if (!item) return;
    if (item.fields) {
      if (!item.fields.Sets) fail(item.line, `exercise "${item.title}" needs a "Sets" field (a ### without Sets is a note box and cannot use exercise fields)`);
      workout.exerciseCount += 1;
      const f = item.fields;
      section.blocks.push({
        type: 'exercise',
        n: workout.exerciseCount,
        id: `ex-${workout.exerciseCount}`,
        name: inline(item.title, item.line),
        nameText: plain(item.title),
        sets: inline(f.Sets.text, f.Sets.line),
        load: f.Load ? inline(f.Load.text, f.Load.line) : '',
        rest: f.Rest ? inline(f.Rest.text, f.Rest.line) : '',
        tag: f.Tag ? inline(f.Tag.text, f.Tag.line) : '',
        cue: f.Cue ? inline(f.Cue.text, f.Cue.line) : '',
        why: f.Why ? inline(f.Why.text, f.Why.line) : '',
        equipment: f.Equipment ? inline(f.Equipment.text, f.Equipment.line) : '',
        demoUrl: f.Demo ? f.Demo.text : '',
      });
    } else {
      if (item.blocks.length === 0) fail(item.line, `note box "${item.title}" is empty; add a paragraph or list, or give it a "Sets" field`);
      section.blocks.push({ type: 'note', title: inline(item.title, item.line), titleText: plain(item.title), blocks: item.blocks });
    }
    item = null;
  };

  const blockOf = (token, here) => {
    switch (token.type) {
      case 'paragraph':
        return { type: 'paragraph', html: inline(token.text, here) };
      case 'list':
        return {
          type: 'list',
          ordered: token.ordered,
          items: token.items.map((entry, i) => inline(entry.text.replace(/\n\s*/g, ' '), here + i)),
        };
      case 'blockquote': {
        const inner = token.tokens.filter((t) => t.type !== 'space');
        if (inner.length === 0) fail(here, 'empty blockquote');
        let offset = here;
        const blocks = inner.map((t) => {
          const b = t.type === 'paragraph' || t.type === 'list' ? blockOf(t, offset) : fail(offset, `a callout can only hold paragraphs and lists (found ${t.type})`);
          offset += t.raw.split('\n').length - 1;
          return b;
        });
        return { type: 'callout', blocks };
      }
      case 'table':
        return {
          type: 'table',
          headers: token.header.map((h) => plain(h.text)),
          rows: token.rows.map((cells, r) => cells.map((c) => inline(c.text, here + 2 + r))),
        };
      case 'html':
        return fail(here, 'raw HTML is not supported in workouts');
      default:
        return fail(here, `unsupported Markdown block "${token.type}"`);
    }
  };

  const readFields = (token, here) => {
    const fields = {};
    token.items.forEach((entry, i) => {
      const at = here + i;
      const match = FIELD_LINE.exec(entry.text.replace(/\n\s*/g, ' ').trim());
      const name = match && knownField(match[1]);
      if (!name) {
        const key = match ? match[1] : entry.text.trim().slice(0, 30);
        const hint = match && similarField(match[1]) ? ` (did you mean "${similarField(match[1])}"?)` : '';
        fail(at, `unknown exercise field "${key}"${hint}; allowed: ${EXERCISE_FIELDS.join(', ')}`);
      }
      if (fields[name]) fail(at, `field "${name}" is used twice`);
      const text = match[2].trim();
      if (text === '') fail(at, `field "${name}" is empty`);
      if (name === 'Demo' && !HTTPS_URL.test(text)) fail(at, `Demo must be a plain https:// link, but found "${text}"`);
      fields[name] = { text, line: at };
    });
    return fields;
  };

  // A list is an exercise field list when one item starts with a known field name,
  // or when its first item is a near-miss typo of one (e.g. "Set:"), so typos fail loudly.
  const NOT_TYPOS = ['tip', 'tips'];
  const isFieldList = (token) =>
    token.items.some((entry, i) => {
      const match = FIELD_LINE.exec(entry.text.trim());
      if (!match) return false;
      if (knownField(match[1])) return true;
      return i === 0 && match[1].length >= 3 && !NOT_TYPOS.includes(match[1].toLowerCase()) && Boolean(similarField(match[1]));
    });

  for (const token of marked.lexer(parsed.content)) {
    const here = line + bodyOffset;
    line += token.raw.split('\n').length - 1;
    if (token.type === 'space' || token.type === 'hr') continue;

    if (token.type === 'heading') {
      if (token.depth === 2) {
        closeItem();
        section = { id: `sec-${workout.sections.length + 1}`, title: plain(token.text), titleHtml: inline(token.text, here), blocks: [] };
        workout.sections.push(section);
        continue;
      }
      if (token.depth === 3) {
        if (!section) fail(here, 'a ### heading must sit under a ## section');
        closeItem();
        item = { title: plain(token.text), line: here, fields: null, blocks: [] };
        continue;
      }
      fail(here, `heading level ${token.depth} is not supported; use ## for sections and ### for exercises or notes`);
    }

    if (!section) {
      if (token.type === 'blockquote') {
        const inner = blockOf(token, here);
        inner.blocks.forEach((b) => b.type === 'paragraph' && workout.intro.push(b.html));
        continue;
      }
      if (token.type !== 'paragraph') fail(here, `only intro paragraphs may come before the first ## section (found ${token.type})`);
      workout.intro.push(inline(token.text, here));
      continue;
    }

    if (item) {
      const first = item.blocks.length === 0 && item.fields === null;
      if (token.type === 'list' && first && isFieldList(token)) {
        item.fields = readFields(token, here);
        continue;
      }
      if (item.fields && token.type === 'blockquote') {
        closeItem();
        section.blocks.push(blockOf(token, here));
        continue;
      }
      if (item.fields) fail(here, `exercise "${item.title}" can only contain its field list; move extra text into a note box`);
      item.blocks.push(blockOf(token, here));
      continue;
    }
    section.blocks.push(blockOf(token, here));
  }
  closeItem();

  if (workout.sections.length === 0) fail(1, 'the workout needs at least one ## section');
  for (const s of workout.sections) {
    if (s.blocks.length === 0) throw new Error(`${file}: section "${s.title}" is empty`);
  }
  if (workout.exerciseCount === 0) fail(1, 'the workout has no exercises; add a ### heading with a "- Sets:" line');
  return workout;
}
