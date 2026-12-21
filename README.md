# KuroVerse — Anime & Manga Mobile Application

A sleek, dark-themed **Anime & Manga discovery and tracking mobile application** built with **React Native, Expo, and TypeScript**.

## Features

### Home Screen
- **Featured Hero Carousel** with full-bleed banners, ratings, genres, and quick favorite actions.
- **Trending Anime**, **Recently Released**, **Popular Manga**, **Top-Rated Anime** (with ranking badges).
- **Personalized Recommendations** dynamically ranked from your favorite genres and ratings.
- Pull-to-refresh, shimmering skeleton loaders, and transparent live API status badge.

### Anime & Manga Browse
- Debounced live title search with recent search history.
- Quick genre chip bar plus a full **Filter & Sort Modal** (genre, release year, minimum rating, airing/publishing status, sort order).
- Infinite-scroll pagination across responsive multi-column grids.

### Title Details
- Cinematic banner & poster header, rank, score, members, favorites, popularity, studios/authors, and synopsis toggle.
- **Interactive Episode / Chapter Tracker** with inline `-1` / `+1` quick buttons and a full Progress Modal (Watching / Reading / Completed / Planned / On Hold / Dropped).
- **Ratings & Reviews** (1–10 score picker, headline, and thoughts stored locally).
- Official trailer launch link and **More Like This** recommendations.

### User Profile
- Editable profile header (display name, bio, avatar initials).
- 4 live KPI cards: **Episodes Watched**, **Chapters Read**, **Favorites**, **Reviews Written**.
- Tabbed personal library: **Watchlist**, **Reading List**, **Favorites**, and **Reviews** with status filters and inline `+1` progress increments.
- Cache reset & Jikan v4 retry control.

## API Integration (Zero Hardcoded Data)

- **Primary API**: [Jikan API v4](https://api.jikan.moe/v4/)
  - `/top/anime`, `/top/manga`, `/seasons/now`, `/anime`, `/manga`, `/anime/{id}/full`, `/manga/{id}/full`, `/genres/anime`, `/genres/manga`, `/anime/{id}/recommendations`, `/manga/{id}/recommendations`
  - Built-in request queue (~380ms spacing), automatic HTTP `429` retry with backoff, and short circuit-breaker for blocked networks.
- **Automatic Live Fallback**: [AniList GraphQL](https://graphql.anilist.co)
  - Seamlessly activates if `api.jikan.moe` times out or is unreachable on a given network. Canonical MyAnimeList IDs (`idMal`) keep your favorites, progress, and reviews consistent across both providers.
- **Offline Cache**: Responses are cached in `AsyncStorage` for snappy startup and offline resilience.

## Architecture

```text
src/
├── api/          # Jikan v4 client, AniList fallback, mappers, unified repository
├── domain/       # Canonical TypeScript domain models
├── storage/      # Typed AsyncStorage persistence & cache service
├── store/        # LibraryContext (favorites, watchlists, progress, reviews)
├── theme/        # Dark obsidian/purple/blue design tokens
├── navigation/   # Floating dark bottom tabs + native stack
├── components/   # Reusable cards, carousels, modals, skeletons, states
├── screens/      # Home, Browse (Anime & Manga), Details, Profile
└── utils/        # Formatters & personalized recommendation ranker
```

## Getting Started

```bash
npm install
npm start          # Launch Expo dev server (scan QR code in Expo Go on Android)
npm run android    # Open on connected Android device or emulator
npm run web        # Preview live in browser
npm run typecheck  # Verify TypeScript types
npm test           # Run unit tests
```

## Android APK Build (EAS)

```bash
npx eas build -p android --profile preview
```
