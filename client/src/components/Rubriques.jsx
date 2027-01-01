import { useState, useEffect, useRef } from 'react';
import Vide from './Vide.jsx';
import HorsLigne from './HorsLigne.jsx';
import { GrilleFantome } from './Fantomes.jsx';
import { estErreurReseau } from '../reseau.js';
import MovieCard from './MovieCard.jsx';
import BarreFiltres from './BarreFiltres.jsx';
import { appliquerFiltresDecouverte } from '../filtres.js';
import { getRubrique, creerFilDecouverte, garderSurMesPlateformes } from '../api.js';
import { usePlateformes } from '../usePlateformes.js';
import { lirePlateformes } from '../plateformes.js';

// Rubriques TMDB (Tendances, Nouveautés, À venir) : grille paginée, titres déjà
// suivis masqués. Une page TMDB (20 titres), une fois masqué ce qu'on a déjà,
// n'en laissait parfois qu'une poignée : on en charge 3 d'un coup, et « Voir
// plus » en ajoute 3 autres.
//
// « Ce soir > Découverte » (`personnalisee`) n'a pas de rubrique : un fil sans fin choisi d'après le suivi.
//
// Sert deux écrans :
//  - la recherche à vide : une seule rubrique (Tendances), le filtre Films /
//    Séries est celui de la recherche (`mediaFilter` fourni) ;
//  - « Ce soir > Découverte » : le fil personnalisé, avec le panneau de filtres « Ce soir » (`filtres`,
//    `onFiltres`, `barre`).
const TOUTES = [
  ['tendances', 'Tendances'],
  ['nouveautes', 'Nouveautés'],
  ['avenir', 'À venir'],
];
const keyOf = (item) => `${item.mediaType}-${item.id}`;

export default function Rubriques({ personnalisee = false, ...props }) {
  if (!personnalisee) return <Grille {...props} />;
  const { resetKey, filtres } = props;
  // Autre langue, autre type ou autre genre : le fil repart de zéro.
  return <FilPersonnel key={`${resetKey}|${filtres.media}|${filtres.genre}`} {...props} />;
}

// Après ce nombre de lots sans un seul titre affichable (filtres serrés), on ne charge plus tout seul.
const LOTS_VIDES_MAX = 3;

