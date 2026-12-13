import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { bannedTerms, violationsIn } from '../../js/ip-denylist.js';

const ROOT = process.cwd();
const SKIP_DIRS = new Set([
  'node_modules',
  '.git',
  'a11y-report',
  'playwright-report',
  'test-results',
  'blob-report',
  'coverage',
]);
const SKIP_FILES = new Set(['js/ip-denylist.js', 'package-lock.json']);
const TEXT_EXT = new Set(['.js', '.html', '.css', '.md', '.yml', '.yaml', '.json', '.txt', '.svg']);

function rel(full) {
  return path.relative(ROOT, full).split(path.sep).join('/');
}

function walk(dir, files) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, files);
    else if (TEXT_EXT.has(path.extname(entry.name).toLowerCase())) files.push(full);
  }
}

function scanRepository() {
  const files = [];
  walk(ROOT, files);
  const hits = [];
  for (const full of files) {
    const name = rel(full);
    if (SKIP_FILES.has(name)) continue;
    const text = fs.readFileSync(full, 'utf8');
    const found = new Set(violationsIn(text.replace(/\s+/g, ' ')));
    if (found.size === 0) continue;
    const reported = new Set();
    text.split('\n').forEach((line, index) => {
      for (const term of violationsIn(line)) {
        hits.push(`${name}:${index + 1} contains "${term}"`);
        reported.add(term);
      }
    });
    for (const term of found) {
      if (!reported.has(term)) hits.push(`${name}:1 contains "${term}"`);
    }
  }
  return hits;
}

describe('borrowed-name denylist', () => {
  it('lists each blocked phrase once, in lowercase, and the matcher can see it', () => {
    expect(bannedTerms.length).toBeGreaterThan(10);
    expect(new Set(bannedTerms).size).toBe(bannedTerms.length);
    const source = fs.readFileSync(path.join(ROOT, 'js/ip-denylist.js'), 'utf8');
    for (const term of bannedTerms) {
      expect(term, term).toBe(term.trim().toLowerCase());
      expect(term.length).toBeGreaterThanOrEqual(3);
      expect(violationsIn(source), term).toContain(term);
    }
  });

  it('flags a planted phrase and ignores a longer everyday word', () => {
    const term = bannedTerms[0];
    expect(violationsIn(`Hello\n${term} again`)).toContain(term);
    expect(violationsIn('The children read a book about kindness.')).toEqual([]);
    expect(violationsIn('My brother plays football in the browser.')).toEqual([]);
    expect(violationsIn('to cook something for too long')).toEqual([]);
  });

  it('fails the build when a blocked phrase reappears in the repository', () => {
    expect(scanRepository()).toEqual([]);
  });
});
