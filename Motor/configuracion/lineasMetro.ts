/** Año de apertura del primer tramo de cada línea del Metro CDMX. */
export const LINE_OPENED: Record<string, number> = {
  '1': 1969,
  '2': 1970,
  '3': 1970,
  '4': 1981,
  '5': 1981,
  '6': 1983,
  '7': 1984,
  '8': 1994,
  '9': 1987,
  A: 1991,
  B: 1999,
  '12': 2012,
};

/** Texto editorial por línea. Solo las líneas con texto tienen página propia en /metro/linea-X. */
export interface LineEditorial {
  terminals: string;
  summary: string;
  history: string[];
  tips: string[];
}

export const LINE_EDITORIAL: Record<string, LineEditorial> = {
  '1': {
    terminals: 'Observatorio – Pantitlán',
    summary:
      'La Línea 1, color rosa, es la línea con la que arrancó el Metro de la Ciudad de México y todavía hoy cruza la ciudad de poniente a oriente, pasando por el Centro Histórico.',
    history: [
      'El Sistema de Transporte Colectivo se creó por decreto presidencial en 1967 y la obra comenzó ese mismo año. La Línea 1 se inauguró el 4 de septiembre de 1969 con un primer tramo entre Zaragoza y Chapultepec de 12.66 kilómetros y 16 estaciones, según la cronología oficial del STC.',
      'La línea creció hacia el poniente en 1970, con los tramos Chapultepec–Juanacatlán (11 de abril) y Juanacatlán–Tacubaya (20 de noviembre), y llegó a Observatorio el 10 de junio de 1972. El último tramo, de Zaragoza a Pantitlán, se inauguró el 22 de agosto de 1984; ahí hoy conecta con otras tres líneas.',
      'Por ser la más antigua, la Línea 1 ha pasado por varias renovaciones. La más reciente fue una modernización integral de vías y trenes que se dio a conocer como concluida en 2023.',
    ],
    tips: [
      'Como es la línea más antigua, muchas de sus estaciones tienen años de apertura bajos (entre 1969 y 1981) y son de las más transitadas. Si la pista de año te dice «más antiguo», piensa primero en la Línea 1.',
      'Atraviesa el Centro de la ciudad, así que varias de sus estaciones caen en la alcaldía Cuauhtémoc.',
      'Pantitlán y Balderas son transbordos importantes: sirven para descartar rápido otras líneas.',
    ],
  },
  '12': {
    terminals: 'Tláhuac – Mixcoac',
    summary:
      'La Línea 12, color dorado, conecta el oriente-sur de la ciudad con el sur-poniente. Es la línea más reciente de la red principal y combina tramos subterráneos con un largo tramo elevado.',
    history: [
      'Se inauguró el 30 de octubre de 2012 como un solo tramo Tláhuac–Mixcoac de unos 25 kilómetros (25.1 según la cronología oficial) y tiene 20 estaciones entre las alcaldías Tláhuac, Iztapalapa, Coyoacán y Benito Juárez. Su construcción comenzó en 2008 por tramos.',
      'En marzo de 2014 se suspendió el servicio entre Tláhuac y Atlalilco para reparar problemas en la vía. En mayo de 2021 ocurrió el colapso de una trabe del tramo elevado, entre Tezonco y Olivos, una tragedia con víctimas mortales y que cambió la discusión pública sobre el mantenimiento del Metro.',
      'Tras la reconstrucción, el servicio en las 20 estaciones se restableció por completo en enero de 2023. Existe además un proyecto para ampliar la línea hacia Observatorio; no hemos confirmado su estado actual, por lo que no lo damos por hecho.',
    ],
    tips: [
      'Al ser la línea más reciente (2012), la mayoría de sus estaciones abrió en 2012, el año más alto de la red; solo los transbordos con líneas antiguas (como Mixcoac o Ermita) pueden mostrar un año anterior. Un año reciente casi siempre apunta a la Línea 12.',
      'Su tramo elevado la hace útil en la pista de profundidad: si buscas una estación «Elevada», empieza por aquí.',
      'Atlalilco, Mixcoac y Ermita sirven como transbordos para confirmar o descartar otras líneas.',
    ],
  },
};
