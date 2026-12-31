// ABOUTME: Where the page finds the service: status.json at the site root (a static file saying "absent" in the
// ABOUTME: static build, answered live by the web app's front) and the API under api/, both relative to the page.
export type ServiceState = 'static' | 'connected';

// Relative URLs keep the static build and the web app the same bytes under
// any sub-path; the front (server/front.mjs) puts the service at ./api/.
// A page below the root (a story) says how to get there in <html data-root>.
const fromRoot = (path: string) => new URL((document.documentElement.dataset.root || './') + path, document.baseURI).href;
export const statusUrl = () => fromRoot('status.json');
export const serviceUrl = (path: string) => fromRoot(`api/${path}`);
