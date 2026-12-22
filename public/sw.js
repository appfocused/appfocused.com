// An early version of the old site installed a service worker, which can keep
// showing returning visitors its saved pages. This one removes it.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', async () => {
  await self.registration.unregister();
  const clients = await self.clients.matchAll();
  clients.forEach((client) => client.navigate(client.url));
});
