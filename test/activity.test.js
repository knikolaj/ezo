import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { build, readDays } from '../scripts/activity.js';

const hours = (h, n) => Array.from({ length: 24 }, (_, i) => i === h ? n : 0);
const answer = (today, days) => ({ today, places: [{ id: 'house', open: true }, { id: 'yard', open: false }], days });

test('the page of notes keeps its text, and days stay after the server forgot them', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ezo-activity-')), page = path.join(dir, 'Ezo Activity.md'), data = path.join(dir, '_Ezo-data/ezo-daily.csv');
  try {
    build(dir, answer('2027-01-02', { '2027-01-01': { house: { friends: 0, guests: 7, hours: hours(9, 7) }, yard: { friends: 2, guests: 1, hours: hours(20, 3) } }, '2027-01-02': { yard: { friends: 1, guests: 0, hours: hours(8, 1) } } }), 'en', new Date(2027, 0, 2, 5, 0));
    const towns = fs.readFileSync(path.join(dir, '_Ezo-charts/ezo-daily-towns.svg'), 'utf8'); assert.match(towns, /1 Jan · friends: 2 · guests: 1/); assert.match(towns, /2 Jan · friends: 1 · guests: 0/);
    assert.match(fs.readFileSync(path.join(dir, '_Ezo-charts/ezo-weekly.svg'), 'utf8'), /week of 28 Dec · open town: 7 · friends’ towns: 3/); // today is not over and stays out
    fs.writeFileSync(page, fs.readFileSync(page, 'utf8') + '\nMy own words, updated: 2020-01-01\n');
    build(dir, answer('2027-01-03', { '2027-01-01': { yard: { friends: 0, guests: 1, hours: hours(20, 1) } } }), 'en', new Date(2027, 0, 3, 5, 0));
    const text = fs.readFileSync(page, 'utf8'); assert.match(text, /^---\nupdated: 2027-01-03\n/); assert.match(text, /taken 2027-01-03 05:00\./); assert.match(text, /My own words, updated: 2020-01-01/);
    const rows = readDays(fs.readFileSync(data, 'utf8')); assert.equal(rows['2027-01-01 house'].guests, 7); assert.equal(rows['2027-01-01 yard'].friends, 2); assert.equal(rows['2027-01-02 yard'].friends, 1);
    fs.appendFileSync(data, 'broken\n'); const before = fs.readFileSync(page, 'utf8'); assert.throws(() => build(dir, answer('2027-01-04', {})), /damaged/); assert.equal(fs.readFileSync(page, 'utf8'), before);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
