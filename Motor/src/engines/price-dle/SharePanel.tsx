import React, { useEffect, useState } from 'react';

interface SharePanelProps {
  baseShareText: string;
  shareDomain: string;
  timezone?: string;
  buttonColor?: string;
}

function getTimeUntilMidnightTz(timezone: string): string {
  try {
    const now = new Date();
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: timezone,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).formatToParts(now);

    const h = Number(parts.find((p) => p.type === 'hour')?.value ?? 0);
    const m = Number(parts.find((p) => p.type === 'minute')?.value ?? 0);
    const s = Number(parts.find((p) => p.type === 'second')?.value ?? 0);

    const elapsed = h * 3600 + m * 60 + s;
    const remaining = Math.max(0, 86400 - elapsed);

    const rh = String(Math.floor(remaining / 3600)).padStart(2, '0');
    const rm = String(Math.floor((remaining % 3600) / 60)).padStart(2, '0');
    const rs = String(remaining % 60).padStart(2, '0');
    return `${rh}:${rm}:${rs}`;
  } catch {
    return '';
  }
}

export const SharePanel: React.FC<SharePanelProps> = ({
  baseShareText,
  shareDomain,
  timezone = 'America/Mexico_City',
  buttonColor = '#0095DA',
}) => {
  const [open, setOpen] = useState(false);
  const [impression, setImpression] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(() => getTimeUntilMidnightTz(timezone));

  useEffect(() => {
    const id = window.setInterval(() => {
      setCountdown(getTimeUntilMidnightTz(timezone));
    }, 1000);
    return () => window.clearInterval(id);
  }, [timezone]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const buildFullText = () => {
    const cleanComment = impression.trim();
    if (!cleanComment) return baseShareText;
    const lines = baseShareText.split('\n');
    const lastLine = lines[lines.length - 1];
    if (lastLine === shareDomain) {
      return [...lines.slice(0, -1), `💬 "${cleanComment}"`, lastLine].join('\n');
    }
    return `${baseShareText}\n💬 "${cleanComment}"`;
  };

  const copyToClipboard = async (msg: string) => {
    const text = buildFullText();
    try {
      await navigator.clipboard.writeText(text);
      setFeedback(msg);
      window.setTimeout(() => setFeedback(null), 2800);
      return true;
    } catch {
      window.prompt('Copia tu resultado:', text);
      return false;
    }
  };

  const handleWhatsApp = () => {
    const text = buildFullText();
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleMessenger = async () => {
    await copyToClipboard('¡Copiado! Pégalo en tu chat de Messenger');
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    const shareUrl = `https://${shareDomain}`;
    if (isMobile) {
      window.location.href = `fb-messenger://share/?link=${encodeURIComponent(shareUrl)}`;
    } else {
      window.open('https://www.messenger.com/', '_blank', 'noopener,noreferrer');
    }
  };

  const handleInstagram = async () => {
    const text = buildFullText();
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    if (isMobile && typeof navigator.share === 'function') {
      try {
        await navigator.share({ text });
        return;
      } catch {
        // Si cancela el menú nativo, copia y abre Instagram
      }
    }
    await copyToClipboard('¡Copiado! Pégalo en tus DMs o Historia de Instagram');
    window.open('https://www.instagram.com/', '_blank', 'noopener,noreferrer');
  };

  const handleCopyOnly = async () => {
    await copyToClipboard('¡Texto copiado al portapapeles!');
  };

  return (
    <div className="space-y-2.5 pt-1">
      {/* Mensaje de regreso diario */}
      <div className="bg-sky-50/80 border border-sky-200/80 rounded-lg px-3 py-2 text-center">
        <p className="text-xs font-bold text-[#173F7A]">
          Vuelve mañana para conocer el siguiente producto
        </p>
        {countdown && (
          <p className="font-mono text-[11px] text-slate-500 mt-0.5">
            Siguiente reto en <span className="font-bold text-[#0095DA]">{countdown}</span>
          </p>
        )}
      </div>

      {/* Botón azul principal para abrir el modal de compartir */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-full py-2.5 px-3 rounded-lg text-xs font-bold uppercase tracking-wider text-white cursor-pointer hover:opacity-90 transition-opacity shadow-2xs"
        style={{ backgroundColor: buttonColor }}
      >
        Compartir resultado
      </button>

      {/* Modal de compartir impresión y redes sociales */}
      {open && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
          onClick={() => setOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="share-modal-title"
            className="bg-white rounded-xl border border-slate-200 shadow-xl max-w-sm w-full p-5 text-xs text-slate-700 relative space-y-3.5 text-left animate-card-swap"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Cerrar ventana de compartir"
              className="absolute top-3.5 right-3.5 w-7 h-7 rounded-full text-slate-400 hover:text-slate-800 hover:bg-slate-100 font-bold text-sm cursor-pointer flex items-center justify-center transition-colors"
            >
              ✕
            </button>

            <h3
              id="share-modal-title"
              className="font-display text-lg font-bold uppercase text-[#173F7A] pr-6"
            >
              Comparte tu resultado y tu impresión
            </h3>

            {/* Campo opcional de impresión */}
            <div className="space-y-1">
              <label
                htmlFor="share-impression-input"
                className="block text-[11px] font-semibold text-slate-600"
              >
                Tu impresión (opcional)
              </label>
              <input
                id="share-impression-input"
                type="text"
                maxLength={80}
                value={impression}
                onChange={(e) => setImpression(e.target.value)}
                placeholder="Ej. ¡Juraba que costaba el doble!"
                className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#0095DA] focus:ring-2 focus:ring-[#0095DA]/20"
              />
            </div>

            {/* Vista previa del texto a compartir */}
            <pre className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 font-mono text-[11px] text-slate-700 whitespace-pre-wrap leading-relaxed select-all">
              {buildFullText()}
            </pre>

            {/* Opciones de redes sociales */}
            <div className="grid grid-cols-4 gap-2">
              <button
                type="button"
                onClick={handleWhatsApp}
                title="Compartir en WhatsApp"
                className="flex flex-col items-center justify-center gap-1.5 py-2.5 px-1 rounded-lg bg-slate-50 border border-slate-200 hover:border-[#25D366] hover:bg-emerald-50/50 transition-colors cursor-pointer"
              >
                <svg viewBox="0 0 24 24" className="w-5 h-5 fill-[#25D366]" aria-hidden="true">
                  <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.82 14.01c-.24.68-1.41 1.3-1.97 1.38-.51.08-1.17.11-1.89-.12-.44-.14-1.01-.33-1.73-.64-3.04-1.31-5.02-4.37-5.17-4.57-.15-.2-1.23-1.64-1.23-3.13 0-1.49.78-2.22 1.06-2.53.28-.3.61-.38.81-.38.2 0 .4 0 .58.01.19.01.44-.07.68.52.25.6.86 2.09.93 2.24.08.15.13.33.03.53-.1.2-.15.33-.3.5-.15.18-.32.39-.45.53-.15.15-.31.31-.13.61.18.3.79 1.3 1.69 2.11 1.16 1.03 2.14 1.35 2.44 1.5.3.15.48.13.66-.08.18-.2.76-.88.96-1.19.2-.3.4-.25.68-.15.28.1 1.77.83 2.07.98.3.15.5.23.58.35.07.13.07.73-.17 1.41z" />
                </svg>
                <span className="text-[10px] font-bold text-slate-700">WhatsApp</span>
              </button>

              <button
                type="button"
                onClick={handleMessenger}
                title="Compartir en Messenger"
                className="flex flex-col items-center justify-center gap-1.5 py-2.5 px-1 rounded-lg bg-slate-50 border border-slate-200 hover:border-[#0084FF] hover:bg-sky-50/50 transition-colors cursor-pointer"
              >
                <svg viewBox="0 0 24 24" className="w-5 h-5 fill-[#0084FF]" aria-hidden="true">
                  <path d="M12 2C6.36 2 2 6.13 2 11.7c0 2.91 1.19 5.44 3.14 7.17.16.13.26.35.27.57l.05 1.78c.02.57.61.94 1.13.71l1.98-.87c.17-.08.36-.1.55-.06.9.25 1.87.38 2.88.38 5.64 0 10-4.13 10-9.68C22 6.13 17.64 2 12 2zm5.95 7.46-2.92 4.63c-.47.74-1.47.92-2.17.4l-2.34-1.75a.6.6 0 0 0-.72 0l-3.16 2.4c-.42.32-.97-.18-.69-.63l2.92-4.63c.47-.74 1.47-.92 2.17-.4l2.34 1.75a.6.6 0 0 0 .72 0l3.16-2.4c.42-.32.97.18.69.63z" />
                </svg>
                <span className="text-[10px] font-bold text-slate-700">Messenger</span>
              </button>

              <button
                type="button"
                onClick={handleInstagram}
                title="Compartir en Instagram"
                className="flex flex-col items-center justify-center gap-1.5 py-2.5 px-1 rounded-lg bg-slate-50 border border-slate-200 hover:border-[#E1306C] hover:bg-pink-50/50 transition-colors cursor-pointer"
              >
                <svg viewBox="0 0 24 24" className="w-5 h-5 fill-[#E1306C]" aria-hidden="true">
                  <path d="M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2zm-.2 2A3.6 3.6 0 0 0 4 7.6v8.8C4 18.39 5.61 20 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6C20 5.61 18.39 4 16.4 4H7.6zm9.65 1.5a1.25 1.25 0 0 1 1.25 1.25A1.25 1.25 0 0 1 17.25 8 1.25 1.25 0 0 1 16 6.75a1.25 1.25 0 0 1 1.25-1.25zM12 7a5 5 0 0 1 5 5 5 5 0 0 1-5 5 5 5 0 0 1-5-5 5 5 0 0 1 5-5zm0 2a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3z" />
                </svg>
                <span className="text-[10px] font-bold text-slate-700">Instagram</span>
              </button>

              <button
                type="button"
                onClick={handleCopyOnly}
                title="Copiar texto para pegar"
                className="flex flex-col items-center justify-center gap-1.5 py-2.5 px-1 rounded-lg bg-slate-50 border border-slate-200 hover:border-[#0095DA] hover:bg-sky-50/60 transition-colors cursor-pointer"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="w-5 h-5 stroke-[#173F7A] fill-none"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                </svg>
                <span className="text-[10px] font-bold text-slate-700">Copiar</span>
              </button>
            </div>

            {feedback && (
              <p className="text-[11px] font-bold text-emerald-700 text-center animate-badge-pop">
                ✅ {feedback}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
