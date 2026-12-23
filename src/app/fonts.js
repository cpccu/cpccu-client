import {
  Alex_Brush,
  Cinzel,
  Great_Vibes,
  Inria_Sans,
  Inter,
  Playfair_Display,
  Poppins,
} from "next/font/google";

export const inriaSans = Inria_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "700"],
  style: ["normal", "italic"],
  variable: "--font-inria-sans",
  display: "swap",
});

export const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-inter",
  display: "swap",
});

export const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-poppins",
  display: "swap",
});

export const cinzel = Cinzel({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-cinzel",
  display: "swap",
});

export const playfairDisplay = Playfair_Display({
  subsets: ["latin"],
  weight: ["600", "700"],
  style: ["normal", "italic"],
  variable: "--font-playfair-display",
  display: "swap",
});

export const alexBrush = Alex_Brush({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-alex-brush",
  display: "swap",
});

export const greatVibes = Great_Vibes({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-great-vibes",
  display: "swap",
});

export const FONT_VARIABLE_CLASSES = [
  inriaSans.variable,
  inter.variable,
  poppins.variable,
  cinzel.variable,
  playfairDisplay.variable,
  alexBrush.variable,
  greatVibes.variable,
].join(" ");

export const FONT_STACKS = {
  sansInter: `${inter.style.fontFamily}, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`,
  inriaSans: `${inriaSans.style.fontFamily}, Helvetica, Arial, sans-serif`,
  inriaHelvetica: `Helvetica, Arial, ${inriaSans.style.fontFamily}, sans-serif`,
  poppins: `${poppins.style.fontFamily}, sans-serif`,
  greatVibes: `${greatVibes.style.fontFamily}, cursive`,
  alexBrush: `${alexBrush.style.fontFamily}, ${greatVibes.style.fontFamily}, cursive`,
  script: `${alexBrush.style.fontFamily}, ${greatVibes.style.fontFamily}, 'Brush Script MT', cursive`,
  cinzel: `${cinzel.style.fontFamily}, Georgia, 'Times New Roman', serif`,
  cinzelDisplay: `${cinzel.style.fontFamily}, ${playfairDisplay.style.fontFamily}, Georgia, 'Times New Roman', serif`,
  cinzelTitle: `${cinzel.style.fontFamily}, ${playfairDisplay.style.fontFamily}, Georgia, serif`,
};
