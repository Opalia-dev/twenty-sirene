/**
 * Détermination de l'OPCO à partir des conventions collectives (IDCC) que
 * l'API Recherche d'Entreprises expose pour chaque établissement.
 *
 * Table reprise de la correspondance IDCC → OPCO du ministère du Travail. Elle
 * ne couvre pas toutes les conventions : une IDCC absente donne
 * `AUTRE_NON_IDENTIFIE`, à vérifier sur quel-est-mon-opco.francecompetences.fr.
 */
export const OPCO_NON_IDENTIFIE = 'AUTRE_NON_IDENTIFIE';

const IDCC_BY_OPCO: Record<string, string> = {
  OPCO_MOBILITES: `
    3 16 412 538 779 1090 1182 1424 1536 1710 1974 2174 2972 3017 3217 3223 3228 5521 5554 5555
    5556 5557
  `,
  OPCO_2I: `
    18 44 45 83 87 135 176 207 211 247 292 303 363 489 567 637 669 700 707 715 802 832 833 925
    998 1044 1170 1256 1388 1411 1423 1492 1495 1555 1558 1580 1607 1821 2089 2528 3224 3227
    5001
  `,
  OPCO_SANTE: `
    29 405 413 783 897 1001 2046 2104 2264
  `,
  OPCOMMERCE: `
    43 468 500 675 706 1314 1431 1487 1505 1517 1539 1557 1606 1686 1760 1880 2156 2198 2216
    3168 3205
  `,
  AFDAS: `
    86 214 306 394 509 598 693 698 716 781 892 1016 1018 1083 1194 1281 1285 1307 1480 1563 1618
    1631 1734 1790 1874 1895 1909 1922 2021 2121 2148 2257 2372 2397 2411 2412 2511 2642 2683
    2717 2770 3090 3097 3221 3225 3230
  `,
  OCAPIAT: `
    112 200 493 1077 1396 1405 1513 1534 1586 1659 1747 1930 1938 1987 2075 2494 2728 3109 3203
    5619 7001 7002 7003 7004 7005 7006 7007 7008 7009 7010 7012 7013 7014 7017 7018 7019 7020
    7021 7023 7501 7502 7503 7508 7513 7514 7515 8115 8435
  `,
  AKTO: `
    158 275 573 635 731 1266 1311 1351 1383 1391 1413 1501 1516 1671 1944 1979 2002 2060 2101
    2147 2149 2378 2408 2583 2691 3043 3218 3219 7509 7520
  `,
  OPCO_EP: `
    184 240 454 614 733 759 843 915 953 959 992 993 1000 1043 1147 1267 1286 1404 1408 1412 1483
    1499 1504 1512 1527 1589 1605 1611 1619 1621 1850 1875 1921 1951 1978 1982 1996 2098 2111
    2205 2219 2272 2329 2332 2395 2564 2596 2697 2706 2785 2978 3013 3032 3127
  `,
  UNIFORMATION: `
    218 1031 1261 1278 1316 1420 1518 1588 1794 2128 2150 2190 2336 2526 2603 2666 2668 2727
    2768 2793 2796 2797 2798 2847 2941 3016 3105 3220
  `,
  ATLAS: `
    438 478 653 787 1468 1486 1672 1679 1801 2120 2230 2247 2335 2357 2543 2622 2931 3210 3213
    5005
  `,
  CONSTRUCTYS: `
    1596 1597 1702 1947 2420 2609 2614 3212 3216
  `,
};

const OPCO_BY_IDCC = new Map<string, string>(
  Object.entries(IDCC_BY_OPCO).flatMap(([opco, idccs]) =>
    idccs
      .trim()
      .split(/\s+/)
      .map((idcc): [string, string] => [idcc, opco]),
  ),
);

/** Les IDCC circulent avec ou sans zéros de tête (« 0018 » ou « 18 »). */
const normalizeIdcc = (idcc: string): string => idcc.trim().replace(/^0+/, '');

export const normalizeIdccList = (idccs?: string[] | null): string[] => [
  ...new Set((idccs ?? []).map(normalizeIdcc).filter(Boolean)),
];

/**
 * Un établissement peut déclarer plusieurs conventions. On ne conclut que si
 * toutes celles que l'on connaît mènent au même OPCO.
 */
export const resolveOpco = (idccs: string[]): string => {
  const opcos = new Set(
    normalizeIdccList(idccs)
      .map((idcc) => OPCO_BY_IDCC.get(idcc))
      .filter((opco): opco is string => opco !== undefined),
  );

  return opcos.size === 1 ? [...opcos][0] : OPCO_NON_IDENTIFIE;
};

type OpcoFields = { opcoAssocie?: string | null; idccListe?: string | null };

/**
 * Un OPCO déjà identifié (ou corrigé à la main) n'est jamais remplacé, sauf si
 * la fiche a changé d'entreprise.
 */
export const buildOpcoUpdates = (
  idccs: string[] | null | undefined,
  company: OpcoFields,
  companyChanged = false,
): Record<string, unknown> => {
  const updates: Record<string, unknown> = {};
  const list = normalizeIdccList(idccs);

  if (list.length > 0 || companyChanged) {
    updates.idccListe = list.join(', ');
  }

  if (companyChanged || !company.opcoAssocie || company.opcoAssocie === OPCO_NON_IDENTIFIE) {
    updates.opcoAssocie = resolveOpco(list);
    updates.opcoSyncedAt = new Date().toISOString();
  }

  return updates;
};
