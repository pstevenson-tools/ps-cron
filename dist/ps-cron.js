/*! ps-cron 1.0.0 | (c) 2026 Peter Stevenson | MIT License | https://app.p-stevenson.com/dev-tools/schedule-explainer/ */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make();
  else root.PSCron = make();
})(typeof self !== 'undefined' ? self : this, function () {
'use strict';
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const NICK = { '@yearly': '0 0 1 1 *', '@annually': '0 0 1 1 *', '@monthly': '0 0 1 * *', '@weekly': '0 0 * * 0', '@daily': '0 0 * * *', '@midnight': '0 0 * * *', '@hourly': '0 * * * *' };
const FIELDS = [
  { name: 'minute', min: 0, max: 59 }, { name: 'hour', min: 0, max: 23 }, { name: 'day of the month', min: 1, max: 31 },
  { name: 'month', min: 1, max: 12, words: MONTHS }, { name: 'day of the week', min: 0, max: 7, words: DAYS },
];
const bad = (text, field) => Object.assign(new Error(text), { field });
const list = (a, and = 'and') => (a.length < 2 ? a.join('') : a.length === 2 ? a.join(` ${and} `) : `${a.slice(0, -1).join(', ')} ${and} ${a[a.length - 1]}`);
const nth = (n) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'}`;

function readField(text, i, sundayIsOne) {
  const f = FIELDS[i], set = new Set(), special = [];
  const num = (s) => {
    let n;
    if (/^\d+$/.test(s)) n = +s;
    else {
      const at = f.words && /^[a-z]{3,}$/i.test(s) ? f.words.findIndex((w) => w.toLowerCase().startsWith(s.toLowerCase())) : -1;
      if (at < 0) throw bad(`“${s}” isn’t a ${f.name}. Use ${f.min} to ${f.max}${f.words ? `, or a name like ${f.words[1].slice(0, 3)}` : ''}.`, i);
      return i === 3 ? at + 1 : at;
    }
    if (i === 4 && sundayIsOne) { if (n < 1 || n > 7) throw bad(`On Cloudflare, days run from 1 for Sunday to 7 for Saturday, so ${n} won’t work.`, i); return n - 1; }
    if (n < f.min || n > f.max) throw bad(`${n} is out of range. The ${f.name} goes from ${f.min} to ${f.max}.`, i);
    return n;
  };
  for (const part of text.split(',')) {
    if (!part) throw bad(`There’s an empty spot around a comma in the ${f.name}.`, i);
    let m;
    if (i === 2 && /^L$/i.test(part)) { special.push({ last: true }); continue; }
    if (i === 2 && /^LW$/i.test(part)) { special.push({ last: true, work: true }); continue; }
    if (i === 2 && (m = /^(\d+)W$/i.exec(part))) { special.push({ near: num(m[1]) }); continue; }
    if (i === 4 && (m = /^(\w+)#([1-5])$/.exec(part))) { special.push({ day: num(m[1]) % 7, nth: +m[2] }); continue; }
    if (i === 4 && (m = /^(\d|[a-z]{3})L$/i.exec(part))) { special.push({ day: num(m[1]) % 7, nth: 0 }); continue; }
    const [range, step, more] = part.split('/');
    if (more !== undefined || (step !== undefined && !/^[1-9]\d*$/.test(step))) throw bad(`“${part}” isn’t right. A step looks like */15.`, i);
    let from = f.min, to = i === 4 ? 6 : f.max;
    if (range !== '*' && range !== '?') {
      const ends = range.split('-');
      if (ends.length > 2) throw bad(`“${range}” has too many dashes. A range looks like 9-17.`, i);
      from = num(ends[0]);
      to = ends.length === 2 ? num(ends[1]) : step ? (i === 4 ? 6 : f.max) : from;
      if (to < from) {
        if (i === 4 && to === 0) to = 7;
        else throw bad(`${range} runs backward. Write it as two ranges, like ${range.split('-')[0]}-${i === 4 ? 6 : f.max},${f.min}-${range.split('-')[1]}.`, i);
      }
    }
    for (let n = from; n <= to; n += +(step || 1)) set.add(i === 4 ? n % 7 : n);
  }
  return { text, any: /^[*?]$/.test(text), star: /^[*?]/.test(text), values: [...set].sort((a, b) => a - b), special };
}

/**
 * Reads a cron schedule. Throws an error with a plain message, and `field` (0 to 4) for the part that's wrong.
 * sundayIsOne: true for Cloudflare, which counts days from 1 for Sunday. Most others use 0 for Sunday.
 */
function readCron(text, { sundayIsOne = false } = {}) {
  const clean = String(text).trim();
  if (/^@reboot$/i.test(clean)) throw bad('@reboot runs once each time the server starts, so it has no times to show.', -1);
  const parts = (NICK[clean.toLowerCase()] || clean).split(/\s+/);
  if (parts.length === 6 && !/^[*\d]/.test(parts[5])) throw bad('Leave off the command. Only the five time parts go here.', -1);
  if (parts.length === 6) throw bad('That has six parts. Some systems put seconds first. Take off the first part to read the rest.', -1);
  if (parts.length !== 5) throw bad(`A schedule has five parts: minute, hour, day, month and weekday. This has ${parts[0] ? parts.length : 'none'}.`, -1);
  const [minute, hour, day, month, week] = parts.map((p, i) => readField(p, i, sundayIsOne));
  return { minute, hour, day, month, week, special: day.special.length + week.special.length > 0 };
}

const clock = (h, m) => `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
const everyN = (f, max) => { const v = f.values, step = v[1] - v[0]; return v.length > 2 && v[0] === 0 && v.every((x, i) => x === i * step) && v[v.length - 1] + step >= max ? step : 0; };
const spans = (values, name) => {
  const out = [];
  for (let i = 0; i < values.length; i++) { let j = i; while (values[j + 1] === values[j] + 1) j++; if (j - i > 1) { out.push(`${name(values[i])} through ${name(values[j])}`); i = j; } else out.push(name(values[i])); }
  return list(out);
};
/** The schedule in a plain sentence. */
function sayCron(c) {
  const step = everyN(c.minute, 60), hstep = everyN(c.hour, 24);
  const allMin = c.minute.values.length === 60, allHour = c.hour.values.length === 24;
  let when;
  if (c.minute.values.length * c.hour.values.length <= 6) when = `At ${list(c.hour.values.flatMap((h) => c.minute.values.map((m) => clock(h, m))))}`;
  else {
    const past = c.minute.values.length === 1 && c.minute.values[0] === 0 ? 'on the hour' : `at ${c.minute.values.length > 8 ? `${c.minute.values.length} different minutes` : list(c.minute.values.map(String))} ${c.minute.values.length === 1 && c.minute.values[0] === 1 ? 'minute' : 'minutes'} past the hour`;
    const mins = allMin ? 'Every minute' : step ? `Every ${step} minutes` : '';
    // Hours in a row read as one stretch of time
    const h = c.hour.values, row = h.length > 1 && h.every((x, i) => !i || x === h[i - 1] + 1);
    const hours = allHour ? '' : hstep ? `every ${nth(hstep)} hour, starting at midnight` : row ? `from ${clock(h[0], 0)} to ${clock(h[h.length - 1], c.minute.values[c.minute.values.length - 1])}` : `in the hours of ${list(h.map((x) => clock(x, 0)))}`;
    if (mins) when = `${mins}${hours ? (hstep || !row ? `, ${hours}` : ` ${hours}`) : ''}`;
    else when = allHour ? `Every hour, ${past}` : hstep ? `Every ${hstep} hours, ${past}, starting at midnight` : row ? `Every hour ${hours}, ${past}` : `${past[0].toUpperCase()}${past.slice(1)}, in these hours: ${spans(h, (x) => clock(x, 0))}`;
  }
  const days = [];
  if (!c.day.any || c.day.special.length) {
    const s = c.day.special.map((x) => (x.last ? (x.work ? 'the last weekday' : 'the last day') : `the weekday nearest the ${nth(x.near)}`));
    const dstep = /^\*\/(\d+)$/.exec(c.day.text);
    days.push(dstep ? `on every ${nth(+dstep[1])} day of the month, counting from the 1st` : `on ${list([...(c.day.values.length ? [`the ${spans(c.day.values, nth)}`] : []), ...s])}${c.day.values.length || s.length ? ' of the month' : ''}`);
  }
  if (!c.week.any || c.week.special.length) {
    const w = c.week.values.join() === '1,2,3,4,5' ? 'Monday through Friday' : c.week.values.join() === '0,6' ? 'Saturday and Sunday' : spans(c.week.values, (d) => DAYS[d]);
    const s = c.week.special.map((x) => `the ${x.nth ? nth(x.nth) : 'last'} ${DAYS[x.day]} of the month`);
    if (c.week.values.length < 7) days.push(`on ${list([...(w ? [w] : []), ...s])}`);
  }
  // Cron runs on either one when both are set, unless one of them starts with a star
  const both = days.length === 2, or = both && !c.day.star && !c.week.star;
  const month = c.month.any || c.month.values.length === 12 ? '' : ` in ${spans(c.month.values, (m) => MONTHS[m - 1])}`;
  const daily = !days.length && /^At/.test(when) ? (month ? ', every day' : ' every day') : '';
  return `${when}${daily}${days.length ? `, ${both && !or ? `${days[0]}, but only when it’s ${days[1].slice(3)}` : days.join(or ? ', and also ' : ' and ')}` : ''}${month}.`;
}

const daysIn = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
const weekday = (y, m, d) => new Date(Date.UTC(y, m - 1, d)).getUTCDay();
function runsOn(c, y, m, d) {
  if (!c.month.values.includes(m)) return false;
  const end = daysIn(y, m), w = weekday(y, m, d);
  const nearest = (t) => { const x = Math.min(t, end), k = weekday(y, m, x); return k === 6 ? (x === 1 ? 3 : x - 1) : k === 0 ? (x === end ? x - 2 : x + 1) : x; };
  const byDay = c.day.values.includes(d) || c.day.special.some((s) => (s.last ? d === (s.work ? nearest(end) : end) : d === nearest(s.near)));
  const byWeek = c.week.values.includes(w) || c.week.special.some((s) => s.day === w && (s.nth ? Math.ceil(d / 7) === s.nth : d + 7 > end));
  return !c.day.star && !c.week.star ? byDay || byWeek : byDay && byWeek;
}
/** The next times it runs, as Date objects. zone is a name like 'America/New_York'. Cloudflare and many servers use 'UTC'. */
function nextRuns(c, { count = 10, from = new Date(), zone = 'UTC' } = {}) {
  const fmt = new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' });
  const wall = (t) => { const o = {}; for (const p of fmt.formatToParts(t)) o[p.type] = +p.value; return Date.UTC(o.year, o.month - 1, o.day, o.hour, o.minute); };
  const out = [], start = Math.floor(+from / 60000) * 60000 + 60000;
  const today = new Date(wall(start));
  let y = today.getUTCFullYear(), m = today.getUTCMonth() + 1, d = today.getUTCDate();
  for (let i = 0; i < 366 * 9 && out.length < count; i++) { // nine years is enough for February 29
    if (runsOn(c, y, m, d)) for (const h of c.hour.values) for (const min of c.minute.values) {
      const want = Date.UTC(y, m - 1, d, h, min);
      let t = want - (wall(want) - want);
      if (wall(t) !== want) t = want - (wall(t) - t);
      // When clocks jump ahead, that hour isn't on the clock at all. Systems differ, so it's left out.
      if (wall(t) === want && t >= start) out.push(new Date(t));
    }
    if (++d > daysIn(y, m)) { d = 1; if (++m > 12) { m = 1; y++; } }
  }
  return out.sort((a, b) => a - b).slice(0, count);
}

return { readCron, sayCron, nextRuns };
});
