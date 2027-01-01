// Couche Logique — sauvegarde, restauration et export (tranche 4, PLAN_ANDROID).
//
// Sans serveur, tout vit sur l'appareil : perdre l'appareil sans sauvegarde,
// c'est perdre son suivi. Ce fichier est donc ce qui rend le « tout en local »
// tenable, pas une commodité.
//
// La sauvegarde s'appuie sur l'**UUID portable** du profil : restaurer réécrit
// le profil portant le même identifiant. Exporter, réinstaller, restaurer rend
// donc exactement l'état d'origine — c'est précisément ce pour quoi cet UUID
// avait été choisi (voir PROJET_CONTEXTE.md).

import { query, run, runMany } from './db.js';
import { estErreurReseau } from './reseau.js';
import { fusionnerProfils } from './fusion.js';

export const BACKUP_FORMAT = 'suivi-films-series';
// Version 2 : les sauvegardes emportent la note personnelle (avis + étoiles).
// Version 3 : le journal de visionnages (M4, une ligne par visionnage).
// Le numéro monte parce qu'une version plus ancienne de l'application, qui ne
// connaît pas ces champs, les perdrait en silence en restaurant puis en
// ré-exportant. Elle refuse donc le fichier plutôt que d'effacer des avis.
// Version 4 : le profil partagé (code ami + clé secrète) et les listes privées.
// Une ancienne version qui restaurerait puis ré-exporterait perdrait la clé, donc
// l'accès à sa fiche en ligne : elle refuse le fichier.
export const BACKUP_VERSION = 4;

// --- Sauvegarde complète ---

// Renvoie l'intégralité d'un profil sous forme d'objet (profil, suivi,
// épisodes vus, listes et leur contenu).
export async function exportProfile(profileId) {
  const [profil] = await query('SELECT id, name, avatar FROM profiles WHERE id = ?', [
    profileId,
  ]);
  if (!profil) throw new Error('Profil introuvable.');

  const suivi = await query(
    `SELECT tmdb_id AS tmdbId, media_type AS mediaType, title, year,
            release_date AS releaseDate, poster_url AS posterUrl, status,
            note, rating, runtime, release_region AS releaseRegion, genres,
            added_at AS addedAt
     FROM suivi WHERE profile_id = ? ORDER BY added_at`,
    [profileId]
  );

  const episodesVus = await query(
    `SELECT series_id AS seriesId, season_number AS season,
            episode_number AS episode, marked_at AS markedAt
     FROM episodes_vus WHERE profile_id = ?
     ORDER BY series_id, season_number, episode_number`,
    [profileId]
  );

  const visionnages = await query(
    `SELECT tmdb_id AS tmdbId, media_type AS mediaType, season_number AS season,
            episode_number AS episode, date
     FROM visionnages WHERE profile_id = ?
     ORDER BY tmdb_id, season_number, episode_number, date`,
    [profileId]
  );

  const listesRows = await query(
    'SELECT id, name, prive, created_at AS createdAt FROM listes WHERE profile_id = ? ORDER BY created_at',
    [profileId]
  );
  const listes = [];
  for (const l of listesRows) {
    const items = await query(
      `SELECT tmdb_id AS tmdbId, media_type AS mediaType, added_at AS addedAt
       FROM liste_items WHERE liste_id = ? AND profile_id = ? ORDER BY added_at`,
      [l.id, profileId]
    );
    // Les listes s'exportent par leur *nom*, pas par leur numéro local : deux
    // appareils n'attribuent pas les mêmes numéros.
    listes.push({ name: l.name, prive: l.prive ? 1 : 0, createdAt: l.createdAt, items });
  }

  const [p] = await query(
    `SELECT code, cle, pseudo, actif, statuts_prives AS statutsPrives
     FROM partage WHERE profile_id = ?`,
    [profileId]
  );
  // Les amis suivis (code, pseudo, avatar) — pas la copie de leur fiche, qu'on relit.
  const amis = await query(
    'SELECT code, pseudo, avatar, ajoute FROM amis WHERE profile_id = ? ORDER BY ajoute',
    [profileId]
  );

  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    profile: { id: profil.id, name: profil.name, avatar: profil.avatar ?? null },
    suivi,
    episodesVus,
    visionnages,
    listes,
    // Absent tant que le partage n'a jamais été activé sur ce profil.
    ...(p ? { partage: p } : {}),
    ...(amis.length ? { amis } : {}),
  };
}

// Vérifie qu'un fichier ouvert est bien une sauvegarde exploitable, avant de
// toucher quoi que ce soit en base.
export function validateBackup(data) {
  if (!data || typeof data !== 'object') throw new Error('Fichier illisible.');
  if (data.format !== BACKUP_FORMAT) {
    throw new Error("Ce fichier n'est pas une sauvegarde de cette application.");
  }
  if (data.version > BACKUP_VERSION) {
    throw new Error(
      'Cette sauvegarde vient d\'une version plus récente de l\'application.'
    );
  }
  if (!data.profile?.id || !data.profile?.name) throw new Error('Profil absent du fichier.');
  if (!Array.isArray(data.suivi)) throw new Error('Suivi absent du fichier.');
  return data;
}

// Résumé lisible avant restauration : on annonce ce qui va être écrit.
export function describeBackup(data) {
  return {
    profil: data.profile.name,
    titres: data.suivi.length,
    episodes: (data.episodesVus || []).length,
    visionnages: (data.visionnages || []).length,
    listes: (data.listes || []).length,
    date: data.exportedAt ? data.exportedAt.slice(0, 10) : null,
  };
}

