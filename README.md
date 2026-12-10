# Hadir — geo + face verified attendance (prototype)

Clickable prototype: **admin dashboard** + **staff mobile app**, mock data only (no backend, no real AI).

```bash
npm install
npm run dev            # http://localhost:5173
npm run build          # normal build -> dist/
npm run build:single   # one self-contained dist/index.html (for sharing)
```

## What's in it
**Admin** (`src/admin`)
- Dashboard: expected / clocked-in / fully-verified / needs-review, live board per project, 10-day chart, project period progress
- Projects: create/edit — site pin on map, geofence radius, active period (1/3/6-month presets), working days, clock-in & clock-out windows (timeline preview), liveness + exception rules, staff assignment
- Attendance: all records, filters, per-check icons (GPS / time / liveness), detail drawer, CSV export
- Exceptions: approve/reject records that failed a check, with the staff's reason
- Staff & faces: face template enrollment status
- Reports: per-staff attendance %, late in, early out, outside geofence, liveness fails

**Staff app** (`src/staff/StaffApp.jsx`)
- Today screen with window status, site map, in/out windows
- Clock in/out flow: GPS geofence check → server-time window check → face liveness (center, blink, turn left, smile) → result
- Failed checks → submit as exception with a reason (if the project allows it)
- History + profile
- "Prototype controls" panel to simulate phone time, GPS position (on site / just outside / far) and a spoof face

Uses the front camera for the liveness preview when the browser allows it; otherwise a simulated face.

## Where real pieces plug in later
| Prototype | Production idea |
|---|---|
| `src/data/store.jsx` (mock + `validate()`) | NestJS/Java API; server re-validates distance, server time, period, work day |
| `SiteMap.jsx` (stylised SVG) | Google Maps / Leaflet + OSM, same props |
| Simulated liveness | On-device: ML Kit / MediaPipe face detection + an anti-spoof model (TFLite), plus server-side face match against enrolled template |
| GPS | Capacitor Geolocation / RN geolocation + mock-location & root detection, device binding |
