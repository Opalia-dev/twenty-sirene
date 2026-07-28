/**
 * Nomenclature INSEE des tranches d'effectif salarié.
 *
 * L'API ne renvoie que le code ; on le convertit en nombre pour alimenter le
 * champ standard `employees` de Company. On retient la **borne basse** de la
 * tranche : c'est un « au moins N salariés » défendable, là où le milieu de
 * tranche inventerait une précision que la source n'a pas.
 */
const EFFECTIF_RANGES: Record<string, { min: number; label: string }> = {
  NN: { min: 0, label: 'Unité non employeuse' },
  '00': { min: 0, label: '0 salarié' },
  '01': { min: 1, label: '1 ou 2 salariés' },
  '02': { min: 3, label: '3 à 5 salariés' },
  '03': { min: 6, label: '6 à 9 salariés' },
  '11': { min: 10, label: '10 à 19 salariés' },
  '12': { min: 20, label: '20 à 49 salariés' },
  '21': { min: 50, label: '50 à 99 salariés' },
  '22': { min: 100, label: '100 à 199 salariés' },
  '31': { min: 200, label: '200 à 249 salariés' },
  '32': { min: 250, label: '250 à 499 salariés' },
  '41': { min: 500, label: '500 à 999 salariés' },
  '42': { min: 1000, label: '1 000 à 1 999 salariés' },
  '51': { min: 2000, label: '2 000 à 4 999 salariés' },
  '52': { min: 5000, label: '5 000 à 9 999 salariés' },
  '53': { min: 10000, label: '10 000 salariés et plus' },
};

export const effectifCodeToEmployees = (code?: string | null): number | null =>
  EFFECTIF_RANGES[(code ?? '').trim()]?.min ?? null;

export const effectifCodeToLabel = (code?: string | null): string | null =>
  EFFECTIF_RANGES[(code ?? '').trim()]?.label ?? null;

/**
 * Twenty stocke les montants en micro-unités, dans une chaîne. Le chiffre
 * d'affaires des grands groupes dépasse `Number.MAX_SAFE_INTEGER` une fois
 * multiplié par 10^6 : la conversion passe donc par `BigInt`.
 */
export const eurosToAmountMicros = (euros?: number | null): string | null => {
  if (euros === null || euros === undefined || !Number.isFinite(euros)) {
    return null;
  }

  return (BigInt(Math.round(euros)) * 1_000_000n).toString();
};

/** Particules qui restent en minuscules dans un nom propre français. */
const NAME_PARTICLES = new Set([
  'de',
  'du',
  'des',
  'le',
  'la',
  'les',
  'da',
  'di',
  'van',
  'von',
  'der',
  'den',
  'et',
  'y',
]);

/**
 * L'API renvoie les noms en majuscules (« BERNARD DE SAINT AFFRIQUE »), ce qui
 * passe mal dans un CRM. On repasse en casse de nom propre, en respectant les
 * traits d'union, les apostrophes et les particules.
 */
export const toProperName = (value?: string | null): string | null => {
  const source = (value ?? '').trim();

  if (!source) {
    return null;
  }

  return source
    .toLocaleLowerCase('fr-FR')
    .split(' ')
    .filter(Boolean)
    .map((word, index) => {
      if (index > 0 && NAME_PARTICLES.has(word)) {
        return word;
      }

      // Majuscule en début de mot et après un trait d'union, une apostrophe ou
      // une parenthèse : « jean-pierre », « d'artagnan », « picaud (roaux) »
      // — l'API accole ainsi le nom d'usage au nom de naissance.
      return word.replace(/(^|[-'’(])(\p{L})/gu, (_match, separator: string, letter: string) =>
        separator + letter.toLocaleUpperCase('fr-FR'),
      );
    })
    .join(' ');
};