// --- Restauration ---

// Réécrit le profil portant l'identifiant de la sauvegarde : son contenu est
// remplacé, pas fusionné (une restauration doit rendre l'état exact du fichier).
// Renvoie l'id du profil restauré, à activer ensuite dans l'UI.
export async function importProfile(data) {
  validateBackup(data);
  const { id, name } = data.profile;

  const existe = (await query('SELECT id FROM profiles WHERE id = ?', [id])).length > 0;
  const avatar = data.profile.avatar ?? null;

  // Tout part dans **un seul bloc** : ou bien le profil est entièrement
  // restauré, ou bien il reste exactement comme avant. Autrement, une appli
  // coupée entre l'effacement et la réécriture laissait un profil vide — que
  // la sauvegarde suivante aurait envoyé sur le Drive à la place du bon fichier.
  const blocs = [];

  if (existe) {
    blocs.push({ sql: 'UPDATE profiles SET name = ?, avatar = ? WHERE id = ?', params: [name, avatar, id] });
    // Les suppressions en cascade emportent listes, éléments et épisodes.
    for (const table of ['suivi', 'episodes_vus', 'visionnages', 'listes', 'partage', 'amis']) {
      blocs.push({ sql: `DELETE FROM ${table} WHERE profile_id = ?`, params: [id] });
    }
  } else {
    blocs.push({ sql: 'INSERT INTO profiles (id, name, avatar) VALUES (?, ?, ?)', params: [id, name, avatar] });
  }

  for (const s of data.suivi) {
    blocs.push({
      sql: `INSERT OR REPLACE INTO suivi
              (profile_id, tmdb_id, media_type, title, year, release_date,
               poster_url, status, note, rating, runtime, release_region,
               genres, added_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, COALESCE(?, datetime('now')))`,
      params: [
        id,
        s.tmdbId,
        s.mediaType,
        s.title,
        s.year ?? null,
        s.releaseDate ?? null,
        s.posterUrl ?? null,
        s.status || 'a_voir',
        // Absents d'une sauvegarde d'avant la note : simplement vides.
        s.note ?? null,
        s.rating ?? null,
        s.runtime ?? null,
        s.releaseRegion ?? null,
        s.genres ?? null,
        s.addedAt ?? null,
      ],
    });
  }

  for (const e of data.episodesVus || []) {
    blocs.push({
      sql: `INSERT OR REPLACE INTO episodes_vus
              (profile_id, series_id, season_number, episode_number, marked_at)
            VALUES (?, ?, ?, ?, COALESCE(?, datetime('now')))`,
      params: [id, e.seriesId, e.season, e.episode, e.markedAt ?? null],
    });
  }

  // Sauvegarde d'avant M4 (version < 3) : pas de journal, rien à restaurer —
  // pas une perte, cette version n'en produisait aucun.
  for (const v of data.visionnages || []) {
    blocs.push({
      sql: `INSERT INTO visionnages
              (profile_id, tmdb_id, media_type, season_number, episode_number, date)
            VALUES (?, ?, ?, ?, ?, ?)`,
      params: [id, v.tmdbId, v.mediaType, v.season ?? null, v.episode ?? null, v.date],
    });
  }

  for (const l of data.listes || []) {
    blocs.push({
      sql: `INSERT INTO listes (profile_id, name, prive, created_at)
            VALUES (?, ?, ?, COALESCE(?, datetime('now')))`,
      params: [id, l.name, l.prive ? 1 : 0, l.createdAt ?? null],
    });
    // Un élément de liste doit exister dans le suivi (contrainte de la base).
    const items = (l.items || []).filter((it) =>
      data.suivi.some((s) => s.tmdbId === it.tmdbId && s.mediaType === it.mediaType)
    );
    for (const it of items) {
      blocs.push({
        // Les instructions s'exécutent dans l'ordre : la liste qu'on vient de
        // créer est la plus récente du profil.
        sql: `INSERT OR IGNORE INTO liste_items
                (liste_id, profile_id, tmdb_id, media_type, added_at)
              VALUES ((SELECT MAX(id) FROM listes WHERE profile_id = ?), ?, ?, ?, COALESCE(?, datetime('now')))`,
        params: [id, id, it.tmdbId, it.mediaType, it.addedAt ?? null],
      });
    }
  }

  // Profil partagé : on garde le code et la clé, pour retrouver sa fiche en ligne
  // sur ce nouvel appareil. L'empreinte est laissée vide : la première mise à jour
  // republiera la fiche (et reprendra la propriété avec la clé).
  if (data.partage?.code && data.partage?.cle) {
    const p = data.partage;
    blocs.push({
      sql: `INSERT OR REPLACE INTO partage
              (profile_id, code, cle, pseudo, actif, statuts_prives)
            VALUES (?, ?, ?, ?, ?, ?)`,
      params: [id, p.code, p.cle, p.pseudo || name, p.actif ? 1 : 0, p.statutsPrives || ''],
    });
  }

  for (const a of data.amis || []) {
    blocs.push({
      sql: `INSERT OR REPLACE INTO amis (profile_id, code, pseudo, avatar, ajoute)
            VALUES (?, ?, ?, ?, COALESCE(?, datetime('now')))`,
      params: [id, a.code, a.pseudo, a.avatar ?? null, a.ajoute ?? null],
    });
  }

  await runMany(blocs);
  return id;
}

