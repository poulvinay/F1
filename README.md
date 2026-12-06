# Pit Wall · F1 Data Studio

A race-weekend analysis dashboard and OpenF1 API workbench.

## Start your session

No build step or package install is needed. Serve the project from its root directory:

```bash
python3 -m http.server 8000
```

Open the [Pit Wall dashboard](http://localhost:8000/) or the [OpenF1 API Explorer](http://localhost:8000/pages/openf1-api-explorer.html).

> The pages call the OpenF1 API directly. Live data may require an API token; add it in Pit Wall settings or the Explorer token field. The Pit Wall token is stored in this browser.

## The garage

```text
.
├── README.md
├── index.html
├── pages/
│   └── openf1-api-explorer.html
└── assets/
    ├── css/
    │   ├── pit-wall-f1.css
    │   ├── openf1-api-explorer.css
    │   └── editorial-redesign.css
    ├── js/
    │   ├── openf1-common.js
    │   ├── pit-wall-f1.js
    │   └── openf1-api-explorer.js
    ├── images/
    │   └── pit-wall-banner.svg
    └── screenshots/
        ├── telemetry-studio.png
        ├── season-dashboard.png
        └── season-standings.png
```

Each page has its own stylesheet and application script. The shared OpenF1 transport in `assets/js/openf1-common.js` bounds concurrent calls and spaces request starts.

## Screenshots

### Season dashboard

![Pit Wall season dashboard](assets/screenshots/season-dashboard.png)

### Season standings

![Driver and constructors' standings](assets/screenshots/season-standings.png)

### Telemetry studio

![Telemetry traces and track map](assets/screenshots/telemetry-studio.png)

## On the pit wall

### Season dashboard

Browse the season calendar, latest podium, driver standings, and constructors’ standings. Standings include pagination, and each Grand Prix opens its weekend view.

### Race analysis

Race sessions bring the classification, a race-story summary, position changes, pace, tyre stints, pit stops, race control, weather, overtakes, and radio into one analysis flow. The story panel highlights the largest classified gain/loss, most recorded passes, fastest stop, fastest lap, and a short timeline of race-control and track events. Derived figures are labeled, and the panel notes that overtake records can be incomplete.

### Telemetry studio

Compare a driver’s speed, throttle, brake, and gear traces with a rival. Hover over traces to follow the car around the speed-colored track map.

### Race weekend view

The editorial interface brings session schedules, circuit details, weather, results, and analysis together with a shared design system.

### API Explorer

Build OpenF1 queries from worked question starters, inspect tabular or chart views, compare responses, and download results. The Explorer table includes filtering, sorting, adjustable page sizes, and first/previous/next/last navigation. The dashboard and Explorer link to each other.

## Data and attribution

This project uses the [OpenF1 API](https://openf1.org/) as its primary source for schedules, classification, timing, telemetry, stints, weather, race control, and radio. Its data coverage and live-session access depend on the API. For live streaming, OpenF1 recommends MQTT or WebSocket rather than repeated REST polling; the current static dashboard uses REST requests and manual refresh.

Historical results can optionally be cross-checked or enriched with [Jolpica-F1](https://github.com/jolpica/jolpica-f1), the community-maintained successor to Ergast. It is not currently wired into the browser app. [FastF1](https://docs.fastf1.dev/) is a Python analysis library and is better suited to a future preprocessing/backend workflow than direct browser calls.

## Design notes

The interface uses an editorial race-journal direction: warm paper surfaces, ink-blue typography, fine timing-grid rules, and restrained orange event accents. Team colors remain attached to driver data for identification. The API Explorer uses the same tokens in a compact workbench layout.
