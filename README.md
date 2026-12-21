# Netflix Avatar Switcher

Search a large public catalog of Netflix profile avatars and apply a selected avatar directly from Netflix’s profile-edit page.

> Unofficial browser extension. Not affiliated with, endorsed by, or sponsored by Netflix.

## What it does

- Searches by character, show, movie, and selected multilingual aliases.
- Provides a **Groups / shows** view with the full list of titles and the number of avatars in each group.
- Displays the complete catalog size and the timestamp of the last catalog refresh.
- Searches actors through the public [TVMaze API](https://www.tvmaze.com/api) and maps matching shows back to the avatar catalog.
- Shows available avatar previews, including individual BTS portraits.
- Copies a full `avatarId` for manual use.
- Applies a selected avatar while you are editing your own Netflix profile.

The result grid is intentionally capped at 150 cards for a responsive interface. The UI always states `shown X of Y`, so the display cap is never confused with the catalog size.

## Install locally

1. Download or clone this repository.
2. Open `chrome://extensions` in Chrome (or `edge://extensions` in Edge).
3. Enable **Developer mode**.
4. Select **Load unpacked** and choose this repository folder.
5. Sign in to Netflix, open **Manage Profiles**, then open the profile you want to edit.
6. Select **Avatar Switcher** in the upper-right corner, find an avatar, and choose **Apply avatar**.

## Privacy and permissions

The extension requests only `storage` plus access to Netflix and the public catalog/API hosts used by its features.

- It does not ask for your Netflix password.
- It does not transmit cookies, profile names, or catalog selections to a service operated by this project.
- Applying an avatar uses the Netflix session already active in your browser and is limited to the profile-edit page.
- Catalog data is cached locally for up to 24 hours.

Review `manifest.json` before installing any unpacked extension.

The full policy is in [PRIVACY.md](PRIVACY.md). Before Chrome Web Store submission, this same policy must be published at the public darc.dev URL stated in [STORE-LISTING.md](STORE-LISTING.md).

## Data sources

The catalog combines public, community-maintained data. Netflix does not offer a stable, complete, official export of all avatar IDs.

- [Community catalog and preview map](https://greasyfork.org/en/scripts/568836-bring-back-netflix-icons/code)
- [Historical avatar-ID compilation](https://gist.github.com/ZenithRogue/684ee751c8dea52ba0a54492ef584563)
- [TVMaze API](https://www.tvmaze.com/api) for optional actor search
- [Netflix profile editing help](https://help.netflix.com/en/node/10421?ui_action=kb-article-popular-categories)

Availability can differ by country, account, and Netflix product changes. A catalog key may become unavailable without notice.

## Development

This is a Manifest V3 extension with no build step.

| File | Purpose |
| --- | --- |
| `manifest.json` | Extension metadata, permissions, and content-script registration |
| `content.js` | Catalog loading, search, UI, previews, and user interaction |
| `page-hook.js` | Runs in Netflix’s page context and performs the profile update |

After changing code, use the reload button on `chrome://extensions`, then reload the open Netflix profile-edit page.

### Test the public catalog before committing

From the clone root, install the browser test dependencies and enable the tracked hook.

```sh
python3 -m venv .venv-ci
.venv-ci/bin/python -m pip install --only-binary=:all: --require-hashes -r scripts/ci/requirements.lock
.venv-ci/bin/python -m playwright install chromium
```

Enable the hook with `git config --local core.hooksPath .githooks` only when
`git config --get core.hooksPath` reports no configured path and the default
directory from `git rev-parse --git-path hooks` contains no active hooks.
If a standalone hook or a hook manager already runs, keep its configuration
and delegate to `.githooks/pre-commit` after its existing pre-commit checks.

In Windows Git Bash, use `.venv-ci/Scripts/python.exe` for the Python commands. Set `CATALOG_CHROMIUM` to the absolute path of an existing Chromium installation if needed.

The hook tests the staged public website. GitHub Actions tests the pushed catalog snapshot in Chromium with synthetic catalog data and loopback-only networking. The check covers searches, groups, the display limit, the privacy page, and the unavailable catalog state.

The required check on `main` is `catalog-smoke`. Open that check from a pull request to see the tested commit and the Chromium result.

## Release package

The repository contains the Chrome Web Store-ready metadata, icons, policy, and listing draft. Create the upload package from the repository root:

```powershell
Compress-Archive -Path manifest.json,content.js,page-hook.js,assets -DestinationPath netflix-avatar-switcher-0.3.0.zip -Force
```

Do not include `.git`, local test data, or credentials in the upload package.

## Safety and limitations

Use this extension only with Netflix accounts and profiles you are authorized to manage. The project does not guarantee that every public key works in every region. Netflix may change its site or profile-update flow at any time, which can require a compatible update here.

## Contributing

Issues and focused pull requests are welcome. Please include:

- a clear reproduction or screenshots for UI bugs;
- the affected Netflix locale/region when relevant;
- source links and stable avatar keys for catalog additions;
- no account information, cookies, tokens, or screenshots containing private data.

See [CONTRIBUTING.md](CONTRIBUTING.md) for the contribution workflow.

## License

[MIT](LICENSE)

## Author

Created and maintained by [Dariusz Czechowicz](https://darc.dev) — independent AI systems, ITAM, security-data, and database-platform practice.
