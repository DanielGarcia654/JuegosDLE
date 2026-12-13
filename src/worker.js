// Worker mínimo: deja pasar todas las peticiones a los assets estáticos.
// Existe para que Cloudflare pueda activar Observability / Logpush / Tail Workers.
export default {
  async fetch(request, env) {
    return env.ASSETS.fetch(request);
  },
};
