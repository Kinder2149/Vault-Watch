// D3 (Réparations VA3) : dans « Ce soir », « Découverte » montre les tendances et nouveautés
// (Rubriques, catalogue TMDB) ; « Suggestion » montre ce qui est calculé d'après le suivi
// (Suggestions, « Parce que tu as aimé… »). Test N1 : lecture du JSX, sans rendu.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const src = readFileSync(join(here, '..', 'src', 'components', 'Tonight.jsx'), 'utf8');

// Contenu du panneau `subTab === '<onglet>'` : du panneau jusqu'au panneau suivant (ou la fin du rendu).
function panneau(onglet) {
  const debut = src.indexOf(`subTab === '${onglet}'`);
  expect(debut, `panneau ${onglet} introuvable`).toBeGreaterThan(-1);
  const suivants = ['decouverte', 'suggestion']
    .filter((o) => o !== onglet)
    .map((o) => src.indexOf(`subTab === '${o}'`))
    .filter((i) => i > debut);
  const fin = suivants.length ? Math.min(...suivants) : src.indexOf('{toutVoir');
  return src.slice(debut, fin);
}

describe('Ce soir : contenus des sous-onglets (D3)', () => {
  it('Découverte affiche les tendances et nouveautés (Rubriques)', () => {
    const p = panneau('decouverte');
    expect(p).toContain('<Rubriques');
    expect(p).not.toContain('<Suggestions');
  });

  it("Suggestion affiche ce qui est calculé d'après le suivi (Suggestions)", () => {
    const p = panneau('suggestion');
    expect(p).toContain('<Suggestions');
    expect(p).not.toContain('<Rubriques');
  });

  it("le commentaire d'en-tête décrit le même échange", () => {
    expect(src).toMatch(/« Découverte »\s*:\s*Tendances, Nouveautés/);
    expect(src).toMatch(/« Suggestion »\s*:\s*les recommandations calculées/);
  });
});
