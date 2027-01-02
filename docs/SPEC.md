# Agro Monitor: project specification

A web application for monitoring crop health and planning irrigation.
Runs **locally only**. Keep it simple: build what is listed here and nothing more.

**In one sentence:** the user draws a field, sees how healthy the crop is, and finds out whether to irrigate or wait for rain.

## 1. Stack

- Next.js (App Router), React, TypeScript, Tailwind
- MongoDB (local) with Mongoose
- Better Auth (email + password)
- Leaflet + Leaflet-Geoman (map, drawing), Turf.js (area)
- Recharts (charts)
- Copernicus Data Space, Sentinel Hub APIs (NDVI)
- Open-Meteo (weather, no key needed)

Check the current official docs of a library or API before using it. Do not rely on memory for endpoints or configuration.

## 2. Features

1. Register, log in, log out. Roles: `user`, `admin`.
2. My fields: list, add, edit, delete. Draw a polygon on the map or type coordinates. Choose name, crop, planting date, soil type. Area in hectares is calculated.
3. Field page:
   - NDVI image over the map, date of the last clear image, NDVI history chart
   - recent rain and 7-day forecast
   - irrigation advice with the amount in mm and a short reason
   - form to record an irrigation (date, mm) and the list of past ones
4. Admin page: read-only list of users and fields.
5. Public pages: home, how it works, and 3 crop guides (maize, wheat, sunflower).
6. SEO: metadata per page, sitemap, robots, clean URLs, Open Graph, `Article` JSON-LD on guides. Private pages are `noindex`.
7. Demo mode: works without internet and without Copernicus credentials.

Language: English only, for the interface, page addresses, code, comments and commits.

**Out of scope:** payments, email, PDF export, alerts, scheduled jobs, several languages, Docker, deployment, machine learning, NDMI.

## 3. Data

Better Auth creates and manages its own collections (users, sessions, accounts). Add the role as an extra user field that users cannot set themselves.

Mongoose models:

| Collection          | Fields                                                                                         |
| ------------------- | ---------------------------------------------------------------------------------------------- |
| `fields`            | userId, name, geometry (GeoJSON Polygon, [lng, lat]), areaHa, crop, soil, plantingDate, isDemo, demoToday |
| `satelliteReadings` | fieldId, date, ndviMean, clearPercent, source (`copernicus` or `demo`)                         |
| `weatherDaily`      | fieldId, date, rainMm, et0Mm, rainProbability, isForecast, fetchedAt                           |
| `irrigations`       | fieldId, date, mm                                                                              |

Unique index on (fieldId, date) for `satelliteReadings` and `weatherDaily`. Refresh saves with upserts.

Local MongoDB is a standalone server, not a replica set, so do not use transactions. Check that the Better Auth MongoDB adapter is configured without them.

Crop and soil values live in a code file, not in the database.

## 4. Irrigation calculation

Put this in one pure module, `src/lib/irrigation.ts`, with no database or network calls. It is a simplified FAO-56 water balance.

```
ETc            = Kc * ET0
effective rain = 0.8 * rain
deficit        = previous deficit + ETc - effective rain - irrigation,
                 kept between 0 and TAW
TAW            = soil water (mm/m) * root depth (m)
RAW            = p * TAW          <- the limit
```

Start with deficit = 0 on the planting date (day 1) and go day by day until the end of today. If a day has no weather data, give no advice and list the missing dates.
Kc by stage: constant in the initial stage, linear rise during development, constant in mid-season, linear fall in the late stage.

Values checked against FAO-56 tables 11, 12, 19 and 22. The winter wheat stage lengths are a local estimate: no row in table 11 matches them.

| Crop         | Kc ini / mid / end | Stage lengths (days) | Root depth (m) | p    |
| ------------ | ------------------ | -------------------- | -------------- | ---- |
| Maize        | 0.30 / 1.20 / 0.60 | 30 / 40 / 50 / 30    | 1.0            | 0.55 |
| Winter wheat | 0.40 / 1.15 / 0.30 | 150 / 60 / 40 / 20   | 1.5            | 0.55 |
| Sunflower    | 0.35 / 1.10 / 0.35 | 25 / 35 / 45 / 25    | 1.0            | 0.45 |

Soil water: sandy 80, loam 150, clay 180 mm/m.

### Advice

Outside the period from planting to end of season, show "out of season" and no advice.

