#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// Builds this repository's colour themes (README.md) for Luccet, after
// well-known palettes: stylesheet add-ons that set luccet.css's colour
// properties and apply them to the page (its background and text, links,
// highlights), so a theme recolours classic.css listed before it, or a plain
// note on its own. A family with a light and a dark variant gives three files:
// NAME.css follows the reader's system setting, NAME-light.css and
// NAME-dark.css hold one palette for every reader. A family with one variant
// gives NAME.css. Print and forced colours are luccet.css's, which sets them
// !important, so a theme need not repeat them.
//
// Text colours must reach the family's contrast (4.5:1, WCAG AA; 7:1 for
// high-contrast) against what they are drawn on; code colours too, on the
// code background, and 3:1 on a highlighted line (4.5:1 for high-contrast);
// a control's border (line-strong) 3:1 against the page. Text in a highlight
// is the text colour (luccet.css), so the highlight is checked against fg.
// Each file also answers prefers-contrast: more (muted text in the text
// colour, rules in the strong line).
// A palette colour that falls short is mixed toward black or white until it
// does, and the file's header names it. test.js checks the result.
//
// The plot colours, --t-plot-1 … --t-plot-6, are the series of a chart (the
// plots kit's plot.js and vega-lite.js, github.com/Luccet/plots), in order:
// six of the family's own colours (PLOT_FROM below), each at 3:1 against the
// page (4.5:1 for high-contrast), the link colour first. They must be told
// apart (plotProblems): neighbours, and any two of the first three, by
// everyone (OKLab ΔE×100 of 8 under protanopia and deuteranopia, simulated as
// Machado, Oliveira and Fernandes 2009 have it at full severity, and of 15
// for normal vision; hues 30° apart), and any two of the six in hues 15°
// apart, so no two are the same colour in another shade. Of the orders that
// pass, the one whose first three are furthest apart is taken, the same for
// the light and the dark variant where one passes in both, so a series keeps
// its hue when the reader's setting changes (plotColours). When none passes,
// a colour's lightness is moved (its hue kept) until one does, and the file's
// header names it.
//
// classic.css, the reading column, the type and the default palette, is
// written by hand. The README's table of themes is written here too, and the
// list of themes in examples/contrast.html, which links the note in each.
//
//   node build.js           write the *.css files, README.md's table and the example's list
//   node build.js --check   exit 1 if any is not the current build (CI)
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const DIR = ROOT; // the themes live at the root: cdn.luccet.dev/themes/v1/nord.css
const README = path.join(ROOT, 'README.md');
const EXAMPLE = path.join(ROOT, 'examples', 'contrast.html');
const CDN = 'https://cdn.luccet.dev/themes/v1';
const CLASSIC = 'classic.css'; // written by hand

// ---------------------------------------------------------------- colour

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (c) => '#' + c.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('');
// `a` taken `t` of the way to `b`, in sRGB.
const mix = (a, b, t) => {
  const [x, y] = [rgb(a), rgb(b)];
  return hex(x.map((v, i) => v + (y[i] - v) * t));
};
// WCAG 2's relative luminance and contrast ratio.
function luminance(h) {
  const [r, g, b] = rgb(h).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contrast = (a, b) => {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
const isLight = (bg) => luminance(bg) > 0.179; // where black text beats white
// HSL, each part 0-1.
function hsl(h) {
  const [r, g, b] = rgb(h).map((v) => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  const hue = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [hue / 6, s, l];
}
function fromHsl([h, s, l]) {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h * 6) % 2) - 1));
  const [r, g, b] = [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][Math.floor(h * 6) % 6];
  return hex([r, g, b].map((v) => (v + l - c / 2) * 255));
}