// --- Export vers d'autres plateformes ---

const CSV_STATUS_VU = new Set(['vu']);

function csvCell(value) {
  const s = value == null ? '' : String(value);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

// Export au format CSV que Letterboxd et Trakt savent importer.
// Letterboxd n'accepte que des **films** : les séries sont écartées, et on
// l'annonce à l'utilisateur plutôt que de les perdre en silence.
//
// `visionnages` (facultatif, M4) : le journal complet du profil. Quand un film
// y a au moins une ligne, on exporte la date du **dernier** visionnage plutôt
// que la date d'ajout au suivi — c'est ce que « WatchedDate » veut dire pour
// Letterboxd. Sans journal (sauvegarde d'avant M4, ou export appelé sans ce
// paramètre), on retombe sur l'ancien comportement, inchangé.
export function toLetterboxdCsv(suivi, visionnages = []) {
  const films = suivi.filter((s) => s.mediaType === 'movie');
  const dernierVisionnage = new Map();
  for (const v of visionnages) {
    if (v.mediaType !== 'movie') continue;
    const precedent = dernierVisionnage.get(v.tmdbId);
    if (!precedent || v.date > precedent) dernierVisionnage.set(v.tmdbId, v.date);
  }
  const lignes = [
    ['Title', 'Year', 'tmdbID', 'WatchedDate', 'Rating', 'Review'].join(','),
  ];
  for (const f of films) {
    const vu = dernierVisionnage.get(f.tmdbId);
    lignes.push(
      [
        csvCell(f.title),
        csvCell(f.year),
        csvCell(f.tmdbId),
        // Letterboxd attend une date de visionnage : celle du journal si on
        // l'a, sinon celle d'ajout au suivi pour ce qui est marqué « vu »,
        // sinon rien.
        csvCell(vu || (CSV_STATUS_VU.has(f.status) ? (f.addedAt || '').slice(0, 10) : '')),
        // Letterboxd lit la note sur 5 et l'avis : nos deux champs y trouvent
        // leur place telle quelle.
        csvCell(f.rating ?? ''),
        csvCell(f.note ?? ''),
      ].join(',')
    );
  }
  return { csv: lignes.join('\n'), films: films.length, series: suivi.length - films.length };
}

// --- Sauvegarde cloud : le Drive de l'utilisateur ---
//
// Même sauvegarde que ci-dessus, déposée dans le dossier caché que Google
// réserve à l'application dans le Drive de l'utilisateur. Un fichier par
// profil, nommé d'après son **UUID portable** : c'est ce qui permet de
// retrouver ses données sur un autre appareil sans rien fusionner à l'aveugle.
//
// Constaté à la mise au point : Google réaffiche son écran de compte à chaque
// nouvelle autorisation. Une sauvegarde ne peut donc pas partir toute seule
// pendant que l'utilisateur fait autre chose. On enregistre à la place qu'il
// y a « quelque chose à sauvegarder », et l'application le lui propose en un
// geste — voir `hasPendingChanges()`.

import {
  listDriveFiles,
  uploadDriveFile,
  downloadDriveFile,
  deleteDriveFile,
  getAccessToken,
  getAccount,
  connect,
} from './google.js';

const PENDING_KEY = 'cloud-pending';
// Début de l'attente : posé à la première modification non envoyée, effacé avec le drapeau.
// Le drapeau, lui, est réécrit à chaque modification et ne dit pas depuis quand on attend.
const SINCE_KEY = 'cloud-pending-since';

function viderEnAttente() {
  writeLocal(PENDING_KEY, null);
  writeLocal(SINCE_KEY, null);
}
const LAST_BACKUP_KEY = 'cloud-last-backup';
// « Version » que Drive a donnée à chaque fichier de profil la dernière fois que
// cet appareil l'a écrit ou lu (sa date de modification, fournie par Drive : elle
// ne dépend pas de l'heure du téléphone). Sert à voir si un autre appareil a
// écrit entre-temps.
const VERSIONS_KEY = 'cloud-versions';

// --- Profils supprimés ---
//
// Supprimer un profil ne touchait pas sa sauvegarde Drive (filet de sécurité).
// Conséquence constatée par Kinder le 2026-09-11 : « Restaurer depuis Drive »
// ramenait tous les profils du Drive, et les profils supprimés revenaient à
// chaque fois, sauvegarde ou pas.
//
// Désormais une suppression est **retenue** : le profil n'est plus proposé à
// la restauration, et son fichier est retiré du Drive à la sauvegarde
// suivante. On ne retire que ce qui a été explicitement supprimé — jamais
// « tout ce qui n'est pas sur l'appareil », qui viderait le Drive depuis un
// téléphone neuf pas encore restauré.
const SUPPRIMES_KEY = 'cloud-profils-supprimes';

function profilsSupprimes() {
  try {
    return new Set(JSON.parse(readLocal(SUPPRIMES_KEY) || '[]'));
  } catch {
    return new Set();
  }
}

export function oublierProfil(profileId) {
  const ids = profilsSupprimes();
  ids.add(profileId);
  writeLocal(SUPPRIMES_KEY, JSON.stringify([...ids]));
  markChanged(); // la sauvegarde suivante retire son fichier du Drive
}

function lireVersions() {
  try {
    return JSON.parse(readLocal(VERSIONS_KEY) || '{}');
  } catch {
    return {};
  }
}

function noterVersions(modifs) {
  const versions = { ...lireVersions(), ...modifs };
  for (const k of Object.keys(versions)) if (!versions[k]) delete versions[k];
  writeLocal(VERSIONS_KEY, JSON.stringify(versions));
}

// Un autre appareil a écrit dans le Drive depuis la dernière fois que celui-ci
// l'a vu : envoyer écraserait son travail. On s'arrête et on demande.
export class ConflitSauvegarde extends Error {
  constructor(conflits) {
    super('Un autre appareil a modifié la sauvegarde Drive depuis la dernière fois.');
    this.name = 'ConflitSauvegarde';
    this.conflits = conflits;
  }
}

const cloudFileName = (profileId) => `profil-${profileId}.json`;

function readLocal(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeLocal(key, value) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    /* stockage indisponible : on perd seulement l'indication d'attente */
  }
}

