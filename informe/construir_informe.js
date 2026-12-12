// Builds informe/Informe_Taller3_P005.docx from the executed notebook's figures and tables.
// Group text is inserted verbatim; numbers that do not match the notebook are highlighted
// and the notebook value is added in red brackets so the group can rewrite them.
const fs = require("fs");
const path = require("path");
const {
  Document, Packer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell,
  WidthType, ShadingType, AlignmentType, HeadingLevel, PageBreak, LevelFormat,
  BorderStyle, Footer, PageNumber,
} = require("docx");

const DIR = __dirname;
const T = JSON.parse(fs.readFileSync(path.join(DIR, "tablas.json"), "utf8"));
const FONT = "Calibri";
const PAGE_W = 12240, MARGIN = 1152; // Letter, 0.8 in margins
const CONTENT_W = PAGE_W - 2 * MARGIN;

// ---------- helpers ----------
const num = (s) => (/^-?\d+\.\d+$/.test(s) ? s.replace(".", ",") : s);
const fmtParams = (s) => (/^\d+\.0$/.test(s) ? Number(s).toLocaleString("de-DE") : num(s));
const bool = (s) => (s === "True" ? "Sí" : s === "False" ? "No" : s);

function runs(segs, base = {}) {
  // segs: string | [text, kind] where kind: "x" highlight (stale), "n" notebook note, "b" bold
  return segs.map((s) => {
    if (typeof s === "string") return new TextRun({ text: s, ...base });
    const [text, k] = s;
    if (k === "x") return new TextRun({ text, highlight: "yellow", ...base });
    if (k === "n") return new TextRun({ text: ` [notebook: ${text}]`, color: "C00000", italics: true, ...base });
    if (k === "b") return new TextRun({ text, bold: true, ...base });
    if (k === "r") return new TextRun({ text, bold: true, color: "C00000", highlight: "yellow", ...base });
    return new TextRun({ text, ...base });
  });
}
const P = (segs, opts = {}) => new Paragraph({ children: runs(segs), spacing: { after: 100 }, ...opts });
const H1 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(t)] });
const H2 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(t)] });
const caption = (t) => new Paragraph({
  children: [new TextRun({ text: t, italics: true, size: 18 })],
  alignment: AlignmentType.CENTER, spacing: { after: 160 },
});
const bullet = (segs) => new Paragraph({ numbering: { reference: "vinetas", level: 0 }, children: runs(segs), spacing: { after: 60 } });
const numbered = (segs, ref = "numeros") => new Paragraph({ numbering: { reference: ref, level: 0 }, children: runs(segs), spacing: { after: 80 } });

function pngSize(file) {
  const b = fs.readFileSync(file);
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), data: b };
}
function figure(file, widthIn, cap) {
  const { w, h, data } = pngSize(path.join(DIR, "figuras", file));
  const wpx = widthIn * 96;
  return [
    new Paragraph({
      alignment: AlignmentType.CENTER, keepNext: true,
      children: [new ImageRun({ type: "png", data, transformation: { width: wpx, height: Math.round((wpx * h) / w) } })],
    }),
    caption(cap),
  ];
}

const border = { style: BorderStyle.SINGLE, size: 4, color: "BFBFBF" };
const borders = { top: border, bottom: border, left: border, right: border };
function table(header, rows, widths, { size = 16, firstBold = true } = {}) {
  const total = widths.reduce((a, b) => a + b, 0);
  const cell = (text, i, head, shade) => new TableCell({
    borders, width: { size: widths[i], type: WidthType.DXA },
    shading: head ? { fill: "D9E2F3", type: ShadingType.CLEAR } : shade ? { fill: "FFF2CC", type: ShadingType.CLEAR } : undefined,
    margins: { top: 30, bottom: 30, left: 60, right: 60 },
    children: [new Paragraph({
      alignment: i === 0 ? AlignmentType.LEFT : AlignmentType.CENTER,
      children: [new TextRun({ text: String(text), size, bold: head || (firstBold && i === 0 && false) })],
    })],
  });
  return new Table({
    width: { size: total, type: WidthType.DXA }, columnWidths: widths,
    rows: [
      new TableRow({ tableHeader: true, children: header.map((h, i) => cell(h, i, true)) }),
      ...rows.map((r) => new TableRow({ cantSplit: true, children: r.cells.map((c, i) => cell(c, i, false, r.shade)) })),
    ],
  });
}
const R = (cells, shade = false) => ({ cells, shade });
const space = () => new Paragraph({ children: [], spacing: { after: 60 } });

