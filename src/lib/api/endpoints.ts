import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import {
  buildMockArticles,
  buildMockVideos,
  mockBattingLeaders,
  mockStatHighlights,
  mockTrendingPlayers,
  mockWriters,
} from "@/lib/mocks/content";
import {
  mockAllMatches,
  mockIndiaFixtures,
  mockLiveMatches,
  mockResultMatches,
  mockSeriesChips,
  mockTicker,
  mockUpcomingMatches,
} from "@/lib/mocks/matches";
import { buildMockMatchday } from "@/lib/mocks/matchday";
import { buildMockMatchDetail } from "@/lib/mocks/matchdetail";
import { buildMockArticleDetail, buildMockNewsPage, listMockArticles } from "@/lib/mocks/news";
import { buildMockRankings } from "@/lib/mocks/rankings";
import { buildMockSearch } from "@/lib/mocks/search";
import { buildMockRecordsPage, buildMockStatsPage } from "@/lib/mocks/statistics";
import {
  buildMockPlayerPage,
  buildMockTeamPage,
  buildMockTournament,
  buildMockVideosPage,
  mockSeriesDirectory,
  mockTeamsDirectory,
} from "@/lib/mocks/sections";
import { emptyTeamProfile, mockTeamList, mockTeamProfiles } from "@/lib/mocks/teams";
import { builtInLegalPage } from "@/lib/legal-content";

import { ApiError, apiGet } from "./client";
import { apiConfig } from "./config";
import type {
  AdMap,
  Article,
  Directory,
  LegalPage,
  NewsCategory,
  PlayerList,
  PlayerPage,
  PublicSettings,
  SeoData,
  SitemapData,
  SearchResults,
  SearchType,
  RecordGroup,
  RecordsPageData,
  StatsPageData,
  StatsScope,
  TeamPage,
  TournamentDetail,
  VideosPage,
  ArticleDetail,
  BattingLeaders,
  CompetitionRef,
  FeaturedStories,
  Match,
  MatchDetail,
  Matchday,
  MatchdayView,
  MatchState,
  MatchSummaryStats,
  NewsPage,
  StaffProfile,
  StatHighlight,
  TeamFixtures,
  TeamSchedule,
  TeamSummary,
  TickerItem,
  TrendingPlayer,
  Video,
  RankingsData,
  Writer,
  WriterArticles,
} from "./types";

/**
 * For one story, match, team, series, writer or player: sample data only while the website runs without an API. With
 * one, a failed request stays a failure, so it is never shown (or cached) as sample data or as "not found", which
 * asks search engines to drop the page.
 */
function sampleOnly<T>(what: string, sample: () => T): () => T {
  return () => {
    if (!apiConfig.useMocks) {
      throw new ApiError(`The ${what} could not be loaded`);
    }

    return sample();
  };
}

/**
 * One function per Laravel endpoint. Each is cached with Next.js Cache Components
 * ("use cache"); revalidate on demand with revalidateTag(<tag>) from a webhook or
 * route handler when the Laravel backend publishes new content.
 *
 *   GET /ticker                    -> getTicker
 *   GET /competitions?featured=1   -> getFeaturedSeries
 *   GET /matches?state=            -> getMatches
 *   GET /matches/{slug}            -> getMatchDetail
 *   GET /matches/summary           -> getMatchSummary
 *   GET /articles/featured         -> getFeaturedStories
 *   GET /articles?per_page=        -> getLatestNews
 *   GET /news?category=&team=&limit= -> getNewsPage
 *   GET /articles/{slug}           -> getArticle
 *   GET /matchday?view=&competition=&tz= -> getMatchday
 *   GET /articles/top-headlines    -> getTopHeadlines
 *   GET /articles/most-read        -> getMostRead
 *   GET /stats/highlights          -> getStatHighlights
 *   GET /stats/batting-leaders     -> getBattingLeaders
 *   GET /players/trending          -> getTrendingPlayers
 *   GET /players?search=&role=&page= -> getPlayers
 *   GET /staff-profiles/{token}    -> getStaffProfile
 *   GET /teams/home                -> getHomeTeams
 *   GET /teams/{slug}/fixtures     -> getTeamFixtures
 *   GET /teams/{slug}/schedule     -> getTeamSchedule
 *   GET /videos/highlights         -> getVideoHighlights
 *   (static, no request)           -> getVideosPage, getVideo
 *   GET /writers                   -> getWriters
 *   GET /search?q=&type=&limit=    -> getSearchResults
 *   GET /stats?scope=&format=      -> getStatsPage
 *   GET /records?group=&format=    -> getRecordsPage
 */

