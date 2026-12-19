# StreetSmart

**A tour-guide app that finds sights near you, shows them with real photos, and walks you there.**
Built with React Native, Expo and TypeScript, with a small server layer (Expo API routes) that keeps every API key out of the app.
Started as my Bachelor's thesis in Computer Engineering at Ostim Technical University.

| Explore | Directions (dark) | Saved | Profile (dark) |
| --- | --- | --- | --- |
| <img src="docs/screenshots/explore.jpg" alt="Explore tab: map with nearby pins, explore banner and place cards" width="200"> | <img src="docs/screenshots/directions.jpg" alt="Walking route from a long-pressed spot, in dark mode" width="200"> | <img src="docs/screenshots/saved.jpg" alt="Saved places" width="200"> | <img src="docs/screenshots/profile-dark.jpg" alt="Profile with appearance setting, in dark mode" width="200"> |

## Features

- **Nearby sights from live data.** Monuments, museums, galleries, heritage sites and parks within 3 km, nearest first. Each card shows how far away the place is on foot.
- **Real photos where they exist.** Photos come from Wikimedia Commons, linked through OpenStreetMap and Wikidata. A small map of the spot is shown when there is no photo.
- **Explore anywhere.** Long-press the home map to see the sights around that spot instead of around you; a banner names the street and has a "Near me" button to switch back.
- **Search any place.** Suggestions as you type, ranked closest to you first.
- **Walking and driving directions.** The route is drawn on the map, with distance and time. Long-press the full-screen map to start the route from that spot instead of your location, or tap a nearby pin to make it the destination. The route screen hides the other pins so only the start, the route and the destination show.
- **Saved places.** Tap the heart on any place to keep it for later.
- **Sign in with email or Google**, handled by Clerk. New users are also stored in a Postgres database.
- **Dark mode.** Choose System, Light or Dark in Profile. The choice is saved on the phone, and the maps switch style too.

## How it works

```mermaid
flowchart LR
  App["React Native app<br/>(Expo Router, Zustand)"] -->|"/(api)/landmarks"| L[landmarks route]
  App -->|"/(api)/autocomplete"| A[autocomplete route]
  App -->|"/(api)/route"| R[routing route]
  App -->|"/(api)/user"| U[user route]
  L --> GP[Geoapify Places]
  L --> WD[Wikidata + Wikimedia Commons]
  A --> GA[Geoapify Autocomplete]
  R --> GR[Geoapify Routing]
  U --> DB[(Neon Postgres)]
  App --> Clerk[Clerk auth]
```

- **The app never calls a data provider directly.** It calls its own API routes in `app/(api)/`. Provider keys stay on the server, and the routes return one clean shape the app relies on.
- **The route logic lives in `lib/`** (`places.ts`, `directions.ts`, `autocomplete.ts`). Each route file is about three lines, which keeps the logic unit-testable with plain Node.
- **Pressed spots are named by the phone itself** (`expo-location` reverse geocoding), so labels like "Atatürk Bulvarı, Kızılay" cost no API calls.
- **The route's start is separate from your real location** (`origin` in the location store). Long-pressing or typing a "From" place moves the start without changing the distances shown on place cards.
- **Nearby results are cached for 10 minutes per ~110 m area,** so GPS jitter doesn't trigger new paid calls.
- **Photos cost one extra request per search.** OSM tags are checked first, then one batched Wikidata lookup covers the remaining places.
- **The places provider is switchable.** It defaults to Geoapify, which has a free plan with no card needed. `PLACES_PROVIDER=google` switches to Google Places (New), which needs a Google Cloud project with billing enabled.
- **UI:** one theme file (`constants/theme.ts`) holds the light and dark palettes, the Plus Jakarta Sans type scale, spacing and radii. Every screen reads it through `useTheme()`.

## Tech stack

