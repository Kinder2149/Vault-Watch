import { useState, useEffect } from 'react';
import MovieCard from './MovieCard.jsx';
import Icon from './Icon.jsx';
import AddToListe from './AddToListe.jsx';
import Filtres from './Filtres.jsx';
import Vide from './Vide.jsx';
import { GrilleFantome } from './Fantomes.jsx';
import { STATUSES, titreCorrespond } from '../status.js';
import { PlateformesChip, PlateformesNote } from './PlateformesChip.jsx';
import { getListeItems } from '../api.js';
import { offresInconnues } from '../plateformes.js';
import { usePlateformes } from '../usePlateformes.js';
import { regrouperSagas, enteteDeSaga } from '../sagas.js';
import {
  TRIS_BIBLIO,
  FILTRES_BIBLIO_VIDES,
  filtresBiblioActifs,
  appliquerFiltresBiblio,
} from '../filtres.js';

// Mes listes. Les 4 statuts et les listes créées à la main sur une rangée, puis les affiches :
// avant, tout était mélangé dans une barre latérale pensée pour un écran de PC.
export default function Lists({
  items,
  listes,
  onCreateListe,
  onDeleteListe,
  onSetPrive,
  partageActif,
  onAddManyToListe,
  onSurcouche,
  filtres, // tri et filtres, gardés par l'application le temps de la séance
  onFiltres,
  genres = [], // [{ key, name }] : tous les genres de l'application
  onToggleFollow,
  onSetStatus,
  onOpenDetail,
  onLongPress,
  onOpenStats,
  onSearch,
  onOpenPlateformes, // ouvre Réglages > Mes plateformes
}) {
  const [selected, setSelected] = useState({ type: 'status', value: 'a_voir' });
  const [listItems, setListItems] = useState([]);
  const [loadingItems, setLoadingItems] = useState(false);
  const [mediaFilter, setMediaFilter] = useState('all');
  const [ajoutOuvert, setAjoutOuvert] = useState(false); // ajout en masse
  const [filtresOuverts, setFiltresOuverts] = useState(false);
  // « Sur mes plateformes » : le choix (Réglages > Mes plateformes) et les noms qui vont avec.
  const { ids: mesPlateformes, noms: nomsPlateformes } = usePlateformes();
  // « Regrouper les sagas » : actif par défaut, retenu d'un lancement à l'autre.
  const [regrouper, setRegrouper] = useState(() => {
    try {
      return localStorage.getItem('regrouper-sagas') !== '0';
    } catch {
      return true;
    }
  });
  function basculeRegrouper() {
    setRegrouper((actif) => {
      try {
        localStorage.setItem('regrouper-sagas', actif ? '0' : '1');
      } catch {
        /* stockage indisponible : le réglage vaut pour la session */
      }
      return !actif;
    });
  }
  // Films / Séries : chaque section se replie (on passe aux séries sans dérouler 170 films). Le pli est
  // retenu d'un lancement à l'autre.
  const [replies, setReplies] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('listes-sections-repliees') || '{}');
    } catch {
      return {};
    }
  });
  function basculePli(type) {
    setReplies((prev) => {
      const next = { ...prev, [type]: !prev[type] };
      try {
        localStorage.setItem('listes-sections-repliees', JSON.stringify(next));
      } catch {
        /* stockage indisponible : le pli vaut pour la session */
      }
      return next;
    });
  }
  // Recherche dans toute la bibliothèque, quels que soient le statut ou la
  // liste sélectionnés : on cherche un titre qu'on a, pas un rayon.
  const [recherche, setRecherche] = useState('');
  const cherche = recherche.trim().length > 0;

  // Charger les éléments quand une liste perso est sélectionnée.
  function chargeListe(id) {
    setLoadingItems(true);
    return getListeItems(id)
      .then(setListItems)
      .catch(() => setListItems([]))
      .finally(() => setLoadingItems(false));
  }

  useEffect(() => {
    if (selected.type !== 'liste') return;
    chargeListe(selected.value);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected]);

  // L'écran d'ajout couvre toute la page : le bouton retour d'Android doit le
  // fermer, pas changer d'onglet. On signale donc son ouverture à l'application,
  // qui tient la chaîne des retours.
  useEffect(() => {
    onSurcouche?.(ajoutOuvert ? { fermer: () => setAjoutOuvert(false) } : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ajoutOuvert]);

  // Si la liste sélectionnée disparaît (suppression), revenir aux statuts.
  useEffect(() => {
    if (selected.type === 'liste' && !listes.some((l) => l.id === selected.value)) {
      setSelected({ type: 'status', value: 'a_voir' });
    }
  }, [listes, selected]);

  // Rien ne disparaît de la bibliothèque : « À voir » montre **tous** les titres à voir (décision de
  // Kinder, 2026-10-27), la pastille de chaque affiche dit où il en est (pas encore sorti, au cinéma,
  // disponible…). Seul l'écran « Ce soir » trie ce qui est regardable.
  const statusCount = (v) => items.filter((i) => (i.status || 'a_voir') === v).length;

  const mainItems = cherche
    ? items
        .filter((i) => titreCorrespond(i.title, recherche))
        .sort((a, b) => a.title.localeCompare(b.title, 'fr'))
    : selected.type === 'status'
      ? items.filter((i) => (i.status || 'a_voir') === selected.value)
      : listItems;

  const selectedListe =
    selected.type === 'liste' ? listes.find((l) => l.id === selected.value) : null;
  const duType =
    mediaFilter === 'all' ? mainItems : mainItems.filter((i) => i.mediaType === mediaFilter);
  // Pendant une recherche on retrouve un titre précis : le tri reste A → Z et les
  // filtres se mettent de côté. Ils reprennent, intacts, quand on efface le champ.
  const filteredItems = cherche
    ? duType
    : appliquerFiltresBiblio(duType, filtres, new Date(), { nomsPlateformes });
  // Titres que « sur mes plateformes » masque faute de connaître leurs offres (le panneau le dit).
  const masquesSansOffres = duType.filter(offresInconnues).length;

  // Seuls les genres qu'on a vraiment dans la bibliothèque sont proposés :
  // une puce « Western » qui ne ramène rien ne sert à rien.
  const genresPresents = genres.filter((g) =>
    items.some((i) => (i.genres || '').split(',').includes(g.key))
  );

  const films = filteredItems.filter((i) => i.mediaType === 'movie');
  const series = filteredItems.filter((i) => i.mediaType === 'tv');

  const carte = (item) => (
    <MovieCard
      key={`${item.mediaType}-${item.id}`}
      item={item}
      isFollowed={true}
      status={item.status}
      afficheDispo
      onToggleFollow={onToggleFollow}
      onSetStatus={onSetStatus}
      onOpenDetail={onOpenDetail}
      onLongPress={onLongPress}
    />
  );

  const renderGrid = (list) => <div className="grid">{list.map(carte)}</div>;

  // Les films d'une même saga (au moins deux dans la vue) sous un en-tête, dans l'ordre de sortie, à la
  // place de leur premier membre. Seuls les films : une série n'a pas de saga. Pas pendant une recherche
  // dans la bibliothèque (on y retrouve un titre précis, en liste A → Z).
  const renderGridFilms = (list) => {
    const blocs = regrouperSagas(list, { actif: regrouper && !cherche });
    // Un groupe de saga prend toute la largeur et a sa propre grille : un film seul qui le suit commence une
    // nouvelle rangée, il ne se glisse pas dans la dernière rangée de la saga. Les films libres entre deux
    // groupes se rangent ensemble dans une grille.
    const rangs = [];
    for (const bloc of blocs) {
      const dernier = rangs[rangs.length - 1];
      if (bloc.saga) rangs.push(bloc);
      else if (dernier && !dernier.saga) dernier.libres.push(bloc.film);
      else rangs.push({ libres: [bloc.film] });
    }
    return (
      <div className="films-flux">
        {rangs.map((bloc, i) =>
          bloc.saga ? (
            <section key={`saga-${bloc.saga.id}`} className="saga-groupe">
              <h5 className="saga-groupe__titre">{enteteDeSaga(bloc.saga.nom, bloc.saga.films.length)}</h5>
              <div className="grid">{bloc.saga.films.map(carte)}</div>
            </section>
          ) : (
            <div className="grid" key={`libres-${i}`}>
              {bloc.libres.map(carte)}
            </div>
          )
        )}
      </div>
    );
  };

  async function handleNewListe() {
    const name = window.prompt('Nom de la nouvelle liste ?');
    if (!name || !name.trim()) return;
    const created = await onCreateListe(name.trim());
    if (created) setSelected({ type: 'liste', value: created.id });
  }

  // Le point de « Filtres » : un réglage replié agit sur la galerie.
  const reglageActif = filtresBiblioActifs(filtres) || filtres.tri !== 'ajout' || !!filtres.surMesPlateformes;
  const bibliothequeVide = items.length === 0 && listes.length === 0;

  const videLigne = cherche
    ? {
        icone: 'search',
        titre: 'Aucun résultat',
        texte: `Aucun titre « ${recherche.trim()} » dans ta bibliothèque.`,
      }
    : mainItems.length > 0
      ? { icone: 'film', titre: 'Aucun résultat', texte: 'Aucun titre ne correspond à ce filtre.' }
      : selected.type === 'liste'
        ? { icone: 'lists', titre: 'Cette liste est vide', texte: 'Ajoute-y des titres avec le bouton « Ajouter ».' }
        : { icone: 'film', titre: 'Rien ici pour l’instant', texte: 'Les titres que tu mets dans ce statut apparaîtront ici.' };

  return (
    <div className="lists">
      <header className="page-head page-head--compact">
        <h2>Mes listes</h2>
        {!bibliothequeVide && (
          <button className="sec__all" onClick={onOpenStats} aria-label="Ouvrir les statistiques">
            Statistiques
            <Icon name="chevron" size={14} />
          </button>
        )}
      </header>

      {bibliothequeVide ? (
        <Vide
          icone="lists"
          titre="Ta bibliothèque est vide"
          texte="Cherche un film ou une série et ajoute-le à ton suivi : tes listes se remplissent ici."
          action={onSearch ? { label: 'Chercher un titre', onClick: onSearch } : undefined}
        />
      ) : (
        <>
          <div className="search-bar lists__search">
            <span className="search-bar__icon" aria-hidden="true">
              <Icon name="search" size={18} />
            </span>
            <input
              type="text"
              value={recherche}
              placeholder={`Chercher dans mes ${items.length} titre${items.length > 1 ? 's' : ''}…`}
              aria-label="Chercher dans mes titres"
              onChange={(e) => setRecherche(e.target.value)}
            />
            {cherche && (
              <button
                className="lists__search-clear"
                onClick={() => setRecherche('')}
                aria-label="Effacer la recherche"
              >
                ✕
              </button>
            )}
          </div>

          {/* Statuts puis listes perso sur une seule rangée qui défile : les affiches restent près du haut.
              Pendant une recherche, elle s'efface. */}
          {!cherche && (
            <div className="rail rail--statuts" role="group" aria-label="Statuts et listes">
              {STATUSES.map((s) => (
                <button
                  key={s.value}
                  className={`statbtn status--${s.value} ${
                    selected.type === 'status' && selected.value === s.value ? 'on' : ''
                  }`}
                  onClick={() => setSelected({ type: 'status', value: s.value })}
                >
                  <span className="statbtn__led"></span>
                  {s.label}
                  <b>{statusCount(s.value)}</b>
                </button>
              ))}
              {listes.map((l) => (
                <button
                  key={l.id}
                  className={`statbtn statbtn--liste ${
                    selected.type === 'liste' && selected.value === l.id ? 'on' : ''
                  }`}
                  onClick={() => setSelected({ type: 'liste', value: l.id })}
                >
                  <Icon name="lists" size={14} />
                  {l.name}
                  <b>{l.count}</b>
                </button>
              ))}
              <button className="statbtn statbtn--nouvelle" onClick={handleNewListe}>
                <Icon name="plus" size={14} />
                Nouvelle liste
              </button>
            </div>
          )}

          {/* Rangée d'outils : Films / Séries à gauche, « Filtres » à droite ; le tri, les sagas et « sur mes
              plateformes » sont repliés derrière ce bouton. */}
          <div className="toolbar">
            <div className="seg seg--sm">
              {[
                { value: 'all', label: 'Tout' },
                { value: 'movie', label: 'Films' },
                { value: 'tv', label: 'Séries' },
              ].map((f) => (
                <button
                  key={f.value}
                  className={mediaFilter === f.value ? 'on' : ''}
                  onClick={() => setMediaFilter(f.value)}
                >
                  {f.label}
                </button>
              ))}
            </div>
            {!cherche && (
              <button
                className={`chip chip--filtres ${filtresOuverts || reglageActif ? 'on' : ''}`}
                aria-expanded={filtresOuverts}
                onClick={() => setFiltresOuverts((o) => !o)}
              >
                Filtres
                {reglageActif && <span className="filtres-bar__dot" aria-hidden="true" />}
              </button>
            )}
          </div>
          {!cherche && (
            <PlateformesNote
              filtres={filtres}
              info={{
                nbChoisies: mesPlateformes.length,
                masques: masquesSansOffres,
                onChoisir: onOpenPlateformes,
              }}
            />
          )}
          {!cherche && filtresOuverts && (
            <>
              <div className="toolbar__puces">
                <PlateformesChip filtres={filtres} onChange={onFiltres} />
                <button
                  className={`chip ${regrouper ? 'on' : ''}`}
                  aria-pressed={regrouper}
                  onClick={basculeRegrouper}
                  title="Regrouper les films d'une même saga"
                >
                  Sagas
                </button>
              </div>
              <Filtres
                filtres={filtres}
                onChange={onFiltres}
                tris={TRIS_BIBLIO}
                avecNote
                genres={genresPresents}
                vides={FILTRES_BIBLIO_VIDES}
                actifs={filtresBiblioActifs}
              />
            </>
          )}

          {selectedListe && !cherche && (
            <section className="panel panel--liste panel--ouverte">
              {/* Nom et actions sur la même ligne : les affiches doivent commencer dans la moitié haute. */}
              <div className="panel__entete">
                <div className="panel__nom">
                  <h3 className="panel__title">{selectedListe.name}</h3>
                  <p className="panel__note">
                    {filteredItems.length} titre{filteredItems.length > 1 ? 's' : ''}
                  </p>
                </div>
                <div className="liste-actions">
                  <button className="btn btn--ghost" onClick={() => setAjoutOuvert(true)}>
                    <Icon name="plus" size={14} />
                    Ajouter
                  </button>
                  <button
                    className="btn btn--danger-ghost"
                    onClick={() => {
                      if (window.confirm(`Supprimer la liste « ${selectedListe.name} » ?`)) {
                        onDeleteListe(selectedListe.id);
                      }
                    }}
                  >
                    Supprimer
                  </button>
                </div>
              </div>
              {partageActif && (
                <label className="ligne-switch">
                  <span>Visible par tes amis</span>
                  <input
                    type="checkbox"
                    className="switch"
                    role="switch"
                    checked={!selectedListe.prive}
                    onChange={() => onSetPrive(selectedListe.id, !selectedListe.prive)}
                  />
                </label>
              )}
            </section>
          )}
          {cherche && (
            <div className="sechead">
              <h3>Dans ma bibliothèque</h3>
              <span className="sechead__count">{filteredItems.length}</span>
            </div>
          )}

          {loadingItems ? (
            <GrilleFantome />
          ) : filteredItems.length === 0 ? (
            <Vide {...videLigne} />
          ) : (
            <>
              {films.length > 0 && (
                <section className="media-section">
                  <button
                    className="subhead subhead--pli"
                    aria-expanded={!replies.movie}
                    onClick={() => basculePli('movie')}
                  >
                    Films <span className="subhead__count">{films.length}</span>
                    <span className={`subhead__fleche ${replies.movie ? '' : 'on'}`} aria-hidden="true">
                      <Icon name="chevron" size={16} />
                    </span>
                  </button>
                  {!replies.movie && renderGridFilms(films)}
                </section>
              )}
              {series.length > 0 && (
                <section className="media-section">
                  <button
                    className="subhead subhead--pli"
                    aria-expanded={!replies.tv}
                    onClick={() => basculePli('tv')}
                  >
                    Séries <span className="subhead__count">{series.length}</span>
                    <span className={`subhead__fleche ${replies.tv ? '' : 'on'}`} aria-hidden="true">
                      <Icon name="chevron" size={16} />
                    </span>
                  </button>
                  {!replies.tv && renderGrid(series)}
                </section>
              )}
            </>
          )}
        </>
      )}

      {ajoutOuvert && selectedListe && (
        <AddToListe
          liste={selectedListe}
          items={items}
          dejaDedans={listItems}
          onValider={async (choisis) => {
            await onAddManyToListe(selectedListe.id, choisis);
            await chargeListe(selectedListe.id);
          }}
          onClose={() => setAjoutOuvert(false)}
        />
      )}
    </div>
  );
}