// OKLab (Björn Ottosson's), from sRGB made linear, and back; OKLCH from it.
const toLinear = (h) => rgb(h).map((v) => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
});
const fromLinear = (c) => hex(c.map((v) => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)));
function oklab([r, g, b]) {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
function linearOf([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
}
// [lightness, chroma, hue in degrees].
function oklch(h) {
  const [L, a, b] = oklab(toLinear(h));
  return [L, Math.hypot(a, b), ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360];
}
// The colour of that lightness and hue, its chroma lowered until it is one sRGB has.
function fromOklch(L, C, H) {
  const [x, y] = [Math.cos((H * Math.PI) / 180), Math.sin((H * Math.PI) / 180)];
  for (let c = C; c > 0; c -= 0.002) {
    const lin = linearOf([L, c * x, c * y]);
    if (lin.every((v) => v >= -1e-4 && v <= 1 + 1e-4)) return fromLinear(lin.map((v) => Math.min(1, Math.max(0, v))));
  }
  return fromLinear(linearOf([L, 0, 0]).map((v) => Math.min(1, Math.max(0, v))));
}
// Colour vision deficiency at full severity, in linear sRGB (Machado, Oliveira
// and Fernandes 2009), the model the thresholds below are measured in.
const CVD = {
  protanopia: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deuteranopia: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
};
const seen = (h, kind) => {
  const c = toLinear(h);
  return kind ? CVD[kind].map((row) => Math.min(1, Math.max(0, row[0] * c[0] + row[1] * c[1] + row[2] * c[2]))) : c;
};
// How far apart two colours look: OKLab distance ×100, for normal vision or one deficiency.
const deltaE = (a, b, kind) => {
  const [x, y] = [oklab(seen(a, kind)), oklab(seen(b, kind))];
  return 100 * Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
};
const deltaCvd = (a, b) => Math.min(deltaE(a, b, 'protanopia'), deltaE(a, b, 'deuteranopia'));
const hueApart = (a, b) => {
  const d = Math.abs(oklch(a)[2] - oklch(b)[2]);
  return Math.min(d, 360 - d);
};

// ---------------------------------------------------------------- palettes

// A variant names the palette's own colours for each role:
//   bg, fg     the page and its text
//   muted      quotes, captions, equation and line numbers
//   soft       code and table-header backgrounds
//   line       rules and borders
//   lineStrong a control's border (a kbd, the panel, a search box), 3:1
//              against the page; derived from line when absent
//   link       links
//   red        errors; their background is red mixed into bg, unless errorBg
//   warn       warnings in the diagnostics panel
//   yellow     highlights, in its hue (resolve), unless mark gives one
//   code       the code colours (CODE), for addons/code.js: the theme's own
//              syntax colours
//   plot       six plot colours, used as given, instead of the six chosen
//              from the colours above (plotColours)
const FAMILIES = [
  {
    name: 'solarized',
    title: 'Solarized',
    after: "Ethan Schoonover's Solarized",
    url: 'https://ethanschoonover.com/solarized/',
    light: {
      bg: '#fdf6e3', fg: '#586e75', muted: '#657b83', soft: '#eee8d5', line: mix('#93a1a1', '#eee8d5', 0.45), link: '#268bd2', red: '#dc322f', warn: '#cb4b16', yellow: '#b58900',
      code: { comment: '#93a1a1', keyword: '#859900', string: '#2aa198', number: '#d33682', function: '#268bd2', type: '#b58900', variable: '#6c71c4', meta: '#cb4b16', inserted: '#859900', deleted: '#dc322f' },
    },
    dark: {
      bg: '#002b36', fg: '#839496', muted: '#586e75', soft: '#073642', line: mix('#586e75', '#073642', 0.5), link: '#268bd2', red: '#dc322f', warn: '#cb4b16', yellow: '#b58900',
      code: { comment: '#586e75', keyword: '#859900', string: '#2aa198', number: '#d33682', function: '#268bd2', type: '#b58900', variable: '#6c71c4', meta: '#cb4b16', inserted: '#859900', deleted: '#dc322f' },
    },
  },
  {
    name: 'gruvbox',
    title: 'Gruvbox',
    after: "Pavel Pertsev's gruvbox",
    url: 'https://github.com/morhetz/gruvbox',
    light: {
      bg: '#fbf1c7', fg: '#3c3836', muted: '#7c6f64', soft: '#ebdbb2', line: '#d5c4a1', link: '#076678', red: '#9d0006', warn: '#af3a03', yellow: '#d79921',
      code: { comment: '#928374', keyword: '#9d0006', string: '#79740e', number: '#8f3f71', function: '#427b58', type: '#b57614', variable: '#076678', meta: '#af3a03', inserted: '#79740e', deleted: '#9d0006' },
    },
    dark: {
      bg: '#282828', fg: '#ebdbb2', muted: '#a89984', soft: '#3c3836', line: '#504945', link: '#83a598', red: '#fb4934', warn: '#fe8019', yellow: '#d79921',
      code: { comment: '#928374', keyword: '#fb4934', string: '#b8bb26', number: '#d3869b', function: '#8ec07c', type: '#fabd2f', variable: '#83a598', meta: '#fe8019', inserted: '#b8bb26', deleted: '#fb4934' },
    },
  },
  {
    name: 'nord',
    title: 'Nord',
    after: "Arctic Ice Studio's Nord",
    url: 'https://www.nordtheme.com',
    dark: {
      bg: '#2e3440', fg: '#d8dee9', muted: '#616e88', soft: '#3b4252', line: '#434c5e', link: '#88c0d0', red: '#bf616a', warn: '#d08770', yellow: '#ebcb8b',
      code: { comment: '#616e88', keyword: '#81a1c1', string: '#a3be8c', number: '#b48ead', function: '#88c0d0', type: '#8fbcbb', variable: '#d8dee9', meta: '#5e81ac', inserted: '#a3be8c', deleted: '#bf616a' },
    },
  },
  {
    name: 'dracula',
    title: 'Dracula',
    after: 'Dracula',
    url: 'https://draculatheme.com',
    dark: {
      bg: '#282a36', fg: '#f8f8f2', muted: '#6272a4', soft: '#343746', line: '#44475a', link: '#8be9fd', red: '#ff5555', warn: '#ffb86c', yellow: '#f1fa8c',
      code: { comment: '#6272a4', keyword: '#ff79c6', string: '#f1fa8c', number: '#bd93f9', function: '#50fa7b', type: '#8be9fd', variable: '#ffb86c', meta: '#ff79c6', inserted: '#50fa7b', deleted: '#ff5555' },
    },
  },
  {
    name: 'one',
    title: 'One',
    after: "Atom's One Light and One Dark",
    url: 'https://github.com/atom/atom/tree/master/packages/one-dark-syntax',
    light: {
      bg: '#fafafa', fg: '#383a42', muted: '#a0a1a7', soft: '#f0f0f1', line: '#e5e5e6', link: '#4078f2', red: '#e45649', warn: '#c18401', yellow: '#e5c07b',
      code: { comment: '#a0a1a7', keyword: '#a626a4', string: '#50a14f', number: '#986801', function: '#4078f2', type: '#c18401', variable: '#e45649', meta: '#0184bc', inserted: '#50a14f', deleted: '#e45649' },
    },
    dark: {
      bg: '#282c34', fg: '#abb2bf', muted: '#5c6370', soft: '#21252b', line: '#3e4451', link: '#61afef', red: '#e06c75', warn: '#d19a66', yellow: '#e5c07b',
      code: { comment: '#5c6370', keyword: '#c678dd', string: '#98c379', number: '#d19a66', function: '#61afef', type: '#e5c07b', variable: '#e06c75', meta: '#56b6c2', inserted: '#98c379', deleted: '#e06c75' },
    },
  },
  {
    name: 'github',
    title: 'GitHub',
    after: "GitHub's Primer colours",
    url: 'https://primer.style/foundations/color',
    light: {
      bg: '#ffffff', fg: '#1f2328', muted: '#59636e', soft: '#f6f8fa', line: '#d1d9e0', link: '#0969da', red: '#d1242f', errorBg: '#ffebe9', warn: '#9a6700', mark: '#fff8c5',
      code: { comment: '#59636e', keyword: '#cf222e', string: '#0a3069', number: '#0550ae', function: '#6639ba', type: '#953800', variable: '#0550ae', meta: '#116329', inserted: '#116329', deleted: '#82071e' },
    },
    dark: {
      bg: '#0d1117', fg: '#f0f6fc', muted: '#9198a1', soft: '#151b23', line: '#3d444d', link: '#4493f8', red: '#f85149', warn: '#d29922', yellow: '#bb8009',
      code: { comment: '#9198a1', keyword: '#ff7b72', string: '#a5d6ff', number: '#79c0ff', function: '#d2a8ff', type: '#ffa657', variable: '#79c0ff', meta: '#7ee787', inserted: '#7ee787', deleted: '#ffa198' },
    },
  },
  {
    name: 'catppuccin',
    title: 'Catppuccin',
    after: 'Catppuccin Latte (light) and Mocha (dark)',
    url: 'https://catppuccin.com/palette',
    light: {
      bg: '#eff1f5', fg: '#4c4f69', muted: '#6c6f85', soft: '#e6e9ef', line: '#ccd0da', link: '#1e66f5', red: '#d20f39', warn: '#fe640b', yellow: '#df8e1d',
      code: { comment: '#7c7f93', keyword: '#8839ef', string: '#40a02b', number: '#fe640b', function: '#1e66f5', type: '#df8e1d', variable: '#e64553', meta: '#179299', inserted: '#40a02b', deleted: '#d20f39' },
    },
    dark: {
      bg: '#1e1e2e', fg: '#cdd6f4', muted: '#a6adc8', soft: '#181825', line: '#313244', link: '#89b4fa', red: '#f38ba8', warn: '#fab387', yellow: '#f9e2af',
      code: { comment: '#9399b2', keyword: '#cba6f7', string: '#a6e3a1', number: '#fab387', function: '#89b4fa', type: '#f9e2af', variable: '#eba0ac', meta: '#94e2d5', inserted: '#a6e3a1', deleted: '#f38ba8' },
    },
  },
  {
    name: 'tokyo-night',
    title: 'Tokyo Night',
    after: 'Tokyo Night Day (light) and Night (dark)',
    url: 'https://github.com/folke/tokyonight.nvim',
    light: {
      bg: '#e1e2e7', fg: '#3760bf', muted: '#848cb5', soft: '#d0d5e3', line: '#c4c8da', link: '#2e7de9', red: '#f52a65', warn: '#b15c00', yellow: '#8c6c3e',
      code: { comment: '#848cb5', keyword: '#9854f1', string: '#587539', number: '#b15c00', function: '#2e7de9', type: '#188092', variable: '#387068', meta: '#007197', inserted: '#587539', deleted: '#f52a65' },
    },
    dark: {
      bg: '#1a1b26', fg: '#c0caf5', muted: '#737aa2', soft: '#16161e', line: '#292e42', link: '#7aa2f7', red: '#f7768e', warn: '#ff9e64', yellow: '#e0af68',
      code: { comment: '#565f89', keyword: '#bb9af7', string: '#9ece6a', number: '#ff9e64', function: '#7aa2f7', type: '#2ac3de', variable: '#73daca', meta: '#7dcfff', inserted: '#9ece6a', deleted: '#f7768e' },
    },
  },
  {
    name: 'rose-pine',
    title: 'Rosé Pine',
    after: 'Rosé Pine Dawn (light) and Rosé Pine (dark)',
    url: 'https://rosepinetheme.com/palette/',
    light: {
      bg: '#faf4ed', fg: '#575279', muted: '#797593', soft: '#f2e9e1', line: '#dfdad9', link: '#286983', red: '#b4637a', warn: '#ea9d34', yellow: '#ea9d34',
      code: { comment: '#9893a5', keyword: '#286983', string: '#ea9d34', number: '#ea9d34', function: '#d7827e', type: '#56949f', variable: '#907aa9', meta: '#907aa9', inserted: '#56949f', deleted: '#b4637a' },
    },
    dark: {
      bg: '#191724', fg: '#e0def4', muted: '#908caa', soft: '#26233a', line: '#403d52', link: '#9ccfd8', red: '#eb6f92', warn: '#f6c177', yellow: '#f6c177',
      code: { comment: '#6e6a86', keyword: '#31748f', string: '#f6c177', number: '#f6c177', function: '#ebbcba', type: '#9ccfd8', variable: '#c4a7e7', meta: '#c4a7e7', inserted: '#9ccfd8', deleted: '#eb6f92' },
    },
  },
  {
    name: 'monokai',
    title: 'Monokai',
    after: "Wimer Hazenberg's Monokai",
    url: 'https://monokai.nl',
    dark: {
      bg: '#272822', fg: '#f8f8f2', muted: '#75715e', soft: '#3e3d32', line: '#49483e', link: '#66d9ef', red: '#f92672', warn: '#fd971f', yellow: '#e6db74',
      code: { comment: '#75715e', keyword: '#f92672', string: '#e6db74', number: '#ae81ff', function: '#a6e22e', type: '#66d9ef', variable: '#fd971f', meta: '#f92672', inserted: '#a6e22e', deleted: '#f92672' },
    },
  },
  {
    name: 'everforest',
    title: 'Everforest',
    after: "sainnhe's Everforest (medium)",
    url: 'https://github.com/sainnhe/everforest',
    light: {
      bg: '#fdf6e3', fg: '#5c6a72', muted: '#829181', soft: '#f4f0d9', line: '#e0dcc7', link: '#3a94c5', red: '#f85552', warn: '#f57d26', yellow: '#dfa000',
      code: { comment: '#939f91', keyword: '#f85552', string: '#8da101', number: '#df69ba', function: '#35a77c', type: '#dfa000', variable: '#3a94c5', meta: '#f57d26', inserted: '#8da101', deleted: '#f85552' },
    },
    dark: {
      bg: '#2d353b', fg: '#d3c6aa', muted: '#9da9a0', soft: '#343f44', line: '#475258', link: '#7fbbb3', red: '#e67e80', warn: '#e69875', yellow: '#dbbc7f',
      code: { comment: '#859289', keyword: '#e67e80', string: '#a7c080', number: '#d699b6', function: '#83c092', type: '#dbbc7f', variable: '#7fbbb3', meta: '#e69875', inserted: '#a7c080', deleted: '#e67e80' },
    },
  },
  {
    name: 'kanagawa',
    title: 'Kanagawa',
    after: "rebelot's Kanagawa (wave)",
    url: 'https://github.com/rebelot/kanagawa.nvim',
    dark: {
      bg: '#1f1f28', fg: '#dcd7ba', muted: '#727169', soft: '#2a2a37', line: '#363646', link: '#7e9cd8', red: '#e82424', warn: '#ff9e3b', yellow: '#e6c384',
      code: { comment: '#727169', keyword: '#957fb8', string: '#98bb6c', number: '#d27e99', function: '#7e9cd8', type: '#7aa89f', variable: '#e6c384', meta: '#e46876', inserted: '#76946a', deleted: '#c34043' },
    },
  },
  {
    name: 'sepia',
    title: 'Sepia',
    after: 'the warm paper of e-readers',
    light: {
      bg: '#f5ecd8', fg: '#3b3024', muted: '#6e5d48', soft: '#ece0c5', line: '#d9c9a7', link: '#2d5a87', red: '#a1301c', warn: '#8a5300', yellow: '#e9c46a',
      code: { comment: '#8a7a63', keyword: '#8b2252', string: '#4d7a2b', number: '#a0522d', function: '#2d5a87', type: '#7a5c00', variable: '#5a4a7a', meta: '#8a5300', inserted: '#4d7a2b', deleted: '#a1301c' },
    },
  },
  {
    name: 'high-contrast',
    title: 'High contrast',
    after: 'black and white, for low vision',
    min: 7,
    light: {
      bg: '#ffffff', fg: '#000000', muted: '#3b3b3b', soft: '#f0f0f0', line: '#767676', link: '#0033b3', red: '#a00000', errorBg: '#ffe8e8', warn: '#6b4400', mark: '#ffff00',
      code: { comment: '#3b3b3b', keyword: '#0000a0', string: '#005a00', number: '#7a2e00', function: '#5a00a0', type: '#00546b', variable: '#4a3000', meta: '#6b4400', inserted: '#005a00', deleted: '#a00000' },
    },
    dark: {
      bg: '#000000', fg: '#ffffff', muted: '#d0d0d0', soft: '#1a1a1a', line: '#8a8a8a', link: '#a8ccff', red: '#ff8f8f', errorBg: '#3a0000', warn: '#ffd24d', mark: '#5c5000',
      code: { comment: '#d0d0d0', keyword: '#9ecbff', string: '#9dff9d', number: '#ffc380', function: '#e0b0ff', type: '#80ffff', variable: '#ffe08a', meta: '#ffd24d', inserted: '#9dff9d', deleted: '#ff8f8f' },
    },
  },
];

// ---------------------------------------------------------------- resolving

// The most a derived highlight may stand out from bg, as a contrast ratio.
const MARK = { light: 1.3, dark: 2.2 };

const PAGE = ['bg', 'fg', 'muted', 'line', 'line-strong', 'soft', 'link', 'mark', 'error', 'error-bg', 'warn'];
const CODE = ['comment', 'keyword', 'string', 'number', 'function', 'type', 'variable', 'meta', 'inserted', 'deleted'];
const SERIES = 6;
const PLOT = Array.from({ length: SERIES }, (_, i) => `plot-${i + 1}`);
// Every colour property, without its --t-: the page's, then code-*, then plot-*.
const COLOURS = [...PAGE, ...CODE.map((k) => `code-${k}`), ...PLOT];

// The contrast a code colour needs on a highlighted line, for a family's `min`.
const onMark = (min) => (min >= 7 ? 4.5 : 3);
// The contrast a plot colour needs against the page, for a family's `min`:
// WCAG's 3:1 for what is not text, 4.5:1 for high-contrast.
const forMarks = (min) => (min >= 7 ? 4.5 : 3);

// ---------------------------------------------------------------- plot colours

// What the plot colours are chosen from, in this order, each with its name in
// a file's header: a variant's link, its code colours but the comment's, its
// error, warning and highlight colours.
const PLOT_FROM = [['link', 'link'], ...CODE.filter((k) => k !== 'comment').map((k) => [`code.${k}`, k]), ['red', 'error'], ['warn', 'warning'], ['yellow', 'highlight']];
// The pairs everyone must tell apart, as indexes: neighbours (a chart's lines
// and stacks meet their neighbours) and any two of the first three (in a
// scatter plot any two meet, and three series are as many as that holds).
const NEAR = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [0, 2]];
const EVERY = [];
for (let i = 0; i < SERIES; i++) for (let j = i + 1; j < SERIES; j++) EVERY.push([i, j]);
const isNear = ([i, j]) => NEAR.some(([a, b]) => a === i && b === j);
// How far apart a NEAR pair must be: ΔE for colour-blind and for normal
// vision, hue in degrees; and the hue any two must be apart.
const TOLD = { cvd: 8, normal: 15, hue: 30, anyHue: 15 };
// How well a NEAR pair is told apart: 1 or more when it is.
const apart = (a, b) => Math.min(deltaCvd(a, b) / TOLD.cvd, deltaE(a, b) / TOLD.normal, hueApart(a, b) / TOLD.hue);

// What keeps `list` from being plot colours on `bg`, for marks that need
// `need` against it: [] when nothing does. test.js asks it of every file.
function plotProblems(list, bg, need) {
  const p = [];
  if (list.length !== SERIES) return [`${list.length} plot colours, not ${SERIES}`];
  const odd = list.map((c, i) => (/^#[0-9a-f]{6}$/i.test(c || '') ? null : `--t-plot-${i + 1} is ${c ? `${c}, not #rrggbb` : 'missing'}`)).filter(Boolean);
  if (odd.length) return odd;
  list.forEach((c, i) => {
    const r = contrast(c, bg);
    if (r < need) p.push(`--t-plot-${i + 1} on --t-bg is ${r.toFixed(2)}:1, under ${need}:1`);
  });
  for (const pair of EVERY) {
    const [i, j] = pair;
    const [a, b] = [list[i], list[j]];
    const names = `--t-plot-${i + 1} and --t-plot-${j + 1}`;
    if (isNear(pair)) {
      const [cvd, normal, hue] = [deltaCvd(a, b), deltaE(a, b), hueApart(a, b)];
      if (cvd < TOLD.cvd) p.push(`${names} are ΔE ${cvd.toFixed(1)} apart for colour-blind readers, under ${TOLD.cvd}`);
      if (normal < TOLD.normal) p.push(`${names} are ΔE ${normal.toFixed(1)} apart, under ${TOLD.normal}`);
      if (hue < TOLD.hue) p.push(`${names} are ${hue.toFixed(0)}° apart in hue, under ${TOLD.hue}°`);
    } else if (hueApart(a, b) < TOLD.anyHue) p.push(`${names} are ${hueApart(a, b).toFixed(0)}° apart in hue, under ${TOLD.anyHue}°`);
  }
  return p;
}

// Whether key a comes before key b, each a list of what is wanted most first.
const better = (a, b) => {
  for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 1e-9) return a[i] > b[i];
  return false;
};
const least = (pairs, f) => Math.min(...pairs.map(([i, j]) => f(i, j)));

// A family's plot colours: for each of its variants `vs`, on its page, for
// marks that need `need` against it, {list, from, moved}: the colours, the
// names of those they came from, and the slots whose lightness was moved. A
// variant's `plot` is taken as given. For the rest, each candidate
// (PLOT_FROM) is mixed toward black or white until it has the contrast; one
// that is grey (OKLCH chroma under 0.04), or the same as one before it, in
// any of them is left out. They all take the same candidates in the same
// order, so a series keeps its hue when the reader's light or dark setting
// changes, unless they do not share six or no such order passes in each;
// then each chooses alone. The order is the first candidate, then the five
// more that do best, each of these judged in the variant that does worse at
// it, the first most: any two hues apart, the NEAR pairs told apart, the
// first three furthest apart, any two furthest apart. Then, in each variant,
// while a NEAR pair is not told apart, the slot whose lightness moved in
// steps of 0.02 (its hue and chroma kept) helps most is moved, the smaller
// step first.
function plotColours(vs, need) {
  const chosen = vs.filter((v) => !v.plot);
  const lists = (chosen.length > 1 && choose(chosen, need)) || chosen.map((v) => {
    const one = choose([v], need);
    if (!one) throw new Error(`no plot colours on ${v.bg} from ${PLOT_FROM.length} of its colours: give the variant plot: [six colours]`);
    return one[0];
  });
  let k = 0;
  return vs.map((v) => {
    if (!v.plot) return lists[k++];
    const problems = plotProblems(v.plot, v.bg, need);
    if (problems.length) throw new Error(`plot: [${v.plot.join(', ')}]: ${problems.join('; ')}`);
    return { list: v.plot, from: [], moved: [] };
  });
}

// The same order of candidates for every variant of `vs` (plotColours), or
// null when they do not share six or that order is not told apart in one.
function choose(vs, need) {
  const cands = []; // {name, colours: one for each of vs}
  for (const [role, name] of PLOT_FROM) {
    const colours = vs.map((v, k) => {
      const c = role.startsWith('code.') ? v.code[role.slice(5)] : v[role];
      if (!c) return null;
      let out = c;
      for (let i = 1; i <= 50 && contrast(out, v.bg) < need; i++) out = mix(c, isLight(v.bg) ? '#000000' : '#ffffff', i / 50);
      return contrast(out, v.bg) < need || oklch(out)[1] < 0.04 || cands.some((x) => x.colours[k] === out) ? null : out;
    });
    if (colours.every(Boolean)) cands.push({ name, colours });
  }
  if (cands.length < SERIES) return null;
  const A = vs.map((_, k) => cands.map((a) => cands.map((b) => apart(a.colours[k], b.colours[k]))));
  const H = vs.map((_, k) => cands.map((a) => cands.map((b) => hueApart(a.colours[k], b.colours[k]))));
  let best = null;
  const pick = [0];
  const visit = (used) => {
    if (pick.length === SERIES) {
      const keys = vs.map((_, k) => {
        const on = (m) => (i, j) => m[k][pick[i]][pick[j]];
        return [Math.min(1, least(EVERY, on(H)) / TOLD.anyHue), Math.min(1, least(NEAR, on(A))), least([[0, 1], [0, 2], [1, 2]], on(A)), least(EVERY, on(A))];
      });
      const key = keys.reduce((x, y) => x.map((n, i) => Math.min(n, y[i])));
      if (!best || better(key, best.key)) best = { key, pick: pick.slice() };
      return;
    }
    for (let i = 1; i < cands.length; i++) {
      if (used & (1 << i)) continue;
      pick.push(i);
      visit(used | (1 << i));
      pick.pop();
    }
  };
  visit(1);
  const from = best.pick.map((i) => cands[i].name);
  const out = vs.map((v, k) => ({ ...toldApart(best.pick.map((i) => cands[i].colours[k]), v.bg, need), from }));
  return out.every((o, k) => !plotProblems(o.list, vs[k].bg, need).length) ? out : null;
}

// `list` with lightness moved until its NEAR pairs are told apart, as far as
// that goes (plotColours): {list, moved}.
function toldApart(list, bg, need) {
  const near = (l) => least(NEAR, (i, j) => apart(l[i], l[j]));
  const moved = new Set();
  for (let round = 0; round < 12 && near(list) < 1; round++) {
    let step = null;
    for (let k = 1; k < SERIES; k++) {
      const [L, C, h] = oklch(list[k]);
      for (let s = -10; s <= 10; s++) {
        const c = s && fromOklch(L + s * 0.02, C, h);
        if (!c || contrast(c, bg) < need) continue;
        const l = list.slice();
        l[k] = c;
        const key = [near(l), -Math.abs(s), least(EVERY, (i, j) => apart(l[i], l[j]))];
        if (!step || better(key, step.key)) step = { key, l, k };
      }
    }
    if (!step || step.key[0] <= near(list) + 1e-9) break;
    list = step.l;
    moved.add(step.k + 1);
  }
  return { list, moved: [...moved].sort((a, b) => a - b) };
}

// A variant's colours, each text colour raised to what it needs against what
// it is drawn on, and the roles that needed it.
function resolve(v, min) {
  const { bg, soft, line } = v;
  const light = isLight(bg);
  const raised = [];
  // `backs`: [[background, ratio]].
  const fit = (role, c, backs) => {
    let out = c;
    const short = (x) => backs.some(([b, r]) => contrast(x, b) < r);
    for (let i = 1; i <= 50 && short(out); i++) out = mix(c, light ? '#000000' : '#ffffff', i / 50);
    if (out !== c) raised.push(role);
    return out;
  };
  const fg = fit('fg', v.fg, [[bg, min], [soft, min]]);
  // The highlight: the palette's yellow, its hue and saturation kept, at the
  // lightness that sets it furthest from bg while the text on it keeps
  // `min`, and no further from bg than MARK.
  let mark = v.mark;
  if (!mark) {
    const [h, sat] = hsl(v.yellow);
    for (let i = 0; i <= 200; i++) {
      const c = fromHsl([h, sat, light ? 1 - i / 200 : i / 200]);
      if (contrast(fg, c) < min || contrast(c, bg) > MARK[light ? 'light' : 'dark']) break;
      mark = c;
    }
  }
  if (!mark || contrast(fg, mark) < min) throw new Error(`no highlight in ${v.yellow || v.mark} keeps ${min}:1 for ${fg}`);
  const errorBg = v.errorBg || mix(bg, v.red, light ? 0.1 : 0.18);
  const out = {
    bg,
    fg,
    muted: fit('muted', v.muted, [[bg, min], [soft, min]]),
    line,
    'line-strong': fit('line-strong', v.lineStrong || line, [[bg, 3]]),
    soft,
    link: fit('link', v.link, [[bg, min], [soft, min]]),
    mark,
    error: fit('error', v.red, [[errorBg, min], [bg, min]]),
    'error-bg': errorBg,
    warn: fit('warn', v.warn, [[bg, min]]),
  };
  for (const k of CODE) out[`code-${k}`] = fit(`code ${k}`, v.code[k], [[soft, min], [mark, onMark(min)]]);
  return { colours: out, raised, light };
}

// ---------------------------------------------------------------- writing

// Five to a line, the page's colours then the code's; the plot colours on a
// line of their own.
const TEXTUAL = COLOURS.filter((k) => !PLOT.includes(k));
const declarations = (c, indent) =>
  [
    ...TEXTUAL.map((_, i) => i)
      .filter((i) => i % 5 === 0)
      .map((i) => TEXTUAL.slice(i, i + 5)),
    PLOT,
  ]
    .map((keys) => indent + keys.map((k) => `--t-${k}: ${c[k]};`).join(' '))
    .join('\n');

// The colours applied to the page, as classic.css applies them, so a theme
// works alone on a plain note as well as after classic.css.
const APPLY = [
  'html { background: var(--t-bg); color: var(--t-fg); }',
  '.luccet a { color: var(--t-link); }',
  '.luccet mark, .luccet mark a { color: var(--t-fg); }',
  '.luccet mark { background: var(--t-mark); }',
].join('\n');

const rootBlock = (scheme, c, indent = '') => `${indent}:root {\n${indent}  color-scheme: ${scheme};\n${declarations(c, `${indent}  `)}\n${indent}}`;
const declarationsOnly = (c) => `  :root {\n${declarations(c, '    ')}\n  }`;

const MODE = {
  auto: "Light or dark, by the reader's system setting.",
  light: 'Light for every reader.',
  dark: 'Dark for every reader.',
};

// "a, b and c".
const and = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}` : String(xs[0]));

// One file: `variants` holds the resolved light and/or dark palette.
function sheet(family, file, mode, variants) {
  const min = family.min || 4.5;
  const raised = Object.entries(variants)
    .filter(([, r]) => r.raised.length)
    .map(([which, r]) => r.raised.join(', ') + (mode === 'auto' ? ` (${which})` : ''));
  const head = [
    '/* SPDX-License-Identifier: MIT */',
    `/* ${family.title} for Luccet, after ${family.after}${family.url ? ` (${family.url})` : ''}.`,
    `   ${MODE[mode]} Use after classic.css, for its column and type:`,
    `   <script src="luccet.js" data-use="${CDN}/classic.css ${CDN}/${file}"></script>`,
    '   Alone, it colours a plain note: its background and text, links and highlights.',
  ];
  if (raised.length) head.push(`   Raised to ${min}:1 contrast: ${raised.join('; ')}.`);
  // Where the plot colours came from, and which were moved in lightness to be told apart.
  for (const [which, r] of Object.entries(variants)) {
    const { from, moved } = r.plot;
    if (!from.length) continue;
    const slots = moved.length ? `; ${and(moved)} moved in lightness to be told apart` : '';
    head.push(`   Plot colours${mode === 'auto' ? ` (${which})` : ''}, in order: the ${and(from)} colours${slots}.`);
  }
  head.push('   Built by build.js in github.com/Luccet/themes; edit that, not this file. */');
  const body = [];
  if (mode === 'auto') {
    body.push(rootBlock('light dark', variants.light.colours));
    body.push(`@media (prefers-color-scheme: dark) {\n${declarationsOnly(variants.dark.colours)}\n}`);
  } else body.push(rootBlock(mode, variants[mode].colours));
  // More contrast: muted text in the text colour, rules in the strong line;
  // the dark variant's under its own query.
  const more = (c) => `:root { --t-muted: ${c.fg}; --t-line: ${c['line-strong']}; }`;
  if (mode === 'auto') body.push(`@media (prefers-contrast: more) {\n  ${more(variants.light.colours)}\n  @media (prefers-color-scheme: dark) { ${more(variants.dark.colours)} }\n}`);
  else body.push(`@media (prefers-contrast: more) {\n  ${more(variants[mode].colours)}\n}`);
  body.push(APPLY);
  return `${head.join('\n')}\n${body.join('\n')}\n`;
}

