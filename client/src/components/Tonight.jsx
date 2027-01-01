import { useState, useEffect, useLayoutEffect, useRef } from 'react';
import MovieCard from './MovieCard.jsx';
import Icon from './Icon.jsx';
import Upcoming from './Upcoming.jsx';
import Suggestions from './Suggestions.jsx';
import Rubriques from './Rubriques.jsx';
import { FILTRES_DECOUVERTE_VIDES, filtresDecouverteActifs } from '../filtres.js';
import Hero from './Hero.jsx';
import Vide from './Vide.jsx';
import { getProgress } from '../api.js';
import { lirePlateformes } from '../plateformes.js';
import { estRegardable, libelleProchain } from '../status.js';
import { useFilmsEnSalle } from './PastilleCarte.jsx';
import { ideeDuSoir, depuisLibelle, aujourdhui } from '../idee.js';

// Page « Quoi regarder ce soir ? », en deux sous-onglets :
//   - « En attente »  : ce qui est déjà dans le suivi et reste à regarder
//                       (séries en cours, pas encore sorti, à voir) ;
//   - « Découverte »  : un fil sans fin de titres absents des listes, choisis d'après les goûts ;
//   - « Suggestion »  : les titres « à voir » mêlés aux recommandations calculées d'après ce qu'on a vu.
// Les trois sous-onglets restent montés en permanence : chacun garde ainsi son
// propre état de scroll, qu'on restaure au changement de sous-onglet.
// Ils ne s'empilent pas dans la navigation : le retour d'Android remonte
// directement à l'onglet précédent, sans les faire défiler un par un.
const SOUS_ONGLETS = [
  ['attente', 'En attente'],
  ['decouverte', 'Découverte'],
  ['suggestion', 'Suggestion'],
];

