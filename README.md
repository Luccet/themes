# Luccet themes

Luccet CSS color themes.

## Loading them

List [`classic.css`](classic.css), then a color theme, in a note's `data-use` (or `:::use`):

```html
<script src="luccet.js" data-use="https://cdn.luccet.dev/themes/v1/classic.css https://cdn.luccet.dev/themes/v1/nord.css"></script>
```

`v1/` is the newest 1.x release, checked for a newer one every hour; a release's own folder, such as `v1.0.0/`, never changes, and browsers keep it a year. A copy next to the note works too.

## The themes

<!-- themes -->
| Theme | Files | Modes | After |
|---|---|---|---|
| Catppuccin | [`catppuccin.css`](catppuccin.css), [`catppuccin-light.css`](catppuccin-light.css), [`catppuccin-dark.css`](catppuccin-dark.css) | light and dark | [Catppuccin Latte (light) and Mocha (dark)](https://catppuccin.com/palette) |
| Dracula | [`dracula.css`](dracula.css) | dark | [Dracula](https://draculatheme.com) |
| Everforest | [`everforest.css`](everforest.css), [`everforest-light.css`](everforest-light.css), [`everforest-dark.css`](everforest-dark.css) | light and dark | [sainnhe's Everforest (medium)](https://github.com/sainnhe/everforest) |
| GitHub | [`github.css`](github.css), [`github-light.css`](github-light.css), [`github-dark.css`](github-dark.css) | light and dark | [GitHub's Primer colours](https://primer.style/foundations/color) |
| Gruvbox | [`gruvbox.css`](gruvbox.css), [`gruvbox-light.css`](gruvbox-light.css), [`gruvbox-dark.css`](gruvbox-dark.css) | light and dark | [Pavel Pertsev's gruvbox](https://github.com/morhetz/gruvbox) |
| High contrast | [`high-contrast.css`](high-contrast.css), [`high-contrast-light.css`](high-contrast-light.css), [`high-contrast-dark.css`](high-contrast-dark.css) | light and dark | black and white, for low vision |
| Kanagawa | [`kanagawa.css`](kanagawa.css) | dark | [rebelot's Kanagawa (wave)](https://github.com/rebelot/kanagawa.nvim) |
| Monokai | [`monokai.css`](monokai.css) | dark | [Wimer Hazenberg's Monokai](https://monokai.nl) |
| Nord | [`nord.css`](nord.css) | dark | [Arctic Ice Studio's Nord](https://www.nordtheme.com) |
| One | [`one.css`](one.css), [`one-light.css`](one-light.css), [`one-dark.css`](one-dark.css) | light and dark | [Atom's One Light and One Dark](https://github.com/atom/atom/tree/master/packages/one-dark-syntax) |
| Rosé Pine | [`rose-pine.css`](rose-pine.css), [`rose-pine-light.css`](rose-pine-light.css), [`rose-pine-dark.css`](rose-pine-dark.css) | light and dark | [Rosé Pine Dawn (light) and Rosé Pine (dark)](https://rosepinetheme.com/palette/) |
| Sepia | [`sepia.css`](sepia.css) | light | the warm paper of e-readers |
| Solarized | [`solarized.css`](solarized.css), [`solarized-light.css`](solarized-light.css), [`solarized-dark.css`](solarized-dark.css) | light and dark | [Ethan Schoonover's Solarized](https://ethanschoonover.com/solarized/) |
| Tokyo Night | [`tokyo-night.css`](tokyo-night.css), [`tokyo-night-light.css`](tokyo-night-light.css), [`tokyo-night-dark.css`](tokyo-night-dark.css) | light and dark | [Tokyo Night Day (light) and Night (dark)](https://github.com/folke/tokyonight.nvim) |
<!-- /themes -->

## Chart colors

Every theme also sets six colors for a chart's series, `--t-plot-1` to `--t-plot-6`, in which the [plots kit](https://github.com/Luccet/plots) draws: six of the palette's own colors, the link color first, the same hues in light and dark where the palette allows. Each reaches 3:1 against the page (4.5:1 in High contrast), and they are told apart, by readers with red–green color blindness too: neighbors and any two of the first three are 8 apart in OKLab (ΔE×100) for protanopia and deuteranopia, 15 for normal vision and 30° in hue, and any two are 15° apart in hue. `build.js` chooses them and `test.js` checks them; a theme's header names the colors they came from. [`classic.css`](classic.css) sets GitHub's blue, green, pink, orange, purple and red by hand.

## Examples

A note that wears the themes, in [`examples/`](examples):

| Example | What it shows |
|---|---|
| [`contrast.html`](examples/contrast.html) | how a palette's contrast is checked: headings, links, highlights, struck text, inline code and keys; a listing with line numbers and a highlighted line; tables with captions; quotes; lists and a task list; numbered equations; a figure and a footnote; and the six chart colors, drawn where they cross |

It loads [`classic.css`](classic.css) and [`solarized.css`](solarized.css), this repository's copies, so it shows the themes as they are here, and the engine from cdn.luccet.dev. The links at its top show it in every theme: `?theme=NAME` after its address makes a script in its head load `NAME.css` after the others, and `?theme=classic` gives classic.css's own colors; `node build.js` writes that list. Code is left plain: the [code add-on](https://github.com/Luccet/code) colors it with a theme's code colors. Open it in a browser from a clone (the engine comes over the network); `npm test` checks it.

## Your own theme

Copy a file and change its values. Keep the six `--t-plot-*` colors apart: without them the plots kit falls back to the link and code colors, and those can be two shades of one color. To add a color theme here, add its palette to `build.js`, which chooses its chart colors (or give them as `plot`); [`classic.css`](classic.css) is written by hand. Then:

```sh
node build.js   # writes the color themes, the table above and the example's list of themes
node test.js    # the modes, contrast, chart color and prefers-contrast checks, classic.css's too, and luccet check on the examples
```

`npm test` runs `node build.js --check` and `node test.js`, as CI does. The examples' check needs an engine checkout: `../luccet` beside this repository, or the one `LUCCET_ROOT` names.

## License and credits

MIT ([LICENSE](LICENSE)). The palettes are their authors': each file and the table name and link the original. The themes adapt them to Luccet's color properties, with colors raised where they fall short of the contrast above.