function FilPersonnel({ suivi, dejaChezMoi, cardProps, filtres, onFiltres, barre }) {
  const fil = useRef(null);
  const enCours = useRef(false);
  const repere = useRef(null);
  const [lots, setLots] = useState([]);
  const [etat, setEtat] = useState({ charge: false, fini: false, echec: false });
  const autoPossible = typeof IntersectionObserver !== 'undefined';

  async function charger() {
    if (enCours.current) return;
    enCours.current = true;
    setEtat((e) => ({ ...e, charge: true, echec: false }));
    try {
      fil.current ||= creerFilDecouverte({ media: filtres.media, genre: filtres.genre });
      const { items, fini, echec } = await fil.current.suivant();
      setLots((l) => [...l, items]);
      setEtat({ charge: false, fini, echec });
    } catch {
      setEtat({ charge: false, fini: false, echec: true });
    } finally {
      enCours.current = false;
    }
  }

  // « Sur mes plateformes » : relevé titre par titre (mémorisé), comme pour les suggestions.
  const { noms, cle: clePlateformes } = usePlateformes();
  const surPlateformes = !!filtres.surMesPlateformes && noms.size > 0;
  const [gardes, setGardes] = useState(null);
  const [releves, setReleves] = useState(0); // nombre de lots dont les offres sont lues
  useEffect(() => {
    if (!surPlateformes) return undefined;
    let courant = true;
    garderSurMesPlateformes(lots.flat(), noms).then((l) => {
      if (!courant) return;
      setGardes(new Set(l.map(keyOf)));
      setReleves(lots.length);
    });
    return () => {
      courant = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [surPlateformes, lots, clePlateformes]);
  const enReleve = surPlateformes && releves < lots.length;

  // Filtres et tri lot par lot : ce qui est déjà à l'écran ne change pas de place quand la suite arrive.
  const parLot = lots.map((lot) =>
    appliquerFiltresDecouverte(
      surPlateformes ? lot.filter((r) => gardes?.has(keyOf(r))) : lot,
      filtres
    ).filter((r) => !dejaChezMoi(r))
  );
  const visibles = parLot.flat();
  const bloque =
    parLot.length >= LOTS_VIDES_MAX && parLot.slice(-LOTS_VIDES_MAX).every((l) => l.length === 0);

  // Le repère en pied de grille approche de l'écran : lot suivant. Un panneau masqué ne déclenche rien.
  useEffect(() => {
    if (!autoPossible || !repere.current || etat.fini || etat.echec || etat.charge || enReleve || bloque) {
      return undefined;
    }
    const veille = new IntersectionObserver(
      ([entree]) => entree.isIntersecting && charger(),
      { rootMargin: '600px' }
    );
    veille.observe(repere.current);
    return () => veille.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lots.length, etat, enReleve, bloque]);

  const attente = etat.charge || enReleve;
  return (
    <>
      <BarreFiltres filtres={filtres} onChange={onFiltres} {...barre} />
      <section className="grid">
        {visibles.map((item) => (
          <MovieCard
            key={keyOf(item)}
            item={item}
            isFollowed={suivi.has(keyOf(item))}
            status={suivi.get(keyOf(item))?.status}
            {...cardProps}
          />
        ))}
      </section>
      {attente && <GrilleFantome />}
      {!attente && etat.echec && visibles.length === 0 && <HorsLigne onRetry={charger} />}
      {!attente && !etat.echec && visibles.length === 0 && (etat.fini || bloque) && (
        <Vide
          icone="film"
          titre="Aucun titre ne correspond"
          texte="Change de filtres, ou reviens un peu plus tard."
          action={{ label: 'Réinitialiser', onClick: () => onFiltres(barre.vides) }}
        />
      )}
      <div ref={repere} />
      {!attente && !etat.fini && (!autoPossible || bloque || (etat.echec && visibles.length > 0)) && (
        <div className="voirplus">
          <button className="btn btn--ghost" onClick={charger}>
            Voir plus
          </button>
        </div>
      )}
    </>
  );
}

function Grille({
  rubriques = TOUTES,
  mediaFilter: filtreFourni,
  suivi,
  dejaChezMoi,
  cardProps,
  resetKey, // change quand le catalogue change de langue : on recharge
  filtres, // panneau commun (voir BarreFiltres) : type, année, genre, tri
  onFiltres,
  barre,
}) {
  const [rubrique, setRubrique] = useState(rubriques[0][0]);
  const [filtrePropre, setFiltrePropre] = useState('all');
  const mediaFilter = filtreFourni ?? (filtres ? filtres.media : filtrePropre);
  // « Sur mes plateformes » part chez TMDB (discover) : actif si l'interrupteur est allumé ET qu'au moins une
  // plateforme est choisie.
  const choisies = lirePlateformes();
  const plateformes = filtres?.surMesPlateformes ? choisies : [];
  const clePlateformes = plateformes.join(',');

  const [items, setItems] = useState([]);
  const [page, setPage] = useState(0); // dernière page chargée
  const [plus, setPlus] = useState(true);
  const [charge, setCharge] = useState(false);
  const [horsLigne, setHorsLigne] = useState(false);
  const seq = useRef(0);

  async function charger(ajouter = false) {
    const moi = ++seq.current;
    setCharge(true);
    const depuis = ajouter ? page + 1 : 1;
    try {
      let echecs = 0;
      let derniereErreur = null;
      const lots = await Promise.all(
        [depuis, depuis + 1, depuis + 2].map((p) =>
          getRubrique({ rubrique, mediaType: mediaFilter, page: p, plateformes }).catch((e) => {
            echecs += 1;
            derniereErreur = e;
            return [];
          })
        )
      );
      if (moi !== seq.current) return; // rubrique/filtre changé entre-temps
      setHorsLigne(echecs === lots.length && estErreurReseau(derniereErreur));
      setPage(depuis + 2);
      setPlus(lots[2].length > 0);
      setItems((prev) => {
        const base = ajouter ? prev : [];
        const vus = new Set(base.map(keyOf));
        return [...base, ...lots.flat().filter((r) => !vus.has(keyOf(r)) && vus.add(keyOf(r)))];
      });
    } catch {
      /* réseau indisponible : la grille reste vide */
    } finally {
      if (moi === seq.current) setCharge(false);
    }
  }

  // Vidé d'abord : on ne montre pas les Tendances sous le titre « Nouveautés »
  // le temps que la réponse arrive.
  useEffect(() => {
    setItems([]);
    charger();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rubrique, mediaFilter, resetKey, clePlateformes]);

  const filtrees = filtres
    ? appliquerFiltresDecouverte(items, filtres)
    : mediaFilter === 'all'
      ? items
      : items.filter((r) => r.mediaType === mediaFilter);
  const visibles = filtrees.filter((r) => !dejaChezMoi(r));

  return (
    <>
      {rubriques.length > 1 && (
        <div className="chips-scroll chips-scroll--page" role="group" aria-label="Rubrique">
          {rubriques.map(([v, label]) => (
            <button
              key={v}
              className={`chip ${rubrique === v ? 'on' : ''}`}
              aria-pressed={rubrique === v}
              onClick={() => setRubrique(v)}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      {filtres && <BarreFiltres filtres={filtres} onChange={onFiltres} {...barre} />}
      {filtreFourni === undefined && !filtres && (
        <div className="seg seg--sm">
          {[
            ['all', 'Tout'],
            ['movie', 'Films'],
            ['tv', 'Séries'],
          ].map(([v, label]) => (
            <button
              key={v}
              className={filtrePropre === v ? 'on' : ''}
              onClick={() => setFiltrePropre(v)}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      {visibles.length === 0 && charge && <GrilleFantome />}
      {visibles.length === 0 && !charge && horsLigne && <HorsLigne onRetry={() => charger()} />}
      {visibles.length === 0 && !charge && !horsLigne && filtres && items.length > 0 && (
        <Vide
          icone="film"
          titre="Aucun titre ne correspond"
          texte="Tes filtres écartent tout ce qui est chargé : réinitialise-les ou charge-en davantage."
          action={{ label: 'Réinitialiser', onClick: () => onFiltres(barre.vides) }}
        />
      )}
      {visibles.length === 0 && !charge && !horsLigne && !(filtres && items.length > 0) && (
        <Vide icone="film" titre="Rien à afficher pour le moment" texte="Reviens un peu plus tard, ou change de rubrique." />
      )}
      <section className="grid">
        {visibles.map((item) => (
          <MovieCard
            key={keyOf(item)}
            item={item}
            isFollowed={suivi.has(keyOf(item))}
            status={suivi.get(keyOf(item))?.status}
            {...cardProps}
          />
        ))}
      </section>
      {plus && (visibles.length > 0 || (filtres && items.length > 0)) && (
        <div className="voirplus">
          <button className="btn btn--ghost" onClick={() => charger(true)}>
            Voir plus
          </button>
        </div>
      )}
    </>
  );
}
