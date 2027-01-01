// VB2 : fil « Découverte » personnalisé (E3) et mélange de « Suggestion » (E4).
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

vi.mock('../src/tmdb.js', async (original) => ({
  ...(await original()),
  getPageRecommandations: vi.fn(),
  getPageDecouverte: vi.fn(),
}));

let store, db, tmdb, profil;
const film = (id, extra = {}) => ({ id, mediaType: 'movie', title: `Film ${id}`, ...extra });
const cle = (i) => `${i.mediaType}-${i.id}`;

beforeEach(async () => {
  vi.resetModules();
  localStorage.clear();
  db = await import('../src/db.js');
  store = await import('../src/store.js');
  tmdb = await import('../src/tmdb.js');
  vi.clearAllMocks();
  await db.initDb();
  [profil] = await store.listProfiles();
  tmdb.getPageDecouverte.mockResolvedValue({ items: [], totalPages: 0 });
});

async function suivre(titre, status, rating = null) {
  await store.addToSuivi(profil.id, titre);
  await db.run('UPDATE suivi SET status = ?, rating = ? WHERE tmdb_id = ? AND media_type = ?', [
    status,
    rating,
    titre.id,
    titre.mediaType,
  ]);
}

// Trois pages par titre aimé ; chaque page redonne le film 1 (suivi) et le film 500 (commun à toutes).
const catalogue = () =>
  tmdb.getPageRecommandations.mockImplementation(async (_type, id, page) => ({
    items: [film(1), film(500), ...Array.from({ length: 8 }, (_, i) => film(id * 1000 + page * 100 + i))],
    totalPages: 3,
  }));

async function toutLire(fil) {
  const lots = [];
  for (let i = 0; i < 50; i++) {
    const lot = await fil.suivant();
    lots.push(lot);
    if (lot.fini) break;
  }
  return lots;
}

describe('Découverte personnalisée (E3)', () => {
  it('ne donne que des titres absents des listes, chacun une seule fois, jusqu’au bout du catalogue', async () => {
    catalogue();
    for (const id of [1, 2, 3, 4]) await suivre(film(id), 'vu');
    const lots = await toutLire(store.creerFilDecouverte(profil.id));
    const cles = lots.flatMap((l) => l.items).map(cle);
    expect(new Set(cles).size).toBe(cles.length);
    for (const id of [1, 2, 3, 4]) expect(cles).not.toContain(`movie-${id}`);
    // 4 titres x 3 pages x 8 titres propres, plus le titre commun.
    expect(cles).toHaveLength(97);
    expect(lots.length).toBeGreaterThan(1);
    expect(lots.at(-1).fini).toBe(true);
  });

  it('pas de rafale : un lot s’arrête dès qu’il est assez rempli', async () => {
    catalogue();
    for (let id = 1; id <= 30; id++) await suivre(film(id), 'vu');
    await store.creerFilDecouverte(profil.id).suivant();
    expect(tmdb.getPageRecommandations.mock.calls.length).toBeLessThanOrEqual(3);
  });

  it('part des mieux notés et ignore les abandonnés et les mal notés', async () => {
    catalogue();
    await suivre(film(1), 'vu', 1);
    await suivre(film(2), 'abandonne');
    await suivre(film(3), 'a_voir');
    await suivre(film(4), 'vu', 5);
    await toutLire(store.creerFilDecouverte(profil.id));
    const graines = tmdb.getPageRecommandations.mock.calls.map((c) => c[1]);
    expect(graines[0]).toBe(4);
    expect(new Set(graines)).toEqual(new Set([3, 4]));
  });

  it('continue avec le catalogue quand les recommandations sont épuisées (ou sans aucun suivi)', async () => {
    tmdb.getPageDecouverte.mockImplementation(async (type, _genre, page) => ({
      items: [{ id: page, mediaType: type, title: 'x' }],
      totalPages: 40,
    }));
    const lot = await store.creerFilDecouverte(profil.id).suivant();
    expect(lot.items.length).toBeGreaterThan(0);
    expect(lot.fini).toBe(false);
  });

  it('un échec du réseau ne perd pas la source', async () => {
    await suivre(film(2), 'vu');
    tmdb.getPageRecommandations.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    const fil = store.creerFilDecouverte(profil.id);
    expect((await fil.suivant()).echec).toBe(true);
    catalogue();
    expect((await fil.suivant()).items.length).toBeGreaterThan(0);
  });

  const populaires = () =>
    tmdb.getPageDecouverte.mockImplementation(async (type, _genre, page) => ({
      items: [{ id: 9000 + page, mediaType: type, title: 'x' }],
      totalPages: 40,
    }));
  const erreur = (status) => Object.assign(new Error(`Erreur TMDB (${status})`), { status });

  it('des titres supprimés de TMDB (404) sont écartés et le catalogue est atteint dès le premier lot', async () => {
    for (const id of [2, 3, 4]) await suivre(film(id), 'vu');
    tmdb.getPageRecommandations.mockRejectedValue(erreur(404));
    populaires();
    const fil = store.creerFilDecouverte(profil.id);
    const lot = await fil.suivant();
    expect(lot.echec).toBe(false);
    expect(lot.items.length).toBeGreaterThan(0);
    await fil.suivant();
    expect(tmdb.getPageRecommandations.mock.calls).toHaveLength(3);
  });

  it('des sources en panne durable ne barrent pas la route au catalogue', async () => {
    for (const id of [2, 3, 4]) await suivre(film(id), 'vu');
    tmdb.getPageRecommandations.mockRejectedValue(erreur(500));
    populaires();
    const fil = store.creerFilDecouverte(profil.id);
    await fil.suivant();
    expect((await fil.suivant()).items.length).toBeGreaterThan(0);
  });
});

describe('Suggestion : mélange (E4)', () => {
  const titre = (id, status) => film(id, { status });
  const items = [titre(1, 'a_voir'), titre(2, 'vu'), titre(3, 'abandonne'), titre(4, 'a_voir')];
  const recos = [film(2), film(3), film(10), film(11)];

  it('alterne « à voir » et nouveautés, jamais un titre vu ou abandonné', async () => {
    const { melanger } = await import('../src/components/Suggestions.jsx');
    expect(melanger(items, recos).map((i) => i.id)).toEqual([1, 10, 4, 11]);
  });

  it("l'écran montre les deux", async () => {
    const { default: Suggestions } = await import('../src/components/Suggestions.jsx');
    const html = renderToStaticMarkup(
      createElement(Suggestions, { items, suggestions: recos, suggestionsLoading: false, cardProps: {} })
    );
    for (const id of [1, 4, 10, 11]) expect(html).toContain(`>Film ${id}<`);
    for (const id of [2, 3]) expect(html).not.toContain(`>Film ${id}<`);
  });
});