export async function getTicker(): Promise<TickerItem[]> {
  "use cache";
  // "minutes" (not "seconds") so the ticker stays part of the prerendered shell;
  // breaking news still refreshes immediately through revalidateTag("ticker").
  cacheLife("minutes");
  cacheTag("ticker");

  return apiGet<TickerItem[]>("ticker", { fallback: () => mockTicker });
}

/**
 * The categories listed in the website footer, as chosen in the admin dashboard (Categories). Empty when none is
 * chosen or the API cannot be reached, so the footer never breaks a page.
 */
export async function getFooterCategories(): Promise<NewsCategory[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("articles");

  return apiGet<NewsCategory[]>("categories/footer", {
    fallback: () => [
      { slug: "analysis", name: "Analysis" },
      { slug: "international", name: "International" },
    ],
  }).catch((): NewsCategory[] => []);
}

export async function getFeaturedSeries(): Promise<CompetitionRef[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("competitions");

  return apiGet<CompetitionRef[]>("competitions", {
    query: { featured: 1 },
    fallback: () => mockSeriesChips,
  });
}

/**
 * Matches filtered by state. "live" includes innings breaks. They come in order of time; with `order: "priority"`
 * live matches and results put the competitions arranged in the admin dashboard and then the internationals first.
 */
export async function getMatches(state: MatchState | "all", limit?: number, order?: "priority"): Promise<Match[]> {
  "use cache";
  cacheLife("seconds");
  cacheTag("matches");

  return apiGet<Match[]>("matches", {
    query: { state: state === "all" ? null : state, limit, order },
    fallback: () => {
      const pool: Match[] =
        state === "live"
          ? mockLiveMatches
          : state === "upcoming"
            ? mockUpcomingMatches
            : state === "result"
              ? mockResultMatches
              : mockAllMatches;

      return limit ? pool.slice(0, limit) : pool;
    },
  });
}

/**
 * Fixtures for the Live Scores and Schedule pages: grouped by competition, except the month and year views,
 * which are grouped by date and hold the first `limit` matches (60 unless told otherwise).
 * GET /matchday?view=live|upcoming|result|yesterday|today|tomorrow|week|month|year&competition=<slug>&team=<slug>
 */
export async function getMatchday(view: MatchdayView, competition?: string, timezone?: string, team?: string, limit?: number): Promise<Matchday> {
  "use cache";
  cacheLife("seconds");
  cacheTag("matches");

  return apiGet<Matchday>("matchday", {
    query: { view, competition, tz: timezone, team, limit },
    fallback: () => {
      const day = buildMockMatchday(view);

      return competition
        ? { ...day, groups: day.groups.filter((entry) => entry.competition.slug === competition) }
        : day;
    },
  });
}

/**
 * Match centre: header, overview, scorecard, commentary, squads, stats and related news.
 * GET /matches/{slug}. Resolves to null when the match does not exist.
 */
export async function getMatchDetail(slug: string): Promise<MatchDetail | null> {
  "use cache";
  cacheLife("seconds");
  cacheTag("matches");

  return apiGet<MatchDetail | null>(`matches/${encodeURIComponent(slug)}`, {
    fallback: sampleOnly("match", () => buildMockMatchDetail(slug)),
    notFound: () => null,
  });
}

export async function getMatchSummary(): Promise<MatchSummaryStats> {
  "use cache";
  cacheLife("seconds");
  cacheTag("matches");

  return apiGet<MatchSummaryStats>("matches/summary", {
    fallback: () => ({
      matchesToday: 6,
      liveNow: mockLiveMatches.length,
      competitionsTracked: 8,
      dataProvider: "TMN Sport Live",
    }),
  });
}

export async function getFeaturedStories(): Promise<FeaturedStories> {
  "use cache";
  cacheLife("minutes");
  cacheTag("articles");

  return apiGet<FeaturedStories>("articles/featured", {
    fallback: () => buildMockArticles().featured,
  });
}

export async function getLatestNews(perPage = 9): Promise<Article[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("articles");

  return apiGet<Article[]>("articles", {
    query: { per_page: perPage },
    fallback: () => [...buildMockArticles().latest, ...listMockArticles()].slice(0, perPage),
  });
}

/**
 * News listing with optional category and team filters.
 * GET /news?category=<slug>&team=<team-slug>&limit=<n>
 */