// L'écran doit savoir *quand* l'état « à sauvegarder » bouge. Sans ça, le
// bandeau n'apparaissait qu'au lancement suivant : on pouvait cocher dix
// épisodes sans jamais être prévenu qu'il y avait du nouveau à envoyer.
const abonnes = new Set();

export function surChangementDeSauvegarde(callback) {
  abonnes.add(callback);
  return () => abonnes.delete(callback);
}

function prevenir() {
  for (const callback of abonnes) callback(hasPendingChanges());
}

// Signale qu'une donnée a changé depuis la dernière sauvegarde. Appelé par
// `api.js` à chaque modification (titre ajouté, épisode coché, statut changé).
// Volontairement sans effet si aucun compte n'est relié : on ne réclame rien
// à qui n'a pas demandé de sauvegarde cloud.
let sequence = 0;

export function markChanged() {
  if (!getAccount()) return;
  // Le compteur rend chaque marque unique, même deux changements dans la même
  // milliseconde : `backupToDrive` s'en sert pour savoir si quelque chose a
  // bougé pendant qu'il envoyait.
  sequence += 1;
  writeLocal(PENDING_KEY, `${new Date().toISOString()}#${sequence}`);
  if (!readLocal(SINCE_KEY)) writeLocal(SINCE_KEY, new Date().toISOString());
  prevenir();
  programmerEnvoi();
}

// Vrai s'il y a des modifications non sauvegardées dans le Drive.
export function hasPendingChanges() {
  return !!getAccount() && !!readLocal(PENDING_KEY);
}

// --- Sauvegarde automatique ---
//
// Déclenchée quand on quitte l'application, et de nouveau au retour si la
// précédente n'a pas abouti. Trois règles, qui font tout le comportement :
//
//  1. **Rien à sauvegarder, rien ne part.** Aucun envoi inutile, aucune donnée
//     mobile consommée pour rien.
//  2. **Jamais d'écran.** `interactive: false` : si Google réclame un accord,
//     on renonce en silence plutôt que de faire surgir un écran de compte
//     pendant que l'utilisateur fait autre chose.
//  3. **Un échec ne s'efface pas.** Le drapeau « à sauvegarder » n'est levé que
//     par une sauvegarde réussie : réseau coupé, autorisation révoquée, ou
//     Android qui coupe l'application avant la fin de l'envoi, et le bandeau
//     revient. Une sauvegarde ratée ne peut donc pas passer inaperçue.
//
// Android ne garantit pas de laisser une application finir un envoi quand on la
// quitte : c'est « la plupart du temps », pas « toujours ». D'où la règle 3, et
// d'où la seconde tentative au retour — celle-là a tout son temps.
const LAST_AUTO_KEY = 'cloud-last-auto';
const AUTO_OFF_KEY = 'cloud-auto-off';

// Activée par défaut dès qu'un compte Google est relié : personne ne relie un
// compte pour *ne pas* être sauvegardé. On range donc le refus, pas l'accord —
// ainsi une installation neuve, ou une sauvegarde restaurée, part protégée.
export function sauvegardeAutoActive() {
  return readLocal(AUTO_OFF_KEY) !== '1';
}

export function reglerSauvegardeAuto(active) {
  writeLocal(AUTO_OFF_KEY, active ? null : '1');
  prevenir();
  if (active) programmerEnvoi();
  else annulerEnvoi();
}

// --- Envoi différé ---
//
// Avant, rien ne partait tant qu'on utilisait l'application : seulement en la quittant, en y
// revenant ou au lancement. Désormais une modification programme son propre envoi.
//
//  - **Calme** : l'envoi part `calme` ms après la *dernière* modification. Chaque nouvelle
//    modification le repousse, ce qui regroupe un lot de coches en un seul envoi.
//  - **Plafond** : sous un usage continu, l'envoi part au plus tard `max` ms après la première
//    modification du lot.
//  - **Écart** : jamais deux tentatives automatiques à moins de `ecart` ms l'une de l'autre.
//  - **Pas de boucle** : un échec ne programme rien tout seul. Conflit et autorisation refusée
//    ne se reprogramment pas non plus (même résultat tant que l'utilisateur n'a pas agi).
let delais = { calme: 30_000, max: 120_000, ecart: 60_000, reseau: 3_000 };
let minuterie = null;
let debutLot = 0; // première modification du lot en cours
let repriseProgrammee = false; // un envoi est déjà prévu pour le retour du réseau
let dernierEssaiAuto = 0; // début de la dernière tentative automatique

