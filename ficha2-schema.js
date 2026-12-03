/**
 * FICHA DE EVALUACIÓN PRELIMINAR DE TALUDES Y LADERAS, VERSIÓN 2.0 (DIGER Pereira · CARDER · Infraestructura)
 * ---------------------------------------------------------------------------------------------------------
 * ÚNICA fuente de la ficha 2.0. La usan: la app (app.js la dibuja), la demo (propuesta/index.html), Google
 * (apps-script/Schema.gs la trae pegada: la arma herramientas/armar_schema.py) y Cloudflare (worker.mjs).
 *
 * CONVIVE con la ficha 1.0 (ficha-schema.js): las visitas viejas, los borradores viejos y los celulares que no se han
 * actualizado siguen con la 1.0. Cada ficha 2.0 viaja con version_ficha = 'Ficha 2.0' y el servidor la guarda en columnas
 * NUEVAS de VISITAS (nunca quita ni corre las de la 1.0; ver el final de Schema.gs).
 *
 * Evaluación RÁPIDA y preliminar, guiada por RUTAS: lo primero es "¿Qué encontró?" (campo hallazgo) y cada respuesta lleva
 * a sus propias preguntas. hay_movimiento (Sí/No, la columna de siempre que cuentan los tableros) se llena sola al enviar.
 * Tipos: unica · multiple · numero · texto · textarea · fecha_hora · municipio · gps · fotos · responsables ·
 *   ruta (tarjetas grandes) · calculado (lo llena el sistema) · prioridad (sugerida + final + justificación).
 * Propiedades: requerido, opciones, descripciones{op}, dibujos{op}, detalles{op: {id, etiqueta}}, exclusivas[], unidad,
 *   ayuda, soloSi (objeto o lista: todas se cumplen), criticidad, auto (lo llena la ubicación), max, entero.
 */
