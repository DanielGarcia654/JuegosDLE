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
  '2': {
    terminals: 'Cuatro Caminos – Tasqueña',
    summary:
      'La Línea 2, color azul, cruza la ciudad de norponiente a sur: va de Cuatro Caminos, en el límite con el Estado de México, hasta Tasqueña, pasando por Hidalgo, Bellas Artes, el Zócalo y Pino Suárez.',
    history: [
      'La Línea 2 se inauguró por tramos en 1970. El primero, de Pino Suárez a Tasqueña, abrió el 1 de agosto de 1970 con 11 estaciones y 11.321 kilómetros, según la cronología oficial del STC.',
      'El tramo de Tacuba a Pino Suárez, de 8.101 kilómetros y 11 estaciones, se inauguró el 14 de septiembre de 1970 y completó el recorrido por el poniente y el centro de la ciudad.',
      'La última ampliación, de Cuatro Caminos a Tacuba, abrió el 22 de agosto de 1984 con dos estaciones nuevas (Panteones y Cuatro Caminos) y 4.009 kilómetros. Con ella la línea llegó a 24 estaciones y 23.431 kilómetros acumulados.',
    ],
    tips: [
      'Casi toda la línea abrió en 1970. Las excepciones son Panteones y Cuatro Caminos (1984) y Pino Suárez, que en el juego aparece con 1969 porque la estación abrió junto con la Línea 1. Si la pista de año dice 1970, la Línea 2 es una gran candidata.',
      'Varias estaciones del sur son superficiales: Viaducto, San Antonio Abad, General Anaya, Nativitas, Portales, Villa de Cortés, Xola y Tasqueña. Ermita y Tacuba, en cambio, son de túnel profundo.',
      'Tiene seis transbordos: Pino Suárez (con la 1), Hidalgo (con la 3), Bellas Artes (con la 8), Chabacano (con la 8 y la 9), Ermita (con la 12) y Tacuba (con la 7).',
      'Atraviesa seis demarcaciones: Cuauhtémoc, Miguel Hidalgo, Benito Juárez, Coyoacán, Iztacalco y, en el extremo norte, Naucalpan de Juárez, en el Estado de México.',
    ],
  },
  '3': {
    terminals: 'Indios Verdes – Universidad',
    summary:
      'La Línea 3, color verde olivo, une el norte con el sur de la ciudad: va de Indios Verdes a Universidad, pasando por Tlatelolco, el centro, Hospital General y Coyoacán.',
    history: [
      'La Línea 3 abrió el 20 de noviembre de 1970 con un primer tramo de Tlatelolco a Hospital General: 7 estaciones y 5.441 kilómetros, según la cronología oficial del STC.',
      'Creció hacia el norte en dos etapas: el 25 de agosto de 1978 llegó a La Raza (1.389 kilómetros y una estación) y el 1 de diciembre de 1979 a Indios Verdes (4.901 kilómetros y tres estaciones).',
      'Hacia el sur se amplió en 1980 y 1983: el 7 de junio de 1980 llegó a Centro Médico, el 25 de agosto de 1980 a Zapata y el 30 de agosto de 1983 a Universidad (6.551 kilómetros y cinco estaciones en este último tramo). Hoy la línea tiene 21 estaciones y 23.609 kilómetros.',
    ],
    tips: [
      'Sus estaciones abrieron en cinco años distintos: 1970 (centro), 1978 y 1979 (norte) y 1980 y 1983 (sur). Una estación de 1980 o 1983 en esta línea suele estar al sur: de Centro Médico a Universidad.',
      'Tiene siete transbordos: Balderas (con la 1), Hidalgo (con la 2), Guerrero (con la B), La Raza (con la 5), Deportivo 18 de Marzo (con la 6), Centro Médico (con la 9) y Zapata (con la 12).',
      'Casi toda es subterránea. Indios Verdes, Potrero y Universidad son superficiales, y Copilco, Miguel Ángel de Quevedo, Viveros-Derechos Humanos y Zapata son de túnel profundo.',
      'Indios Verdes y Universidad están entre las diez estaciones más concurridas de la red; La Raza es la número 20. Si la pista de afluencia dice «muy alta» y la línea es la 3, empieza por ellas.',
    ],
  },
  '7': {
    terminals: 'El Rosario – Barranca del Muerto',
    summary:
      'La Línea 7, color naranja, une el norponiente con el sur-poniente de la ciudad: va de El Rosario a Barranca del Muerto, pasando por Tacuba, Polanco, Auditorio y Tacubaya. Casi todo su recorrido es en túnel profundo.',
    history: [
      'La Línea 7 abrió el 20 de diciembre de 1984 con un primer tramo de Tacuba a Auditorio: 4 estaciones y 5.424 kilómetros, según la cronología oficial del STC.',
      'En 1985 se amplió hacia el sur en dos etapas: el 23 de agosto llegó a Tacubaya (2 estaciones y 2.730 kilómetros) y el 19 de diciembre a Barranca del Muerto (4 estaciones y 5.040 kilómetros).',
      'El 29 de noviembre de 1988 se inauguró el tramo de El Rosario a Tacuba, de 5.590 kilómetros; con él la línea llegó a 14 estaciones y 18.784 kilómetros. La cronología cuenta cuatro estaciones en ese tramo, pero El Rosario ya funcionaba desde 1983 como parte de la Línea 6, por eso en el juego figura con ese año.',
    ],
    tips: [
      'Si la pista de año dice 1988, piensa en Aquiles Serdán, Camarones o Refinería. Con 1984: San Joaquín, Polanco o Auditorio. Con 1985: Constituyentes, San Pedro de los Pinos, San Antonio, Mixcoac o Barranca del Muerto.',
      'Casi toda la línea es de túnel profundo. La única estación superficial es El Rosario, así que si buscas «superficial» en la Línea 7 solo hay una opción.',
      'Tiene cuatro transbordos: El Rosario (con la 6), Tacuba (con la 2), Tacubaya (con la 1 y la 9) y Mixcoac (con la 12). Tacuba y Tacubaya figuran con 1970 porque esas estaciones abrieron con otras líneas.',
      'Recorre cuatro alcaldías: Azcapotzalco, Miguel Hidalgo, Álvaro Obregón y Benito Juárez. Tacubaya es la estación más concurrida de la línea.',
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
