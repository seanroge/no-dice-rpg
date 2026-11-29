/*
 * Credits data. All names, roles, and amounts below are PLACEHOLDERS.
 * Supporters will eventually come from the donation provider and the account
 * database; for now everything here is static.
 */

/** One developer per line on the credits page; `role` is the line beneath the name. */
export type Developer = { name: string; role?: string };

/** `pledged` is what the backer gave during the original Kickstarter campaign. */
export type Backer = { name: string; pledged: number; flavor?: string };

/**
 * How a backer's name is shown, by the amount pledged. The highest level a
 * backer reaches applies. `flavor` lets their own line of flavour text appear
 * under the name.
 */
export type BackerLevel = { from: number; bold: boolean; flavor: boolean };
export const BACKER_LEVELS: BackerLevel[] = [
  { from: 0, bold: false, flavor: false },
  { from: 50, bold: true, flavor: false },
  { from: 250, bold: true, flavor: true },
];

/** A donor with an account; `total` is everything that account has donated. */
export type Supporter = { name: string; total: number };

/** Donations from people without an account, or made before they had one. */
export type AnonymousSupport = { total: number; donations: number };

export const CURRENCY = "USD";

export const developers: Developer[] = [
  { name: "Developer Name", role: "Role" },
  { name: "Developer Name", role: "Role" },
  { name: "Developer Name", role: "Role" },
];

export const backers: Backer[] = [
  { name: "Backer Name", pledged: 500, flavor: "Flavour text" },
  { name: "Backer Name", pledged: 300, flavor: "Flavour text" },
  { name: "Backer Name", pledged: 100 },
  { name: "Backer Name", pledged: 75 },
  { name: "Backer Name", pledged: 50 },
  { name: "Backer Name", pledged: 25 },
  { name: "Backer Name", pledged: 25 },
  { name: "Backer Name", pledged: 15 },
  { name: "Backer Name", pledged: 10 },
  { name: "Backer Name", pledged: 5 },
];

export const supporters: Supporter[] = [
  { name: "Supporter Name", total: 420 },
  { name: "Supporter Name", total: 150 },
  { name: "Supporter Name", total: 150 },
  { name: "Supporter Name", total: 60 },
  { name: "Supporter Name", total: 25 },
  { name: "Supporter Name", total: 10 },
];

export const anonymous: AnonymousSupport = { total: 840, donations: 37 };

export function backerLevel(pledged: number): BackerLevel {
  return [...BACKER_LEVELS].sort((a, b) => b.from - a.from).find((l) => pledged >= l.from) ?? BACKER_LEVELS[0];
}

/** Highest total first. */
export function sortSupporters(list: Supporter[]) {
  return [...list].sort((a, b) => b.total - a.total);
}

export function formatMoney(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: CURRENCY, maximumFractionDigits: n % 1 ? 2 : 0 }).format(n);
}
