/* Trajjeto 163: recebe os avisos (frete na rota, entrega, cadastro). */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("push", (e) => {
  let d = { titulo: "Trajjeto 163", corpo: "", href: "/painel" };
  try {
    d = Object.assign(d, e.data ? e.data.json() : {});
  } catch (_) {}
  e.waitUntil(
    self.registration.showNotification(d.titulo, {
      body: d.corpo,
      icon: "/icon-192.png",
      badge: "/icon-192.png",
      data: { href: d.href },
      tag: d.href,
    }),
  );
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const href = (e.notification.data && e.notification.data.href) || "/painel";
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((abas) => {
      for (const aba of abas) {
        if ("focus" in aba && new URL(aba.url).origin === self.location.origin) {
          aba.navigate(href);
          return aba.focus();
        }
      }
      return self.clients.openWindow(href);
    }),
  );
});