export async function getNewsPage(category: string | undefined, limit: number, team?: string): Promise<NewsPage> {
  "use cache";
  cacheLife("minutes");
  cacheTag("articles");

  return apiGet<NewsPage>("news", {
    query: { category, team, limit },
    fallback: () => buildMockNewsPage(category, limit, team),
  });
}

/**
 * Single article with body blocks, tags and related stories. Resolves to null when unknown.
 * GET /articles/{slug}
 */
export async function getArticle(slug: string): Promise<ArticleDetail | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("articles");

  return apiGet<ArticleDetail | null>(`articles/${encodeURIComponent(slug)}`, {
    fallback: sampleOnly("story", () => buildMockArticleDetail(slug)),
    // A story the newsroom does not have must not be filled in with a sample one.
    notFound: () => null,
  });
}

export async function getTopHeadlines(): Promise<Article[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("articles");

  return apiGet<Article[]>("articles/top-headlines", {
    fallback: () => buildMockArticles().topHeadlines,
  });
}

export async function getMostRead(): Promise<Article[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("articles");

  return apiGet<Article[]>("articles/most-read", {
    fallback: () => buildMockArticles().mostRead,
  });
}

export async function getStatHighlights(): Promise<StatHighlight[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("stats");

  // Sample figures only without an API: a failed request shows nothing rather than made-up numbers.
  return apiGet<StatHighlight[]>("stats/highlights", { fallback: () => (apiConfig.useMocks ? mockStatHighlights : []) });
}

export async function getBattingLeaders(): Promise<BattingLeaders> {
  "use cache";
  // Minutes, so a failed request is not kept for long.
  cacheLife("minutes");
  cacheTag("stats");

  return apiGet<BattingLeaders>("stats/batting-leaders", {
    fallback: () => (apiConfig.useMocks ? mockBattingLeaders : { seasonLabel: "", note: "", rows: [] }),
  });
}

/** Players named in recent stories, then the leading run-scorers. The API sends an empty list when it has none. */
export async function getTrendingPlayers(): Promise<TrendingPlayer[]> {
  "use cache";
  // "minutes" so the list follows the news, and a failed request is not kept for long.
  cacheLife("minutes");
  cacheTag("players");

  return apiGet<TrendingPlayer[]>("players/trending", { fallback: () => mockTrendingPlayers });
}

/** GET /teams/home - the few teams of the home page's Team Fixtures section, chosen in the admin dashboard. */
export async function getHomeTeams(): Promise<TeamSummary[]> {
  "use cache";
  // Minutes: the choice is changed in the admin dashboard and should show up soon.
  cacheLife("minutes");
  cacheTag("teams");

  return apiGet<TeamSummary[]>("teams/home", { fallback: () => mockTeamList.slice(0, 15) });
}

export async function getTeamFixtures(slug: string): Promise<TeamFixtures | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("teams", "matches");

  return apiGet<TeamFixtures | null>(`teams/${encodeURIComponent(slug)}/fixtures`, {
    fallback: () => {
      const team = mockTeamList.find((candidate) => candidate.slug === slug);
      if (!team) {
        return null;
      }

      const matches =
        slug === "india"
          ? mockIndiaFixtures
          : mockAllMatches.filter(
              (match) => match.home.team.slug === slug || match.away.team.slug === slug,
            );

      return { team: { ...team, ...(mockTeamProfiles[slug] ?? emptyTeamProfile) }, matches };
    },
  });
}

/** GET /teams/{slug}/schedule - all of one team's upcoming matches and results. Null when there is no such team. */
export async function getTeamSchedule(slug: string): Promise<TeamSchedule | null> {
  "use cache";
  // Seconds: the page carries live scores.
  cacheLife("seconds");
  cacheTag("teams", "matches");

  return apiGet<TeamSchedule | null>(`teams/${encodeURIComponent(slug)}/schedule`, {
    notFound: () => null,
    fallback: () => {
      // Sample matches only without an API: a failed request must not turn into a 404 or made-up fixtures.
      if (!apiConfig.useMocks) {
        return { team: null, upcoming: [], results: [] };
      }

      const team = mockTeamList.find((candidate) => candidate.slug === slug);
      if (!team) {
        return null;
      }

      const matches = mockAllMatches.filter((match) => match.home.team.slug === slug || match.away.team.slug === slug);

      return {
        team,
        upcoming: matches.filter((match) => match.state !== "result"),
        results: matches.filter((match) => match.state === "result"),
      };
    },
  });
}

