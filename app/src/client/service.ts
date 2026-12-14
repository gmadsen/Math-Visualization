// ABOUTME: Where the page finds the service: status.json beside the page (a static file saying "absent" in the
// ABOUTME: static build, answered live by the web app's front) and the API under ./api/, both relative to the page.
export type ServiceState = 'static' | 'connected';

// Relative URLs keep the static build and the web app the same bytes under
// any sub-path; the front (server/front.mjs) puts the service at ./api/.
export const statusUrl = () => new URL('./status.json', document.baseURI).href;
export const serviceUrl = (path: string) => new URL(`./api/${path}`, document.baseURI).href;