// Pour les tests : des délais courts, et une minuterie remise à zéro.
export function reglerDelaisEnvoi(nouveaux) {
  delais = { calme: 30_000, max: 120_000, ecart: 60_000, reseau: 3_000, ...nouveaux };
  dernierEssaiAuto = 0;
  annulerEnvoi();
}

function annulerEnvoi() {
  clearTimeout(minuterie);
  minuterie = null;
  debutLot = 0;
  repriseProgrammee = false;
}

// Vrai si le dernier essai a buté sur quelque chose que seul l'utilisateur peut lever.
function envoiBloque() {
  const essai = dernierEssaiAutomatique();
  if (!essai || essai.fait) return false;
  if (!['conflit', 'autorisation', 'autorisation-indisponible'].includes(essai.raison)) return false;
  const derniere = lastCloudBackup();
  // Une sauvegarde réussie depuis (manuelle, après avoir tranché) lève le blocage.
  return !derniere || !essai.quand || new Date(essai.quand) >= derniere;
}

function programmerEnvoi() {
  if (!getAccount() || !sauvegardeAutoActive() || envoiBloque()) return;
  const maintenant = Date.now();
  if (!debutLot) debutLot = maintenant;
  const echeance = Math.max(
    Math.min(maintenant + delais.calme, debutLot + delais.max),
    dernierEssaiAuto + delais.ecart
  );
  clearTimeout(minuterie);
  minuterie = setTimeout(declencherEnvoi, Math.max(0, echeance - maintenant));
}

async function declencherEnvoi() {
  minuterie = null;
  debutLot = 0;
  repriseProgrammee = false;
  // Une modification arrivée pendant l'envoi a déjà reprogrammé le suivant (`markChanged`).
  await sauvegardeAutomatique();
}

let autoEnCours = false;

// Ce qu'a donné la dernière tentative automatique, affiché dans l'écran de
// sauvegarde. Une tentative qui échoue en silence n'est pas diagnosticable
// autrement : l'application tourne sur un téléphone, pas sous nos yeux.
function noterEssai(resultat) {
  writeLocal(
    LAST_AUTO_KEY,
    JSON.stringify({ ...resultat, quand: new Date().toISOString() })
  );
  // L'écran de sauvegarde suit l'état en direct : un essai qui se termine le met à jour.
  prevenir();
  return resultat;
}

// Ce qu'une erreur d'envoi veut dire pour l'utilisateur : réseau absent, autorisation
// retirée ou refusée par Google, ou autre chose (message conservé pour le diagnostic).
function raisonDeLErreur(error) {
  if (estErreurReseau(error)) return 'hors-ligne';
  if (/(40[13])|Autorisation refus|Accès à Drive refus/i.test(String(error?.message || ''))) {
    return 'autorisation';
  }
  return 'echec';
}

export function dernierEssaiAutomatique() {
  try {
    const brut = readLocal(LAST_AUTO_KEY);
    return brut ? JSON.parse(brut) : null;
  } catch {
    return null;
  }
}

export async function sauvegardeAutomatique() {
  // L'interrupteur est lu ici, à chaque tentative : le couper doit avoir effet
  // tout de suite, sans relancer l'application.
  if (!sauvegardeAutoActive()) return { fait: false, raison: 'desactivee' };
  if (!hasPendingChanges()) return { fait: false, raison: 'rien-a-sauvegarder' };
  if (autoEnCours) return { fait: false, raison: 'deja-en-cours' };

  autoEnCours = true;
  dernierEssaiAuto = Date.now();
  try {
    const jeton = await getAccessToken({ interactive: false });
    if (!jeton) return noterEssai({ fait: false, raison: 'autorisation-indisponible' });
    const { profils } = await backupToDrive(jeton);
    return noterEssai({ fait: true, profils });
  } catch (error) {
    if (error instanceof ConflitSauvegarde) return noterEssai({ fait: false, raison: 'conflit' });
    return noterEssai({ fait: false, raison: raisonDeLErreur(error), message: error.message });
  } finally {
    autoEnCours = false;
  }
}

// « Reconnecter » et « Se connecter » : l'écran Google, puis la sauvegarde part aussitôt.
// Si le Drive contient un suivi absent d'ici, on le rend (`proposables`) sans rien envoyer.
// Un conflit remonte tel quel : rien n'est écrasé.
export async function connecterEtSauvegarder() {
  const compte = await connect();
  const jeton = await getAccessToken({ interactive: false });
  const proposables = await cloudRestoreSuggestions(jeton);
  if (proposables.length > 0) return { compte, jeton, proposables, profils: 0 };
  const { profils } = await backupToDrive(jeton);
  return { compte, jeton, proposables, profils };
}

