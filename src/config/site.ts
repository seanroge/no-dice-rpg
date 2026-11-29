export const site = {
  name: "no-dice-rpg",
  tagline: "A tabletop roleplaying game played without dice.",
  // TODO: replace with the real donation page (Ko-fi, Patreon, Stripe link, etc.)
  donationUrl: "#donate",
  // TODO: the business email address. While empty, the Contact page shows a placeholder.
  contactEmail: "",
};

/** Smaller links shown in the footer on every page. */
export const footerLinks = [
  { href: "/contact", label: "contact us" },
  { href: "/rules", label: "rules" },
] as const;

/** The main site-wide links, shown in the header on every page. */
export const navItems = [
  { href: "/", label: "the game" },
  { href: "/downloads", label: "downloads" },
  { href: "/credits", label: "credits" },
  { href: "/forum", label: "forum" },
] as const;
