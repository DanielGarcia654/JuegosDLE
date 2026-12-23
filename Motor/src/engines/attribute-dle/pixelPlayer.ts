/** Anima los dibujos de PixelArt.astro cuadro por cuadro. Sin movimiento si el sistema pide reducirlo. */
const TICK_MS = 110;
const TICKS = 20;

interface Player {
  play(): Promise<void>;
  hover(on: boolean): void;
}

function createPlayer(svg: SVGElement): Player {
  const layers = [...svg.querySelectorAll<SVGGElement>('[data-frames],[data-moves]')].map((g) => ({
    g,
    frames: g.dataset.frames !== undefined ? ([...g.children] as SVGPathElement[]) : [],
    seq: g.dataset.seq?.split(',').map(Number),
    moves: g.dataset.moves ? (JSON.parse(g.dataset.moves) as [number, number][]) : [],
  }));
  let timer = 0;
  let hovering = false;
  let done: (() => void) | undefined;

  const draw = (t: number, rest = false) => {
    for (const { g, frames, seq, moves } of layers) {
      if (frames.length) {
        const f = rest ? 0 : seq ? seq[Math.min(t, seq.length - 1)] : t % frames.length;
        frames.forEach((p, i) => p.setAttribute('visibility', i === f ? 'visible' : 'hidden'));
      }
      if (moves.length) g.setAttribute('transform', `translate(${(rest ? moves[0] : moves[t % moves.length]).join(' ')})`);
    }
  };
  const stop = () => {
    window.clearInterval(timer);
    timer = 0;
    draw(0, true);
    done?.();
    done = undefined;
  };
  const play = () => {
    if (timer) stop();
    let t = 0;
    draw(t);
    timer = window.setInterval(() => {
      t++;
      if (t < TICKS) draw(t);
      else if (hovering) draw((t = 0));
      else stop();
    }, TICK_MS);
    return new Promise<void>((resolve) => (done = resolve));
  };
  return {
    play,
    hover(on) {
      hovering = on;
      if (on && !timer) void play();
      else if (!on && timer) stop();
    },
  };
}

export function initPixelArt(root: ParentNode = document) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const queue: Player[] = [];
  let busy = false;
  const next = async () => {
    if (busy) return;
    busy = true;
    for (let p = queue.shift(); p; p = queue.shift()) await p.play();
    busy = false;
  };
  const players = new Map<Element, Player>();
  // Al entrar en pantalla se animan una tras otra, una sola vez
  const seen = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        seen.unobserve(e.target);
        queue.push(players.get(e.target)!);
      }
      void next();
    },
    { threshold: 0.6 }
  );
  root.querySelectorAll<HTMLElement>('[data-pixel-play]').forEach((el) => {
    const svg = el.querySelector('svg');
    if (!svg) return;
    const player = createPlayer(svg);
    players.set(el, player);
    seen.observe(el);
    el.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && player.hover(true));
    el.addEventListener('pointerleave', (e) => e.pointerType === 'mouse' && player.hover(false));
    el.addEventListener('click', () => void player.play());
  });
  root.querySelectorAll<HTMLElement>('[data-pixel-hint]').forEach((el) => (el.hidden = false));
}
