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
      'La modernización integral de la Línea 1 concluyó el 16 de noviembre de 2025, cuando reabrió el tramo de Juanacatlán a Observatorio. Antes, el 23 de abril de ese año, había reabierto el tramo de Cuauhtémoc a Chapultepec.',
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
  '4': {
    terminals: 'Martín Carrera – Santa Anita',
    summary:
      'La Línea 4, color turquesa, es una de las más cortas de la red: va de Martín Carrera a Santa Anita y tiene varias estaciones elevadas sobre la calle.',
    history: [
      'La Línea 4 abrió el 29 de agosto de 1981 con el tramo de Candelaria a Martín Carrera, de 7.499 kilómetros, según la cronología oficial del STC.',
      'El 26 de mayo de 1982 se inauguró el tramo de Santa Anita a Candelaria, de 3.248 kilómetros. Con él la línea quedó en 10 estaciones y 10.747 kilómetros acumulados, que son los que tiene hoy.',
    ],
    tips: [
      'Casi toda la línea es de 1981 (Martín Carrera, Talismán, Bondojito, Consulado, Canal del Norte y Morelos) o de 1982 (Fray Servando, Jamaica y Santa Anita). La única excepción es Candelaria, con 1969.',
      'Es una buena línea para la pista de profundidad: Talismán, Bondojito, Canal del Norte y Fray Servando son elevadas, Consulado es superficial y las demás son subterráneas.',
      'Tiene seis transbordos de diez estaciones: Candelaria (con la 1), Consulado (con la 5), Jamaica (con la 9), Martín Carrera (con la 6), Morelos (con la B) y Santa Anita (con la 8).',
      'Recorre tres alcaldías: Gustavo A. Madero, Venustiano Carranza e Iztacalco. Martín Carrera es la estación más concurrida de la línea.',
      'Candelaria figura en el juego con 1969 porque esa estación abrió antes con la Línea 1; por eso, aunque el primer tramo de la 4 sea de 1981, ahí la pista de año marca otra fecha.',
    ],
  },
  '5': {
    terminals: 'Politécnico – Pantitlán',
    summary:
      'La Línea 5, color amarillo, va de Politécnico, en el norte, a Pantitlán, en el oriente, y termina en la estación más concurrida de toda la red.',
    history: [
      'La Línea 5 abrió el 19 de diciembre de 1981 con el tramo de Consulado a Pantitlán, de 9.154 kilómetros, según la cronología oficial del STC.',
      'Creció hacia el norte en 1982: el 1 de julio llegó a La Raza (3.088 kilómetros) y el 30 de agosto a Politécnico (3.433 kilómetros). Con esas ampliaciones la línea llegó a 13 estaciones y 15.675 kilómetros acumulados, los que tiene hoy.',
    ],
    tips: [
      'La línea tiene solo tres años distintos en el juego: 1981 (de Pantitlán a Consulado), 1982 (de Valle Gómez a Politécnico) y La Raza con 1978.',
      'Pantitlán es la estación más concurrida de la red (el número 1 en afluencia) y conecta con las líneas 1, 9 y A. Si la pista de afluencia dice «muy alta», empieza por ahí.',
      'Mezcla niveles: Aragón, Autobuses del Norte, Consulado, Eduardo Molina, Oceanía y Politécnico son superficiales; Hangares, Instituto del Petróleo, La Raza, Misterios, Pantitlán, Terminal Aérea y Valle Gómez son subterráneas.',
      'Sus cinco transbordos son Pantitlán (con la 1, la 9 y la A), Oceanía (con la B), Consulado (con la 4), La Raza (con la 3) e Instituto del Petróleo (con la 6).',
      'La Raza figura en el juego con 1978 porque esa estación abrió antes, con la Línea 3.',
    ],
  },
  '6': {
    terminals: 'El Rosario – Martín Carrera',
    summary:
      'La Línea 6, color rojo, recorre el norte de la ciudad de poniente a oriente: va de El Rosario, en Azcapotzalco, a Martín Carrera, en Gustavo A. Madero.',
    history: [
      'La Línea 6 abrió el 21 de diciembre de 1983 con el tramo de El Rosario a Instituto del Petróleo, de 9.264 kilómetros, según la cronología oficial del STC.',
      'El 8 de julio de 1986 se inauguró el tramo de Instituto del Petróleo a Martín Carrera, de 4.683 kilómetros. Con él la línea quedó en 11 estaciones y 13.947 kilómetros acumulados, los que tiene hoy.',
    ],
    tips: [
      'Si la pista de año dice 1983, piensa en El Rosario, Tezozómoc, UAM-Azcapotzalco, Ferrería/Arena Ciudad de México, Norte 45 o Vallejo. Con 1986: Lindavista o La Villa-Basílica.',
      'Casi toda es subterránea; la única estación superficial es El Rosario.',
      'Tiene cuatro transbordos: Deportivo 18 de Marzo (con la 3), El Rosario (con la 7), Instituto del Petróleo (con la 5) y Martín Carrera (con la 4).',
      'Solo pasa por dos alcaldías: Azcapotzalco y Gustavo A. Madero. Es una de las líneas con menos demarcaciones, lo que ayuda a descartar rápido con la pista de alcaldía.',
      'Tres de sus estaciones aparecen en el juego con años anteriores a la línea porque abrieron con otras: Deportivo 18 de Marzo (1979, Línea 3), Martín Carrera (1981, Línea 4) e Instituto del Petróleo (1982, Línea 5).',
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
  '8': {
    terminals: 'Garibaldi/Lagunilla – Constitución de 1917',
    summary:
      'La Línea 8, color verde, une el centro con el oriente de la ciudad: va de Garibaldi/Lagunilla a Constitución de 1917, en Iztapalapa, pasando por Bellas Artes, Salto del Agua y Chabacano.',
    history: [
      'La Línea 8 se inauguró el 20 de julio de 1994 en un solo tramo, de Garibaldi a Constitución de 1917, de 20.078 kilómetros, según la cronología oficial del STC. Es una de las líneas más largas de la red.',
      'No ha tenido más ampliaciones en la cronología oficial: hoy tiene las mismas 19 estaciones y 20.078 kilómetros con las que se inauguró.',
    ],
    tips: [
      'Casi toda la línea muestra 1994 en la pista de año. Si el año es 1994 y la estación está al oriente del centro, la Línea 8 es la mejor candidata.',
      'Constitución de 1917 es una de las estaciones más concurridas de la red (el número 3 en afluencia) y es la terminal oriente de la línea. Garibaldi/Lagunilla, en la otra punta, también figura con 1994.',
      'Tiene seis transbordos: Garibaldi/Lagunilla (con la B), Bellas Artes (con la 2), Salto del Agua (con la 1), Chabacano (con la 2 y la 9), Santa Anita (con la 4) y Atlalilco (con la 12).',
      'Combina estaciones subterráneas con un tramo superficial en el oriente: Aculco, Apatlaco, Constitución de 1917, Coyuya e Iztacalco son superficiales. Pasa por Cuauhtémoc, Venustiano Carranza, Iztacalco e Iztapalapa.',
      'En su trazo aprovecha estaciones que ya existían, por lo que cuatro de sus 19 estaciones figuran en el juego con años anteriores a 1994: Salto del Agua (1969), Bellas Artes y Chabacano (1970) y Santa Anita (1982).',
    ],
  },
  '9': {
    terminals: 'Tacubaya – Pantitlán',
    summary:
      'La Línea 9, color café, cruza la ciudad de poniente a oriente: va de Tacubaya a Pantitlán y combina tramos subterráneos, de túnel profundo y elevados.',
    history: [
      'La Línea 9 abrió el 26 de agosto de 1987 con el tramo de Pantitlán a Centro Médico, de 11.669 kilómetros, según la cronología oficial del STC.',
      'El 29 de agosto de 1988 se inauguró el tramo de Centro Médico a Tacubaya, de 3.706 kilómetros. Con él la línea quedó en 12 estaciones y 15.375 kilómetros acumulados, los que tiene hoy.',
    ],
    tips: [
      'Para la pista de año: Ciudad Deportiva, Lázaro Cárdenas, Mixiuhca, Puebla y Velódromo abrieron en 1987; Chilpancingo y Patriotismo, en 1988.',
      'Es la mejor línea para la pista de profundidad: Ciudad Deportiva, Puebla y Velódromo son elevadas; Patriotismo y Tacubaya son de túnel profundo; las demás son subterráneas.',
      'Tiene cinco transbordos: Tacubaya (con la 1 y la 7), Centro Médico (con la 3), Chabacano (con la 2 y la 8), Jamaica (con la 4) y Pantitlán (con la 1, la 5 y la A).',
      'Recorre Miguel Hidalgo, Cuauhtémoc, Iztacalco y Venustiano Carranza. Chilpancingo es una de las estaciones más concurridas (el número 17 en afluencia).',
      'Varias estaciones figuran en el juego con años anteriores porque abrieron con otras líneas: Chabacano y Tacubaya (1970), Centro Médico (1980) y Pantitlán (1981).',
    ],
  },
  'A': {
    terminals: 'Pantitlán – La Paz',
    summary:
      'La Línea A, color morado, une Pantitlán con La Paz, en el Estado de México, en un recorrido casi por completo superficial hacia el oriente.',
    history: [
      'La Línea A se inauguró el 12 de agosto de 1991 en un solo tramo, de Pantitlán a La Paz, de 17.192 kilómetros, según la cronología oficial del STC.',
      'Hoy tiene 10 estaciones y los mismos 17.192 kilómetros: la cronología oficial no registra ampliaciones posteriores.',
    ],
    tips: [
      'Todas las estaciones, salvo Pantitlán, abrieron en 1991. Si la pista de año dice 1991, la Línea A es la candidata evidente.',
      'Casi toda es superficial; la única subterránea es Pantitlán. Si la pista de profundidad dice «superficial» y el año es 1991, piensa en esta línea.',
      'Tiene un solo transbordo: Pantitlán, que conecta con las líneas 1, 5 y 9. Eso la hace fácil de reconocer en la pista de línea.',
      'Llega al Estado de México: La Paz, la terminal oriente, es de las estaciones más concurridas (la número 16 en afluencia). Santa Marta es la número 21.',
      'Pantitlán figura en el juego con 1981 porque esa estación abrió antes, con la Línea 5; por eso la pista de año de la terminal es distinta a la del resto de la línea.',
    ],
  },
  'B': {
    terminals: 'Buenavista – Ciudad Azteca',
    summary:
      'La Línea B, color gris, une el centro de la ciudad con el Estado de México: va de Buenavista a Ciudad Azteca, en Ecatepec, y es una de las más largas de la red.',
    history: [
      'La Línea B abrió el 15 de diciembre de 1999 con el tramo de Buenavista a Villa de Aragón, de 12.139 kilómetros, según la cronología oficial del STC.',
      'El 30 de noviembre de 2000 se inauguró el tramo de Villa de Aragón a Ciudad Azteca, de 11.583 kilómetros. Con él la línea quedó en 21 estaciones y 23.722 kilómetros acumulados, los que tiene hoy.',
    ],
    tips: [
      'La línea se parte en dos años: 1999 (de Buenavista a Villa de Aragón, incluida Lagunilla) y 2000 (de Plaza Aragón a Ciudad Azteca). Ciudad Azteca, Ecatepec, Impulsora, Múzquiz, Nezahualcóyotl, Olímpica, Plaza Aragón y Río de los Remedios son de 2000.',
      'Cruza el límite con el Estado de México: además de Cuauhtémoc, Venustiano Carranza y Gustavo A. Madero, llega a Ecatepec de Morelos y a Nezahualcóyotl.',
      'Para la pista de profundidad: Ricardo Flores Magón y Romero Rubio son elevadas; Buenavista, Lagunilla, Tepito, Garibaldi/Lagunilla, Guerrero, Morelos y San Lázaro son subterráneas; las demás son superficiales.',
      'Tiene cinco transbordos: Guerrero (con la 3), Garibaldi/Lagunilla (con la 8), Morelos (con la 4), Oceanía (con la 5) y San Lázaro (con la 1). Ciudad Azteca es la más concurrida de la línea después de Buenavista.',
      'Algunas estaciones figuran en el juego con años anteriores porque abrieron con otras líneas: San Lázaro (1969), Guerrero (1970), Morelos y Oceanía (1981) y Garibaldi/Lagunilla (1994).',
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
