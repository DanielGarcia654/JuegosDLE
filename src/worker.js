// Worker: unifica el host canónico (https://juegosdle.app) y deja pasar el resto a los assets estáticos.
// - http -> https y www -> sin www, en un solo salto 301, conservando ruta y parámetros.
// También permite activar Observability / Logpush / Tail Workers.
const CANONICAL_HOST = 'juegosdle.app';

export function canonicalRedirect(requestUrl) {
  const url = new URL(requestUrl);
  const host = url.hostname.toLowerCase();
  const isProdHost = host === CANONICAL_HOST || host === `www.${CANONICAL_HOST}`;
  if (!isProdHost) return null; // localhost, *.workers.dev, previews: no tocar
  if (url.protocol === 'https:' && host === CANONICAL_HOST) return null;
  url.protocol = 'https:';
  url.hostname = CANONICAL_HOST;
  url.port = '';
  return url.toString();
}

export default {
  async fetch(request, env) {
    const target = canonicalRedirect(request.url);
    if (target) return Response.redirect(target, 301);
    return env.ASSETS.fetch(request);
  },
};
