import test from 'node:test';
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';

// Compile real TypeScript domain/mapper/utility modules before running assertions
execSync('npx tsc -p tsconfig.test.json', { stdio: 'inherit' });

const require = createRequire(import.meta.url);
const formatters = require('../.test-dist/utils/formatters.js');
const mappers = require('../.test-dist/api/mappers.js');
const recs = require('../.test-dist/utils/recommendations.js');

test('formatScore handles valid, zero, null, and NaN values', () => {
  assert.equal(formatters.formatScore(8.94), '8.9');
  assert.equal(formatters.formatScore(9), '9.0');
  assert.equal(formatters.formatScore(0), 'N/A');
  assert.equal(formatters.formatScore(null), 'N/A');
  assert.equal(formatters.formatScore(undefined), 'N/A');
  assert.equal(formatters.formatScore(Number.NaN), 'N/A');
});

test('formatCompactNumber formats K and M properly', () => {
  assert.equal(formatters.formatCompactNumber(950), '950');
  assert.equal(formatters.formatCompactNumber(1450), '1.5K');
  assert.equal(formatters.formatCompactNumber(24500), '25K');
  assert.equal(formatters.formatCompactNumber(2350000), '2.4M');
  assert.equal(formatters.formatCompactNumber(null), '—');
});

test('stripHtml cleans AniList HTML tags and entities', () => {
  const raw = '<i>Great</i> story<br><br>Watch &amp; enjoy &#039;now&#039;!';
  assert.equal(formatters.stripHtml(raw), "Great story\n\nWatch & enjoy 'now'!");
});

test('formatStatusLabel normalizes Jikan and AniList statuses', () => {
  assert.equal(formatters.formatStatusLabel('Currently Airing'), 'Airing');
  assert.equal(formatters.formatStatusLabel('RELEASING'), 'Airing');
  assert.equal(formatters.formatStatusLabel('FINISHED'), 'Completed');
  assert.equal(formatters.formatStatusLabel('Finished Airing'), 'Completed');
  assert.equal(formatters.formatStatusLabel('NOT_YET_RELEASED'), 'Upcoming');
});

test('mapJikanAnime maps DTO into canonical MediaItem', () => {
  const dto = {
    mal_id: 52991,
    title: 'Sousou no Frieren',
    title_english: "Frieren: Beyond Journey's End",
    images: { webp: { large_image_url: 'https://example.com/frieren.webp' } },
    trailer: { youtube_id: 'abc123', images: { maximum_image_url: 'https://example.com/banner.jpg' } },
    score: 9.3,
    episodes: 28,
    status: 'Finished Airing',
    year: 2023,
    season: 'fall',
    synopsis: 'An elf mage reflects on mortality.',
    genres: [{ mal_id: 2, name: 'Adventure' }, { mal_id: 10, name: 'Fantasy' }],
    studios: [{ mal_id: 11, name: 'Madhouse' }],
  };
  const item = mappers.mapJikanAnime(dto);
  assert.equal(item.id, 52991);
  assert.equal(item.type, 'anime');
  assert.equal(item.title, "Frieren: Beyond Journey's End");
  assert.equal(item.posterUrl, 'https://example.com/frieren.webp');
  assert.equal(item.bannerUrl, 'https://example.com/banner.jpg');
  assert.equal(item.trailerUrl, 'https://www.youtube.com/watch?v=abc123');
  assert.equal(item.score, 9.3);
  assert.equal(item.episodes, 28);
  assert.equal(item.status, 'Completed');
  assert.equal(item.season, 'Fall');
  assert.equal(item.studios[0].name, 'Madhouse');
  assert.equal(item.apiSource, 'jikan');
});

test('mapAniListMedia maps GraphQL DTO with canonical idMal and normalized 10-point score', () => {
  const dto = {
    id: 154587,
    idMal: 52991,
    type: 'ANIME',
    format: 'TV',
    status: 'FINISHED',
    title: { romaji: 'Sousou no Frieren', english: "Frieren: Beyond Journey's End" },
    description: '<b>After</b> defeating the Demon King.',
    seasonYear: 2023,
    episodes: 28,
    averageScore: 91,
    genres: ['Adventure', 'Fantasy'],
    coverImage: { extraLarge: 'https://example.com/cover.jpg' },
    bannerImage: 'https://example.com/banner.jpg',
    rankings: [{ rank: 1, type: 'RATED', allTime: true }],
    studios: { nodes: [{ id: 11, name: 'MADHOUSE' }] },
  };
  const item = mappers.mapAniListMedia(dto);
  assert.equal(item.id, 52991); // Uses MAL ID for cross-provider consistency
  assert.equal(item.anilistId, 154587);
  assert.equal(item.score, 9.1);
  assert.equal(item.rank, 1);
  assert.equal(item.synopsis, 'After defeating the Demon King.');
  assert.equal(item.apiSource, 'anilist');
});

test('mapJikanManga extracts authors, chapters, and volumes', () => {
  const dto = {
    mal_id: 2,
    title: 'Berserk',
    images: { jpg: { large_image_url: 'https://example.com/berserk.jpg' } },
    score: 9.47,
    chapters: 376,
    volumes: 42,
    status: 'Publishing',
    published: { from: '1989-08-25T00:00:00+00:00' },
    authors: [{ mal_id: 1868, name: 'Miura, Kentarou' }],
    genres: [{ mal_id: 1, name: 'Action' }],
  };
  const item = mappers.mapJikanManga(dto);
  assert.equal(item.type, 'manga');
  assert.equal(item.year, 1989);
  assert.equal(item.chapters, 376);
  assert.equal(item.volumes, 42);
  assert.equal(item.authors[0].name, 'Miura, Kentarou');
});

test('buildTasteProfile & rankRecommendations prioritize preferred genres and exclude library items', () => {
  const library = [
    {
      mediaId: 1,
      type: 'anime',
      title: 'Seed Fav',
      posterUrl: '',
      score: 9,
      year: 2023,
      totalUnits: 12,
      genres: [{ id: 10, name: 'Fantasy' }, { id: 2, name: 'Adventure' }],
      isFavorite: true,
      listStatus: 'completed',
      progress: 12,
      userRating: 10,
      updatedAt: Date.now(),
    },
  ];
  const taste = recs.buildTasteProfile(library);
  assert.equal(taste.topGenreNames[0], 'Fantasy');

  const candidates = [
    { id: 1, type: 'anime', title: 'Already In Library', synopsis: '', posterUrl: '', score: 9.8, year: 2024, status: 'Airing', episodes: 12, chapters: null, volumes: null, genres: [{ id: 10, name: 'Fantasy' }], studios: [], authors: [], apiSource: 'jikan' },
    { id: 2, type: 'anime', title: 'Slice Of Life', synopsis: '', posterUrl: '', score: 8.1, year: 2024, status: 'Airing', episodes: 12, chapters: null, volumes: null, genres: [{ id: 36, name: 'Slice of Life' }], studios: [], authors: [], apiSource: 'jikan' },
    { id: 3, type: 'anime', title: 'Epic Fantasy', synopsis: '', posterUrl: '', score: 8.0, year: 2024, status: 'Airing', episodes: 24, chapters: null, volumes: null, genres: [{ id: 10, name: 'Fantasy' }, { id: 2, name: 'Adventure' }], studios: [], authors: [], apiSource: 'jikan' },
  ];
  const ranked = recs.rankRecommendations(candidates, library, 5);
  assert.equal(ranked.length, 2);
  assert.equal(ranked[0].title, 'Epic Fantasy');
  assert.equal(ranked[1].title, 'Slice Of Life');
});
