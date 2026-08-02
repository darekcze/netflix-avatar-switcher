# Contributing

Thanks for improving Netflix Avatar Switcher.

## Before opening an issue

1. Reload the unpacked extension in `chrome://extensions`.
2. Reload the Netflix profile-edit page.
3. Check whether the issue also occurs with a fresh catalog refresh.

Do not include passwords, cookies, account identifiers, private profile names, or access tokens in issues, pull requests, logs, or screenshots.

## Pull requests

- Keep a pull request focused on one change.
- Preserve the extension’s no-build-step setup unless there is a strong reason to change it.
- Run `node --check content.js` and `node --check page-hook.js` before submitting JavaScript changes.
- Explain the manual browser checks performed.
- For catalog entries, provide a public source and the exact `AVATAR|...` key.

## Catalog quality

Do not use a shared or unrelated preview image to represent distinct avatars. If an individual preview is not available, add a properly cropped official source or clearly document the limitation in the pull request.
