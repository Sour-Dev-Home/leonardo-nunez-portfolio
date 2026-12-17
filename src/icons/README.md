# Icons

Only the icons a page uses, copied here and drawn into the HTML at build time by `src/design/components/Icon.astro`
(no client script, no icon package at runtime).

- `lucide/`: from [Lucide](https://lucide.dev) (`lucide-static` 1.93.0), ISC licence in `lucide/LICENSE`.
- `simple-icons/`: the GitHub mark from [Simple Icons](https://simpleicons.org) (16.41.0), CC0 in
  `simple-icons/LICENSE.md`. A brand mark: used only to link to GitHub.

To add one, copy its `.svg` here and use it by file name: `<Icon name="scale" />`. A missing file fails the build.
Icons are decoration: `Icon` hides them from screen readers, so a link that is only an icon needs an `aria-label`.
