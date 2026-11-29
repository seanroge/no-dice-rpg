import type { Metadata, Viewport } from "next";
import {
  Amatic_SC, Atkinson_Hyperlegible, Bebas_Neue, Caveat, Cinzel, Comic_Neue, Courier_Prime, Creepster, Dancing_Script, EB_Garamond,
  Great_Vibes, Inter, JetBrains_Mono, Lato, Lobster, Lora, MedievalSharp, Merriweather, Montserrat, Open_Sans, Orbitron, Oswald,
  Pacifico, Permanent_Marker, Playfair_Display, Poppins, Press_Start_2P, Raleway, Roboto, Source_Sans_3, Source_Serif_4,
  Special_Elite, Uncial_Antiqua, UnifrakturMaguntia,
} from "next/font/google";
import AuthProvider from "@/components/auth/AuthProvider";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import ThemeScript from "@/components/ThemeScript";
import "./globals.css";
import "./post-blocks.css";

const sans = Source_Sans_3({
  variable: "--font-sans-base",
  subsets: ["latin"],
});

// Fonts writers can pick in forum posts (see src/lib/forum/fonts.ts). Not
// preloaded: the browser only downloads one when a post actually uses it.
// next/font needs literal options on each call.
const serif = Source_Serif_4({ subsets: ["latin"], preload: false, display: "swap", variable: "--pf-serif" });
const garamond = EB_Garamond({ subsets: ["latin"], preload: false, display: "swap", variable: "--pf-garamond" });
const cinzel = Cinzel({ subsets: ["latin"], preload: false, display: "swap", variable: "--pf-cinzel" });
const caveat = Caveat({ subsets: ["latin"], preload: false, display: "swap", variable: "--pf-caveat" });
const typewriter = Courier_Prime({ subsets: ["latin"], preload: false, display: "swap", weight: ["400", "700"], style: ["normal", "italic"], variable: "--pf-typewriter" });
const mono = JetBrains_Mono({ subsets: ["latin"], preload: false, display: "swap", variable: "--pf-mono" });
const legible = Atkinson_Hyperlegible({ subsets: ["latin"], preload: false, display: "swap", weight: ["400", "700"], style: ["normal", "italic"], variable: "--pf-legible" });
const merriweather = Merriweather({ subsets: ["latin"], preload: false, display: "swap", style: ["normal", "italic"], variable: "--pf-merriweather" });
const lora = Lora({ subsets: ["latin"], preload: false, display: "swap", style: ["normal", "italic"], variable: "--pf-lora" });
const playfair = Playfair_Display({ subsets: ["latin"], preload: false, display: "swap", style: ["normal", "italic"], variable: "--pf-playfair" });
const roboto = Roboto({ subsets: ["latin"], preload: false, display: "swap", style: ["normal", "italic"], variable: "--pf-roboto" });
const opensans = Open_Sans({ subsets: ["latin"], preload: false, display: "swap", style: ["normal", "italic"], variable: "--pf-opensans" });
const lato = Lato({ subsets: ["latin"], preload: false, display: "swap", weight: ["400", "700"], style: ["normal", "italic"], variable: "--pf-lato" });
const montserrat = Montserrat({ subsets: ["latin"], preload: false, display: "swap", style: ["normal", "italic"], variable: "--pf-montserrat" });
const raleway = Raleway({ subsets: ["latin"], preload: false, display: "swap", style: ["normal", "italic"], variable: "--pf-raleway" });
const poppins = Poppins({ subsets: ["latin"], preload: false, display: "swap", weight: ["400", "700"], style: ["normal", "italic"], variable: "--pf-poppins" });
const inter = Inter({ subsets: ["latin"], preload: false, display: "swap", style: ["normal", "italic"], variable: "--pf-inter" });
const oswald = Oswald({ subsets: ["latin"], preload: false, display: "swap", variable: "--pf-oswald" });
const medieval = MedievalSharp({ subsets: ["latin"], preload: false, display: "swap", weight: "400", variable: "--pf-medieval" });
const blackletter = UnifrakturMaguntia({ subsets: ["latin"], preload: false, display: "swap", weight: "400", variable: "--pf-blackletter" });
const uncial = Uncial_Antiqua({ subsets: ["latin"], preload: false, display: "swap", weight: "400", variable: "--pf-uncial" });
const bebas = Bebas_Neue({ subsets: ["latin"], preload: false, display: "swap", weight: "400", variable: "--pf-bebas" });
const orbitron = Orbitron({ subsets: ["latin"], preload: false, display: "swap", variable: "--pf-orbitron" });
const pixel = Press_Start_2P({ subsets: ["latin"], preload: false, display: "swap", weight: "400", variable: "--pf-pixel" });
const creepster = Creepster({ subsets: ["latin"], preload: false, display: "swap", weight: "400", variable: "--pf-creepster" });
const lobster = Lobster({ subsets: ["latin"], preload: false, display: "swap", weight: "400", variable: "--pf-lobster" });
const dancing = Dancing_Script({ subsets: ["latin"], preload: false, display: "swap", variable: "--pf-dancing" });
const vibes = Great_Vibes({ subsets: ["latin"], preload: false, display: "swap", weight: "400", variable: "--pf-vibes" });
const pacifico = Pacifico({ subsets: ["latin"], preload: false, display: "swap", weight: "400", variable: "--pf-pacifico" });
const marker = Permanent_Marker({ subsets: ["latin"], preload: false, display: "swap", weight: "400", variable: "--pf-marker" });
const amatic = Amatic_SC({ subsets: ["latin"], preload: false, display: "swap", weight: ["400", "700"], variable: "--pf-amatic" });
const comic = Comic_Neue({ subsets: ["latin"], preload: false, display: "swap", weight: ["400", "700"], style: ["normal", "italic"], variable: "--pf-comic" });
const elite = Special_Elite({ subsets: ["latin"], preload: false, display: "swap", weight: "400", variable: "--pf-elite" });
const postFonts = [
  serif, garamond, cinzel, caveat, typewriter, mono, legible, merriweather, lora, playfair, roboto, opensans, lato, montserrat,
  raleway, poppins, inter, oswald, medieval, blackletter, uncial, bebas, orbitron, pixel, creepster, lobster, dancing, vibes,
  pacifico, marker, amatic, comic, elite,
];

export const metadata: Metadata = {
  title: "no-dice-rpg",
  description: "A tabletop roleplaying game played without dice.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0b0b0b" },
    { media: "(prefers-color-scheme: light)", color: "#e9e9eb" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning className={`${sans.variable} ${postFonts.map((f) => f.variable).join(" ")} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <ThemeScript />
        <AuthProvider>
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
        </AuthProvider>
      </body>
    </html>
  );
}
