// « Reconnecter » : écran Google, puis la sauvegarde part (D1). Seul le composant Google est simulé.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

vi.mock('../src/tmdb.js', () => ({
  getSeasons: vi.fn().mockResolvedValue([]),
  getSeriesStructure: vi.fn().mockResolvedValue({ seasons: [], lastAired: null }),
  getEpisodes: vi.fn().mockResolvedValue([]),
  getRecommendations: vi.fn().mockResolvedValue([]),
  getCardInfo: vi.fn(),
  getRuntime: vi.fn(),
}));

const google = { initialize: vi.fn(), signIn: vi.fn(), signOut: vi.fn() };
vi.mock('@capawesome/capacitor-google-sign-in', () => ({ GoogleSignIn: google }));

const COMPTE = { userId: '1', email: 'kinder@example.com', displayName: 'Kinder' };
let backup, envois;

beforeEach(async () => {
  vi.resetModules();
  vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'id-de-test');
  localStorage.clear();
  google.signIn.mockReset();
  envois = [];
  globalThis.fetch = vi.fn(async (url) => {
    if (String(url).includes('/upload/drive/v3/files')) {
      envois.push(String(url));
      return { ok: true, status: 200, json: async () => ({ id: 'id-1', modifiedTime: 't1' }) };
    }
    return { ok: true, status: 200, json: async () => ({ files: [] }) };
  });
  const { Capacitor } = await import('@capacitor/core');
  const db = await import('../src/db.js');
  backup = await import('../src/backup.js');
  await db.initDb();
  // « Téléphone » après la base : elle reste celle des tests.
  vi.spyOn(Capacitor, 'getPlatform').mockReturnValue('android');
  localStorage.setItem('google-account', JSON.stringify(COMPTE));
});

afterEach(() => {
  backup.forgetCloudState();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  delete globalThis.fetch;
});

const bandeau = () => backup.bandeauSauvegarde(backup.lireEtatSauvegarde());

// Situation constatée : une modification attend et Google ne renouvelle pas sans écran.
async function bloquer() {
  backup.markChanged();
  await backup.sauvegardeAutomatique();
  expect(bandeau()).toMatchObject({ action: 'Reconnecter' });
  expect(google.signIn).not.toHaveBeenCalled(); // l'envoi automatique n'ouvre jamais d'écran
}

describe('Reconnecter', () => {
  it('ouvre l’écran Google, envoie la sauvegarde et fait disparaître le bandeau', async () => {
    await bloquer();
    google.signIn.mockResolvedValue({ ...COMPTE, accessToken: 'jeton' });
    const res = await backup.connecterEtSauvegarder();
    expect(google.signIn).toHaveBeenCalledTimes(1);
    expect(res.profils).toBeGreaterThan(0);
    expect(envois.length).toBeGreaterThan(0);
    expect(bandeau()).toBeNull();
  });

  it('rouvre l’écran même avec un jeton encore en mémoire', async () => {
    google.signIn.mockResolvedValue({ ...COMPTE, accessToken: 'jeton' });
    await backup.connecterEtSauvegarder();
    await backup.connecterEtSauvegarder();
    expect(google.signIn).toHaveBeenCalledTimes(2);
  });

  it.each([
    [{ code: 'SIGN_IN_CANCELED', message: '[16] Account reauth failed.' }, /n'a pas abouti.*reauth failed/],
    [{ code: 'NO_CREDENTIAL_AVAILABLE' }, /Aucun compte Google/],
  ])('dit la raison d’un échec et garde le bandeau (%o)', async (erreur, attendu) => {
    await bloquer();
    google.signIn.mockRejectedValue(erreur);
    await expect(backup.connecterEtSauvegarder()).rejects.toThrow(attendu);
    expect(envois).toHaveLength(0);
    expect(bandeau()).toMatchObject({ action: 'Reconnecter' });
  });

  it('dit quand Google n’accorde pas Drive', async () => {
    google.signIn.mockResolvedValue({ ...COMPTE, accessToken: null });
    await expect(backup.connecterEtSauvegarder()).rejects.toThrow(/Drive/);
  });
});
