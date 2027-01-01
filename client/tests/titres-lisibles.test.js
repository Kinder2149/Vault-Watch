// D2 — catalogue en français : plus de titres en chinois, japonais ou coréen. Titre français, sinon
// anglais ; sans aucun des deux, le titre n'est pas proposé (sauf recherche par titre). Réseau simulé.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import * as tmdb from '../src/tmdb.js';
import { setCatalogLanguage } from '../src/lang.js';

const appels = [];
// 1 : titre français ; 2 : seulement anglais ; 3, 4, 5 : ni français ni anglais (japonais, coréen, chinois).
const FR = { 1: 'Le Voyage', 2: '鬼滅の刃', 3: 'ちはやふる', 4: '오징어 게임', 5: '长安三万里' };
const EN = { ...FR, 1: 'The Journey', 2: 'Demon Slayer' };

const film = (titres) => (id) => ({
  id: Number(id), media_type: 'movie', title: titres[id], popularity: 10 - id, overview: 'x',
});

beforeEach(() => {
  appels.length = 0;
  setCatalogLanguage('fr');
  vi.stubEnv('VITE_TMDB_API_KEY', 'cle-de-test');
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url) => {
      const u = new URL(url);
      const chemin = u.pathname.replace('/3', '');
      const titres = u.searchParams.get('language') === 'en-US' ? EN : FR;
      appels.push({ chemin, langue: u.searchParams.get('language') });
      const fiche = chemin.match(/^\/movie\/(\d+)$/);
      const liste = chemin.startsWith('/discover/tv') ? [] : Object.keys(titres).map(film(titres));
      const corps = fiche ? film(titres)(fiche[1]) : { results: liste, cast: liste, parts: liste };
      return { ok: true, status: 200, json: async () => corps };
    })
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  setCatalogLanguage('fr');
});

const titres = (liste) => liste.map((i) => i.title).sort();
const LISIBLES = ['Demon Slayer', 'Le Voyage'];

describe('catalogue en français', () => {
  it.each([
    ['tendances', () => tmdb.getTrending()],
    ['nouveautés', () => tmdb.getRubrique({ rubrique: 'nouveautes', mediaType: 'movie' })],
    ['rayons', () => tmdb.discoverByMood({ mood: 'braquage' })],
    ['mot-clé', () => tmdb.discoverByKeyword({ keyword: 1 })],
    ['recommandations', () => tmdb.getRecommendations('movie', 99)],
    ['saga', () => tmdb.getCollection(9)],
    ['acteur', async () => (await tmdb.getActorFilmography(7)).results],
  ])('%s : français, sinon anglais, sinon pas proposé', async (_, appel) => {
    expect(titres(await appel())).toEqual(LISIBLES);
  });

  it('la recherche par titre ne perd aucun titre', async () => {
    const trouves = await tmdb.searchMulti('x');
    expect(trouves).toHaveLength(5);
    expect(trouves.map((i) => i.title)).toContain('Demon Slayer');
    expect(trouves.map((i) => i.title)).toContain('오징어 게임');
  });

  it('fiche et carte d’un titre suivi : anglais si besoin, titre gardé sinon', async () => {
    expect((await tmdb.getDetails('movie', 2)).title).toBe('Demon Slayer');
    expect((await tmdb.getCardInfo('movie', 2, 'fr-FR')).title).toBe('Demon Slayer');
    expect((await tmdb.getCardInfo('movie', 3, 'fr-FR')).title).toBe('ちはやふる');
  });

  it('un seul appel en plus par liste, aucun quand tout est lisible', async () => {
    await tmdb.getTrending();
    expect(appels.map((a) => a.langue)).toEqual(['fr-FR', 'en-US']);
    appels.length = 0;
    await tmdb.getCardInfo('movie', 1, 'fr-FR');
    expect(appels).toHaveLength(1);
  });
});
