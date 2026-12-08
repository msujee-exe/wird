# Changelog

## [1.3.0] - 08/12/2026

### Changed
- Tapping a task's count now turns it into a number box right in the row: type how many to add and tap away (or Done / Enter). The +10 / +33 / +100 popup is gone.

## [1.2.0] - 08/12/2026

### Added
- **Dark mode.** Settings → Appearance: System (follows the phone), Light or Dark. The choice is applied before the page draws, so there's no light flash on open.

### Changed
- Colours are now set through role tokens (surface, fill, tint, bar and so on) so both themes share one stylesheet.

## [1.1.0] - 07/12/2026

### Added
- **Qadha tab** to track missed salahs: add one day at a time (day / month / year with the salahs missed) or paste a whole list.
- Tick each salah off as you pray it; Esha has a second box for witr.
- Remaining count by salah, prayed this week, and a projected finish date; days are grouped by year and listed oldest first.
- Per-day sheet to mark a whole day prayed, remove a single salah or remove the day.
- Qadha progress on the Insights tab and a qadha CSV export.
- Settings: **Clear qadha list** and **Delete everything**.

### Changed
- New brown, gold and cream colour scheme.
- Flat list layout replaces the floating cards; compact − / count / + stepper on each task.
- The add (+) button moved into the header.
- Updates now show on the next open (network-first offline cache).

## [1.0.0] - 07/12/2026

### Added
- Tasks with a title and either a **daily target** (resets each day) or an **overall goal** (adds up until reached).
- Task cards with − / + buttons, a progress ring, and a sheet to log several at once (+10, +33, +100 or any amount).
- Streaks, 7-day dots and a "MashaAllah" celebration when a target or goal is reached.
- Per-task history for the last 14 days, with the option to correct any day.
- Insights: totals, streaks, goal-met rate, daily average, projected finish date and 7/30/90-day charts.
- Backup and restore (JSON) and spreadsheet export (CSV).
- Installable on a phone home screen and works offline (PWA).
- Green and gold theme with an Islamic geometric pattern, IBM Plex Sans Arabic font, Gregorian and Hijri dates.