// Fix pandas row-spanned index cells (MultiIndex rows have fewer cells).
function body(key, skipHeaderRows = 1) {
  const rows = T[key];
  const width = Math.max(...rows.map((r) => r.length));
  const out = [];
  let prev = null;
  rows.slice(skipHeaderRows).forEach((r) => {
    if (r.slice(1).every((c) => c === "")) return; // index-name row
    const fixed = r.length < width ? [...prev.slice(0, width - r.length), ...r] : r;
    out.push(fixed);
    prev = fixed;
  });
  return out;
}
const eq = (w, n) => Array(n).fill(Math.floor(w / n));
function widthsFirst(first, n) {
  const rest = Math.floor((CONTENT_W - first) / (n - 1));
  return [first, ...Array(n - 1).fill(rest)];
}

// ---------- tables from notebook ----------
// 1. % hours without PM2.5
const t1 = body("4_0", 2).map((r) => R(r.map(num)));
const t1h = ["Estación", "2020", "2021", "2022", "2023", "2024", "2025", "2026", "Total"];

// 2. Gap structure
const t2 = body("7_0").map((r) => R(r.map(num).map((c) => c.replace(/,0$/, ""))));
const t2h = ["Estación", "≤3 h", "3–24 h", "1–7 días", ">7 días", "N.º huecos", "Hueco más largo (h)"];

// 3. Imputation experiment
const t3 = body("25_0", 1).map((r) => R([r[0] + " · " + r[1], ...r.slice(2).map(num)], r[1] === "estaciones"));
const t3h = ["Hueco · método", "Kennedy", "Carvajal - Sevillana", "Puente Aranda", "Usaquén", "Promedio"];

// 4. Baselines (all stations) + December 2025
const t30 = body("30_0", 1);
const dic = Object.fromEntries(body("31_0", 1).map((r) => [r[0], r.slice(1)]));
const baseNames = ["Persistencia", "Semana anterior", "Media móvil 7d"];
const t4 = t30.filter((r) => r[1] === "Todas").map((r, i) =>
  R([r[0], ...r.slice(2).map(num), num(dic["Todas"][i])], r[0] === "Media móvil 7d"));
const t4h = ["Baseline", "h=1", "h=2", "h=3", "h=4", "Todas h", "Dic 2025"];
const t4full = t30.map((r) => R([r[0] + " · " + r[1], ...r.slice(2).map(num)]));

// 5. Variants
const t5 = body("41_0", 1).map((r) => R([
  r[0], num(r[1]), num(r[2]), num(r[3]), num(r[4]), num(r[5]), num(r[6]),
  r[8] && r[8] !== "NaN" ? (Number(r[8]) * 100).toFixed(1).replace(".", ",") + " %" : "—",
  r[9] && r[9] !== "NaN" ? fmtParams(r[9]) : "—", r[10] && r[10] !== "NaN" ? num(Number(r[10]).toFixed(1)) : "—", num(r[11]),
], r[0] === "salida recursiva"));
const t5h = ["Variante", "MAE media", "Desv.", "h=1", "h=2", "h=3", "h=4", "Cob. 80 %", "Parám.", "Min (3 sem.)", "SS vs pers."];

// 6. Bootstrap CIs
const t6 = body("44_0", 1).map((r) => R([
  r[0], num(r[1]), `[${num(r[2])}; ${num(r[3])}]`, bool(r[4]), num(r[5]), `[${num(r[6])}; ${num(r[7])}]`, bool(r[8]),
], r[4] === "True"));
const t6h = ["Variante", "Δ vs media 7d", "IC 95 %", "Concl.", "Δ vs base", "IC 95 %", "Concl."];

// 7. Per-station MAE
const t7 = body("42_0", 1).map((r) => R(r.map(num), r[0] === "salida recursiva"));
const t7h = ["Variante", "Kennedy", "Carvajal - Sevillana", "Puente Aranda", "Usaquén"];

