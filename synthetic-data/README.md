# Synthetic health data

**All of this data is invented.** `health-sample.json` describes a made-up older adult, "Alex Sample". No person wore a device, took a reading or had any of these conversations. The voice agent shown in the conversations does not exist yet. It is not medical information.

| File | Content |
|---|---|
| `generate.ts` | Seeded generator; the notifications, ECG results and conversations are written by hand inside it |
| `health-sample.json` | Its output, and the only file the website imports |
| `generate.test.ts` | Checks that the generator is deterministic and the committed JSON is current |

## Regenerate

```sh
node synthetic-data/generate.ts
```

Node 22.18 or later runs TypeScript directly; on an older Node 22 add `--experimental-strip-types`. Change the generator, run it, and commit both files. The same seed always gives the same output.

## Shape

- 35 days. Dates are stored as `daysAgo` (1 is yesterday), so the website always shows them relative to today.
- The last 7 days differ from the 28 before (less sleep and walking, higher resting heart rate) so the dashboard has changes to point out.
- Two nights have no watch readings (`null`), and the blood pressure cuff is not used every day.
- Blood pressure readings stand for a separate cuff recorded in Apple Health. Apple Watch does not measure blood pressure; its possible hypertension notifications are separate entries in `events`.
- Walking measures stand for what an iPhone records in Apple Health.
