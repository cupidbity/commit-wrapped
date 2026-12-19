# Commit Wrapped

Your GitHub year in review, Spotify Wrapped style, private repos included.

**[commit-wrapped.com](https://commit-wrapped.com)**

![Commit Wrapped](public/og.png)

Type any GitHub username, or sign in, and tap through your year like a story: contributions, longest streak, pull requests, top languages, your power hour and your most dramatic commit message. Then save it as a story card or a receipt.

## Features

- **No sign-in:** contributions, streak, favorite day and month, pull requests, issues, top languages, stars and open-source repos you contributed to.
- **With sign-in:** private repo stats, power hour, commit words, your year with AI, most dramatic commit, lines written and deleted, repo of the year.
- **Share:** save a story card or a receipt, share your page at `/u/username`, or put a card on your GitHub README.
- **Homepage:** a live count of years unwrapped and a 3D globe of where people unwrapped from.

## Put it on your README

Add a card to your GitHub profile README that updates itself until December 31. It switches between a dark and a light card to match GitHub's theme.

1. Open your profile README. It's the `README.md` in the repo named after your username, like `github.com/your-username/your-username`.
2. Paste this where you want the card, and change `your-username` to yours in all three places:

```html
<a href="https://commit-wrapped.com/u/your-username">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://commit-wrapped.com/api/card?u=your-username&theme=dark">
    <img alt="Commit Wrapped 2026" src="https://commit-wrapped.com/api/card?u=your-username&theme=light" width="600">
  </picture>
</a>
```

3. Commit it. The card shows your public contributions, longest streak, top language, best month and contribution graph.

You can also type your username on the [homepage](https://commit-wrapped.com/#readme) and copy the markdown from there.

## Privacy

Sign-in uses a read-only GitHub App, and you choose which repos it can see. Private stats are worked out in your browser and never sent to the server. The server only keeps anonymous counts and a total per country.

## Run it

```bash
npm install
npm run dev
```

Open [localhost:3000](http://localhost:3000), or `/?demo` to try it with sample data.

| Variable | For |
|---|---|
| `GITHUB_TOKEN` | public lookups |
| `GITHUB_APP_CLIENT_ID`, `GITHUB_APP_CLIENT_SECRET`, `NEXT_PUBLIC_GITHUB_APP_SLUG` | sign-in |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | counter, globe and caching (optional) |
| `DISCORD_PUBLIC_KEY` | the `/wrapped` Discord command (optional) |
| `NEXT_PUBLIC_SITE_URL` | your site's address |

## Credits

- Built on [git-wrapped-api](https://github.com/gabriel-pineda/git-wrapped-api) by [Gabriel Pineda](https://github.com/gabriel-pineda) (MIT).
- Globe land from Natural Earth (public domain) via [world-atlas](https://github.com/topojson/world-atlas). Country centers from [mledoze/countries](https://github.com/mledoze/countries) under the [ODbL](https://opendatacommons.org/licenses/odbl/1.0/).
- Fonts: [Fraunces](https://github.com/undercasetype/Fraunces) and [Instrument Sans](https://github.com/Instrument/instrument-sans) (SIL Open Font License).

Not affiliated with GitHub.

## License

MIT. See `LICENSE`.