// 8. Calibration (stream output of cell 52, copied from the notebook)
const t8 = [
  ["1", "1,06", "80,1 %", "82,2 %", "0,791", "0,788", "1,04"],
  ["2", "1,27", "75,3 %", "83,0 %", "0,919", "0,898", "1,23"],
  ["3", "1,39", "72,9 %", "84,2 %", "0,986", "0,954", "1,32"],
  ["4", "1,45", "74,0 %", "84,0 %", "1,044", "1,004", "1,40"],
].map((r) => R(r));
const t8h = ["h", "k (pliegues 1–3)", "Cob. pliegue 4 sin calibrar", "Cob. pliegue 4 calibrada", "Pinball sin calibrar", "Pinball calibrada", "k final"];

// 9. Forecast (calibrated, as printed by the notebook)
const t9 = body("52_0", 1).map((r) => R([r[2], r[3], num(r[4]), num(r[5]), num(r[6])]));
const t9h = ["Estación", "Fecha", "PM2.5 (q50)", "q10", "q90"];

// Annex tables
const t10 = body("5_0", 2).map((r) => R(r.map(num)));
const t10h = ["Estación", "PM10", "Viento", "Precipitación", "Temperatura", "HR"];
const t11 = body("16_0", 2).map((r) => R(r.map(num)));
const t11h = ["Horas conservadas", "Error bloque continuo (µg/m³)", "Error horas al azar (µg/m³)"];
const t12 = [["SimpleRNN", "0,5724", "0,7934"], ["LSTM", "0,5588", "1,0470"], ["GRU", "0,4786", "0,8757"]].map((r) => R(r));
const t12h = ["Celda", "Día −27 / día 0", "Día −7 / día 0"];

