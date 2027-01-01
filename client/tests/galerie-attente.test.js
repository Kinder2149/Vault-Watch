// VB1 : galerie « En attente » et filtres repliés. Rendu simulé des vrais écrans (sans effets).
import { describe, it, expect, beforeEach } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import Tonight from '../src/components/Tonight.jsx';
import Lists from '../src/components/Lists.jsx';
import BarreFiltres from '../src/components/BarreFiltres.jsx';
import { FILTRES_BIBLIO_VIDES, FILTRES_DECOUVERTE_VIDES, filtresDecouverteActifs } from '../src/filtres.js';

const titre = (id, mediaType, status, extra = {}) => ({ id, mediaType, status, title: `Titre ${id}`, ...extra });
const items = [
  titre(1, 'movie', 'a_voir'),
  titre(2, 'tv', 'en_cours'),
  titre(3, 'movie', 'a_voir', { releaseDate: '2099-01-01' }),
  titre(4, 'movie', 'vu'),
  ...Array.from({ length: 20 }, (_, i) => titre(10 + i, 'movie', 'a_voir')),
];
const rien = () => {};
const cardProps = { onOpenDetail: rien, onToggleFollow: rien, onSetStatus: rien, onLongPress: rien };

const ceSoir = () =>
  renderToStaticMarkup(
    createElement(Tonight, {
      items,
      cardProps,
      suggestions: [],
      suggestionsLoading: false,
      suivi: new Map(),
      dejaChezMoi: () => false,
      catalogLang: 'fr',
      subTab: 'attente',
      onSubTab: rien,
      profileId: 1,
      filtres: FILTRES_DECOUVERTE_VIDES,
      onFiltres: rien,
    })
  );

beforeEach(() => {
  globalThis.localStorage = { getItem: () => null, setItem: rien, removeItem: rien };
});

describe('Ce soir > En attente : galerie', () => {
  it('montre tous les titres en cours et à voir, sans limite ni titre vu', () => {
    const html = ceSoir();
    for (const t of items.filter((i) => i.status !== 'vu')) expect(html).toContain(`>${t.title}<`);
    expect(html).not.toContain('>Titre 4<');
  });

  it('propose les filtres Tout / Films / Séries et En cours / À voir avant les affiches', () => {
    const html = ceSoir();
    const premiere = html.indexOf('class="grid galerie"');
    for (const libelle of ['>Tout<', '>Films<', '>Séries<', '>En cours<', '>À voir<']) {
      expect(html.indexOf(libelle)).toBeGreaterThan(-1);
      expect(html.indexOf(libelle)).toBeLessThan(premiere);
    }
  });

  it("l'idée du soir est repliée derrière son bouton", () => {
    const html = ceSoir();
    expect(html).toContain('Idée du soir');
    expect(html).not.toContain('class="hero');
  });
});

describe('Filtres secondaires repliés', () => {
  it('Mes listes : ni tri, ni plateformes, ni sagas tant que « Filtres » est fermé', () => {
    const html = renderToStaticMarkup(
      createElement(Lists, {
        items,
        listes: [{ id: 'l1', name: 'Soirée', count: 2 }],
        filtres: FILTRES_BIBLIO_VIDES,
        onFiltres: rien,
        ...cardProps,
      })
    );
    expect(html).toContain('Filtres');
    expect(html).toContain('Soirée');
    expect(html).toContain('Statistiques');
    for (const replie of ['Trier par', 'Sur mes plateformes', '>Sagas<']) expect(html).not.toContain(replie);
  });

  it('Recherche : « Sur mes plateformes » est dans le panneau, le bouton signale qu’il agit', () => {
    const html = renderToStaticMarkup(
      createElement(BarreFiltres, {
        filtres: { ...FILTRES_DECOUVERTE_VIDES, surMesPlateformes: true },
        onChange: rien,
        vides: FILTRES_DECOUVERTE_VIDES,
        actifs: filtresDecouverteActifs,
        surMesPlateformes: { nbChoisies: 1, masques: 0, onChoisir: rien },
      })
    );
    expect(html).not.toContain('chip--plateformes');
    expect(html).toContain('filtres-bar__dot');
  });
});