export async function getVideoHighlights(): Promise<Video[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("videos");

  // Sample clips appear only while the website runs without an API, never on the live site.
  return apiGet<Video[]>("videos/highlights", { fallback: () => (apiConfig.useMocks ? buildMockVideos() : []) });
}

export async function getWriters(): Promise<Writer[]> {
  "use cache";
  cacheLife("days");
  cacheTag("writers");

  return apiGet<Writer[]>("writers", { fallback: () => mockWriters });
}

/** GET /videos/{slug} - one video with its player address. */
export async function getVideo(slug: string): Promise<Video | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("videos");

  return apiGet<Video | null>(`videos/${encodeURIComponent(slug)}`, {
    fallback: sampleOnly("video", () => {
      const page = buildMockVideosPage(undefined, 100);
      const all = [...(page.featured ? [page.featured] : []), ...page.videos, ...buildMockVideos()];

      return all.find((video) => video.slug === slug) ?? null;
    }),
    notFound: () => null,
  });
}

/** GET /writers/{slug} - writer profile. */
export async function getWriter(slug: string): Promise<Writer | null> {
  "use cache";
  // Short-lived: a "not found" kept from one failed request would hide a real author's page from search engines.
  cacheLife("minutes");
  cacheTag("writers");

  return apiGet<Writer | null>(`writers/${encodeURIComponent(slug)}`, {
    fallback: sampleOnly("writer", () => mockWriters.find((writer) => writer.slug === slug) ?? null),
    notFound: () => null,
  });
}

/**
 * GET /writers/{slug}/articles - every published story of one author, newest first.
 * Cached under the "articles" tag, so a story published in the admin shows up on the profile straight away.
 */
export async function getWriterArticles(slug: string, limit: number): Promise<WriterArticles> {
  "use cache";
  cacheLife("minutes");
  cacheTag("articles", "writers");

  return apiGet<WriterArticles>(`writers/${encodeURIComponent(slug)}/articles`, {
    query: { limit },
    fallback: () => {
      const own = [...buildMockArticles().latest, ...listMockArticles()]
        .filter((entry) => entry.author.slug === slug)
        .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));

      return { articles: own.slice(0, limit), total: own.length };
    },
  });
}

/** GET /series - directory of series and tournaments grouped by current / upcoming / completed. */
export async function getSeriesDirectory(): Promise<Directory> {
  "use cache";
  cacheLife("hours");
  cacheTag("competitions");

  return apiGet<Directory>("series", { fallback: () => mockSeriesDirectory });
}

/** GET /series?scope=all - every competition with matches, grouped for the menus (international, franchise, domestic...). */
export async function getAllCompetitions(): Promise<Directory> {
  "use cache";
  cacheLife("hours");
  cacheTag("competitions");

  return apiGet<Directory>("series", { query: { scope: "all" }, fallback: () => mockSeriesDirectory });
}

/** GET /series/{slug} - tournament overview, matches, points table, teams, statistics and news. */
export async function getTournament(slug: string): Promise<TournamentDetail | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("competitions", "matches");

  return apiGet<TournamentDetail | null>(`series/${encodeURIComponent(slug)}`, {
    fallback: sampleOnly("series", () => buildMockTournament(slug)),
    notFound: () => null,
  });
}

/** GET /teams/directory - national and domestic sides grouped for the Teams page. */
export async function getTeamsDirectory(): Promise<Directory> {
  "use cache";
  cacheLife("days");
  cacheTag("teams");

  return apiGet<Directory>("teams/directory", { fallback: () => mockTeamsDirectory });
}

/**
 * GET /rankings - the official team rankings for every format, men's and women's.
 * Sample figures are only shown when the site runs without an API; with one, a missing table is reported as
 * not available, never filled with made-up numbers.
 */
export async function getRankings(): Promise<RankingsData> {
  "use cache";
  cacheLife("minutes");
  cacheTag("teams");

  return apiGet<RankingsData>("rankings", {
    fallback: () => (apiConfig.useMocks ? buildMockRankings() : { formats: [], updatedAt: null, tables: {} }),
  });
}

/** GET /teams/{slug} - team profile with rankings and featured players. */
export async function getTeamPage(slug: string): Promise<TeamPage | null> {
  "use cache";
  // Minutes, not hours: a squad or ranking brought in by the data sync should show up soon after.
  cacheLife("minutes");
  cacheTag("teams", "players");

  return apiGet<TeamPage | null>(`teams/${encodeURIComponent(slug)}`, {
    fallback: sampleOnly("team", () => buildMockTeamPage(slug)),
    notFound: () => null,
  });
}