Project the deficit over the next **5 days** in two ways: without rain, and with likely rain (days with rain probability of at least 60%).

1. Deficit now above RAW:
   - likely rain brings it below RAW within 2 days: **wait for rain**
   - otherwise: **irrigate now**, amount = current deficit
2. Deficit now at or below RAW:
   - stays at or below RAW without rain: **no need**
   - stays at or below RAW only thanks to likely rain: **wait for rain**
   - otherwise: **irrigate by day N**, where N is the first day above RAW in the projection with likely rain, amount = projected deficit that day

Always show the numbers behind the advice. Also show the volume: 1 mm on 1 ha = 10 m³. The page says that the advice is an estimate that supports the farmer's decision.

### Model limitations

- The soil is assumed to be full of water at planting.
- Root depth is constant, so the limit is too high for young plants and advice may come late early in the season.
- Snow counts as water on the day it falls.
- The winter wheat stage lengths are a local estimate.
- Today's rain is partly a forecast.

### Role of the satellite

If mean NDVI drops by 0.10 or more compared with the previous clear image, before the late stage, show a separate warning: "Inspect the field". NDVI shows that plants are struggling, not why. It does not change the water calculation.

### Checks

Deficit 40, RAW 60, ETc 5.75 per day:

- no rain: 63 on day 4, so irrigate by day 4
- 25 mm of likely rain on day 3: 37.25 after day 3 and 48.75 on day 5, so wait for rain

Write a few small tests for this module, including these two.

## 5. External data

**Open-Meteo:** daily precipitation sum (the rain sum leaves out showers), FAO ET0 and maximum rain probability at the field's centre. Use the historical API for older dates and the forecast API for recent and future days. Show the required attribution.

**Copernicus:** OAuth client credentials, collection Sentinel-2 L2A. Statistical API for mean NDVI, Process API for the coloured PNG. NDVI = (B08 - B04) / (B08 + B04). Mask clouds and shadows with the SCL band and ignore dates with less than 60% clear pixels.

Call both from the server only. Save the results. Refresh when a field page opens and data is older than 12 hours. If a call fails, show the saved data with its date.

Limit fields to between 0.5 and 200 ha, because Sentinel-2 pixels are 10 m.

## 6. Demo mode

`npm run seed` creates one admin, one normal user and 3 demo fields near Timișoara. Take the login details from `.env.local`.

- Each demo field has its own fixed "today" in summer 2026, so the advice never changes between runs.
- Weather: download real Open-Meteo history once and save it as JSON in the repo. The days after the fixed "today" act as the forecast. Archives hold no rain probability, so set 80% on days with at least 1 mm and 10% otherwise.
- NDVI: use invented but realistic values, marked `demo`, until Copernicus is connected. The interface must label them as demo data.
- Choose the dates so that the 3 fields show **irrigate**, **wait for rain** and **no need**. One of them also shows the NDVI warning.
- If map tiles do not load, the field outline must still appear on a plain background.

## 7. Security

- Every field query also filters by the logged-in user's id. The admin page checks the role on the server.
- Validate all input on the server.
- Secrets only in `.env.local`, never committed and never sent to the browser. Keep an `.env.example` with empty values.

```
MONGODB_URI=mongodb://127.0.0.1:27017/agro-monitor
BETTER_AUTH_SECRET=
BETTER_AUTH_URL=http://localhost:3000
COPERNICUS_CLIENT_ID=
COPERNICUS_CLIENT_SECRET=
SEED_ADMIN_EMAIL=
SEED_ADMIN_PASSWORD=
SEED_USER_EMAIL=
SEED_USER_PASSWORD=
```

## 8. Build phases

Do one phase at a time. At the end of each: run it, check that it works, commit, explain briefly what was built and why, then stop and wait.

1. Project setup, MongoDB connection, login, basic layout
2. Fields: map, drawing, coordinates, list, edit, delete
3. Weather, irrigation module with tests, advice, irrigation log
4. Demo data and seed command, NDVI chart and warning
5. Copernicus: real NDVI values and image
6. Public pages, SEO, admin page. The "How it works" page reuses the explanations of terms in `src/lib/terms.ts`
7. Final check with the production build, README with setup steps

Prefer simple, readable code over clever code, and avoid extra libraries.

**Setup note:** `create-next-app` may refuse a folder that already contains files. If so, generate the app in a temporary folder and move the files here, keeping `docs/` and `.git/`.
