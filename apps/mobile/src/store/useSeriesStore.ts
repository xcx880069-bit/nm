import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";
import type { Series, Episode } from "@constants/mockData";

interface NormalizedSeries {
  ids: string[];
  entities: Record<string, Series>;
}

interface NormalizedEpisodes {
  bySeriesId: Record<string, string[]>;
  entities: Record<string, Episode>;
}

interface SeriesState {
  series: NormalizedSeries;
  episodes: NormalizedEpisodes;
  savedSeriesIds: string[];
  searchHistory: string[];

  setSeries: (series: Series[]) => void;
  setEpisodesForSeries: (seriesId: string, episodes: Episode[]) => void;
  toggleSaved: (seriesId: string) => void;
  isSaved: (seriesId: string) => boolean;
  addSearchQuery: (q: string) => void;
  clearSearchHistory: () => void;

  getAllSeries: () => Series[];
  getSeriesById: (id: string) => Series | null;
  getEpisodesBySeriesId: (seriesId: string) => Episode[];
  getSavedSeries: () => Series[];
}

export const useSeriesStore = create<SeriesState>()(
  subscribeWithSelector((set, get) => ({
    series: { ids: [], entities: {} },
    episodes: { bySeriesId: {}, entities: {} },
    savedSeriesIds: [],
    searchHistory: [],

    setSeries: (seriesList) =>
      set(() => {
        const ids = seriesList.map((s) => s.id);
        const entities = Object.fromEntries(seriesList.map((s) => [s.id, s]));
        return { series: { ids, entities } };
      }),

    setEpisodesForSeries: (seriesId, epList) =>
      set((s) => {
        const epIds = epList.map((e) => e.id);
        const newEntities = Object.fromEntries(epList.map((e) => [e.id, e]));
        return {
          episodes: {
            bySeriesId: { ...s.episodes.bySeriesId, [seriesId]: epIds },
            entities: { ...s.episodes.entities, ...newEntities },
          },
        };
      }),

    toggleSaved: (seriesId) =>
      set((s) => ({
        savedSeriesIds: s.savedSeriesIds.includes(seriesId)
          ? s.savedSeriesIds.filter((id) => id !== seriesId)
          : [...s.savedSeriesIds, seriesId],
      })),

    isSaved: (seriesId) => get().savedSeriesIds.includes(seriesId),

    addSearchQuery: (q) =>
      set((s) => ({
        searchHistory: [q, ...s.searchHistory.filter((h) => h !== q)].slice(0, 10),
      })),

    clearSearchHistory: () => set({ searchHistory: [] }),

    getAllSeries: () => {
      const { ids, entities } = get().series;
      return ids.map((id) => entities[id]).filter(Boolean) as Series[];
    },

    getSeriesById: (id) => get().series.entities[id] ?? null,

    getEpisodesBySeriesId: (seriesId) => {
      const { bySeriesId, entities } = get().episodes;
      const ids = bySeriesId[seriesId] ?? [];
      return ids.map((id) => entities[id]).filter(Boolean) as Episode[];
    },

    getSavedSeries: () => {
      const { entities } = get().series;
      return get()
        .savedSeriesIds.map((id) => entities[id])
        .filter(Boolean) as Series[];
    },
  })),
);

export const selectAllSeries = (s: SeriesState) =>
  s.series.ids.map((id) => s.series.entities[id]).filter(Boolean) as Series[];
export const selectSavedIds = (s: SeriesState) => s.savedSeriesIds;
export const selectSearchHistory = (s: SeriesState) => s.searchHistory;
