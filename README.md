# Wird · وِرد

A simple tracker for daily dhikr, recitations, qadha salah and other acts of worship.

**Open it:** https://msujee-exe.github.io/wird/

## Features

- **Daily targets** (e.g. 100 durood a day) reset every day and build streaks.
- **Overall goals** (e.g. 40 Surah Yaseen) keep adding up until you reach them.
- Tap **+** / **−**, or tap the count and type a number to add several at once.
- **Qadha** lists missed salahs by date so you can tick each one off (Esha includes witr). Add days one at a time or paste a list.
- **Insights** shows streaks, totals, averages, charts and a projected finish date.
- **Dark mode**: follows your phone, or pick Light or Dark in Settings.
- Works offline and installs to your home screen.

## Install on your phone

- **iPhone:** open the link in Safari, tap **Share**, then **Add to Home Screen**.
- **Android:** open it in Chrome, tap **⋮**, then **Add to Home screen** / **Install app**.

## Your data

Everything is stored on your device only (browser storage). Use **Settings → Back up** now and then and keep the file somewhere safe. **Restore** brings it back on any device.

## Development

Plain HTML, CSS and JavaScript modules, with no build step. To run it locally:

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000. After changing files, bump `CACHE` in `sw.js` so installed copies pick up the update.