/**
 * GET /staff-profiles/{token} - the public profile behind a staff member's QR code. Null when there is none, and
 * "unavailable" when it could not be loaded.
 */
export async function getStaffProfile(token: string): Promise<StaffProfile | "unavailable" | null> {
  "use cache";
  // Seconds: a deleted account's profile must disappear at once.
  cacheLife("seconds");
  cacheTag("staff");

  return apiGet<StaffProfile | "unavailable" | null>(`staff-profiles/${encodeURIComponent(token)}`, {
    // Never sample data here: the page speaks about a real person.
    fallback: () => "unavailable",
    notFound: () => null,
  });
}

/**
 * GET /players/{slug} - player profile, career statistics and related news.
 * Resolves to null only when the player does not exist; a request that fails throws.
 */
export async function getPlayerPage(slug: string): Promise<PlayerPage | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("players", "articles");

  return apiGet<PlayerPage | null>(`players/${encodeURIComponent(slug)}`, {
    fallback: sampleOnly("player", () => buildMockPlayerPage(slug)),
    notFound: () => null,
  });
}

/** GET /players?search=&role=&page= - every player, a page at a time. A request that fails throws. */
export async function getPlayers(search: string, role: string, page: number): Promise<PlayerList> {
  "use cache";
  cacheLife("minutes");
  cacheTag("players");

  return apiGet<PlayerList>("players", {
    query: { search, role, page },
    fallback: () => {
      if (!apiConfig.useMocks) {
        throw new ApiError("The players could not be loaded");
      }

      const players = mockTrendingPlayers.filter((player) => player.name.toLowerCase().includes(search.toLowerCase()));

      return { players, total: players.length, page: 1, lastPage: 1 };
    },
  });
}

/**
 * Statistics centre: leaderboards for a scope (player, team or tournament) and format.
 * GET /stats?scope=player|team|tournament&format=Test|ODI|T20I|T20
 */
export async function getStatsPage(scope: StatsScope, format?: string): Promise<StatsPageData> {
  "use cache";
  cacheLife("hours");
  cacheTag("stats");

  // Sample figures only without an API; a live site with no data says so instead of showing made-up numbers.
  return apiGet<StatsPageData>("stats", {
    query: { scope, format },
    fallback: () => (apiConfig.useMocks ? buildMockStatsPage(scope, format) : { scope, format: format ?? null, metricCount: 0, tables: [] }),
  });
}

/**
 * Records centre: landmark performances for a record group and format.
 * GET /records?group=batting|bowling|team|tournament&format=Test|ODI|T20I|T20
 */
export async function getRecordsPage(group?: RecordGroup, format?: string): Promise<RecordsPageData> {
  "use cache";
  cacheLife("hours");
  cacheTag("stats");

  return apiGet<RecordsPageData>("records", {
    query: { group, format },
    fallback: () =>
      apiConfig.useMocks
        ? buildMockRecordsPage(group, format)
        : { group: group ?? null, format: format ?? null, total: 0, groupCounts: { batting: 0, bowling: 0, team: 0, tournament: 0 }, records: [] },
  });
}

/** GET /videos - the Videos page: categories, the featured clip and the newest videos. */
export async function getVideosPage(category: string | undefined, limit: number): Promise<VideosPage> {
  "use cache";
  cacheLife("minutes");
  cacheTag("videos");

  return apiGet<VideosPage>("videos", {
    query: { category, limit },
    fallback: () => (apiConfig.useMocks ? buildMockVideosPage(category, limit) : { categories: [], featured: null, videos: [], total: 0 }),
  });
}

/**
 * GET /ads - the advertisement running on each placement, edited in the admin dashboard. While the API is
 * unreachable no ad is shown, so a failure never breaks a page.
 */
export async function getAds(): Promise<AdMap> {
  "use cache";
  cacheLife("minutes");
  cacheTag("ads");

  return apiGet<AdMap>("ads", { fallback: () => ({}) }).catch((): AdMap => ({}));
}

/**
 * Website settings for the public site (GET /settings): contact details, Google tag IDs and consent
 * mode, all edited in the admin dashboard. Anything left empty there falls back to the environment
 * (GA_MEASUREMENT_ID, ADSENSE_CLIENT_ID, CONSENT_MODE, CONTACT_EMAIL, CONTACT_ADDRESS).
 */