(function (raiz) {
  const VERSION = '2.0';
  // Lo que se guarda en VERSION_FICHA. Con letras a propósito: la hoja está en español y un "2.0" lo convertiría en el número 20.
  const MARCA = 'Ficha 2.0';
  /** ¿La ficha (de la app, de la hoja o de JSON_FICHA) es 2.0? Las viejas no traen marca. */
  const esFicha2 = (f) => !!f && String(f.version_ficha || '').trim() === MARCA;
  const OTRO = (id, etq) => ({ 'Otro': { id: id, etiqueta: etq || '¿Cuál?', tipo: 'texto', requerido: true } });
  const R_MOV = 'Movimiento en masa', R_INE = 'Inestabilidad sin movimiento', R_NO = 'Sin inestabilidad del terreno';
  const RUTA = 'hallazgo';
  const EN_TERRENO = { campo: RUTA, valores: [R_MOV, R_INE] };
  const SI_MOV = { campo: RUTA, valor: R_MOV };
  const SI_INE = { campo: RUTA, valor: R_INE };
  const SI_NO = { campo: RUTA, valor: R_NO };
  const MEDIDO = [SI_MOV, { campo: 'forma_magnitud', valor: 'Medidas aproximadas en campo' }];
  const BANDERA_VIVIENDA = 'Vivienda habitada con daño estructural severo o grietas que avanzan';
  // Abertura de grietas: escala de la guía FRM (moderada 5–20 mm; crítica > 20 mm o escalón > 10 cm). La misma en las dos rutas.
  const GRIETA = ['Fisura (menos de 5 mm)', 'Abierta (5 a 20 mm)', 'Muy abierta (más de 20 mm) o con escalón de más de 10 cm', 'No hay grietas'];

  const FICHA2 = {
    version: VERSION,
    entidad: 'DIGER PEREIRA',
    titulo: 'FORMATO DE EVALUACIÓN PRELIMINAR DE INESTABILIDAD DE TALUDES Y LADERAS',
    rutas: { movimiento: R_MOV, inestabilidad: R_INE, ninguna: R_NO },
    campoRuta: RUTA,
    alcance:
      'Evaluación preliminar mediante inspección visual. Las dimensiones son aproximadas. No sustituye un estudio geotécnico. ' +
      'La prioridad sugerida resulta de la calificación de amenaza y exposición; la prioridad final es criterio del evaluador.',
    referencias: [
      'Varnes (1978); Cruden y Varnes (1996). Landslide types and processes. TRB Special Report 247.',
      'WP/WLI (1993). A suggested method for describing the activity of a landslide. Bulletin IAEG 47.',
      'Servicio Geológico Colombiano (2017). Clasificación de movimientos en masa y su distribución en terrenos geológicos de Colombia.'
    ],

    secciones: [
      // ------------------------------------------------------------------ 1
      { id: 's1', numero: '1', titulo: 'IDENTIFICACIÓN', corto: 'Sitio',
        // La ubicación va primero: el GPS se toma solo al abrir la ficha (el evaluador siempre está en el sitio; Daniel, 02/12/2026); se puede marcar en el mapa o escribir: la coordenada de la
        // solicitud casi nunca es la verdadera (Daniel, 02/12/2026) y solo se muestra como referencia. Con la ubicación
        // se llenan solos el municipio, la zona y el barrio o vereda (ver ubicacionDe). El evaluador NO se pide:
        // el responsable 1 del cierre es quien tiene la sesión abierta.
        campos: [
          { id: 'codigo_evaluacion', etiqueta: 'Código de evaluación', tipo: 'texto', soloLectura: true },
          { id: 'coordenadas', etiqueta: 'Ubicación', tipo: 'gps', requerido: true,
            ayuda: 'Con ella se llenan el municipio, la zona y el barrio o vereda.' },
          { id: 'municipio', etiqueta: 'Municipio', tipo: 'municipio', requerido: true, auto: true,
            opciones: ['Apía', 'Balboa', 'Belén de Umbría', 'Dosquebradas', 'Guática', 'La Celia', 'La Virginia', 'Marsella', 'Mistrató', 'Pereira', 'Pueblo Rico', 'Quinchía', 'Santa Rosa de Cabal', 'Santuario'] },
          { id: 'zona', etiqueta: 'Zona', tipo: 'unica', requerido: true, auto: true, opciones: ['Urbana', 'Rural'] },
          { id: 'barrio_vereda', etiqueta: 'Barrio / vereda', tipo: 'texto', requerido: true, auto: true },
          { id: 'direccion_referencia', etiqueta: 'Dirección o referencia', tipo: 'texto', requerido: true },
          { id: 'fecha_hora_visita', etiqueta: 'Fecha y hora de la visita', tipo: 'fecha_hora', requerido: true }
        ] },

      // ------------------------------------------------------------------ 2
      { id: 's2', numero: '2', titulo: '¿QUÉ SE ENCONTRÓ?', corto: 'Hallazgo',
        campos: [
          { id: RUTA, etiqueta: '¿Qué encontró en el sitio?', tipo: 'ruta', requerido: true,
            opciones: [R_MOV, R_INE, R_NO],
            dibujos: { [R_MOV]: 'ruta-mov', [R_INE]: 'ruta-ine', [R_NO]: 'ruta-no' },
            descripciones: {
              [R_MOV]: 'El terreno ya se movió: hay material desplazado (deslizamiento, caída, flujo).',
              [R_INE]: 'Aún no se desplaza material, pero hay señales: grietas, hundimientos, abombamientos, muros o árboles que se inclinan.',
              [R_NO]: 'El problema es de otro tipo (estructural, aguas, árbol…). Se registra.'
            } },
          { id: 'hallazgo_sin_movimiento', etiqueta: '¿Qué tipo de problema es?', tipo: 'unica', requerido: true, soloSi: SI_NO,
            opciones: ['Daño estructural de la edificación', 'Drenaje o alcantarillado', 'Erosión superficial', 'Socavación de cauce', 'Árbol en riesgo', 'Otro'],
            detalles: OTRO('hallazgo_otro') }
        ] },

      // ------------------------------------------------------------------ 3
      { id: 's3', numero: '3', titulo: 'EL TALUD', corto: 'Talud', soloSi: EN_TERRENO,
        campos: [
          { id: 'tipo_talud', etiqueta: 'Tipo de talud', tipo: 'unica', requerido: true,
            opciones: ['Ladera natural', 'Corte', 'Relleno (lleno)', 'Corte y relleno'] },
          { id: 'material', etiqueta: 'Material', tipo: 'multiple', requerido: true,
            opciones: ['Roca', 'Suelo residual', 'Cenizas volcánicas', 'Flujo de lodo (Fm. Pereira)', 'Coluvión', 'Aluvial', 'Lleno antrópico', 'Otro'],
            detalles: OTRO('material_otro', '¿Cuál material?') },
          { id: 'altura_talud_m', etiqueta: 'Altura aproximada', tipo: 'numero', unidad: 'm', requerido: true, criticidad: 'A1', max: 300 },
          { id: 'pendiente', etiqueta: 'Inclinación', tipo: 'unica', requerido: true, dibujos: { 'Baja': 'pend-baja', 'Media': 'pend-media', 'Alta': 'pend-alta' },
            opciones: ['Baja', 'Media', 'Alta'],
            descripciones: { 'Baja': 'Se camina sin dificultad (< 15°)', 'Media': 'Se sube con las manos (15°–45°)', 'Alta': 'No se sube caminando (> 45°)' } },
          { id: 'cobertura', etiqueta: 'Cobertura', tipo: 'unica', requerido: true,
            opciones: ['Árboles o arbustos', 'Pasto o cultivo', 'Suelo desnudo', 'Concreto o pavimento'] },
          { id: 'agua', etiqueta: 'Agua', tipo: 'multiple', requerido: true,
            opciones: ['Seco', 'Húmedo', 'Saturado', 'Surgencias o filtraciones', 'Encharcamientos arriba', 'Escorrentía sin manejo', 'Fuga de tubería', 'Quebrada al pie'],
            descripciones: { 'Seco': 'Sin humedad al tacto', 'Húmedo': 'Humedece la mano, sin agua libre', 'Saturado': 'Suelta agua al apretar',
              'Surgencias o filtraciones': 'Goteo o brote continuo de agua' },
            exclusivas: ['Seco'], ayuda: 'Marque todo lo que vea.' },
          { id: 'obras', etiqueta: 'Obras (muros, gaviones, cunetas, drenes)', tipo: 'unica', requerido: true,
            opciones: ['No hay', 'Hay y funcionan', 'Hay pero dañadas'] }
        ] },

      // ------------------------------------------------------------------ 4 (ruta movimiento)
      { id: 's4m', numero: '4', titulo: 'EL MOVIMIENTO', corto: 'Movimiento', soloSi: SI_MOV,
        campos: [
          { id: 'mecanismo', etiqueta: '¿Cómo se movió?', tipo: 'unica', requerido: true, criticidad: 'A4',
            opciones: ['Caída', 'Volcamiento', 'Deslizamiento rotacional', 'Deslizamiento traslacional', 'Flujo', 'Reptación', 'Complejo', 'No determinado'],
            dibujos: { 'Caída': 'caida', 'Volcamiento': 'volcamiento', 'Deslizamiento rotacional': 'rotacional', 'Deslizamiento traslacional': 'traslacional',
              'Flujo': 'flujo', 'Reptación': 'reptacion', 'Complejo': 'complejo', 'No determinado': 'nd' },
            descripciones: {
              'Caída': 'Bloques que caen o ruedan', 'Volcamiento': 'Bloques que se voltean hacia adelante', 'Deslizamiento rotacional': 'Falla curva; la masa se hunde y gira',
              'Deslizamiento traslacional': 'Falla plana y poco profunda', 'Flujo': 'Lodo o detritos que corren', 'Reptación': 'Movimiento muy lento; árboles y postes torcidos',
              'Complejo': 'Varios tipos a la vez', 'No determinado': 'No se distingue'
            } },
          { id: 'estado_actividad', etiqueta: '¿Se sigue moviendo?', tipo: 'unica', requerido: true, criticidad: 'A2',
            opciones: ['Activo', 'Reactivado', 'Suspendido', 'Latente', 'Inactivo', 'Estabilizado'],
            descripciones: {
              'Activo': 'Se mueve ahora: grietas abiertas y limpias, material fresco',
              'Reactivado': 'Volvió a moverse después de estar quieto',
              'Suspendido': 'Se movió en el último año; hoy está quieto',
              'Latente': 'Quieto, pero las causas siguen y puede volver a moverse',
              'Inactivo': 'Quieto desde hace tiempo; bordes suavizados o con vegetación',
              'Estabilizado': 'Detenido por obras que funcionan (muros, drenajes, anclajes)'
            } },
          { id: 'avance', etiqueta: '¿Hacia dónde avanza?', tipo: 'unica', requerido: true, criticidad: 'A3',
            opciones: ['Hacia arriba', 'Hacia abajo', 'Hacia los lados', 'No avanza', 'No se sabe'],
            descripciones: {
              'Hacia arriba': 'Retrocede hacia la corona: amenaza lo que está arriba',
              'Hacia abajo': 'Avanza hacia el pie: amenaza lo que está abajo',
              'Hacia los lados': 'Se ensancha por los flancos',
              'No avanza': 'Confinado o disminuyendo',
              'No se sabe': 'No hay cómo saberlo en la visita'
            } },
          { id: 'senales_avance', etiqueta: '¿Hay señales de que puede seguir moviéndose?', tipo: 'multiple', requerido: true, criticidad: 'A3',
            opciones: ['Grietas arriba del movimiento', 'Bloques o rocas sueltas', 'Árboles o postes inclinados', 'Sigue cayendo material', 'Ninguna'],
            exclusivas: ['Ninguna'] },
          { id: 'grieta_abertura_mov', etiqueta: 'La grieta más abierta', tipo: 'unica', requerido: true, criticidad: 'A3',
            soloSi: [SI_MOV, { campo: 'senales_avance', contiene: ['Grietas arriba del movimiento'] }],
            opciones: [GRIETA[0], GRIETA[1], GRIETA[2]] },
          { id: 'forma_magnitud', etiqueta: 'Tamaño', tipo: 'unica', requerido: true, criticidad: 'A1',
            opciones: ['Medidas aproximadas en campo', 'Estimación visual'],
            descripciones: { 'Medidas aproximadas en campo': 'Cinta, distanciómetro o pasos', 'Estimación visual': 'Si no hay acceso o hay peligro' } },
          { id: 'dim_longitud_m', etiqueta: 'Largo aproximado (corona a punta)', tipo: 'numero', unidad: 'm', requerido: true, soloSi: MEDIDO, max: 3000 },
          { id: 'dim_ancho_m', etiqueta: 'Ancho aproximado', tipo: 'numero', unidad: 'm', requerido: true, soloSi: MEDIDO, max: 2000 },
          { id: 'dim_profundidad_m', etiqueta: 'Profundidad aproximada', tipo: 'numero', unidad: 'm', requerido: true, soloSi: MEDIDO, max: 100,
            ayuda: 'Inferida de la altura del escarpe o del material expuesto.' },
          { id: 'volumen_m3', etiqueta: 'Volumen aproximado', tipo: 'calculado', soloSi: MEDIDO },
          { id: 'volumen_clase', etiqueta: 'Volumen estimado', tipo: 'unica', requerido: true, soloSi: [SI_MOV, { campo: 'forma_magnitud', valor: 'Estimación visual' }],
            opciones: ['Menor de 10 m³', '10 a 100 m³', '100 a 1.000 m³', 'Mayor de 1.000 m³'],
            descripciones: { 'Menor de 10 m³': 'Hasta 1 volqueta: tapa un andén', '10 a 100 m³': '2 a 15 volquetas: tapa un carril o un patio',
              '100 a 1.000 m³': '15 a 150 volquetas: alcanza varias casas o cierra una vía', 'Mayor de 1.000 m³': 'Más de 150 volquetas: una manzana o una ladera' } }
        ] },

      // ------------------------------------------------------------------ 4 (ruta inestabilidad)
      { id: 's4i', numero: '4', titulo: 'LAS SEÑALES DE INESTABILIDAD', corto: 'Señales', soloSi: SI_INE,
        ayuda: 'No se ha desplazado material: se registra lo que se ve.',
        campos: [
          { id: 'senales', etiqueta: '¿Qué señales hay?', tipo: 'multiple', requerido: true,
            opciones: ['Grietas en el terreno', 'Grietas o fisuras en viviendas', 'Grietas en vías o andenes', 'Hundimiento o asentamiento', 'Abombamiento al pie',
              'Muro de contención agrietado o desplomado', 'Árboles, postes o cercas inclinados', 'Puertas o ventanas que se traban', 'Humedades o surgencias nuevas', 'Otra'],
            detalles: { 'Otra': { id: 'senales_otra', etiqueta: '¿Cuál señal?', tipo: 'texto', requerido: true } }, criticidad: 'A3' },
          { id: 'grieta_abertura', etiqueta: 'La grieta más abierta', tipo: 'unica', requerido: true,
            opciones: GRIETA, criticidad: 'A3' },
          { id: 'extension', etiqueta: '¿Hasta dónde llegan las señales?', tipo: 'unica', requerido: true, criticidad: 'A1',
            opciones: ['Un punto (menos de 5 m)', 'Un lote o una vivienda', 'Varias viviendas o un tramo de vía', 'Una manzana o una ladera'] },
          { id: 'evolucion', etiqueta: '¿Están creciendo?', tipo: 'unica', requerido: true, criticidad: 'A2',
            opciones: ['Sí, crecen', 'Se ven recientes', 'Son antiguas, sin cambios', 'No se sabe'],
            descripciones: { 'Sí, crecen': 'Lo muestran testigos o lo reporta la comunidad', 'Se ven recientes': 'Bordes frescos, sin vegetación',
              'Son antiguas, sin cambios': 'Bordes redondeados o con vegetación', 'No se sabe': 'Sin información' } }
        ] },

      // ------------------------------------------------------------------ 5
      { id: 's5', numero: '5', titulo: '¿QUÉ LO PROVOCA?', corto: 'Causas', soloSi: EN_TERRENO,
        campos: [
          { id: 'detonantes', etiqueta: '¿Qué está provocando o empeorando el problema?', tipo: 'multiple', requerido: true, criticidad: 'A3',
            ayuda: 'Marque lo que vea en el sitio. Ej.: una tubería rota que moja el talud, o una casa construida en el borde.',
            opciones: ['Lluvias', 'Agua de tuberías, alcantarillado o techos', 'Corte o excavación al pie del talud', 'Relleno, construcción o escombros en la parte de arriba',
              'Quebrada que socava el pie', 'Tala o quema de vegetación', 'Sismo', 'No se identifica', 'Otro'],
            exclusivas: ['No se identifica'], detalles: OTRO('detonantes_otro') }
        ] },
      // ------------------------------------------------------------------ 6
      { id: 's6', numero: '6', titulo: '¿QUÉ ESTÁ EXPUESTO?', corto: 'Expuestos', soloSi: EN_TERRENO,
        ayuda: 'Lo que está encima, en la parte de arriba (hasta una altura del talud) o al pie (hasta dos alturas).',
        campos: [
          { id: 'expuestos', etiqueta: 'Elementos expuestos', tipo: 'multiple', requerido: true, criticidad: 'Exposición',
            opciones: ['Ninguno', 'Viviendas habitadas', 'Escuela, centro de salud o similar', 'Vía principal o única vía', 'Vía secundaria', 'Vía o escalera peatonal',
              'Redes de servicios', 'Casas deshabitadas o lotes', 'Quebrada (posible represamiento)', 'Cultivos', 'Otro'],
            exclusivas: ['Ninguno'], detalles: OTRO('expuestos_otro') },
          { id: 'viviendas_n', etiqueta: '¿Cuántas viviendas habitadas?', tipo: 'numero', unidad: 'No.', requerido: true, entero: true, max: 500,
            soloSi: { campo: 'expuestos', contiene: ['Viviendas habitadas'] } },
          { id: 'distancia_minima_m', etiqueta: 'Distancia a lo más cercano', tipo: 'numero', unidad: 'm', requerido: true, max: 2000,
            soloSi: { campo: 'expuestos', distintoDe: 'Ninguno' } },
          // 'dano_actual' y no 'afectacion': la ficha 1.0 ya tiene una columna AFECTACION con otras palabras (Moderada, Severa…).
          { id: 'dano_actual', etiqueta: 'Daño actual en viviendas, vías o redes', tipo: 'unica', requerido: true, soloSi: { campo: 'expuestos', distintoDe: 'Ninguno' },
            opciones: ['Ninguno', 'Leve', 'Moderado', 'Severo', 'Colapso'],
            descripciones: { 'Leve': 'Fisuras finas (< 1 mm)', 'Moderado': 'Fisuras de 1 a 5 mm o redes dañadas', 'Severo': 'Grietas > 5 mm o desplomes; inhabitable o intransitable', 'Colapso': 'Pérdida total o parcial' } }
        ] },
      // ------------------------------------------------------------------ 7
      { id: 's7', numero: '7', titulo: 'PRIORIDAD', corto: 'Prioridad', soloSi: EN_TERRENO,
        campos: [
          { id: 'banderas', etiqueta: 'Condiciones de alerta inmediata', tipo: 'multiple', requerido: true,
            ayuda: 'Si ve alguna, la prioridad sugerida pasa a CRÍTICA. Si no ve ninguna, marque "Ninguna".',
            opciones: ['Ninguna', BANDERA_VIVIENDA, 'Masa o bloque a punto de caer sobre casas, personas o una vía en uso', 'Quebrada obstruida (riesgo de represamiento)'],
            exclusivas: ['Ninguna'] },
          { id: 'valoracion', etiqueta: 'Calificación del sistema', tipo: 'calculado' },
          { id: 'prioridad', etiqueta: 'Prioridad final', tipo: 'prioridad', requerido: true,
            opciones: ['BAJA', 'MEDIA', 'ALTA', 'CRÍTICA'],
            // Sin descripción a propósito (Daniel, 03/12/2026): textos como "72 horas o menos" comprometen a la Alcaldía
            // con plazos que no siempre puede cumplir. Solo BAJA, MEDIA, ALTA, CRÍTICA.
            destacado: true,
            justificacion: { motivos: ['Información de la comunidad', 'Obra que reduce la amenaza', 'Evidencia no contemplada', 'Lluvias recientes o pronosticadas', 'Población vulnerable', 'Otra'], minimo: 30 } }
        ] },

      // ------------------------------------------------------------------ 8
      { id: 's8', numero: '8', titulo: 'RECOMENDACIONES Y REGISTRO', corto: 'Cierre',
        campos: [
          { id: 'acciones', etiqueta: 'Acciones recomendadas', tipo: 'multiple', requerido: true, soloSi: EN_TERRENO,
            ayuda: 'Vienen marcadas las que sugiere lo registrado en los pasos anteriores. Quite o agregue las que correspondan.',
            opciones: ['Monitoreo', 'Testigos de grietas', 'Manejo de aguas', 'Reparar redes', 'Suspender cortes, llenos o vertimientos', 'Retirar sobrecarga o material suelto',
              'Revegetalización', 'Revisar el cauce aguas abajo', 'Restringir acceso y señalizar', 'Evacuación preventiva', 'Evacuación total', 'Estudio geotécnico',
              'Remitir a otra entidad', 'Otro'],
            detalles: { 'Remitir a otra entidad': { id: 'remision_entidad', etiqueta: '¿A qué entidad?', tipo: 'texto', requerido: true }, 'Otro': { id: 'acciones_otro', etiqueta: '¿Cuál?', tipo: 'texto', requerido: true } } },
          { id: 'concepto_campo', etiqueta: 'Concepto técnico', tipo: 'textarea', requerido: true, ayuda: 'Breve: qué pasa, por qué y qué se recomienda.' },
          { id: 'fotos', etiqueta: 'Fotos', tipo: 'fotos', requerido: true, minimo: 1, maximo: 8, maxArchivos: 8, ayuda: 'Mínimo 1 y máximo 8.' },
          { id: 'observaciones_adicionales', etiqueta: 'Observaciones', tipo: 'textarea' },
          { id: 'responsables', etiqueta: 'Responsables', tipo: 'responsables', requerido: true,
            ayuda: 'El responsable 1 es quien tiene la sesión abierta: se llena solo. Agregue a quien lo acompañó.' }
        ] }
    ],

    // Lo que no se pregunta pero se GUARDA (columnas nuevas de VISITAS). Lo llena prepararEnvio() al enviar.
    guardado: [
      { id: 'version_ficha', etiqueta: 'Versión de la ficha', tipo: 'texto' },
      { id: 'fuente_ubicacion', etiqueta: 'De dónde salió la ubicación', tipo: 'texto' },
      { id: 'prioridad_sugerida', etiqueta: 'Prioridad sugerida por el sistema', tipo: 'texto' },
      { id: 'puntos_amenaza', etiqueta: 'Puntos de amenaza (4 a 16)', tipo: 'numero' },
      { id: 'amenaza', etiqueta: 'Amenaza', tipo: 'texto' },
      { id: 'exposicion', etiqueta: 'Exposición (0 a 4)', tipo: 'numero' },
      { id: 'justificacion_motivo', etiqueta: 'Motivo del cambio de prioridad', tipo: 'texto' },
      { id: 'justificacion_texto', etiqueta: 'Explicación del cambio de prioridad', tipo: 'texto' }
    ],

    // Solo CARDER, OPCIONAL y de UNA sola página (Daniel, 02/12/2026): foto del acta de visita que llenan en papel en campo. La app la pone en el paso 9,
    // después de las fotos, y la ficha la muestra como anexo a página completa. Se guarda como documento: en gris,
    // 1600 px y JPEG bajo (~200 KB), legible pero liviana. Columna propia ACTA_VISITA_URLS (armar_schema.py).
    actaCarder: { id: 'acta_visita', etiqueta: 'Acta de visita', tipo: 'fotos', requerido: false, maximo: 1, maxArchivos: 1,
      documento: { ancho: 1600, calidad: 0.5 },
      ayuda: 'Tómele foto al acta de visita: de frente, con buena luz y que salga entera.' }
  };

  // ---------------------------------------------------------------- CRITICIDAD
  const NIVELES = ['BAJA', 'MEDIA', 'ALTA', 'CRÍTICA'];
  const MATRIZ = {
    'Baja': ['BAJA', 'BAJA', 'BAJA', 'MEDIA', 'MEDIA'],
    'Media': ['BAJA', 'BAJA', 'MEDIA', 'MEDIA', 'ALTA'],
    'Alta': ['MEDIA', 'MEDIA', 'ALTA', 'ALTA', 'ALTA'],
    'Muy alta': ['MEDIA', 'ALTA', 'ALTA', 'CRÍTICA', 'CRÍTICA']
  };
  const ACTIVIDAD = { 'Activo': 4, 'Reactivado': 4, 'Suspendido': 3, 'Latente': 2, 'Inactivo': 1, 'Estabilizado': 1 };
  // Forma del volumen según el tipo (guía FRM; Cruden y Varnes 1996): losa rectangular para el traslacional,
  // semielipsoide (π/6·L·A·P) para el rotacional y los demás. El evaluador solo da largo, ancho y profundidad.
  const FORMA_VOLUMEN = { 'Deslizamiento traslacional': ['rectangular', 1] };
  const SEMIELIPSOIDE = ['semielipsoide', Math.PI / 6];
  const AVANZA = ['Hacia arriba', 'Hacia abajo', 'Hacia los lados'];
  const EVOLUCION = { 'Sí, crecen': 3, 'Se ven recientes': 2, 'No se sabe': 2, 'Son antiguas, sin cambios': 1 };   // tope 3: aún no hay masa desplazada
  const EXTENSION = { 'Un punto (menos de 5 m)': 1, 'Un lote o una vivienda': 2, 'Varias viviendas o un tramo de vía': 3, 'Una manzana o una ladera': 4 };
  const VEL = { 'Caída': 4, 'Volcamiento': 4, 'Flujo': 4, 'Deslizamiento traslacional': 3, 'Complejo': 3, 'No determinado': 3, 'Deslizamiento rotacional': 2, 'Reptación': 1 };
  const EXPOSICION = { 'Viviendas habitadas': 3, 'Escuela, centro de salud o similar': 4, 'Vía principal o única vía': 3, 'Vía secundaria': 2, 'Redes de servicios': 2,
    'Casas deshabitadas o lotes': 2, 'Vía o escalera peatonal': 1, 'Quebrada (posible represamiento)': 1, 'Cultivos': 1, 'Otro': 1 };
  const VOLUMENES = ['Menor de 10 m³', '10 a 100 m³', '100 a 1.000 m³', 'Mayor de 1.000 m³'];
  const clase = (v, cortes) => 1 + cortes.filter((c) => v >= c).length;
  const lista = (x) => Array.isArray(x) ? x : (x ? [x] : []);
  const tiene = (x, ...ops) => lista(x).some((v) => ops.includes(v));
  const num = (x) => { const v = parseFloat(limpiarNumero(x)); return v > 0 ? v : null; };

  function calcularCriticidad(r) {
    const out = { factores: {}, indicios: [], advertencias: [] };
    if (!r[RUTA]) return out;
    if (r[RUTA] === R_NO) return Object.assign(out, { sugerida: 'SIN PRIORIDAD' });
    const ine = r[RUTA] === R_INE;
    const h = num(r.altura_talud_m);
    // A1 magnitud
    let a1 = 0; const porque = [];
    if (ine) {
      if (EXTENSION[r.extension]) { a1 = EXTENSION[r.extension]; porque.push('señales en ' + r.extension.toLowerCase()); }
    } else if (r.forma_magnitud === 'Medidas aproximadas en campo') {
      const L = num(r.dim_longitud_m), W = num(r.dim_ancho_m), D = num(r.dim_profundidad_m);
      const [forma, factor] = FORMA_VOLUMEN[r.mecanismo] || SEMIELIPSOIDE;
      out.formaVolumen = forma;
      out.volumen = L && W && D ? factor * L * W * D : null;
      if (out.volumen) { a1 = clase(out.volumen, [10, 100, 1000]); porque.push('≈ ' + Math.round(out.volumen).toLocaleString('es-CO') + ' m³'); }
    } else if (r.volumen_clase) { a1 = 1 + VOLUMENES.indexOf(r.volumen_clase); porque.push(r.volumen_clase); }
    if (h) { const ch = clase(h, [3, 6, 15]); porque.push('talud de ' + h + ' m'); a1 = Math.max(a1, ch); }
    out.factores.A1 = { pts: a1, porque: porque.join(' · ') };
    // A2 actividad
    const a2 = ine ? (EVOLUCION[r.evolucion] || 0) : (ACTIVIDAD[r.estado_actividad] || 0);
    out.factores.A2 = { pts: a2, porque: ine ? (r.evolucion || '') : (r.estado_actividad || '') };
    // A3 indicios (salen de las respuestas)
    const ind = ine ? [
      ['grietas en el terreno', tiene(r.senales, 'Grietas en el terreno')],
      ['grietas muy abiertas o con escalón', r.grieta_abertura === GRIETA[2]],
      ['abombamiento al pie', tiene(r.senales, 'Abombamiento al pie')],
      ['muro de contención agrietado o desplomado', tiene(r.senales, 'Muro de contención agrietado o desplomado') || r.obras === 'Hay pero dañadas'],
      ['árboles o postes inclinados', tiene(r.senales, 'Árboles, postes o cercas inclinados')]
    ] : [
      ['grietas arriba del movimiento', tiene(r.senales_avance, 'Grietas arriba del movimiento')],
      ['grietas muy abiertas o con escalón', tiene(r.senales_avance, 'Grietas arriba del movimiento') && r.grieta_abertura_mov === GRIETA[2]],
      ['avanza ' + String(r.avance || '').toLowerCase(), AVANZA.includes(r.avance)],
      ['bloques sueltos o árboles inclinados', tiene(r.senales_avance, 'Bloques o rocas sueltas', 'Árboles o postes inclinados')],
      ['sigue cayendo material', tiene(r.senales_avance, 'Sigue cayendo material')],
      ['obras dañadas', r.obras === 'Hay pero dañadas']
    ];
    ind.push(['agua en el talud', tiene(r.agua, 'Saturado', 'Surgencias o filtraciones', 'Encharcamientos arriba')]);
    ind.push(['aguas sin manejo', tiene(r.agua, 'Escorrentía sin manejo', 'Fuga de tubería') || tiene(r.detonantes, 'Agua de tuberías, alcantarillado o techos')]);
    ind.push(['corte o socavación al pie', tiene(r.detonantes, 'Corte o excavación al pie del talud', 'Quebrada que socava el pie')]);
    ind.push(['sobrecarga arriba', tiene(r.detonantes, 'Relleno, construcción o escombros en la parte de arriba')]);
    ind.push(['inclinación alta sin cobertura', r.pendiente === 'Alta' && r.cobertura === 'Suelo desnudo']);
    out.indicios = ind.filter((x) => x[1]).map((x) => x[0]);
    const k = out.indicios.length;
    const a3 = k === 0 ? 1 : k === 1 ? 2 : k <= 3 ? 3 : 4;
    out.factores.A3 = { pts: a3, porque: k + (k === 1 ? ' señal' : ' señales') };
    // A4 velocidad esperada
    const a4 = ine ? 3 : (VEL[r.mecanismo] || 0);
    out.factores.A4 = { pts: a4, porque: ine ? 'sin movimiento definido (valor medio)' : (r.mecanismo || '') };
    out.puntos = a1 + a2 + a3 + a4;
    out.amenaza = out.puntos <= 8 ? 'Baja' : out.puntos <= 11 ? 'Media' : out.puntos <= 13 ? 'Alta' : 'Muy alta';
    // Exposición (lo que no aplica no cuenta: con "Ninguno" expuesto la distancia y el daño no se miran)
    const hayExpuestos = lista(r.expuestos).length > 0 && !tiene(r.expuestos, 'Ninguno');
    const dist = hayExpuestos ? num(r.distancia_minima_m) : null;
    const dano = hayExpuestos ? r.dano_actual : '';
    let e = 0, pe = 'nada expuesto';
    lista(r.expuestos).forEach((x) => { if ((EXPOSICION[x] || 0) > e) { e = EXPOSICION[x]; pe = x.toLowerCase(); } });
    if (tiene(r.expuestos, 'Viviendas habitadas') && (num(r.viviendas_n) || 0) >= 3 && e < 4) e = 4;
    if (tiene(r.expuestos, 'Viviendas habitadas') && num(r.viviendas_n)) pe = num(r.viviendas_n) + (num(r.viviendas_n) === 1 ? ' vivienda habitada' : ' viviendas habitadas');
    if (e > 0 && e < 4 && tiene(dano, 'Severo', 'Colapso')) { e += 1; pe += ' con daño ' + dano.toLowerCase(); }
    if (dist && e > 0) pe += ' a ' + dist + ' m';
    out.exposicion = e; out.porqueExposicion = pe;
    // Banderas y sugerencia
    out.banderas = lista(r.banderas).filter((b) => b !== 'Ninguna');
    const completo = a1 && a2 && a4 && lista(r.expuestos).length;
    out.sugerida = out.banderas.length ? 'CRÍTICA' : completo ? MATRIZ[out.amenaza][e] : null;
    // Coherencia (no bloquea)
    if (!ine && a2 && a2 <= 2 && tiene(r.senales_avance, 'Sigue cayendo material')) out.advertencias.push('Sigue cayendo material, pero el movimiento está marcado como quieto: ¿está activo?');
    if (!ine && a2 === 1 && k >= 3) out.advertencias.push('Movimiento ' + r.estado_actividad.toLowerCase() + ' con ' + k + ' señales de reactivación: ¿es latente?');
    if (!ine && a2 && a2 <= 2 && AVANZA.includes(r.avance)) out.advertencias.push('Marcó que avanza ' + r.avance.toLowerCase() + ', pero el movimiento está marcado como quieto: ¿está activo?');
    if (!ine && r.estado_actividad === 'Estabilizado' && r.obras && r.obras !== 'Hay y funcionan') out.advertencias.push('Marcó estabilizado por obras, pero en el talud las obras no están como "Hay y funcionan".');
    if (ine && r.grieta_abertura === 'No hay grietas' && tiene(r.senales, 'Grietas en el terreno', 'Grietas o fisuras en viviendas', 'Grietas en vías o andenes')) out.advertencias.push('Marcó grietas en las señales pero "No hay grietas" en la abertura.');
    if (tiene(r.expuestos, 'Viviendas habitadas') && String(r.viviendas_n == null ? '' : r.viviendas_n).trim() !== '' && +limpiarNumero(r.viviendas_n) === 0) out.advertencias.push('Marcó viviendas habitadas pero escribió 0.');
    if (dist && h && dist > 2 * h) out.advertencias.push('Lo expuesto está a más de dos alturas del talud: ¿está dentro de la zona de alcance?');
    if (tiene(r.banderas, BANDERA_VIVIENDA) && !tiene(r.expuestos, 'Viviendas habitadas')) out.advertencias.push('Bandera de vivienda sin viviendas habitadas expuestas.');
    if (tiene(r.banderas, BANDERA_VIVIENDA) && !tiene(dano, 'Severo', 'Colapso')) out.advertencias.push('Bandera de vivienda con daño severo, pero el daño marcado no es severo.');
    const prec = r.coordenadas && num(r.coordenadas.precision);
    if (prec && prec > LIMITE_GPS) out.advertencias.push('La ubicación tiene precisión de ' + Math.round(prec).toLocaleString('es-CO') + ' m: el celular la tomó por la red, no por el GPS. Vuelva a capturarla.');
    return out;
  }

  /** Precisión (m) por encima de la cual la ubicación no sirve: el teléfono la tomó por red celular y no por GPS. */
  const LIMITE_GPS = 50;

  /**
   * Acciones que sugiere lo registrado (guía FRM: la causa guía la intervención; si es una fuga, primero el agua;
   * si es un corte, suspenderlo). Vienen marcadas al llegar al cierre; el evaluador quita o agrega.
   */
  function sugerirAcciones(r, k) {
    if (!r[RUTA] || r[RUTA] === R_NO) return [];
    k = k || calcularCriticidad(r);
    const s = new Set(['Monitoreo']);
    if (tiene(r.senales_avance, 'Grietas arriba del movimiento') || tiene(r.senales, 'Grietas en el terreno', 'Grietas en vías o andenes')) s.add('Testigos de grietas');
    if (tiene(r.agua, 'Saturado', 'Surgencias o filtraciones', 'Encharcamientos arriba', 'Escorrentía sin manejo', 'Fuga de tubería') ||
        tiene(r.detonantes, 'Agua de tuberías, alcantarillado o techos')) s.add('Manejo de aguas');
    if (tiene(r.agua, 'Fuga de tubería') || tiene(r.detonantes, 'Agua de tuberías, alcantarillado o techos')) s.add('Reparar redes');
    if (tiene(r.detonantes, 'Corte o excavación al pie del talud', 'Relleno, construcción o escombros en la parte de arriba')) s.add('Suspender cortes, llenos o vertimientos');
    if (tiene(r.detonantes, 'Relleno, construcción o escombros en la parte de arriba') || tiene(r.senales_avance, 'Bloques o rocas sueltas', 'Sigue cayendo material')) s.add('Retirar sobrecarga o material suelto');
    if (tiene(r.detonantes, 'Tala o quema de vegetación') || r.cobertura === 'Suelo desnudo') s.add('Revegetalización');
    if (tiene(r.detonantes, 'Quebrada que socava el pie') || tiene(r.agua, 'Quebrada al pie') || tiene(r.expuestos, 'Quebrada (posible represamiento)') ||
        tiene(r.banderas, 'Quebrada obstruida (riesgo de represamiento)')) s.add('Revisar el cauce aguas abajo');
    if (tiene(k.sugerida, 'ALTA', 'CRÍTICA')) { s.add('Restringir acceso y señalizar'); s.add('Estudio geotécnico'); }
    if (tiene(r.banderas, BANDERA_VIVIENDA, 'Masa o bloque a punto de caer sobre casas, personas o una vía en uso')) s.add('Evacuación preventiva');
    const orden = FICHA2.secciones.find((x) => x.id === 's8').campos.find((c) => c.id === 'acciones').opciones;
    return orden.filter((o) => s.has(o));
  }

  /** La prioridad sugerida explicada en palabras, para el evaluador y para el documento. */
  function explicar(k, r) {
    if (!k.sugerida) return '';
    if (k.sugerida === 'SIN PRIORIDAD') return 'No hay inestabilidad del terreno: no se califica la prioridad.';
    if (k.banderas.length) return 'Sale CRÍTICA por una condición de alerta: ' + k.banderas[0].toLowerCase() + '.';
    const p = [];
    const ine = r[RUTA] === R_INE;
    const EVO = { 'Sí, crecen': 'señales de inestabilidad que están creciendo', 'Se ven recientes': 'señales de inestabilidad recientes',
      'Son antiguas, sin cambios': 'señales de inestabilidad antiguas, sin cambios', 'No se sabe': 'señales de inestabilidad de evolución desconocida' };
    p.push(ine ? (EVO[r.evolucion] || 'señales de inestabilidad') : 'movimiento ' + (r.estado_actividad || '').toLowerCase() + (r.mecanismo ? ' (' + r.mecanismo.toLowerCase() + ')' : ''));
    if (k.indicios.length) p.push(k.indicios.length + (k.indicios.length === 1 ? ' señal de reactivación: ' : ' señales de reactivación: ') + k.indicios.join(', '));
    else p.push('sin señales de reactivación');
    p.push(k.exposicion ? k.porqueExposicion : 'nada expuesto');
    return 'Sale ' + k.sugerida + ' porque hay ' + p.join('; ') + '.';
  }

  // ---------------------------------------------------------------- VISIBILIDAD
  /** ¿Se cumple la condición soloSi? Objeto o lista (todas). Vale para la 1.0 ({campo, valor}) y la 2.0. */
  function cumpleCondicion(D, cond) {
    if (!cond) return true;
    if (Array.isArray(cond)) return cond.every((c) => cumpleCondicion(D, c));
    const v = D[cond.campo], arr = lista(v);
    if (cond.valor !== undefined) return v === cond.valor;
    if (cond.valores) return cond.valores.includes(v);
    if (cond.distintoDe !== undefined) return arr.length > 0 && !arr.includes(cond.distintoDe);
    if (cond.contiene) return arr.some((x) => cond.contiene.includes(x));
    return true;
  }
  const seccionDe = {};
  FICHA2.secciones.forEach((s) => s.campos.forEach((c) => { seccionDe[c.id] = s; }));
  /** ¿Se ve el campo (su sección y él mismo)? */
  function campoVisible(D, c) {
    const s = seccionDe[c.id];
    return cumpleCondicion(D, s && s.soloSi) && cumpleCondicion(D, c.soloSi);
  }

  // ---------------------------------------------------------------- NÚMEROS Y COORDENADAS ESCRITOS A MANO
  // Cada teclado escribe distinto (Daniel, 02/12/2026): el iPhone en español no tiene punto sino coma, ni tecla de menos;
  // algunos Android tienen punto y no coma; Huawei y Samsung varían; en el computador se pega lo que sea ("4.81, -75.70",
  // 4°48'N). Aquí se acepta todo eso y se deja SIEMPRE un número limpio con punto decimal, para no dañar la base.
  const MENOS = /[−‐‑‒–—﹣－]/g;   // los "menos" que ponen los teclados
  /** Mientras se escribe: solo cifras, un separador (coma o punto → punto) y, si se permite, un menos al inicio. */
  function filtroTecleo(txt, op) {
    op = op || {};
    let s = String(txt == null ? '' : txt).replace(MENOS, '-');
    // Punto Y coma ("1.480," al ir escribiendo 1.480,5): el último es el decimal y los otros eran de miles.
    // Sin esto quedaba 1.4805 (mil veces menos). Dos del mismo tipo siguen como antes: vale el primero.
    if (s.indexOf('.') !== -1 && s.indexOf(',') !== -1) {
      const u = Math.max(s.lastIndexOf('.'), s.lastIndexOf(','));
      s = s.slice(0, u).replace(/[.,]/g, '') + '.' + s.slice(u + 1);
    }
    s = s.replace(/,/g, '.');
    const neg = op.negativo && /^\s*-/.test(s);
    s = s.replace(/[^0-9.]/g, '');
    if (op.entero) s = s.replace(/\..*$/, '');
    const i = s.indexOf('.');
    if (i !== -1) s = s.slice(0, i + 1) + s.slice(i + 1).replace(/\./g, '');
    return (neg ? '-' : '') + s;
  }
  /** Al terminar de escribir: número limpio como texto ('2.5'), o '' si no hay número. Nunca negativo. */
  function limpiarNumero(txt, op) {
    op = op || {};
    let t = String(txt == null ? '' : txt).replace(MENOS, '-');
    if (t.indexOf('.') !== -1 && t.indexOf(',') !== -1) {   // 1.480,5 o 1,480.5: el último separador es el decimal
      const u = Math.max(t.lastIndexOf('.'), t.lastIndexOf(','));
      t = t.slice(0, u).replace(/[.,]/g, '') + '.' + t.slice(u + 1);
    }
    if (op.altitud && /^\s*\d{1,2}[.,]\d{3}\s*$/.test(t)) t = t.replace(/[.,]/, '');   // altitud "1.480" = 1480 m
    const s = filtroTecleo(t, op).replace(/^-/, '');
    if (!/\d/.test(s)) return '';
    const v = parseFloat(s.charAt(0) === '.' ? '0' + s : s);
    return isFinite(v) ? String(v) : '';
  }
  function gradosMinutos(s) {   // 4°48'12.3"N · 75° 42' 5" W · 75°42'O
    const m = s.match(/(\d+(?:[.,]\d+)?)\s*°\s*(?:(\d+(?:[.,]\d+)?)\s*['′’]\s*)?(?:(\d+(?:[.,]\d+)?)\s*(?:"|″|”|''|′′)\s*)?([NSEWOnsewo])?/);
    if (!m) return null;
    const n = (x) => (x ? parseFloat(x.replace(',', '.')) : 0);
    return n(m[1]) + n(m[2]) / 60 + n(m[3]) / 3600;
  }
  /**
   * Coordenada escrita a mano → grados decimales con punto. eje 'y' (latitud) o 'x' (longitud).
   * Risaralda está al NORTE del ecuador (latitud +4,6 a +5,5) y al OESTE de Greenwich (longitud −76,4 a −75,3): el signo
   * se pone solo, así el teclado no tenga menos. Si el punto quedó corrido o no se puso (480004983, 48.12, 757012345) y al
   * reacomodarlo cae en la franja de Risaralda, se reacomoda. Lo que no tenga arreglo queda como se escribió y la app avisa.
   */
  function limpiarCoordenada(txt, eje) {
    const s = String(txt == null ? '' : txt).trim().replace(MENOS, '-');
    if (!/\d/.test(s)) return '';
    let v;
    if (s.indexOf('°') !== -1) v = gradosMinutos(s);
    else {
      const d = s.replace(/[^0-9.,]/g, '');
      const i = d.search(/[.,]/);
      let ent = i === -1 ? d : d.slice(0, i), dec = i === -1 ? '' : d.slice(i + 1).replace(/[.,]/g, '');
      const colombia = eje === 'y' ? [0, 13] : [66, 80];
      if (ent === '' || +ent < colombia[0] || +ent > colombia[1]) {
        const todo = ent + dec, n = eje === 'y' ? 1 : 2, cabeza = todo.slice(0, n);
        if (todo.length > n && (eje === 'y' ? ['4', '5'] : ['75', '76']).includes(cabeza)) { ent = cabeza; dec = todo.slice(n); }
      }
      v = parseFloat((ent || '0') + (dec ? '.' + dec : ''));
    }
    if (v === null || !isFinite(v)) return '';
    v = Math.round(Math.abs(v) * 1e8) / 1e8;
    return String(eje === 'x' ? -v : v);
  }
  /** ¿Cae la coordenada (ya limpia) en la franja de Risaralda? Con margen, para avisar, no para bloquear. */
  function enFranjaRisaralda(y, x) {
    y = parseFloat(y); x = parseFloat(x);
    return y >= 4.5 && y <= 5.6 && x >= -76.5 && x <= -75.2;
  }
  /** Las dos coordenadas juntas: si vienen trocadas (−75,7 en latitud y 4,8 en longitud) se devuelven en su sitio. */
  function limpiarPar(y, x) {
    const a = Math.abs(parseFloat(String(y == null ? '' : y).replace(MENOS, '-').replace(',', '.')));
    const b = Math.abs(parseFloat(String(x == null ? '' : x).replace(MENOS, '-').replace(',', '.')));
    const cambiadas = a >= 66 && a <= 80 && b <= 13;
    if (cambiadas) { const t = y; y = x; x = t; }
    return { y: limpiarCoordenada(y, 'y'), x: limpiarCoordenada(x, 'x'), cambiadas: cambiadas };
  }
  /** Si en una casilla se pegaron las dos ("4.81234, -75.70123" de Google Maps), las separa. null si no es un par claro. */
  function separarPar(txt) {
    const s = String(txt == null ? '' : txt).replace(MENOS, '-').trim();
    const t = s.split(/\s*[;\t\/|]\s*|\s+(?=[-+]?\d)|,\s+|,(?=[-+])/).filter((p) => /\d/.test(p));
    if (t.length !== 2) return null;
    const p = limpiarPar(t[0], t[1]);
    return enFranjaRisaralda(p.y, p.x) ? p : null;
  }

  // ---------------------------------------------------------------- ENVÍO
  const FUENTES = { gps: 'GPS en el sitio', mapa: 'Marcada en el mapa', manual: 'Escrita a mano', base: 'De la solicitud' };
  const todos = [];
  FICHA2.secciones.forEach((s) => s.campos.forEach((c) => todos.push(c)));
  const propios = new Set(['justificacion_motivo', 'justificacion_texto']);
  todos.forEach((c) => { propios.add(c.id); Object.values(c.detalles || {}).forEach((d) => propios.add(d.id)); });
  FICHA2.guardado.forEach((g) => propios.add(g.id));
  ['hay_movimiento', 'evaluadores'].forEach((x) => propios.add(x));

  /**
   * La ficha tal como se envía: SOLO lo que está a la vista (si el evaluador cambió de ruta, lo que llenó antes no viaja:
   * una prioridad ALTA de una ruta abandonada contaría como alta en el tablero), números y coordenadas limpios, y lo que se
   * guarda sin preguntarse (versión, hay_movimiento Sí/No para los tableros, evaluadores para filtros, sugerida, puntos…).
   * Lo que no es de la ficha (códigos, datos SOS de CARDER) pasa tal cual.
   */
  function prepararEnvio(D) {
    const out = {};
    Object.keys(D).forEach((k) => { if (k.charAt(0) !== '_' && !propios.has(k)) out[k] = D[k]; });
    todos.forEach((c) => {
      if (!campoVisible(D, c) || c.tipo === 'calculado') return;
      if (D[c.id] !== undefined) out[c.id] = c.tipo === 'numero' ? limpiarNumero(D[c.id], c) : D[c.id];
      Object.keys(c.detalles || {}).forEach((op) => {
        const id = c.detalles[op].id;
        if (lista(D[c.id]).includes(op) && D[id] !== undefined) out[id] = D[id];
      });
    });
    if (out.coordenadas) {
      const p = limpiarPar(out.coordenadas.y, out.coordenadas.x);
      out.coordenadas = Object.assign({}, out.coordenadas, { y: p.y, x: p.x, z: limpiarNumero(out.coordenadas.z, { altitud: true }) });
    }
    const k = calcularCriticidad(out);
    out.version_ficha = MARCA;
    out.hay_movimiento = out[RUTA] === R_MOV ? 'Sí' : out[RUTA] ? 'No' : '';
    out.evaluadores = lista(out.responsables).map((r) => String((r && r.nombre) || '').trim()).filter(Boolean).join(', ');
    out.fuente_ubicacion = FUENTES[(out.coordenadas || {}).fuente] || '';
    if (NIVELES.includes(k.sugerida)) {
      out.prioridad_sugerida = k.sugerida;
      out.puntos_amenaza = k.puntos;
      out.amenaza = k.amenaza;
      out.exposicion = k.exposicion;
      out.valoracion = explicar(k, out);
      if (out.prioridad && out.prioridad !== k.sugerida) {
        out.justificacion_motivo = D.justificacion_motivo || '';
        out.justificacion_texto = String(D.justificacion_texto || '').trim();
      }
    }
    if (k.volumen) out.volumen_m3 = String(Math.round(k.volumen));
    return out;
  }

  /** Lo que falta para poder enviar (ids), con la justificación y los números fuera de rango. */
  function faltantesFicha2(D) {
    const f = [];
    todos.forEach((c) => {
      if (!campoVisible(D, c) || c.soloLectura || c.tipo === 'calculado') return;
      const v = D[c.id];
      const vacio = c.tipo === 'gps' ? !(v && limpiarCoordenada(v.y, 'y') && limpiarCoordenada(v.x, 'x'))
        : c.tipo === 'responsables' ? !(v && v[0] && v[0].nombre && v[0].tp)
        : c.tipo === 'numero' ? limpiarNumero(v, c) === ''
        : v == null || v === '' || (Array.isArray(v) && !v.length);
      if (c.requerido && vacio) f.push({ id: c.id });
      if (c.tipo === 'numero' && c.max && +limpiarNumero(v, c) > c.max) f.push({ id: c.id, fuera: true });
      Object.keys(c.detalles || {}).forEach((op) => {
        const d = c.detalles[op];
        if (lista(v).includes(op) && d.requerido && !String(D[d.id] || '').trim()) f.push({ id: c.id, detalle: d.id, etiqueta: d.etiqueta });
      });
      if (c.tipo === 'prioridad' && v) {
        const k = calcularCriticidad(D);
        if (NIVELES.includes(k.sugerida) && v !== k.sugerida) {
          if (!D.justificacion_motivo) f.push({ id: c.id, detalle: 'justificacion_motivo', etiqueta: 'Motivo del cambio de prioridad' });
          if (String(D.justificacion_texto || '').trim().length < c.justificacion.minimo) f.push({ id: c.id, detalle: 'justificacion_texto', etiqueta: 'Explicación del cambio (mínimo ' + c.justificacion.minimo + ' caracteres)' });
        }
      }
    });
    return f;
  }

  // ---------------------------------------------------------------- UBICACIÓN → MUNICIPIO, ZONA, BARRIO O VEREDA
  // zonas.json (herramientas/armar_zonas_risaralda.py): Pereira con barrios y veredas de la Alcaldía; el resto de Risaralda con
  // municipios y cabeceras del DANE, veredas del DANE y barrios de OpenStreetMap (hoy solo Dosquebradas). Sin señal funciona igual.
  function dentroDelAnillo(anillo, escala, x, y) {
    let dentro = false, ax = 0, ay = 0, px = 0, py = 0, x0 = 0, y0 = 0;
    for (let i = 0; i < anillo.length; i += 2) {
      ax += anillo[i]; ay += anillo[i + 1];
      const cx = ax / escala, cy = ay / escala;
      if (i === 0) { x0 = px = cx; y0 = py = cy; continue; }
      if ((cy > y) !== (py > y) && x < (px - cx) * (y - cy) / (py - cy) + cx) dentro = !dentro;
      px = cx; py = cy;
    }
    if ((y0 > y) !== (py > y) && x < (px - x0) * (y - y0) / (py - y0) + x0) dentro = !dentro;
    return dentro;
  }
  function dentroDeZona(z, escala, x, y) {
    if (x < z.c[0] || x > z.c[2] || y < z.c[1] || y > z.c[3]) return false;
    let dentro = false;
    z.p.forEach((a) => { if (dentroDelAnillo(a, escala, x, y)) dentro = !dentro; });   // par/impar: los huecos restan
    return dentro;
  }
  /** { municipio, zona: 'Urbana'|'Rural', barrio_vereda } con lo que se encontró; null si el punto cae fuera de Risaralda. */
  function zonaDePunto(capas, lat, lon) {
    const x = Number(lon), y = Number(lat);
    if (!capas || !isFinite(x) || !isFinite(y)) return null;
    const escala = Math.pow(10, capas.decimales);
    const en = (lista, m) => (lista || []).find((z) => (!m || z.m === m) && dentroDeZona(z, escala, x, y));
    const b = en(capas.barrios);
    if (b) return { municipio: 'Pereira', zona: 'Urbana', barrio_vereda: b.n };
    const v = en(capas.veredas);
    if (v) return { municipio: 'Pereira', zona: 'Rural', barrio_vereda: v.n };
    const m = en(capas.municipios);
    if (!m) return null;
    const out = { municipio: m.n };
    if (m.n === 'Pereira') return out;            // hueco entre las capas de la Alcaldía: solo se sabe el municipio
    const u = en(capas.urbanas, m.n);
    if (u && u.cl === '1') {                      // cabecera municipal
      out.zona = 'Urbana';
      const bo = en(capas.barrios_osm, m.n); if (bo) out.barrio_vereda = bo.n;
    } else {                                      // rural (incluye centros poblados)
      out.zona = 'Rural';
      const vd = en(capas.veredas_dane, m.n); if (vd) out.barrio_vereda = vd.n;
    }
    return out;
  }
  /**
   * Lo que la ubicación llena, según la entidad (Daniel, 02/12/2026): DIGER e Infraestructura tienen Pereira FIJO; si el punto
   * cae en otro municipio, el municipio sigue en Pereira, no se llena nada más y se avisa. CARDER toma el municipio del punto.
   * Devuelve { datos: {municipio?, zona?, barrio_vereda?}, aviso: ''|'fuera-risaralda'|'fuera-municipio', donde }.
   */
  function ubicacionDe(capas, lat, lon, municipioFijo) {
    const z = zonaDePunto(capas, lat, lon);
    if (!z) return { datos: municipioFijo ? { municipio: municipioFijo } : {}, aviso: 'fuera-risaralda', donde: '' };
    if (municipioFijo && z.municipio !== municipioFijo) return { datos: { municipio: municipioFijo }, aviso: 'fuera-municipio', donde: z.municipio };
    const datos = {};
    ['municipio', 'zona', 'barrio_vereda'].forEach((k) => { if (z[k]) datos[k] = z[k]; });
    return { datos: datos, aviso: '', donde: z.municipio };
  }

  const api = { FICHA2, esFicha2, NIVELES, MATRIZ, LIMITE_GPS, calcularCriticidad, explicar, sugerirAcciones, zonaDePunto, ubicacionDe,
    cumpleCondicion, campoVisible, prepararEnvio, faltantesFicha2, filtroTecleo, limpiarNumero, limpiarCoordenada, limpiarPar,
    separarPar, enFranjaRisaralda };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { raiz.FICHA2_API = api; Object.assign(raiz, api); }
})(typeof window !== 'undefined' ? window : globalThis);
