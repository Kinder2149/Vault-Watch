// VA4 : rattraper les épisodes précédents (D4) et synopsis sous les saisons (D5).
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import FicheSaisons from '../src/components/FicheSaisons.jsx';

vi.mock('../src/tmdb.js', () => ({
  getSeriesStructure: vi.fn(),
  getEpisodes: vi.fn(),
  getRecommendations: vi.fn(),
  getCardInfo: vi.fn(),
  getRuntime: vi.fn(),
}));

const ep = (n, airDate = '2019-01-01') => ({ episodeNumber: n, name: `E${n}`, airDate });
const EPISODES = {
  0: [ep(1)], // spécial
  1: [ep(1), ep(2)],
  2: [ep(1), ep(2, '2999-01-01'), ep(3), ep(4), ep(5)],
  3: [ep(1)],
};

let store, profil;

beforeEach(async () => {
  vi.resetModules();
  localStorage.clear();
  const db = await import('../src/db.js');
  store = await import('../src/store.js');
  const tmdb = await import('../src/tmdb.js');
  tmdb.getSeriesStructure.mockResolvedValue({
    seasons: [0, 1, 2, 3].map((n) => ({ seasonNumber: n, episodeCount: EPISODES[n].length })),
    lastAired: { season: 3, episode: 1 },
  });
  tmdb.getEpisodes.mockImplementation(async (_id, s) => EPISODES[s]);
  await db.initDb();
  [profil] = await store.listProfiles();
  await store.addToSuivi(profil.id, { id: 100, mediaType: 'tv', title: 'Série', year: '2019' });
});

const coches = async () => {
  const liste = [];
  for (const s of [1, 2, 3]) {
    for (const e of await store.getSeasonEpisodes(profil.id, 100, s)) {
      if (e.watched) liste.push(`${s}-${e.episodeNumber}`);
    }
  }
  return liste;
};

describe('D4 : épisodes précédents', () => {
  it('propose tout ce qui précède et est diffusé, saisons précédentes comprises, sans les spéciaux', async () => {
    await store.markEpisode(profil.id, 100, 1, 2); // déjà coché : pas reproposé
    await store.markEpisode(profil.id, 100, 2, 4);
    expect(await store.episodesPrecedents(profil.id, 100, 2, 4)).toEqual([
      { season: 1, numeros: [1] },
      { season: 2, numeros: [1, 3] }, // 2 pas encore diffusé
    ]);
  });

  it('tant qu’on n’a pas accepté, seul l’épisode 4 est coché', async () => {
    await store.markEpisode(profil.id, 100, 2, 4);
    await store.episodesPrecedents(profil.id, 100, 2, 4);
    expect(await coches()).toEqual(['2-4']);
  });

  it('accepter coche tout, puis il n’y a plus rien à proposer', async () => {
    await store.markEpisode(profil.id, 100, 2, 4);
    for (const g of await store.episodesPrecedents(profil.id, 100, 2, 4)) {
      await store.markWholeSeason(profil.id, 100, g.season, g.numeros);
    }
    expect(await coches()).toEqual(['1-1', '1-2', '2-1', '2-3', '2-4']);
    expect(await store.episodesPrecedents(profil.id, 100, 2, 4)).toEqual([]);
  });
});

const rien = () => {};
const ecran = (props) =>
  renderToStaticMarkup(
    createElement(FicheSaisons, {
      seasons: [{ seasonNumber: 2, name: 'Saison 2', aired: 5, watched: 1 }],
      expanded: 2,
      episodes: [3, 4, 5].map((n) => ({ ...ep(n), watched: n === 4 })),
      visionnagesParEpisode: new Map(),
      saisonVue: () => false,
      synopsis: createElement('p', null, 'LE SYNOPSIS'),
      onToggleDates: rien,
      ...props,
    })
  );

describe('écran de la fiche', () => {
  it('pose la question sous l’épisode coché, avec accepter et refuser', () => {
    const html = ecran({
      precedents: { saison: 2, episode: 4, groupes: [{ season: 1, numeros: [1, 2] }] },
    });
    expect(html).toContain('2 épisodes précédents ne sont pas cochés, saisons précédentes comprises');
    expect(html).toContain('Oui, les cocher');
    expect(html).toContain('Non, seulement celui-ci');
    expect(html.indexOf('ep-2-4')).toBeLessThan(html.indexOf('alertdialog'));
    expect(html.indexOf('alertdialog')).toBeLessThan(html.indexOf('ep-2-5'));
    expect(ecran({})).not.toContain('alertdialog');
  });

  it('D5 : le synopsis suit les saisons et épisodes, avant le raccourci « toute la série »', () => {
    const html = ecran({});
    expect(html.indexOf('ep-2-5')).toBeLessThan(html.indexOf('LE SYNOPSIS'));
    expect(html.indexOf('LE SYNOPSIS')).toBeLessThan(html.indexOf('toute la série'));
  });
});