export default function Tonight({
  items,
  cardProps,
  suggestions,
  suggestionsLoading,
  onRefreshSuggestions,
  suivi,
  dejaChezMoi,
  catalogLang,
  subTab,
  onSubTab,
  onSearch,
  profileId,
  onSurcouche,
  onOpenPlateformes, // ouvre Réglages > Mes plateformes
  filtres, // panneau de filtres « Ce soir », gardé par l'application, commun à Découverte et Suggestion
  onFiltres,
  genres = [],
}) {
  // « Pas encore disponible » part déplié (la galerie montre tout) ; on retient s'il a été replié.
  const [sortiesOuvert, setSortiesOuvert] = useState(() => {
    try {
      return localStorage.getItem('tonight-sorties-ouvert') !== '0';
    } catch {
      return true;
    }
  });
  function basculeSorties() {
    setSortiesOuvert((o) => {
      try {
        localStorage.setItem('tonight-sorties-ouvert', o ? '0' : '1');
      } catch {
        /* stockage indisponible : le pli vaut pour la session */
      }
      return !o;
    });
  }

  const barre = {
    vides: FILTRES_DECOUVERTE_VIDES,
    actifs: filtresDecouverteActifs,
    genres,
    surMesPlateformes: { nbChoisies: lirePlateformes().length, masques: 0, onChoisir: onOpenPlateformes },
  };

  // Position de lecture de chaque sous-onglet (la page entière défile).
  const scrollPos = useRef({ attente: 0, decouverte: 0, suggestion: 0 });

  function switchTo(next) {
    if (next === subTab) return;
    scrollPos.current[subTab] = window.scrollY;
    onSubTab(next);
  }

  useLayoutEffect(() => {
    window.scrollTo(0, scrollPos.current[subTab] || 0);
  }, [subTab]);

  const enCours = items.filter((i) => i.mediaType === 'tv' && i.status === 'en_cours');

  // « À voir ce soir » ne montre que ce qu'on peut regarder : un titre pas encore sorti, au cinéma ou
  // sorti sans aucune offre en est écarté, il a sa propre section « Pas encore disponible » en bas de
  // page (une seule règle : `estRegardable`). Un titre dont on ne sait pas encore où il en est
  // (jamais relevé, ou liste « au cinéma » pas encore lue) reste visible ici.
  const enSalle = useFilmsEnSalle();
  const aVoirTous = items.filter((i) => i.status === 'a_voir');
  const aVoir = aVoirTous.filter((i) => estRegardable(i, enSalle));
  const pasDisponibles = aVoirTous.filter((i) => !estRegardable(i, enSalle));

  // Prochain épisode de chaque série en cours.
  const [progress, setProgress] = useState({});
  const ids = enCours.map((s) => s.id).join(',');
  useEffect(() => {
    let cancelled = false;
    Promise.all(
      enCours.map((s) =>
        getProgress(s.id)
          .then((p) => [s.id, p])
          .catch(() => [s.id, null])
      )
    ).then((entries) => {
      if (!cancelled) setProgress(Object.fromEntries(entries));
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids]);

  // Idée du soir : tirée au sort une fois par jour (profil + date), « Autre idée » passe à la
  // suivante. Le rang est gardé sur le téléphone : relancer l'application garde la même idée.
  const date = aujourdhui();
  const cleRang = `idee:${profileId}:${date}`;
  const [rang, setRang] = useState(() => {
    try {
      return Number(localStorage.getItem(cleRang)) || 0;
    } catch {
      return 0;
    }
  });
  const idee = ideeDuSoir(items, { profileId, date, rang, enSalle });
  function autreIdee() {
    const suivant = rang + 1;
    setRang(suivant);
    try {
      localStorage.setItem(cleRang, String(suivant));
    } catch {
      /* stockage indisponible : l'idée change pour la session */
    }
  }

  const depuis = idee ? depuisLibelle(idee.addedAt) : null;
  const sousIdee = idee
    ? [
        idee.mediaType === 'movie' ? 'Film' : 'Série',
        idee.year,
        depuis && (depuis.startsWith('depuis') ? `dans ta liste ${depuis}` : depuis),
      ]
        .filter(Boolean)
        .join(' · ')
    : '';

  // Les filtres de la galerie « En attente ». Aucun statut coché = les deux.
  const [media, setMedia] = useState('all');
  const [statut, setStatut] = useState(null);
  const [ideeOuverte, setIdeeOuverte] = useState(false);
  const duType = (liste) => (media === 'all' ? liste : liste.filter((i) => i.mediaType === media));
  // Les séries en cours qui ont un épisode à voir d'abord, celles où l'on est à jour ensuite. Tant que la
  // progression n'est pas connue (chargement, ou erreur réseau), la série garde sa place.
  const aJour = (s) => (progress[s.id] && !progress[s.id].next ? 1 : 0);
  const commences = items.filter((i) => i.status === 'en_cours').sort((a, b) => aJour(a) - aJour(b));
  const vusEnCours = statut === 'a_voir' ? [] : duType(commences);
  const vusAVoir = statut === 'en_cours' ? [] : duType(aVoir);
  const plusTard = statut === 'en_cours' ? [] : duType(pasDisponibles);
  const galerie = [...vusEnCours, ...vusAVoir];
  const nothing = commences.length === 0 && aVoirTous.length === 0;

  // Une série commencée : l'affiche, sa progression et le prochain épisode.
  const carteReprise = (s) => {
    const p = progress[s.id];
    const prochain = libelleProchain(p?.next);
    const part = p && p.aired > 0 ? Math.min(100, Math.round((p.watched / p.aired) * 100)) : 0;
    return (
      <button
        className="resume"
        key={`${s.mediaType}-${s.id}`}
        onClick={() => cardProps.onOpenDetail(s)}
        title="Ouvrir la fiche"
      >
        <span className="resume__poster">
          {s.posterUrl ? (
            <img src={s.posterUrl} alt="" loading="lazy" />
          ) : (
            <span className="resume__noposter">—</span>
          )}
          {p && (
            <span className="resume__barre" aria-hidden="true">
              <span style={{ width: `${part}%` }} />
            </span>
          )}
          <span className="resume__play" aria-hidden="true">
            <Icon name="play" size={16} />
          </span>
        </span>
        <span className="card__title">{s.title}</span>
        <span className="card__meta resume__meta">
          Série{s.year && ` · ${s.year}`}
        </span>
        {prochain ? (
          <span className="resume__next">{prochain.titre}</span>
        ) : p ? (
          <span className="resume__next">À jour</span>
        ) : (
          <span className="skeleton skeleton--line" aria-hidden="true" />
        )}
      </button>
    );
  };

  return (
    <div className="tonight">
      <header className="page-head page-head--compact">
        <h2>Quoi regarder ce soir ?</h2>
      </header>

      <div className="seg subtabs" role="tablist" aria-label="Quoi regarder ce soir">
        {SOUS_ONGLETS.map(([v, label]) => (
          <button
            key={v}
            role="tab"
            aria-selected={subTab === v}
            className={subTab === v ? 'on' : ''}
            onClick={() => switchTo(v)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className={`pane ${subTab === 'attente' ? '' : 'pane--hidden'}`} role="tabpanel">
        {nothing && (
          <Vide
            icone="film"
            titre="Ta bibliothèque est vide"
            texte="Ajoute des films et des séries à ton suivi : ce qu'il reste à regarder apparaîtra ici."
            action={{ label: 'Chercher un titre', onClick: onSearch }}
          />
        )}

        {!nothing && (
          <>
            <div className="toolbar">
              <div className="seg seg--sm" role="group" aria-label="Films ou séries">
                {[
                  ['all', 'Tout'],
                  ['movie', 'Films'],
                  ['tv', 'Séries'],
                ].map(([v, label]) => (
                  <button key={v} className={media === v ? 'on' : ''} onClick={() => setMedia(v)}>
                    {label}
                  </button>
                ))}
              </div>
              {idee && (
                <button
                  className={`chip chip--filtres ${ideeOuverte ? 'on' : ''}`}
                  aria-expanded={ideeOuverte}
                  onClick={() => setIdeeOuverte((o) => !o)}
                >
                  Idée du soir
                </button>
              )}
            </div>
            <div className="toolbar__puces" role="group" aria-label="En cours ou à voir">
              {[
                ['en_cours', 'En cours'],
                ['a_voir', 'À voir'],
              ].map(([v, label]) => (
                <button
                  key={v}
                  className={`chip ${statut === v ? 'on' : ''}`}
                  aria-pressed={statut === v}
                  onClick={() => setStatut(statut === v ? null : v)}
                >
                  {label}
                </button>
              ))}
            </div>
          </>
        )}

        {idee && ideeOuverte && (
          <Hero fond={idee.posterUrl} affiche={idee.posterUrl} titre={idee.title} kicker="Idée du soir" sous={sousIdee}>
            <button className="btn btn--primary" onClick={() => cardProps.onOpenDetail(idee)}>
              Voir la fiche
            </button>
            {aVoir.length > 1 && (
              <button className="btn btn--voile" onClick={autreIdee}>
                <Icon name="refresh" size={14} />
                Autre idée
              </button>
            )}
          </Hero>
        )}

        {galerie.length > 0 && (
          <div className="grid galerie">
            {galerie.map((item) =>
              item.mediaType === 'tv' && item.status === 'en_cours' ? (
                carteReprise(item)
              ) : (
                <MovieCard
                  key={`${item.mediaType}-${item.id}`}
                  item={item}
                  isFollowed={true}
                  status={item.status}
                  afficheDispo
                  {...cardProps}
                />
              )
            )}
          </div>
        )}

        {!nothing && galerie.length === 0 && plusTard.length === 0 && (
          <Vide icone="film" titre="Aucun titre ne correspond" texte="Aucun titre en attente avec ces filtres." />
        )}

        {/* En dernier : ce qui n'est pas encore disponible (pas sorti, au cinéma, sans offre) ne se regarde pas ce soir. */}
        <Upcoming
          items={plusTard}
          enSalle={enSalle}
          cardProps={cardProps}
          ouvert={sortiesOuvert}
          onToggle={basculeSorties}
        />
      </div>

      <div
        className={`pane ${subTab === 'decouverte' ? '' : 'pane--hidden'}`}
        role="tabpanel"
      >
        <Rubriques
          personnalisee
          suivi={suivi}
          dejaChezMoi={dejaChezMoi}
          cardProps={cardProps}
          resetKey={catalogLang}
          filtres={filtres}
          onFiltres={onFiltres}
          barre={barre}
        />
      </div>

      <div
        className={`pane ${subTab === 'suggestion' ? '' : 'pane--hidden'}`}
        role="tabpanel"
      >
        <Suggestions
          items={items}
          suggestions={suggestions}
          suggestionsLoading={suggestionsLoading}
          onRefreshSuggestions={onRefreshSuggestions}
          cardProps={cardProps}
          filtres={filtres}
          onFiltres={onFiltres}
          barre={barre}
          embedded
        />
      </div>
    </div>
  );
}
