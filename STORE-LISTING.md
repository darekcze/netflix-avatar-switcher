# Chrome Web Store listing draft

## Name

Netflix Avatar Switcher

## Short description

Search a full avatar catalog and switch your Netflix profile avatar from the profile-edit page.

## Detailed description

Netflix Avatar Switcher helps you discover public Netflix profile-avatar keys by character, show, movie, group, or actor. Select an avatar and apply it directly while editing a profile you are authorized to manage.

Features:

- Browse title groups and their avatar counts.
- Search by character, show, movie, and selected multilingual aliases.
- Search an actor to discover matching catalog groups.
- See the total catalog size, last refresh time, and visible-result limit.
- Copy a full avatar key for reference.

The extension is independent and is not affiliated with Netflix. Availability of individual avatars can vary by region and may change when Netflix changes its product.

## Single purpose

Find and apply a user-selected Netflix profile avatar from a public catalog while the user is editing a Netflix profile.

## Privacy practices declaration

- The extension does not sell or use data for advertising.
- It caches public catalog data locally.
- It sends an actor query to TVMaze only after the user requests actor search.
- It sends an avatar-application request only to Netflix and only after the user clicks **Apply avatar**.
- It relies on the user’s existing Netflix browser session; it does not request or store a password.

Public privacy-policy URL to enter in the dashboard after deployment: `https://darc.dev/apps/netflix-avatar-switcher/privacy`

## Assets required before submission

- `assets/icon-128.png` — completed.
- At least one authentic extension screenshot at the supported Chrome Web Store dimensions — still required after final manual testing.
- Optional promotional tile — recommended after the public darc.dev page is deployed.

## Review checklist

- Confirm all functions work in a fresh Chrome profile with a test Netflix profile.
- Verify the extension uses only the permissions in `manifest.json`.
- Confirm the deployed privacy-policy URL and store disclosures match the released code.
- Create the ZIP using the release instructions in the README.
