#!/usr/bin/env python3
"""Exercise the public avatar catalog and its privacy page using fixture data."""

import argparse
import json
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


ORIGIN = "https://catalog-fixture.invalid"
SOURCE = "https://update.greasyfork.org/scripts/568836/Bring%20Back%20Netflix%20Icons.user.js"
ROOT = Path(__file__).resolve().parents[2]
STATIC = {
    "/website/index.html": "text/html; charset=utf-8",
    "/website/privacy.html": "text/html; charset=utf-8",
    "/website/app.js": "application/javascript; charset=utf-8",
    "/website/styles.css": "text/css; charset=utf-8",
    "/assets/icon-48.png": "image/png",
    "/assets/icon-128.png": "image/png",
}


def create_context(browser, catalog_available):
    context = browser.new_context(service_workers="block")
    catalog = {
        "Góry & Studio": [{"name": "Żak <edycja>", "key": "fixture-first"}, {"name": "Maja", "key": "fixture-second"}],
        "Test Collection": [{"name": f"Fixture {index}", "key": f"fixture-{index}"} for index in range(150)],
    }

    def answer(route):
        url = route.request.url
        if url == SOURCE:
            body = f"const ICON_DATABASE = {json.dumps(catalog, ensure_ascii=False)};"
            route.fulfill(
                status=200 if catalog_available else 503,
                body=body if catalog_available else "No fixture data",
                headers={"access-control-allow-origin": ORIGIN},
                content_type="text/plain; charset=utf-8",
            )
            return
        if url.startswith(ORIGIN + "/") and (path := url[len(ORIGIN):]) in STATIC:
            route.fulfill(body=(ROOT / path.lstrip("/")).read_bytes(), content_type=STATIC[path])
            return
        route.abort()

    context.route("**/*", answer)
    return context


def check_catalog(browser):
    with create_context(browser, catalog_available=True) as context:
        page = context.new_page()
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(f"{ORIGIN}/website/index.html")
        status = page.locator("#status")
        cards = page.locator("#results article")
        expect(status).to_have_text("Showing 150 of 152 matching avatars")
        expect(cards).to_have_count(150)
        expect(page.locator("#groups")).to_have_text("2")

        search = page.get_by_role("searchbox", name="Search catalog")
        search.fill("zak")
        expect(cards).to_have_count(1)
        expect(cards.first.locator("strong")).to_have_text("Żak <edycja>")
        search.fill("")
        group = page.get_by_role("button", name="Góry & Studio 2 avatars")
        group.click()
        expect(status).to_have_text("Góry & Studio · 2 avatars")
        expect(cards).to_have_count(2)
        group.click()
        expect(cards).to_have_count(150)
        search.fill("no catalog match")
        expect(page.locator("#results")).to_have_text("No matching avatars.")

        page.get_by_role("link", name="Privacy", exact=True).click()
        expect(page.get_by_role("heading", name="Privacy policy")).to_be_visible()
        page.get_by_role("link", name="Back to app").click()
        expect(status).to_have_text("Showing 150 of 152 matching avatars")
        if errors:
            raise AssertionError(f"Unexpected browser errors: {errors}")


def check_unavailable_catalog(browser):
    with create_context(browser, catalog_available=False) as context:
        page = context.new_page()
        page.goto(f"{ORIGIN}/website/index.html")
        expect(page.locator("#status")).to_have_text("The public catalog is temporarily unavailable.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--chromium", type=Path, help="path to a system Chromium executable")
    args = parser.parse_args()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium, timeout=15000)
        try:
            check_catalog(browser)
            check_unavailable_catalog(browser)
        finally:
            browser.close()
    print("Public catalog search, group navigation, privacy, and unavailable data passed in Chromium.")


if __name__ == "__main__":
    main()
