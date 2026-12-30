# ps-cron

**Reads `30 8 * * 1-5` like a person, and lists the next times it runs**, in any time zone, even when the clocks change.

**▶ [Use it live in your browser](https://app.p-stevenson.com/dev-tools/schedule-explainer/)** on app.p-stevenson.com. No sign-up, and nothing to install.

[Download](https://app.p-stevenson.com/dev-tools/schedule-explainer/#download) · [Examples](examples) · [Functions](#functions)

[![The schedule explainer on my website, with a schedule in words and its next runs](screenshots/tool.jpg)](https://app.p-stevenson.com/dev-tools/schedule-explainer/)

*The [free tool on my site](https://app.p-stevenson.com/dev-tools/schedule-explainer/) is built on this file. No sign-up.*

- **One sentence** you can show to anybody
- **The next runs as real dates**, in the server's own time zone
- **Handles `L`, `W` and `#`**, names like `MON-FRI`, and `@daily` and friends
- **Knows the odd rule:** when a day of the month and a weekday are both set, normal cron runs on either one
- **Errors people can act on**, with the part that's wrong
- One file, 7.0 KB (3.2 KB gzipped), with nothing else to install and types for TypeScript

## Contents
[Quick start](#quick-start) · [Examples](#examples) · [Functions](#functions) · [Questions](#questions) · [Browsers and testing](#browsers-and-testing) · [More like this](#more-like-this) · [License](#license)

## Quick start
Add the script to your page:

```html
<script src="https://cdn.jsdelivr.net/gh/pstevenson-tools/ps-cron@1.0.0/dist/ps-cron.min.js" integrity="sha384-0hAeSbNHdq0gXzFg/INKgEBKimvifeZBqRNKPeJ8IeoUJTIJSKFU13NSlFvTurDQ" crossorigin="anonymous"></script>
```

```js
const cron = PSCron.readCron('30 8 * * MON-FRI');
console.log(PSCron.sayCron(cron));

const next = PSCron.nextRuns(cron, { count: 3, zone: 'America/New_York', from: new Date('2026-04-16T12:00:00Z') });
for (const d of next) console.log(d.toISOString());
```

It prints:

```text
At 8:30 AM, on Monday through Friday.
2026-04-16T12:30:00.000Z
2026-04-17T12:30:00.000Z
2026-04-20T12:30:00.000Z
```

Leave `from` out and it starts from now. To show a date the way people write it, use `d.toLocaleString()`.

**Rather keep the file on your own site?** Take `ps-cron.min.js` from [`dist`](dist) and point the script tag at it.

| File in `dist` | For |
|---|---|
| `ps-cron.min.js` | A normal script tag. Adds one global, `PSCron` |
| `ps-cron.js` | The same thing, readable. Works with `require`, too |
| `ps-cron.mjs` | `import { readCron } from './ps-cron.mjs'` |
| `ps-cron.d.ts` | Types for TypeScript |

To see the examples run, use `npx serve` in this folder and open `/examples/`.

## Examples

### Explain it as somebody types

```html
<label>Schedule <input id="cron" spellcheck="false"></label>
<p id="says" role="status"></p>
<script>
document.querySelector('#cron').addEventListener('input', (e) => {
  const says = document.querySelector('#says');
  try { says.textContent = PSCron.sayCron(PSCron.readCron(e.target.value)); } catch (err) { says.textContent = err.message; }
});
</script>
```

![A box with a schedule in it, and a sentence under it that says when it runs](screenshots/box.jpg)

### The odd rule
You'd think this means Friday the 13th.

```js
console.log(PSCron.sayCron(PSCron.readCron('0 9 13 * 5')));
```

It prints:

```text
At 9:00 AM, on the 13th of the month, and also on Friday.
```

### What a mistake looks like

```js
try { PSCron.readCron('0 25 * * *'); } catch (e) {
  console.log(e.message);
  console.log('Which part, counting from 0: ' + e.field);
}
```

It prints:

```text
25 is out of range. The hour goes from 0 to 23.
Which part, counting from 0: 1
```

## Functions
| Function | What it does |
|---|---|
| `readCron(text, { sundayIsOne })` | Reads the five parts. `sundayIsOne: true` is for places that count Sunday as 1, such as [Cloudflare](https://developers.cloudflare.com/workers/configuration/cron-triggers/) |
| `sayCron(cron)` | The sentence |
| `nextRuns(cron, options)` | A list of `Date` objects |

### Options for `nextRuns()`
| Option | Default | What it does |
|---|---|---|
| `count` | `10` | How many |
| `from` | now | Where to start |
| `zone` | `'UTC'` | The server's time zone, such as `America/New_York` |

What `readCron()` gives back has `minute`, `hour`, `day`, `month` and `week`, each with its `values`. `special` is `true` when it uses `L`, `W` or `#`, which not every server knows. An error has a `field` from 0 to 4, or -1 when it's the whole thing.

## Questions

### Whose 8 o'clock is it?
The server's. Many run on UTC, which is four or five hours ahead of the East Coast, depending on the season.

### What about the night the clocks change?
An hour that isn't on the clock that night is left out. Servers don't agree on what to do with it, so stay away from 2 in the morning.

### Does it read six parts?
No, only the normal five. If yours starts with seconds, take that part off, and the error says so.

## Browsers and testing
Made for current versions of Chrome, Edge, Firefox and Safari.

- **Tested in:** Chrome on Windows, and in Node, where it works the same. Every example here ran in a real browser before it was written down.
- **Not tested on:** a real iPhone or Mac. If something's off, [open an issue](https://github.com/pstevenson-tools/ps-cron/issues).

## Help and changes
Found a mistake? [Open an issue](https://github.com/pstevenson-tools/ps-cron/issues), with an example that shows it if you can. I answer when I'm able to.

These files are built from the source of my website, so I carry fixes over by hand instead of merging them here.

## More like this
- [Schedule explainer](https://app.p-stevenson.com/dev-tools/schedule-explainer/): use it on a page, with no code
- [Alerts and reminders](https://app.p-stevenson.com/services/custom-software/alerts-and-reminders/)
- [Regex tester](https://app.p-stevenson.com/dev-tools/regex-tester/)
- [All the free developer tools](https://app.p-stevenson.com/dev-tools/) and [free courses](https://app.p-stevenson.com/courses/)

## License
[MIT](LICENSE). **Free for any project, paid client work included.** Keep the comment at the top of the file. That's my credit, and you don't have to show it on your page.

Made by [Peter Stevenson](https://app.p-stevenson.com/).
