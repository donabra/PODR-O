# Faith & Match — Christian Dating App (PRD)

## Vision
A peaceful, trustworthy mobile-first dating experience for Christians around the world, centered on faith and authentic connection. Tinder-style swipe with denomination, faith level, and favorite Bible verse as first-class profile elements.

## Audience
Single Christians aged 18+ globally. Portuguese-first UI, usable internationally.

## Tech Stack
- **Frontend**: Expo (SDK 54) + expo-router, React Native, Reanimated swipe gestures, expo-image, expo-linear-gradient, expo-haptics, expo-secure-store, expo-web-browser, expo-linking.
- **Backend**: FastAPI + Motor (MongoDB). JWT auth (PyJWT + bcrypt), Emergent Google OAuth session exchange (httpx), native WebSocket for real-time chat.
- **Storage**: MongoDB collections — `users`, `user_sessions`, `swipes`, `matches`, `messages` with proper unique indexes and a TTL on sessions.

## Core Features (MVP — shipped)
- **Auth**: JWT email/password (register, login) + Emergent-managed Google OAuth ("Continuar com Google").
- **Onboarding**: Name, age, gender, looking-for, denomination (11 options), faith level, bio, favorite verse + reference, city/country.
- **Discover (swipe)**: Reanimated horizontal pan with SIM/NÃO badges, haptics, gradient scrim, verse card overlay. Filtered by user's `looking_for` and excludes already-swiped users.
- **Match**: Reciprocal like triggers an idempotent match (sorted user-id pair). Match celebration modal.
- **Real-time chat**: WebSocket `/api/ws/chat/{match_id}` with REST fallback; messages persisted in Mongo.
- **Matches tab**: "Novos matches" horizontal carousel + "Conversas" list with last message preview.
- **Daily verse**: Deterministic Portuguese verse rotation (20 curated verses).
- **Profile**: Hero image, faith pills, bio, favorite verse card, edit and sign out.

## Endpoints (all under `/api`)
`POST /auth/register|login|session|logout` · `GET /auth/me` · `PUT /profile` · `GET /discover` · `POST /swipe` · `GET /matches` · `GET|POST /messages/{match_id}` · `GET /verse/daily|verses/all` · `GET /denominations` · `WS /ws/chat/{match_id}?token=`

## Seeded demo data
10 onboarded demo users (5 women / 5 men) with photos, denominations, verses, and Demo@1234 password. See `/app/memory/test_credentials.md`.

## Design Tokens
Warm terracotta `#C07765` brand, pearl `#FAF9F6` surface, sand `#F4F0EB` tertiary, Playfair serif for verses & names, Plus Jakarta sans for UI. Bottom tab navigation (4 tabs).

## Validation
14/14 backend pytest cases passing (auth, swipe→match, WebSocket broadcast, profile, discover filtering). Frontend flows verified end-to-end on mobile viewport.

## Future enhancements (not in MVP)
- Photo upload (base64), advanced filters bottom sheet, prayer-request shortcuts, in-app subscription ("Faith Plus"), push notifications, reporting/safety controls, location-based discover, voice prayer notes.

## Smart business enhancement
Add **"Faith Plus" subscription** tier (Stripe-ready): unlimited swipes, see who liked you, advanced denomination/age filters, weekly devotionals — monetizes the core dating loop while reinforcing Christian-content differentiation.
