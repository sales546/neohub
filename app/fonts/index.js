import localFont from "next/font/local";

// Google's own font files, kept here because fetching them at build time made deploys fail.
// Each family has a second file for extended Latin, which is where the ₹ sign lives.
// next/font needs literal options, so the ranges are repeated.

const outfit = localFont({
  src: "./outfit-latin.woff2",
  weight: "300 800",
  display: "swap",
  declarations: [{ prop: "unicode-range", value: "U+??,U+131,U+152-153,U+2BB-2BC,U+2C6,U+2DA,U+2DC,U+304,U+308,U+329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD" }],
});
const outfitExt = localFont({
  src: "./outfit-latin-ext.woff2",
  weight: "300 800",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+100-2BA,U+2BD-2C5,U+2C7-2CC,U+2CE-2D7,U+2DD-2FF,U+304,U+308,U+329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C4,U+2113,U+2C60-2C7F,U+A720-A7FF" }],
});

const plusJakarta = localFont({
  src: "./plus-jakarta-latin.woff2",
  weight: "400 800",
  display: "swap",
  declarations: [{ prop: "unicode-range", value: "U+??,U+131,U+152-153,U+2BB-2BC,U+2C6,U+2DA,U+2DC,U+304,U+308,U+329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD" }],
});
const plusJakartaExt = localFont({
  src: "./plus-jakarta-latin-ext.woff2",
  weight: "400 800",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+100-2BA,U+2BD-2C5,U+2C7-2CC,U+2CE-2D7,U+2DD-2FF,U+304,U+308,U+329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C4,U+2113,U+2C60-2C7F,U+A720-A7FF" }],
});

const inter = localFont({
  src: "./inter-latin.woff2",
  weight: "100 900",
  display: "swap",
  preload: false, // admin only: public pages never download it
  declarations: [{ prop: "unicode-range", value: "U+??,U+131,U+152-153,U+2BB-2BC,U+2C6,U+2DA,U+2DC,U+304,U+308,U+329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD" }],
});
const interExt = localFont({
  src: "./inter-latin-ext.woff2",
  weight: "100 900",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+100-2BA,U+2BD-2C5,U+2C7-2CC,U+2CE-2D7,U+2DD-2FF,U+304,U+308,U+329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C4,U+2113,U+2C60-2C7F,U+A720-A7FF" }],
});

// The extended file goes first: its range excludes plain Latin, and the main family ends in an Arial fallback.
const stack = (ext, main) => `${ext.style.fontFamily}, ${main.style.fontFamily}`;

export const fontVars = {
  "--font-outfit": stack(outfitExt, outfit),
  "--font-plus-jakarta": stack(plusJakartaExt, plusJakarta),
  "--font-inter": stack(interExt, inter),
};