| Area | Tools |
| --- | --- |
| App | React Native 0.79, Expo SDK 53, Expo Router, TypeScript |
| State | Zustand (location, nearby places, route, favourites, appearance) |
| Maps | react-native-maps, PNG map pins (@2x/@3x, so Android doesn't clip them), dark map style |
| UI | Plus Jakarta Sans, Ionicons, NativeWind (Tailwind) |
| Server | Expo API routes |
| Data | Geoapify Places, Routing and Autocomplete; OpenStreetMap; Wikidata; Wikimedia Commons |
| Auth and DB | Clerk (email and Google OAuth), Neon serverless Postgres |
| Tests | Node's built-in test runner: 30 tests across the API handlers and geo helpers |

## Getting started

**You need:** Node 22.6 or newer, a free [Geoapify](https://www.geoapify.com/) key, a [Clerk](https://clerk.com/) app, and Expo Go for **SDK 53** on an Android phone (from [expo.dev/go](https://expo.dev/go)), or the iOS Simulator.

```bash
git clone https://github.com/NadaElshamandi/StreetSmart.git
cd StreetSmart
npm install
cp .env.example .env   # then fill in the values below
npx expo start         # scan the QR code with Expo Go
```

| Variable | Needed for |
| --- | --- |
| `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` | Sign-in |
| `EXPO_PUBLIC_GEOAPIFY_API_KEY` | Card thumbnails. The server routes also use it if `GEOAPIFY_API_KEY` is not set |
| `GEOAPIFY_API_KEY` | Optional server-only key for places, search and routes |
| `DATABASE_URL` | Saving new users (Neon Postgres) |
| `PLACES_PROVIDER` | `geoapify` (default) or `google` |
| `GOOGLE_PLACES_API_KEY` | Only when `PLACES_PROVIDER=google` |

In Clerk, turn on Google under social connections, and leave **username** optional, because Google sign-in doesn't provide one.

### Run the tests

```bash
npm run test:api
```

## API routes

| Route | Returns |
| --- | --- |
| `GET /(api)/landmarks?lat=&lng=&radius=` | Up to 20 sights near a point, with photos when available |
| `GET /(api)/autocomplete?text=&lat=&lng=` | Up to 6 place suggestions, ranked by distance |
| `GET /(api)/route?from=lat,lng&to=lat,lng&mode=walk\|drive` | Route line, distance in metres, time in seconds |
| `POST /(api)/user` | Creates the user record after sign-up |

All routes check their input (400), report a missing key (500), and pass the provider's own error reason through (502).

## Project structure

```
app/
  (api)/            server routes: landmarks, autocomplete, route, user
  (auth)/           welcome, sign-in, sign-up
  (root)/           find-directions screen
    tabs/           explore, saved, alerts, profile, directions
components/         map, place card, search box, empty states, headers
hooks/              useMapExplore: long-press and pin taps on the full-screen maps
constants/theme.ts  light/dark palettes, type scale, spacing
lib/                places, directions, autocomplete, geo (unit-tested), placeLabel
store/              Zustand stores
tests/              node:test suites
```

## Decisions and trade-offs

- **Geoapify instead of Google Maps Platform.** Google's Places, Directions and Autocomplete APIs need a billing account. Geoapify's free plan covers this app, at the cost of thinner photo coverage and no ratings or opening hours. Google is still one environment variable away.
- **Server routes instead of client-side API calls.** This takes one extra network hop, but keys stay off the device, responses are cached, and the logic can be tested without a phone.
- **Photos from Wikimedia, not user uploads.** They're free and openly licensed, but well-known sights are covered far better than small parks. A small map is the fallback.

## Known limitations

- Runs in Expo Go (SDK 53) through `npx expo start`. A standalone build also needs the API routes deployed, for example to EAS Hosting.
- The sign-in screens are light-only.
- The Alerts tab is a placeholder; nothing sends notifications yet.
- Saved places live in memory and are lost when the app restarts.

## Credits

- Map and place data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), served by [Geoapify](https://www.geoapify.com/).
- Place photos from [Wikimedia Commons](https://commons.wikimedia.org/), under their individual Creative Commons licences.
- The project topic came from my thesis advisors' list. I used tutorials to get unstuck along the way; the design, data layer and features here are my own work.

**Nada Elshamandi** · [GitHub](https://github.com/NadaElshamandi) · [LinkedIn](https://www.linkedin.com/in/nada-elshamandi-99453b20b/)
