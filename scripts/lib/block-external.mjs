// ABOUTME: Playwright request routing for browser tests: aborts, and reports, every request that does not go to the
// ABOUTME: local static server, so a page that starts loading anything from a third party fails its test.
//
// Why: the site ships everything it loads (KaTeX included, in vendor/katex/),
// so a page needs no network. Tests that reached the network would pass or
// fail with it; blocking it instead turns any third-party request a change
// reintroduces into a reported failure.

/**
 * Route every request of `context` that does not go to `origin` (the local
 * static server): each is aborted and its URL pushed onto the returned
 * array, which callers must treat as a failure.
 */
export async function blockExternalRequests(context, origin) {
  const violations = [];
  await context.route((url) => !url.href.startsWith(origin + '/'), async (route) => {
    violations.push(`external request (the site loads nothing from a third party): ${route.request().url()}`);
    await route.abort('blockedbyclient');
  });
  return violations;
}
