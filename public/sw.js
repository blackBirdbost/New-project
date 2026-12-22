// Minimal service worker. It makes the site installable.
// It does not cache pages, so students always get the latest version and live data.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));
self.addEventListener("fetch", () => {
  // Requests go straight to the network.
});