export async function getPublicSettings(): Promise<PublicSettings> {
  "use cache";
  cacheLife("minutes");
  cacheTag("settings");

  const stored = await apiGet<Partial<PublicSettings>>("settings", { fallback: () => ({}) }).catch(
    (): Partial<PublicSettings> => ({}),
  );
  const env = (name: string): string => process.env[name]?.trim() ?? "";

  return {
    websiteName: stored.websiteName || "TMN Sport",
    contactEmail: stored.contactEmail || env("CONTACT_EMAIL"),
    contactAddress: stored.contactAddress || env("CONTACT_ADDRESS"),
    gaMeasurementId: stored.gaMeasurementId || env("GA_MEASUREMENT_ID"),
    adsenseClientId: stored.adsenseClientId || env("ADSENSE_CLIENT_ID"),
    adsenseDefaultSlot: stored.adsenseDefaultSlot || "",
    // Off unless the dashboard says so, except while the website runs on sample data.
    showSampleAds: stored.showSampleAds === true || apiConfig.useMocks,
    consentMode: (stored.consentMode || env("CONSENT_MODE")) === "google" ? "google" : "builtin",
    socialX: stored.socialX || "",
    socialFacebook: stored.socialFacebook || "",
    socialInstagram: stored.socialInstagram || "",
    socialYoutube: stored.socialYoutube || "",
    socialTiktok: stored.socialTiktok || "",
    socialWhatsapp: stored.socialWhatsapp || "",
  };
}

const defaultSeo: SeoData = {
  settings: {
    seoSiteUrl: "",
    seoTitleTemplate: "%s | TMN Sport",
    seoDefaultImage: "",
    seoTwitterHandle: "",
    seoIndexing: true,
    seoIndexDataPages: false,
    seoGoogleVerification: "",
    seoBingVerification: "",
  },
  pages: {},
};

/**
 * Search and share settings written in the admin SEO screen (GET /seo): the title format, default picture,
 * indexing switch and verification codes, and the text of every page. When the API cannot be reached the
 * built-in defaults apply, so the pages keep their own titles and descriptions.
 */
export async function getSeo(): Promise<SeoData> {
  "use cache";
  cacheLife("minutes");
  cacheTag("seo", "settings");

  const stored = await apiGet<Partial<SeoData>>("seo", { fallback: () => defaultSeo }).catch((): Partial<SeoData> => ({}));

  return { settings: { ...defaultSeo.settings, ...stored.settings }, pages: stored.pages ?? {} };
}

/** The addresses sitemap.xml lists. GET /sitemap */
export async function getSitemap(): Promise<SitemapData> {
  "use cache";
  cacheLife("hours");
  cacheTag("articles", "seo");

  return apiGet<SitemapData>("sitemap", {
    fallback: () => ({ articles: [], writers: [], teams: [], players: [], series: [], matches: [], videos: [] }),
  }).catch((): SitemapData => ({ articles: [], writers: [], teams: [], players: [], series: [], matches: [], videos: [] }));
}

/**
 * GET /pages/{slug} - editorial legal pages (privacy policy, cookies, terms of use).
 * A page saved in the admin dashboard wins; until then (or if the API is unreachable) the text built
 * into the website is used, so these pages always render. The contact card comes from the settings.
 */
export async function getLegalPage(slug: string): Promise<LegalPage | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("pages", "settings");

  const edited = await apiGet<LegalPage | null>(`pages/${encodeURIComponent(slug)}`, { fallback: () => null }).catch(
    () => null,
  );
  const settings = await getPublicSettings();
  const page = edited ?? builtInLegalPage(slug, settings.consentMode);

  if (!page) {
    return null;
  }

  return { ...page, contact: { email: settings.contactEmail, address: settings.contactAddress } };
}

/**
 * Site-wide search across stories, matches, teams, players and videos.
 * GET /search?q=<text>&type=all|news|matches|teams|players|videos&limit=<n>
 */
export async function getSearchResults(query: string, type: SearchType, limit: number): Promise<SearchResults> {
  "use cache";
  cacheLife("minutes");
  cacheTag("search", "articles", "matches", "teams", "players", "videos");

  return apiGet<SearchResults>("search", {
    query: { q: query, type: type === "all" ? null : type, limit },
    fallback: () => buildMockSearch(query, type, limit),
  });
}