// État de la sauvegarde cloud, tel que l'écran le dit à l'utilisateur : une phrase claire et,
// s'il y a un blocage, la cause et l'action qui y mène. Pure : tout ce qu'il faut est passé en
// paramètre (le téléphone n'est pas sous nos yeux, autant pouvoir le tester sans lui).
//
//  - niveau 'ok'      : tout est parti, rien à faire ;
//  - niveau 'attente' : du nouveau attend, sans blocage (l'envoi automatique va s'en charger) ;
//  - niveau 'bloque'  : quelque chose empêche l'envoi ; `cause` et `action` le disent.
//
// `action` renvoie toujours au geste manuel existant (« Sauvegarder maintenant »), qui, lui, a
// le droit d'afficher un écran Google ou le choix en cas de conflit.
export function etatSauvegarde({ enAttente, derniere, essai, autoActive = true, enLigne = true }) {
  const quand = derniere ? `Sauvegardé ${quandLisible(derniere)}` : null;

  // Le dernier essai dit ce qui bloque ; une sauvegarde réussie depuis l'efface.
  const essaiRecent =
    essai && !essai.fait && (!derniere || !essai.quand || new Date(essai.quand) >= derniere);
  const cause = essaiRecent
    ? { conflit: 'conflit', 'autorisation-indisponible': 'autorisation', autorisation: 'autorisation',
        'hors-ligne': 'hors-ligne', echec: 'erreur' }[essai.raison] || null
    : null;

  if (enAttente && cause) {
    const textes = {
      conflit: {
        titre: 'En attente : conflit',
        detail: 'Un autre appareil a modifié ta sauvegarde Drive. Rien n’a été écrasé : choisis la version à garder.',
        action: 'Choisir la version à garder',
      },
      autorisation: {
        titre: 'En attente : Google doit te reconnaître',
        detail: 'Google n’a pas renouvelé l’autorisation sans écran. Reconnecte-toi pour reprendre les sauvegardes.',
        action: 'Reconnecter',
      },
      'hors-ligne': {
        titre: 'En attente : pas de connexion',
        detail: 'La sauvegarde partira dès que le réseau sera revenu.',
        action: 'Réessayer',
      },
      erreur: {
        titre: 'En attente : erreur',
        detail: essai.message ? `La sauvegarde a échoué : ${essai.message}` : 'La sauvegarde a échoué.',
        action: 'Réessayer',
      },
    }[cause];
    return { niveau: 'bloque', cause, quand, ...textes };
  }

  if (enAttente && !enLigne) {
    return {
      niveau: 'bloque', cause: 'hors-ligne', quand,
      titre: 'En attente : pas de connexion',
      detail: 'La sauvegarde partira dès que le réseau sera revenu.',
      action: 'Réessayer',
    };
  }

  if (enAttente) {
    return {
      niveau: 'attente', cause: autoActive ? null : 'desactivee', quand,
      titre: 'Des modifications attendent d’être sauvegardées',
      detail: autoActive
        ? 'Elles partent toutes seules.'
        : 'La sauvegarde automatique est désactivée : touche « Sauvegarder maintenant ».',
      action: autoActive ? null : 'Sauvegarder maintenant',
    };
  }

  return {
    niveau: 'ok', cause: null, quand,
    titre: quand || 'Pas encore sauvegardé',
    detail: derniere ? 'Tout est à jour dans ton Drive.' : 'Touche « Sauvegarder maintenant » pour une première sauvegarde.',
    action: null,
  };
}

// « à 07:56 » le jour même, « le 25 octobre à 07:56 » sinon.
function quandLisible(date, maintenant = new Date()) {
  const heure = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' }).format(date);
  if (date.toDateString() === maintenant.toDateString()) return `à ${heure}`;
  const jour = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long' }).format(date);
  return `le ${jour} à ${heure}`;
}

// Depuis quand du nouveau attend d'être envoyé, ou null.
export function enAttenteDepuis() {
  const valeur = readLocal(SINCE_KEY);
  return valeur ? new Date(valeur) : null;
}

// Tout ce que l'écran doit connaître pour décider d'afficher le bandeau, lu sur l'appareil.
export function lireEtatSauvegarde() {
  return {
    enAttente: hasPendingChanges(),
    derniere: lastCloudBackup(),
    essai: dernierEssaiAutomatique(),
    autoActive: sauvegardeAutoActive(),
    depuis: enAttenteDepuis(),
  };
}

// Bandeau d'alerte : `null` (rien à montrer) ou { cause, texte, action }.
//
// Le cas normal n'en déclenche **jamais** : une modification part toute seule 30 s plus tard
// (envoi différé). Le bandeau ne parle que de ce qui est bloqué.
//  - conflit et autorisation : tout de suite, seul l'utilisateur peut les lever ;
//  - hors connexion, erreur, interrupteur coupé : seulement après `DELAI_BANDEAU` d'attente,
//    pour ne pas alarmer dans un tunnel ;
//  - filet : une attente sans cause connue qui dure autant est anormale, on le dit aussi.
export const DELAI_BANDEAU_MS = 10 * 60 * 1000;

export function bandeauSauvegarde({
  enAttente, derniere, essai, autoActive = true, enLigne = true, depuis = null, maintenant = new Date(),
}) {
  if (!enAttente) return null;
  const etat = etatSauvegarde({ enAttente, derniere, essai, autoActive, enLigne });
  const attente = depuis ? maintenant - depuis : 0;
  const longue = attente >= DELAI_BANDEAU_MS;
  const duree = dureeLisible(attente);

  if (etat.cause === 'conflit') {
    return { cause: 'conflit', texte: 'Un autre appareil a modifié ta sauvegarde.', action: 'Choisir la version' };
  }
  if (etat.cause === 'autorisation') {
    return { cause: 'autorisation', texte: 'Google doit te reconnaître pour sauvegarder.', action: 'Reconnecter' };
  }
  if (!longue) return null;
  if (etat.cause === 'hors-ligne' || etat.cause === 'erreur') {
    const raison = etat.cause === 'hors-ligne' ? 'pas de connexion' : 'erreur';
    return { cause: etat.cause, texte: `Pas sauvegardé depuis ${duree} : ${raison}.`, action: 'Réessayer' };
  }
  if (etat.cause === 'desactivee') {
    return { cause: 'desactivee', texte: 'Des modifications ne sont pas sauvegardées.', action: 'Sauvegarder' };
  }
  return { cause: 'longue', texte: `Des modifications attendent depuis ${duree}.`, action: 'Sauvegarder' };
}

