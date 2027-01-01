// VA4, retouche : la question « cocher les précédents ? » disparaît dès qu'une autre action
// change les épisodes cochés. Detail est appelé comme une fonction, avec des hooks minimaux
// (pas de DOM dans les tests) : ce sont ses vraies actions qu'on déclenche.
import { describe, it, expect, beforeEach, vi } from 'vitest';

const hooks = vi.hoisted(() => ({ cases: [], i: 0 }));

vi.mock('react', async (original) => {
  const case_ = (init) => {
    const i = hooks.i++;
    if (!(i in hooks.cases)) hooks.cases[i] = init();
    return hooks.cases[i];
  };
  return {
    ...(await original()),
    useState: (v) => {
      const c = case_(() => {
        const etat = { v: typeof v === 'function' ? v() : v };
        etat.set = (n) => (etat.v = typeof n === 'function' ? n(etat.v) : n);
        return etat;
      });
      return [c.v, c.set];
    },
    useRef: (v) => case_(() => ({ current: v })),
    useEffect: (effet, deps) => {
      const c = case_(() => ({}));
      const change = !c.deps || deps.some((d, k) => d !== c.deps[k]);
      c.deps = deps;
      if (change) effet();
    },
  };
});

vi.mock('../src/api.js', () => {
  const rend = (v) => vi.fn(async () => v);
  return {
    getDetails: rend(null),
    getSeasonsProgress: rend([]),
    getSeasonEpisodes: rend([1, 2].map((n) => ({ episodeNumber: n, watched: false }))),
    getProgress: rend({ watched: 1, aired: 2, total: 2, next: { season: 1, episode: 1 } }),
    markEpisode: rend(),
    unmarkEpisode: rend(),
    markWholeSeason: rend(),
    episodesPrecedents: rend([{ season: 1, numeros: [1] }]),
    unmarkWholeSeason: rend(),
    markSeasonWatched: rend(),
    markSeriesWatched: rend(),
    unmarkSeriesWatched: rend(),
    getItemListes: rend([]),
    getNote: rend(null),
    setNote: rend(),
    getVisionnages: rend([]),
    addVisionnage: rend(),
    removeVisionnage: rend(),
    setVisionnageDate: rend(),
    rewatchSeason: rend(),
    getCollection: rend([]),
    getRecommendations: rend([]),
    getFilmsEnSalle: rend([]),
  };
});

const { default: Detail } = await import('../src/components/Detail.jsx');
const { default: FicheSaisons } = await import('../src/components/FicheSaisons.jsx');
const { default: FicheProgression } = await import('../src/components/FicheProgression.jsx');

const cherche = (noeud, type) => {
  if (Array.isArray(noeud)) return noeud.map((n) => cherche(n, type)).find(Boolean);
  if (!noeud?.props) return undefined;
  return noeud.type === type ? noeud : cherche(noeud.props.children, type);
};

let suivi = true;
const ecran = () => {
  hooks.i = 0;
  return Detail({
    item: { id: 100, mediaType: 'tv', title: 'Série' },
    isFollowed: suivi,
    status: 'en_cours',
    listes: [],
    suivi: new Map(),
    cardProps: {},
    onSetStatus: () => {},
  });
};
const attend = () => new Promise((r) => setTimeout(r));
const saisons = () => cherche(ecran(), FicheSaisons).props;

// Saison 1 ouverte, épisode 2 coché : la question est là.
beforeEach(async () => {
  hooks.cases = [];
  suivi = true;
  ecran();
  await attend();
  await saisons().onOpenSeason(1);
  await saisons().onToggleEpisode(saisons().episodes[1]);
  expect(saisons().precedents).toMatchObject({ saison: 1, episode: 2 });
});

const saison = { seasonNumber: 1, aired: 2, watched: 1 };

describe('la question des épisodes précédents disparaît', () => {
  it.each([
    ['Cocher la saison', () => saisons().onToggleWholeSeason()],
    ['coche de la saison entière', () => saisons().onToggleSaison(saison, { stopPropagation() {} })],
    ['J’ai vu toute la série', () => saisons().onToggleSerie()],
    ['décocher l’épisode', () => saisons().onToggleEpisode(saisons().episodes[1])],
    ['épisode suivant', () => cherche(ecran(), FicheProgression).props.onMarquer()],
  ])('après : %s', async (_nom, action) => {
    await action();
    await attend();
    expect(saisons().precedents).toBeNull();
  });

  it('après retrait du suivi puis nouvel ajout', () => {
    suivi = false;
    ecran();
    suivi = true;
    expect(saisons().precedents).toBeNull();
  });
});
