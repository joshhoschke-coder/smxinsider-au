# SMXInsider.au

The public website at **https://smxinsider.au**: the SMXInsider.au SuperMotocross 2027 dashboard, served by GitHub Pages from `docs/`.

- `app/` the dashboard's page files, copied unchanged
- `data/` the dashboard's data (CSV/JSON) plus `news.json` and `teams.json`, the JSON kept in the "SMX dashboard data" Google Calendar events
- `blob/` track map images and the Kanit font the page links as `/_blob/<id>`
- `shell/` the site's own files: `dash-shim.js` (stands in for the dashboard runtime), `site.css`, d3
- `build.py` builds `docs/`; `sync.py` copies new dashboard files and data in (see its header)

A scheduled task runs `sync.py` a few times a day and pushes any changes.

`shell/analytics.html` also holds the game counter: it adds one to a private daily total when a game is started or finished (no names, IDs or cookies). It is added to the public page only.