function dureeLisible(ms) {
  const minutes = Math.max(0, Math.floor(ms / 60000));
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h`;
}

// --- Retour du réseau ---
//
// Un envoi raté faute de réseau ne se relance pas tout seul : il attendait la modification
// suivante, un passage par la sortie de l'application, ou le bandeau des 10 min. Au retour de la
// connexion on le relance, une fois, quelques secondes plus tard (le temps qu'elle se stabilise).
//  - le dernier essai a échoué faute de réseau : il n'a rien consommé, l'écart minimal est ignoré ;
//  - une connexion qui sautille donne un seul envoi programmé ;
//  - conflit et autorisation refusée ne se relancent pas : rien n'aurait changé.
export function reprendreApresReseau() {
  if (!getAccount() || !sauvegardeAutoActive() || !hasPendingChanges() || envoiBloque()) return;
  const essai = dernierEssaiAutomatique();
  if (!(essai && !essai.fait && essai.raison === 'hors-ligne')) {
    // Pas d'échec réseau en cause : les règles ordinaires de l'envoi différé s'appliquent.
    if (!minuterie) programmerEnvoi();
    return;
  }
  if (repriseProgrammee) return;
  repriseProgrammee = true;
  clearTimeout(minuterie);
  minuterie = setTimeout(declencherEnvoi, delais.reseau);
}

// Écoute le retour de la connexion ; rend la fonction qui retire l'écoute.
export function demarrerEcouteReseau() {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('online', reprendreApresReseau);
  return () => window.removeEventListener('online', reprendreApresReseau);
}

// Date de la dernière sauvegarde réussie, ou null. Affichée en clair : c'est
// la seule façon pour l'utilisateur de savoir où il en est.
export function lastCloudBackup() {
  const value = readLocal(LAST_BACKUP_KEY);
  return value ? new Date(value) : null;
}

export function forgetCloudState() {
  annulerEnvoi();
  viderEnAttente();
  writeLocal(LAST_BACKUP_KEY, null);
  writeLocal(LAST_AUTO_KEY, null);
  writeLocal(VERSIONS_KEY, null);
  writeLocal(AUTO_OFF_KEY, null);
  prevenir();
}

// Envoie **tous** les profils de l'appareil dans le Drive. Sauvegarder à
// moitié n'aurait pas de sens : on change d'appareil avec tout son suivi.
//
// Avant d'envoyer quoi que ce soit, on vérifie que **aucun** fichier n'a été
// modifié par un autre appareil (`ConflitSauvegarde`, rien n'est écrit). Seul
// `ecraser: true` — choix explicite de l'utilisateur — passe outre.
export async function backupToDrive(token, { ecraser = false } = {}) {
  // Photographie du marqueur **avant** de lire les données : ce qui est envoyé
  // correspond à cet état-là, pas à ce qui se passera pendant l'envoi.
  const marqueurAvant = readLocal(PENDING_KEY);
  const profils = await query('SELECT id, name FROM profiles ORDER BY created_at');
  const existants = await listDriveFiles(token);
  let envoyes = 0;

  if (!ecraser) {
    const connues = lireVersions();
    // Cet appareil a déjà sauvegardé avant que les versions existent : on adopte
    // celle du Drive une fois, sinon chaque utilisateur actuel verrait un faux conflit.
    const adopter = !!readLocal(LAST_BACKUP_KEY);
    const conflits = [];
    const adoptees = {};
    for (const profil of profils) {
      const existant = existants.find((f) => f.name === cloudFileName(profil.id));
      if (!existant) continue;
      const connue = connues[profil.id];
      if (connue === existant.modifiedTime) continue;
      if (!connue && adopter) {
        adoptees[profil.id] = existant.modifiedTime;
        continue;
      }
      conflits.push({
        fileId: existant.id,
        profileId: profil.id,
        profileName: profil.name,
        modifiedAt: existant.modifiedTime ? new Date(existant.modifiedTime) : null,
        version: existant.modifiedTime,
      });
    }
    if (conflits.length > 0) throw new ConflitSauvegarde(conflits);
    noterVersions(adoptees);
  }

  for (const profil of profils) {
    const data = await exportProfile(profil.id);
    const nom = cloudFileName(profil.id);
    const existant = existants.find((f) => f.name === nom);
    const resultat = await uploadDriveFile(token, {
      fileId: existant?.id,
      name: nom,
      contents: JSON.stringify(data),
      // Le nom du profil est rangé à côté du fichier : on peut annoncer
      // « profil Marie » avant de télécharger quoi que ce soit.
      appProperties: { profileId: profil.id, profileName: profil.name },
    });
    noterVersions({ [profil.id]: resultat?.modifiedTime });
    envoyes += 1;
  }

  // Profils supprimés sur l'appareil : leur fichier quitte le Drive. Un profil
  // recréé depuis (même identifiant, restauré par fichier) est gardé.
  const supprimes = profilsSupprimes();
  const locaux = new Set(profils.map((p) => p.id));
  for (const f of existants) {
    const id = f.appProperties?.profileId || f.name.slice(7, -5);
    if (f.name.startsWith('profil-') && supprimes.has(id) && !locaux.has(id)) {
      await deleteDriveFile(token, f.id);
    }
  }
  writeLocal(SUPPRIMES_KEY, null);

  writeLocal(LAST_BACKUP_KEY, new Date().toISOString());
  // Modifié pendant l'envoi ? Alors cette modification n'est pas partie : le
  // marqueur reste, et la prochaine sauvegarde la rattrapera.
  if (readLocal(PENDING_KEY) === marqueurAvant) viderEnAttente();
  else writeLocal(SINCE_KEY, new Date().toISOString()); // la nouvelle modification date de maintenant
  prevenir();
  return { profils: envoyes };
}

// Ce que contient le Drive, sans rien télécharger : de quoi annoncer à
// l'utilisateur ce qu'il s'apprête à restaurer.
export async function listCloudBackups(token) {
  const fichiers = await listDriveFiles(token);
  // Un profil supprimé sur l'appareil n'est plus proposé, même si la
  // sauvegarde qui retirera son fichier n'est pas encore partie.
  const supprimes = profilsSupprimes();
  return fichiers
    .filter((f) => f.name.startsWith('profil-'))
    .map((f) => ({
      fileId: f.id,
      profileId: f.appProperties?.profileId || f.name.slice(7, -5),
      profileName: f.appProperties?.profileName || 'Profil',
      modifiedAt: f.modifiedTime ? new Date(f.modifiedTime) : null,
      version: f.modifiedTime,
    }))
    .filter((s) => !supprimes.has(s.profileId));
}

// Restaure tout ce que contient le Drive. Chaque profil restauré **remplace**
// celui qui porte le même identifiant ; les autres ne sont pas touchés.
// Renvoie l'id du premier profil restauré, à activer dans l'UI.
export async function restoreFromDrive(token, sauvegardes) {
  let premier = null;
  for (const s of sauvegardes) {
    const data = validateBackup(await downloadDriveFile(token, s.fileId));
    const id = await importProfile(data);
    // Ce qu'on vient de lire est ce que Drive contient : pas un conflit ensuite.
    noterVersions({ [s.profileId || id]: s.version });
    if (!premier) premier = id;
  }
  viderEnAttente();
  return premier;
}

// --- Fusion en cas de conflit (mission B6) ---
//
// Plutôt que de choisir un côté, on réunit les deux versions (règles : `fusion.js`).

// Ce que donnerait la fusion de chaque profil en conflit, **sans rien écrire** ni sur l'appareil ni sur le Drive :
// de quoi annoncer à l'utilisateur ce qui s'ajoute dans chaque sens.
export async function previsualiserFusion(token, conflits) {
  const apercus = [];
  for (const c of conflits) {
    const drive = validateBackup(await downloadDriveFile(token, c.fileId));
    const local = await exportProfile(c.profileId);
    apercus.push({
      profileId: c.profileId,
      profileName: c.profileName,
      resume: fusionnerProfils(local, drive).resume,
    });
  }
  return apercus;
}

// Remplace chaque profil en conflit, sur l'appareil, par la fusion de sa version locale et de celle du Drive.
// Toutes les fusions sont calculées avant la première écriture : un fichier du Drive illisible n'en laisse
// aucune à moitié faite. Chaque profil est ensuite réécrit en un seul bloc (tout ou rien). Le résultat est
// marqué « à envoyer » : l'envoi (`backupToDrive`) le porte au Drive, et le reprendra seul s'il échoue.
// Renvoie l'id du premier profil fusionné, à recharger dans l'UI.
export async function fusionnerAvecDrive(token, conflits) {
  const fusions = [];
  for (const c of conflits) {
    const drive = validateBackup(await downloadDriveFile(token, c.fileId));
    const local = await exportProfile(c.profileId);
    fusions.push({ conflit: c, ...fusionnerProfils(local, drive) });
  }
  let premier = null;
  for (const f of fusions) {
    const id = await importProfile(f.data);
    // La version lue : si le Drive a encore changé depuis, l'envoi le verra comme un nouveau conflit.
    noterVersions({ [f.conflit.profileId || id]: f.conflit.version });
    if (!premier) premier = id;
  }
  markChanged();
  return premier;
}

// Sauvegardes qu'il est **pertinent** de proposer au premier branchement d'un
// compte : celles dont le profil n'existe pas sur cet appareil, ou dont le
// profil local est vide.
//
// La règle est volontairement prudente. Proposer de restaurer par-dessus un
// suivi déjà rempli reviendrait à proposer d'en perdre une partie : on ne le
// fait jamais de soi-même. L'utilisateur garde le bouton « Restaurer depuis
// Drive… » pour les cas que cette règle écarte.
export async function cloudRestoreSuggestions(token) {
  const sauvegardes = await listCloudBackups(token);
  if (sauvegardes.length === 0) return [];

  const locaux = await query('SELECT id FROM profiles');
  const connus = new Set(locaux.map((p) => p.id));
  const proposables = [];

  for (const s of sauvegardes) {
    if (!connus.has(s.profileId)) {
      proposables.push(s);
      continue;
    }
    const [{ n }] = await query(
      'SELECT COUNT(*) AS n FROM suivi WHERE profile_id = ?',
      [s.profileId]
    );
    if (n === 0) proposables.push(s);
  }
  return proposables;
}

// Ce que contient un fichier du Drive, pour le montrer avant de choisir.
export async function resumerSauvegardeDrive(token, fileId) {
  return describeBackup(validateBackup(await downloadDriveFile(token, fileId)));
}