// Every file of the build: {name: css}.
function build() {
  const files = {};
  for (const f of FAMILIES) {
    const min = f.min || 4.5;
    const v = {};
    const schemes = ['light', 'dark'].filter((w) => f[w]);
    const plots = plotColours(schemes.map((w) => f[w]), forMarks(min));
    schemes.forEach((w, i) => {
      v[w] = { ...resolve(f[w], min), plot: plots[i] };
      PLOT.forEach((k, j) => (v[w].colours[k] = plots[i].list[j]));
    });
    if (v.light && v.dark) {
      files[`${f.name}.css`] = sheet(f, `${f.name}.css`, 'auto', v);
      files[`${f.name}-light.css`] = sheet(f, `${f.name}-light.css`, 'light', { light: v.light });
      files[`${f.name}-dark.css`] = sheet(f, `${f.name}-dark.css`, 'dark', { dark: v.dark });
    } else {
      const which = v.light ? 'light' : 'dark';
      files[`${f.name}.css`] = sheet(f, `${f.name}.css`, which, { [which]: v[which] });
    }
  }
  return files;
}

const byTitle = (a, b) => a.title.localeCompare(b.title);

// README.md's table of themes, between <!-- themes --> and <!-- /themes -->.
function table() {
  const rows = [...FAMILIES]
    .sort(byTitle)
    .map((f) => {
      const files = f.light && f.dark ? [`${f.name}.css`, `${f.name}-light.css`, `${f.name}-dark.css`] : [`${f.name}.css`];
      const modes = f.light && f.dark ? 'light and dark' : f.light ? 'light' : 'dark';
      const after = f.url ? `[${f.after}](${f.url})` : f.after;
      return `| ${f.title} | ${files.map((n) => `[\`${n}\`](${n})`).join(', ')} | ${modes} | ${after} |`;
    });
  return ['| Theme | Files | Modes | After |', '|---|---|---|---|', ...rows].join('\n');
}
// examples/contrast.html's list of themes, between the same markers in its
// opening quote: a link to the note in each theme (?theme=NAME, which its head
// script reads), the light and dark files after the one that follows the
// reader's setting, and classic.css's own colours last.
function list() {
  const link = (text, name) => `[${text}](?theme=${name})`;
  const items = [...FAMILIES]
    .sort(byTitle)
    .map((f) => (f.light && f.dark ? `${link(f.title, f.name)} (${link('light', `${f.name}-light`)}, ${link('dark', `${f.name}-dark`)}),` : `${link(f.title, f.name)},`));
  return ['Read it in', ...items, `or ${link("classic.css's own colours", 'classic')}.`].join('\n');
}

const OPEN = '<!-- themes -->';
const CLOSE = '<!-- /themes -->';
// `text` with `block` between OPEN and CLOSE, each line after the prefix of
// OPEN's line (a quote's "> ").
function between(text, block, where) {
  const a = text.indexOf(OPEN);
  const b = text.indexOf(CLOSE);
  if (a < 0 || b < a) throw new Error(`${where} has no ${OPEN} … ${CLOSE} block`);
  const prefix = text.slice(text.lastIndexOf('\n', a) + 1, a);
  return `${text.slice(0, a + OPEN.length)}\n${block.replace(/^/gm, prefix)}\n${prefix}${text.slice(b)}`;
}
// The pages build.js writes a part of: [file, what, the file as built].
const pages = () =>
  [
    [README, "README.md's table of themes", table()],
    [EXAMPLE, "examples/contrast.html's list of themes", list()],
  ].map(([file, what, block]) => {
    const text = fs.readFileSync(file, 'utf8');
    return { file, what, text, built: between(text, block, path.relative(ROOT, file)) };
  });

function main() {
  const files = build();
  const names = Object.keys(files);
  const existing = fs.readdirSync(DIR).filter((n) => n.endsWith('.css') && n !== CLASSIC);
  const parts = pages();
  const done = `${names.length} themes, ${parts.map((p) => p.what.replace(/ of themes$/, '')).join(' and ')}`;
  if (process.argv.includes('--check')) {
    const stale = names.filter((n) => !existing.includes(n) || fs.readFileSync(path.join(DIR, n), 'utf8') !== files[n]);
    const extra = existing.filter((n) => !names.includes(n));
    const old = parts.filter((p) => p.built !== p.text);
    if (stale.length || extra.length || old.length) {
      if (stale.length) console.log(`✗ not the current build of build.js: ${stale.join(', ')}`);
      if (extra.length) console.log(`✗ a stylesheet build.js does not write: ${extra.join(', ')}`);
      for (const p of old) console.log(`✗ ${p.what} is not the current one`);
      console.log('  run node build.js');
      process.exit(1);
    }
    console.log(`✓ the themes are current: ${done}`);
    process.exit(0);
  }
  for (const n of existing) if (!names.includes(n)) fs.unlinkSync(path.join(DIR, n));
  for (const n of names) fs.writeFileSync(path.join(DIR, n), files[n]);
  for (const p of parts) fs.writeFileSync(p.file, p.built);
  console.log(`wrote ${done}`);
}

module.exports = { FAMILIES, PAGE, CODE, PLOT, COLOURS, APPLY, CLASSIC, build, table, resolve, onMark, forMarks, plotColours, plotProblems, contrast, luminance, isLight };

if (require.main === module) main();