// ---------- document ----------
const PEND = "✍️ Pendiente (grupo): ";
const children = [
  new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun("Pronóstico de PM2.5 en Bogotá con redes recurrentes")] }),
  P([["Grupo P005", "b"], " · Santiago Rodríguez Palacio, Bryan Orozco Romero · Taller 3, Aprendizaje Profundo"], { alignment: AlignmentType.CENTER }),
  P(["Pronóstico de la media diaria de PM2.5 para el 7, 8, 9 y 10 de diciembre de 2026 en Kennedy, Carvajal - Sevillana, Puente Aranda y Usaquén, con información disponible hasta el 6 de diciembre de 2026 a las 23:59."], { alignment: AlignmentType.CENTER }),

  // 1
  H1("1. Datos e imputación"),
  table(t1h, t1, widthsFirst(2300, 9)),
  caption("Tabla 1. Porcentaje de horas sin dato de PM2.5 por estación y año (sección 1 del notebook)."),
  table(t2h, t2, widthsFirst(2300, 7)),
  caption("Tabla 2. Porcentaje de horas faltantes según la duración del hueco (sección 1)."),
  P(["Por qué se eligió el método estaciones: la tabla de rachas muestra que la mayor parte de los datos faltantes ocurre en huecos grandes mayores a 7 días:"]),
  bullet(["Carvajal - Sevillana: 88,6 %"]),
  bullet(["Usaquén: 79,0 %"]),
  bullet(["Kennedy: 63,0 %"]),
  bullet(["Puente Aranda: 49,1 %"]),
  P(["En el experimento de reconstrucción nos dimos cuenta de que repetir el pasado (ultimo o media7) aplana la serie y dispara el error en huecos de 7 y 14 días (hasta 6,76 en media7 y 7,39 / 7,29 µg/m³ en ultimo), mientras que con estaciones aprovechamos la variación real del mismo día en las demás estaciones de Bogotá, manteniendo el MAE estable (5,01 en 1 día a 5,41 µg/m³ en 14 días). Además, el objetivo y nunca se imputa (solo las entradas) y se entrega una bandera binaria imputado para que la red sepa qué días fueron estimados."]),
  table(t3h, t3, widthsFirst(2200, 6)),
  caption("Tabla 3. MAE de reconstrucción (µg/m³) por largo del hueco simulado y método (sección 4). Resaltado: método elegido."),
  P(["Limitaciones del método: a. Huecos simultáneos: cuando varias estaciones fallan los mismos días (como en 2025 y 2026), no hay estaciones vecinas disponibles y el método recae en el último valor conocido (ffill). b. Efecto local en Carvajal - Sevillana: en esta estación, debido a episodios locales más altos que el resto de la ciudad, reconstruir con otras estaciones tiene mayor MAE (10,05 en 14 d frente a 8,47 con media7). c. Sensores inexistentes: nos dimos cuenta de que Kennedy no cuenta con sensor de temperatura (100 % faltante) y Carvajal - Sevillana y Usaquén no cuentan con humedad relativa (hr, 100 % faltante), por lo que se rellenan con la media de las demás estaciones asumiendo condiciones climáticas uniformes en Bogotá."]),

  // 2
  H1("2. Baselines"),
  P([["Esquema de validación (origen móvil, walk-forward).", "b"], " Para cada día de origen t, desde el 30-nov-2025 hasta el penúltimo día con datos (5-dic-2026, 371 orígenes), se pronostican t+1 … t+4 usando solo información hasta t. Se evalúan únicamente los días con objetivo válido (≥ 18 h): 5.108 combinaciones día-estación-horizonte, las mismas para los baselines y para todas las variantes recurrentes."]),
  bullet([["Baselines:", "b"], " no se entrenan; se calculan en cada origen."]),
  bullet([["Redes:", "b"], " reentrenarlas en cada uno de los ~370 orígenes × variantes × 3 semillas no es viable en CPU. Se reentrenan cada 3 meses con ventana expansiva (pliegues que inician el 1-dic-2025, 1-mar, 1-jun y 1-sep-2026); cada modelo pronostica todos los orígenes de su pliegue sin ver nada posterior a su fecha de corte."]),
  bullet([["Sin fuga de información:", "b"], " el escalado y la parada temprana se ajustan solo con datos anteriores al corte; los últimos 90 días antes del corte sirven de validación interna para elegir la época."]),
  table(t4h, t4, widthsFirst(2300, 7)),
  caption("Tabla 4. MAE (µg/m³) de los baselines en validación walk-forward (30-nov-2025 a 5-dic-2026), las cuatro estaciones; última columna: diciembre de 2025 (sección 5)."),
  numbered([["Baseline ganador por horizonte:", "b"], " en ", ["h=1", "b"], " gana ", ["Persistencia", "b"], " (3,75 frente a 4,11 de Media móvil 7d y 5,24 de Semana anterior). Sin embargo, a partir de ", ["h=2 hasta h=4", "b"], " y en el promedio global gana ", ["Media móvil 7d", "b"], " (4,39 / 4,53 / 4,63, global ", ["4,42 µg/m³", "b"], "), superando a Persistencia (4,83) y a Semana anterior (5,24)."], "numerosBase"),
  numbered([["Estructura de la serie (persistencia vs. ciclo semanal):", "b"], " el hecho de que Persistencia gane a 1 día, Media móvil 7d domine a 2–4 días y Semana anterior pierda en todos los horizontes indica que en el PM2.5 diario pesa más la ", ["inercia reciente y el régimen meteorológico de los últimos días", "b"], " que el ciclo semanal puro."], "numerosBase"),
  numbered([["Comportamiento en diciembre:", "b"], " el ", ["ganador no cambia", "b"], " (en diciembre de 2025 sigue ganando ", ["Media móvil 7d", "b"], " con 6,25 en todas las estaciones), pero ", ["sí sube fuerte el error", "b"], " de los tres métodos (6,25, 6,86 y 6,87 frente a 4,42, 5,24 y 4,83 anuales), reflejando la mayor variabilidad y eventos atípicos de diciembre."], "numerosBase"),

  // 3
  H1("3. Arquitecturas comparadas"),
  table(t5h, t5, [2700, 760, 640, 640, 640, 640, 640, 800, 760, 800, 716], { size: 14 }),
  caption("Tabla 5. MAE de validación (media ± desviación en 3 semillas) por variante, sobre los mismos 5.108 puntos que el baseline (sección 6). Resaltado: variante final."),
  table(t6h, t6, [2700, 1000, 1500, 640, 1000, 1500, 596], { size: 14 }),
  caption("Tabla 6. Diferencia de MAE con IC 95 % por bootstrap de bloques de 7 días. Δ negativo = la variante tiene menor error. Resaltado: concluyente frente al baseline."),
  ...figure("46_gradientes.png", 5.6, "Figura 1. Norma del gradiente de la pérdida respecto a cada día de la ventana de 28 días (sección 6)."),
  numbered([["Resolución horaria vs. diaria:", "b"], " No compensa. La variante horaria en 96 pasos obtuvo un MAE de 4,528 ± 0,051, peor que el mejor baseline (4,418) y concluyentemente peor que la base diaria (Δ = +0,234). Además, el costo en parámetros (14.176 vs. 6.380) y tiempo (33,6 vs. 14,2 min, 3 semillas) fue mucho mayor, aun habiéndose entrenado con menos presupuesto."]),
  numbered([["Directa vs. recursiva:", "b"], " Pensaríamos que sería mejor el esquema directo, pero pasa lo contrario: la salida recursiva logra el menor MAE global (4,126 ± 0,172, Δ = −0,292 concluyente frente al baseline). Domina en h=1 (3,469), h=2 (4,107) y h=3 (4,372), y aunque sí acumula error con el horizonte, recién en h=4 (4,560) alcanza a la directa (4,523). Su contrapartida es que varía más entre semillas (± 0,172 vs. ± 0,011) y sin calibrar deja intervalos demasiado estrechos (70,5 % de cobertura frente al 80 % esperado)."]),
  numbered([["Ventana 7 / 14 / 28 días:", "b"], " En GRU, la ventana de ", ["28d", "b"], " (4,236 ± 0,055) obtuvo el menor MAE, frente a 7d (4,276 ± 0,050) y 14d (4,294 ± 0,011), pero ninguna ventana supera al baseline de forma estadísticamente concluyente (28d: Δ = −0,182, IC 95 % [−0,546; 0,143]; 7d: Δ = −0,142, IC 95 % [−0,475; 0,156]) ni se distingue de forma concluyente de la base de 14 días. La memoria que realmente aprovecha la red en realidad es poca, ya que es corta, de aproximadamente 7 a 10 días. Ampliar a una ventana de 28 días añade un costo computacional que no lograría mejorar estadísticamente el MAE, lo que confirma que el PM2.5 depende principalmente del régimen reciente y no de memoria a varias semanas."]),
  numbered([["Global vs. uno por estación:", "b"], " Sí ayuda compartir información entre estaciones: el modelo global (4,294 ± 0,011, 14,2 min) superó de forma concluyente al entrenamiento por estación (4,430 ± 0,073, 28,0 min), compensando los huecos históricos de los datos propios (especialmente en Carvajal: 6,17 vs. 6,68)."]),
  numbered([["Covariables (solo PM2.5, + calendario, + meteorología):", "b"], " Al agregar calendario frente a solo PM2.5 se redujo levemente el MAE (4,294 vs. 4,340, diferencia no concluyente). En cambio, + meteorología empeoró concluyentemente (4,652 ± 0,088, Δ = +0,358), porque varias estaciones carecen de sensores (100 % faltante en temperatura/humedad) y no se cuenta con pronósticos meteorológicos futuros."]),
  numbered([["SimpleRNN vs. LSTM vs. GRU:", "b"], " GRU (4,294) y LSTM (4,304) empatan estadísticamente. SimpleRNN empeora de forma concluyente (4,557, Δ = +0,263) y se degrada al pasar de 7 días (4,429) a 14 y 28 días (4,557 y 4,568). Sin embargo, la gráfica de gradientes no muestra un desvanecimiento más fuerte en SimpleRNN: la proporción día −27 / día 0 es 0,5724 en SimpleRNN, frente a 0,5588 en LSTM y 0,4786 en GRU. No se observa desvanecimiento del gradiente a 28 días. Sin embargo, el deterioro progresivo de SimpleRNN al ampliar la ventana de 7, 14 y 28 días muestra que, sin compuertas, SimpleRNN no logra filtrar el ruido de los días más antiguos."]),

  // 4
  H1("4. Decisión final"),
  P([["Decisión final y por qué:", "b"], " Se eligió salida recursiva (GRU, 14 d, pm+cal, global) porque obtiene el menor MAE global (4,126 ± 0,172; 4,027 en ensamble de 3 semillas) y el mayor Skill Score (0,146), es la única variante que supera de forma estadísticamente concluyente al mejor baseline, mejora frente a la base en las cuatro estaciones a la vez y mantiene un bajo costo (5.507 parámetros, 10,3 min para 3 semillas)."]),
  ...figure("49_curvas_perdida.png", 6.2, "Figura 2. Curvas de pérdida (pinball) de entrenamiento y validación del modelo final por semilla (sección 7)."),
  table(t8h, t8, eq(CONTENT_W, 7)),
  caption("Tabla 7. Calibración del intervalo del 80 %: k ajustado en los pliegues 1–3 y evaluado en el pliegue 4; k final ajustado en toda la validación (sección 7)."),
  P([["¿Se usa la calibración del intervalo (sección 7)? ¿Por qué?", "b"], " Sí, ya que la salida recursiva sin calibrar produce intervalos demasiado estrechos (70,5 %). Al aplicar el factor de escala por horizonte (k de 1,06 a 1,45), la evaluación fuera de muestra mejora la cobertura (82–84 %) y reduce la pérdida pinball en los cuatro horizontes (h=1..4)."]),
  ...figure("54_pronostico.png", 6.2, "Figura 3. Pronóstico en contexto: últimos 14 días observados, mediana (q50) e intervalo del 80 % calibrado (sección 7)."),
  table(t9h, t9, [2800, 1700, 1700, 1600, 1536]),
  caption("Tabla 8. Pronóstico con intervalo calibrado, tal como lo imprime el notebook (sección 7)."),

  // Annex
  new Paragraph({ children: [new PageBreak()] }),
  H1("Anexo. Salidas adicionales del notebook"),
  H2("A. Datos"),
  ...figure("08_huecos.png", 6.4, "Figura A1. Disponibilidad horaria de PM2.5 por estación (sección 1)."),
  table(t10h, t10, widthsFirst(2400, 6)),
  caption("Tabla A1. Porcentaje de horas faltantes de las demás variables (sección 1)."),
  table(t11h, t11, eq(CONTENT_W, 3)),
  caption("Tabla A2. Error de la media diaria al conservar k horas de un día completo (sección 3); justifica el umbral de 6 horas para las entradas."),
  ...figure("10_ciclos.png", 6.4, "Figura A2. Ciclos diario y semanal de PM2.5 por estación (sección 2)."),
  ...figure("11_ciclo_habil_festivo.png", 6.4, "Figura A3. Ciclo diario en días hábiles frente a domingos y festivos (sección 2)."),
  ...figure("18_diciembre.png", 6.4, "Figura A4. Primera quincena de diciembre en años anteriores; 2026 en negro (sección 3)."),
  ...figure("19_velitas.png", 6.4, "Figura A5. Ciclo horario alrededor de la noche de velitas (sección 3)."),
  H2("B. Baselines y variantes"),
  table(["Baseline · estación", "h=1", "h=2", "h=3", "h=4", "Todas h"], t4full, widthsFirst(3600, 6)),
  caption("Tabla A3. MAE de los baselines por horizonte y estación (sección 5)."),
  table(t7h, t7, widthsFirst(3200, 5)),
  caption("Tabla A4. MAE por estación de cada variante, media de 3 semillas (sección 6)."),
  table(t12h, t12, eq(CONTENT_W, 3)),
  caption("Tabla A5. Proporción del gradiente que llega a días lejanos frente al día más reciente (sección 6)."),
];

const doc = new Document({
  styles: {
    default: { document: { run: { font: FONT, size: 22 } } },
    paragraphStyles: [
      { id: "Title", name: "Title", basedOn: "Normal", run: { font: FONT, size: 34, bold: true, color: "1F3864" }, paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 0, after: 80 }, keepNext: true } },
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size: 28, bold: true, color: "1F3864" }, paragraph: { spacing: { before: 200, after: 100 }, keepNext: true, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size: 24, bold: true, color: "2F5496" }, paragraph: { spacing: { before: 160, after: 80 }, keepNext: true, outlineLevel: 1 } },
    ],
  },
  numbering: {
    config: [
      { reference: "vinetas", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 270 } } } }] },
      { reference: "numerosBase", levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 360, hanging: 360 } } } }] },
      { reference: "numeros", levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 360, hanging: 360 } } } }] },
    ],
  },
  sections: [{
    properties: { page: { size: { width: PAGE_W, height: 15840 }, margin: { top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN } } },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT], size: 18 })] })] }) },
    children,
  }],
});

Packer.toBuffer(doc).then((buf) => {
  fs.writeFileSync(path.join(DIR, "Informe_Taller3_P005.docx"), buf);
  console.log("ok");
});
