// Calcul des taxes du Québec — RM-05, RM-06, RM-09, RM-25.
// Tous les montants sont en cents (entiers). TPS et TVQ sont calculées
// séparément sur la base (la TVQ n'est PAS calculée sur la TPS),
// puis arrondies au cent le plus proche, taxe par taxe.

export type Taxes = {
  base: number;
  tps: number;
  tvq: number;
  total: number;
};

// Taux exprimés en entiers pour éviter les nombres à virgule.
const TPS_NUMERATEUR = 5; // 5 %
const TPS_DENOMINATEUR = 100;
const TVQ_NUMERATEUR = 9975; // 9,975 %
const TVQ_DENOMINATEUR = 100_000;

// Plafond par commande : 1 M$ (RM-25). Garde aussi base × taux bien sous Number.MAX_SAFE_INTEGER.
export const MONTANT_MAX_CENTS = 100_000_000;

/** Arrondi entier au plus proche (demi vers le haut) de numerateur / denominateur. */
function diviserEtArrondir(numerateur: number, denominateur: number): number {
  return Math.floor((2 * numerateur + denominateur) / (2 * denominateur));
}

export function calculerTaxes(sousTotalCents: number): Taxes {
  if (!Number.isSafeInteger(sousTotalCents)) {
    throw new Error("Le sous-total doit être un nombre entier de cents.");
  }
  if (sousTotalCents < 0) {
    throw new Error("Le sous-total ne peut pas être négatif.");
  }
  if (sousTotalCents > MONTANT_MAX_CENTS) {
    throw new Error("Le sous-total ne peut pas dépasser 1 000 000 $.");
  }

  const base = sousTotalCents;
  const tps = diviserEtArrondir(base * TPS_NUMERATEUR, TPS_DENOMINATEUR);
  const tvq = diviserEtArrondir(base * TVQ_NUMERATEUR, TVQ_DENOMINATEUR);

  return { base, tps, tvq, total: base + tps + tvq };
}
