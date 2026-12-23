export const SITIO_INFO = {
  suiteName: 'JuegosDLE',
  domain: 'juegosdle.app',
  siteUrl: 'https://juegosdle.app',
  authorName: 'Daniel García',
  contactEmail: 'juegosdle.app@gmail.com',
  country: 'México',
  instagramUrl: 'https://www.instagram.com/juegosdle/',
  facebookUrl: 'https://www.facebook.com/juegosdle',
  tiktokUrl: 'https://www.tiktok.com/@juegosdle',
  propinaUrl: 'https://link.mercadopago.com.mx/juegosdle',
  lastUpdated: '23 de diciembre de 2026',
  lastUpdatedIso: '2026-12-23',

  // Simidle sigue publicado en /simidle, pero sin enlaces desde el resto del sitio mientras use fotos
  // de Farmacias Similares. Volver a true cuando tenga imágenes propias o con permiso.
  simidleEnlazado: false,
  // false = no se dibuja el recuadro «Publicidad» (quedaría vacío). Pasar a true cuando AdSense apruebe.
  // El script y la etiqueta de verificación de AdSense se cargan igual.
  anunciosActivos: false,

  // ID de editor de Google AdSense
  adsenseClient: 'ca-pub-3926981460438591',
  // ID del bloque de anuncio (data-ad-slot) creado en AdSense
  adsenseSlots: {
    simidleBottom: '8450358047',
    metrodleBottom: '2177814925',
    // Lateral derecho (escritorio ancho). Crear el bloque vertical en AdSense tras la aprobación y pegar su ID aquí.
    metrodleSide: '',
  },
} as const;
