// Este arquivo faz o app abrir sem internet.
// Com internet, ele busca sempre a versão mais nova e guarda uma cópia. Sem internet, usa a cópia.
const GUARDADOS = "metas-2027";
const ARQUIVOS = ["./", "firebase.js", "configuracao.js", "manifest.webmanifest", "icone-192.png", "icone-512.png"];

self.addEventListener("install", function(evento) {
    self.skipWaiting();
    evento.waitUntil(caches.open(GUARDADOS).then(c => c.addAll(ARQUIVOS.map(a => new Request(a, { cache: "reload" })))));
});
self.addEventListener("activate", evento => evento.waitUntil(self.clients.claim()));

self.addEventListener("fetch", function(evento) {
    const pedido = evento.request;
    // Só cuida dos arquivos do próprio app. O login e o banco vão direto para a internet.
    if (pedido.method !== "GET" || !pedido.url.startsWith(self.registration.scope)) return;
    evento.respondWith(responder(pedido, evento));
});

async function responder(pedido, evento) {
    const guardados = await caches.open(GUARDADOS);
    const copia = await guardados.match(pedido, { ignoreSearch: true });
    const daInternet = fetch(pedido.url, { cache: "no-cache" }).then(async function(resposta) {
        if (resposta.ok) await guardados.put(pedido.url.split("?")[0], resposta.clone());
        return resposta;
    });
    evento.waitUntil(daInternet.catch(() => {}));
    if (!copia) return daInternet;
    // Se a internet falhar ou demorar mais de 3 segundos, abre a cópia.
    const demora = new Promise(pronto => setTimeout(() => pronto(copia), 3000));
    return Promise.race([daInternet.then(r => r.ok ? r : copia, () => copia), demora]);
}
