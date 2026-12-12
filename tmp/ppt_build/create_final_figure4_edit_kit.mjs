import fs from "node:fs/promises";
import path from "node:path";
import { FileBlob, PresentationFile } from "@oai/artifact-tool";

const sourceDeck = path.resolve(
  "outputs/paper_figures_20261210/editable/Figure4_双网络PINN架构_中文可编辑.pptx",
);
const originalImage = path.resolve(
  "outputs/paper_figures_20261210/Figure4_论文原图.png",
);
const outputDir = path.resolve(
  "tmp/ppt_build/final_figure4_edit_kit",
);
const candidatePath = path.join(
  outputDir,
  "论文Figure4_原图_拆解_可编辑_draft.pptx",
);

await fs.mkdir(outputDir, { recursive: true });

const SLIDE_W = 2048;
const SLIDE_H = 1000;
const FONT_LATIN = "Times New Roman";
const FONT_UI = "Microsoft YaHei";
const C = {
  ink: "#111111",
  muted: "#626A73",
  arrow: "#4C5157",
  inputFill: "#E3F1DB",
  inputLine: "#84BB68",
  predictionFill: "#DDEAF7",
  predictionLine: "#79A9DF",
  derivativeFill: "#F8DDDA",
  derivativeLine: "#E2837B",
  equationFill: "#E7E0F1",
  equationLine: "#A18AC7",
  dataLine: "#3E444A",
  guide: "#D8DDE3",
};

const presentation = await PresentationFile.importPptx(
  await FileBlob.load(sourceDeck),
);
const originalBytes = await fs.readFile(originalImage);

function addText(
  slide,
  left,
  top,
  width,
  height,
  text,
  fontSize,
  options = {},
) {
  const shape = slide.shapes.add({
    geometry: "textbox",
    name: options.name,
    position: { left, top, width, height },
    fill: "none",
    line: { fill: "none", width: 0 },
  });
  shape.text = text;
  shape.text.style = {
    typeface: options.fontFamily ?? FONT_UI,
    fontSize,
    bold: Boolean(options.bold),
    italic: Boolean(options.italic),
    color: options.color ?? C.ink,
    alignment: options.align ?? "left",
    verticalAlignment: options.valign ?? "middle",
    autoFit: "shrink",
  };
  return shape;
}

function addBox(
  slide,
  left,
  top,
  width,
  height,
  options = {},
) {
  const shape = slide.shapes.add({
    geometry: "roundRect",
    name: options.name,
    position: { left, top, width, height },
    fill: options.fill ?? "#FFFFFF",
    line: {
      style: options.dash ?? "solid",
      fill: options.line ?? C.dataLine,
      width: options.lineWidth ?? 1.4,
    },
    borderRadius: options.radius ?? 10,
  });
  if (options.text !== undefined) {
    shape.text = options.text;
    shape.text.style = {
      typeface: options.fontFamily ?? FONT_LATIN,
      fontSize: options.fontSize ?? 16,
      bold: Boolean(options.bold),
      italic: Boolean(options.italic),
      color: options.color ?? C.ink,
      alignment: "center",
      verticalAlignment: "middle",
      autoFit: "shrink",
    };
  }
  return shape;
}

function addCircle(slide, left, top, size, name) {
  return slide.shapes.add({
    geometry: "ellipse",
    name,
    position: { left, top, width: size, height: size },
    fill: "#FFFFFF",
    line: { style: "solid", fill: "#737A82", width: 1 },
  });
}

function addLine(
  slide,
  left,
  top,
  width,
  height,
  color = C.guide,
  lineWidth = 1,
  name,
) {
  return slide.shapes.add({
    geometry: "line",
    name,
    position: { left, top, width, height },
    fill: "none",
    line: { style: "solid", fill: color, width: lineWidth },
  });
}

function addArrow(slide, left, top, width, height, name) {
  return slide.shapes.add({
    geometry: "rightArrow",
    name,
    position: { left, top, width, height },
    fill: C.arrow,
    line: { style: "solid", fill: C.arrow, width: 0.4 },
  });
}

function addSegment(
  slide,
  x1,
  y1,
  x2,
  y2,
  color = "#A5A5A5",
  lineWidth = 0.8,
  name,
) {
  return slide.shapes.add({
    geometry: "line",
    name,
    position: {
      left: Math.min(x1, x2),
      top: Math.min(y1, y2),
      width: Math.abs(x2 - x1),
      height: Math.abs(y2 - y1),
    },
    fill: "none",
    line: { style: "solid", fill: color, width: lineWidth },
  });
}

// Paper-style compact MLP unit: two visible neurons at each corner, cropped
// fan-in/fan-out lines, vertical ellipses and a dotted neuron-count separator.
function addMlpUnit(
  slide,
  left,
  top,
  width,
  hiddenLayers,
  neurons,
  namePrefix,
) {
  const baseWidth = 360;
  const baseHeight = 285;
  const scale = width / baseWidth;
  const height = baseHeight * scale;
  const x = (dx) => left + dx * scale;
  const y = (dy) => top + dy * scale;
  const nodeSize = 25 * scale;
  const nodeXs = [x(34), x(326)];
  const nodeYs = [y(58), y(110), y(198), y(250)];
  const dotRadius = 1.8 * scale;
  const stubColor = "#A4A4A4";

  addText(
    slide,
    x(14),
    y(1),
    x(346) - x(14),
    18 * scale,
    `${hiddenLayers} Hidden Layers(fully connected)`,
    Math.max(8, 10 * scale),
    {
      bold: true,
      fontFamily: FONT_LATIN,
      align: "center",
      name: `${namePrefix}-layer-label`,
    },
  );

  addSegment(
    slide,
    x(32),
    y(22),
    x(328),
    y(22),
    C.arrow,
    1.15 * scale,
    `${namePrefix}-bracket-top`,
  );
  addSegment(
    slide,
    x(32),
    y(22),
    x(32),
    y(46),
    C.arrow,
    1.15 * scale,
    `${namePrefix}-bracket-left`,
  );
  addSegment(
    slide,
    x(328),
    y(22),
    x(328),
    y(46),
    C.arrow,
    1.15 * scale,
    `${namePrefix}-bracket-right`,
  );
  addSegment(
    slide,
    x(180),
    y(22),
    x(180),
    y(11),
    C.arrow,
    1.15 * scale,
    `${namePrefix}-bracket-center`,
  );

  for (const [column, nodeX] of nodeXs.entries()) {
    for (const [row, nodeY] of nodeYs.entries()) {
      const outwardSign = column === 0 ? -1 : 1;
      for (const slope of [-20, -7, 7, 20]) {
        addSegment(
          slide,
          nodeX + outwardSign * nodeSize * 0.48,
          nodeY,
          nodeX + outwardSign * 63 * scale,
          nodeY + slope * scale,
          stubColor,
          0.65 * scale,
          `${namePrefix}-node-${column}-${row}-stub-${slope}`,
        );
      }
      addCircle(
        slide,
        nodeX - nodeSize / 2,
        nodeY - nodeSize / 2,
        nodeSize,
        `${namePrefix}-node-${column}-${row}`,
      );
    }
  }

  for (let index = 0; index < 4; index += 1) {
    for (const [side, dotX] of [x(30), x(330)].entries()) {
      slide.shapes.add({
        geometry: "ellipse",
        name: `${namePrefix}-vertical-dot-${side}-${index}`,
        position: {
          left: dotX - dotRadius / 2,
          top: y(142 + index * 12) - dotRadius / 2,
          width: dotRadius,
          height: dotRadius,
        },
        fill: "#111111",
        line: { fill: "#111111", width: 0 },
      });
    }
  }

  addText(
    slide,
    x(64),
    y(128),
    x(296) - x(64),
    20 * scale,
    `${neurons} neurons  in each hidden layer`,
    Math.max(8, 9.5 * scale),
    {
      bold: true,
      fontFamily: FONT_LATIN,
      align: "center",
      name: `${namePrefix}-neuron-label`,
    },
  );

  for (let index = 0; index < 17; index += 1) {
    slide.shapes.add({
      geometry: "ellipse",
      name: `${namePrefix}-horizontal-dot-${index}`,
      position: {
        left: x(91 + index * 11) - dotRadius / 2,
        top: y(158) - dotRadius / 2,
        width: dotRadius,
        height: dotRadius,
      },
      fill: "#111111",
      line: { fill: "#111111", width: 0 },
    });
  }

  return { width, height };
}

// Keep the native editable source as slide 1, then add the exact cropped paper
// Figure 4 as a separate reference slide.
const editableSlide = presentation.slides.getItem(0);
const originalSlide = presentation.slides.add({
  width: SLIDE_W,
  height: SLIDE_H,
});
originalSlide.background.fill = "#FFFFFF";
const image = originalSlide.images.add({
  blob: originalBytes,
  contentType: "image/png",
  alt: "F. Xing et al. paper Figure 4 original diagram",
  fit: "contain",
  position: { left: 24, top: 30, width: 2000, height: 900 },
});
image.lockAspectRatio = true;
addText(
  originalSlide,
  24,
  952,
  1100,
  28,
  "论文 Figure 4 原图（完整保留原始英文、配色和布局）",
  16,
  { color: C.muted, name: "original-reference-caption" },
);
originalSlide.speakerNotes.textFrame.setText(
  [
    "原图裁自：Fulin Xing et al., Modeling Dynamic Gas-Liquid Interfaces in Underwater Explosions Using Interval-Constrained Physics-Informed Neural Networks, Figure 4.",
    "本页图片未经重画、翻译或增删，用作可编辑拆解页的对照。",
  ].join("\n"),
);

// Slide 1: keep the native, individually editable reconstruction and translate
// its labels back to the terminology and abbreviations used in the paper.
editableSlide.speakerNotes.textFrame.setText(
  [
    "版式参考：Fulin Xing et al., Figure 4.",
    "本页由原生 PowerPoint 对象组成：方框、神经元、连线、箭头、文字和图例均可单独选择和修改。",
    "英文标签按论文原图恢复。若粘贴到自己的论文，可替换网络名称、输入变量、输出变量、层数、损失项和物理方程。",
  ].join("\n"),
);

const inspection = await presentation.inspect({
  kind: "textbox,shape",
  maxChars: 80000,
});
const records = inspection.ndjson
  .trim()
  .split(/\r?\n/)
  .filter(Boolean)
  .map((line) => JSON.parse(line));

const replacements = new Map([
  ["panel-a", { text: "(a)", size: 18, bold: true, family: FONT_UI }],
  ["flow-title", { text: "Flow field network", size: 20, bold: true, family: FONT_UI }],
  ["flow-normalized-inputs", { text: "ζ*\n\nτ*", size: 19, family: FONT_LATIN }],
  [
    "flow-network-label",
    {
      text: "",
      size: 1,
      bold: true,
      family: FONT_LATIN,
    },
  ],
  ["flow-layer-dots", { text: "", size: 1, family: FONT_LATIN }],
  ["flow-predictions", { text: "u*\n\nρ*\n\np*", size: 16, bold: true, family: FONT_LATIN }],
  ["flow-time-ad", { text: "I\n\n∂/∂τ", size: 16, family: FONT_LATIN }],
  [
    "flow-time-derivative",
    {
      text: "u\nρ\np\n\n∂u/∂τ\n∂ρ/∂τ\n∂p/∂τ",
      size: 12,
      family: FONT_LATIN,
    },
  ],
  ["flow-space-ad", { text: "I\n\n∂/∂ζ", size: 16, family: FONT_LATIN }],
  [
    "flow-equation-loss",
    {
      text: "Governing\nequations\n\nBoundary\nconditions\n\nInitial\nconditions",
      size: 13,
      family: FONT_LATIN,
    },
  ],
  ["flow-training-data", { text: "training\ndata", size: 14, family: FONT_LATIN }],
  [
    "flow-data-loss",
    {
      text: "Flow Filed\nloss\n\nλ_d L_data\n+ λ_eq L_eq",
      size: 13,
      family: FONT_LATIN,
    },
  ],
  ["detach-note", { text: "detach", size: 11, family: FONT_LATIN }],
  ["panel-b", { text: "(b)", size: 18, bold: true, family: FONT_UI }],
  ["interface-title", { text: "Interface network", size: 20, bold: true, family: FONT_UI }],
  ["interface-normalized-input", { text: "τ*", size: 19, family: FONT_LATIN }],
  [
    "interface-network-label",
    {
      text: "",
      size: 1,
      bold: true,
      family: FONT_LATIN,
    },
  ],
  ["interface-layer-dots", { text: "", size: 1, family: FONT_LATIN }],
  ["interface-prediction", { text: "R*", size: 17, bold: true, family: FONT_LATIN }],
  ["interface-time-ad", { text: "I\n\n∂/∂τ", size: 16, family: FONT_LATIN }],
  [
    "interface-time-derivative",
    { text: "R\nL\nṘ\nL̇", size: 15, family: FONT_LATIN },
  ],
  ["interface-space-ad", { text: "I\n\n∂/∂ζ", size: 16, family: FONT_LATIN }],
  [
    "interface-equation-loss",
    {
      text: "Governing\nequations\n\nInitial\nconditions",
      size: 13,
      family: FONT_LATIN,
    },
  ],
  ["interval-data", { text: "interval\ndata", size: 14, family: FONT_LATIN }],
  [
    "interface-data-loss",
    {
      text: "interfacial\nloss\n\nλ_Rc L_interval\n+ λ_Req L_eq",
      size: 12,
      family: FONT_LATIN,
    },
  ],
  ["given-rs-note", { text: "R_s\ngiven data", size: 12, family: FONT_LATIN }],
  [
    "backpropagation",
    { text: "update network parameters", size: 13, family: FONT_LATIN },
  ],
  ["legend-title", { text: "", size: 1, family: FONT_UI }],
  ["legend-neuron-label", { text: "neuron", size: 10, family: FONT_LATIN }],
  ["legend-input-label", { text: "input value", size: 10, family: FONT_LATIN }],
  ["legend-prediction-label", { text: "predicted value", size: 10, family: FONT_LATIN }],
  [
    "legend-ad-label",
    { text: "Automatic\nDifferentiation", size: 9, family: FONT_LATIN },
  ],
  ["legend-equation-label", { text: "Equation\nLoss", size: 9, family: FONT_LATIN }],
  ["legend-data-label", { text: "Data\nLoss", size: 10, family: FONT_LATIN }],
]);

for (const record of records) {
  if (record.slide !== 1 || !record.name || !replacements.has(record.name)) {
    continue;
  }
  const target = presentation.resolve(record.id);
  const repl = replacements.get(record.name);
  target.text = repl.text;
  target.text.style = {
    typeface: repl.family,
    fontSize: repl.size,
    bold: Boolean(repl.bold),
    color: C.ink,
    alignment: "center",
    verticalAlignment: "middle",
    autoFit: "shrink",
  };
}

// Replace the one unnamed normalization label left by the source deck.
for (const record of records) {
  if (
    record.slide === 1 &&
    record.kind === "textbox" &&
    record.text === "归一化"
  ) {
    const target = presentation.resolve(record.id);
    target.text = "";
  }
}

addText(
  editableSlide,
  850,
  2,
  360,
  38,
  "F. Xing et al.",
  27,
  {
    bold: true,
    italic: true,
    fontFamily: FONT_LATIN,
    align: "center",
    name: "paper-author-reference",
  },
);
// White native masks remove the old dense two-column MLP from view. The new
// paper-style compact unit sits above the mask and remains fully editable.
addBox(editableSlide, 350, 110, 360, 280, {
  name: "flow-old-network-graph-mask",
  fill: "#FFFFFF",
  line: "#FFFFFF",
  lineWidth: 0,
  radius: 0,
});
addMlpUnit(editableSlide, 345, 95, 340, 10, 32, "editable-flow-mlp");

addBox(editableSlide, 350, 560, 360, 275, {
  name: "interface-old-network-graph-mask",
  fill: "#FFFFFF",
  line: "#FFFFFF",
  lineWidth: 0,
  radius: 0,
});
addMlpUnit(editableSlide, 345, 530, 340, 5, 50, "editable-interface-mlp");
addText(
  editableSlide,
  1672,
  92,
  115,
  26,
  "Normalization",
  10,
  {
    fontFamily: FONT_LATIN,
    align: "center",
    name: "flow-normalization-arrow-label",
  },
);
addText(
  editableSlide,
  60,
  660,
  120,
  22,
  "Normalization",
  10,
  {
    fontFamily: FONT_LATIN,
    align: "center",
    name: "interface-normalization-arrow-label",
  },
);
addText(
  editableSlide,
  110,
  940,
  520,
  24,
  "可编辑拆解版（论文原图见第 2 页）",
  11,
  {
    color: C.muted,
    name: "editable-page-caption",
  },
);

// Slide 3: all reusable shapes stay within the same 2048 x 1000 canvas.
const library = presentation.slides.add({
  width: SLIDE_W,
  height: SLIDE_H,
});
library.background.fill = "#FFFFFF";
addText(
  library,
  56,
  30,
  1400,
  48,
  "论文 Figure 4 可替换元件库",
  34,
  { bold: true, name: "library-title" },
);
addText(
  library,
  58,
  82,
  1500,
  34,
  "每个元件都是独立对象。复制到第 1 页后，直接替换文字、变量和损失项。",
  17,
  { color: C.muted, name: "library-subtitle" },
);

const cardW = 440;
const cardH = 250;
const cardY1 = 145;
const cardY2 = 445;
const cardX = [56, 556, 1056, 1556];

function addLibraryCard(index, x, y, title, fill, line, dash = "solid") {
  addBox(library, x, y, cardW, cardH, {
    name: `library-card-${index}`,
    fill,
    line,
    dash,
    lineWidth: 1.5,
    radius: 12,
  });
  addText(library, x + 24, y + 18, cardW - 48, 36, title, 23, {
    bold: true,
    name: `library-card-title-${index}`,
  });
}

addLibraryCard(1, cardX[0], cardY1, "输入变量", C.inputFill, C.inputLine, "dashed");
addText(library, cardX[0] + 26, cardY1 + 76, cardW - 52, 138, "τ\n\nζ*     τ*", 24, {
  fontFamily: FONT_LATIN,
  align: "center",
  name: "library-input-symbols",
});

addLibraryCard(2, cardX[1], cardY1, "预测变量", C.predictionFill, C.predictionLine, "dashed");
addText(
  library,
  cardX[1] + 26,
  cardY1 + 76,
  cardW - 52,
  138,
  "ρ*     u*     p*\n\nR*",
  24,
  {
    fontFamily: FONT_LATIN,
    align: "center",
    name: "library-prediction-symbols",
  },
);

addLibraryCard(3, cardX[2], cardY1, "自动微分", C.derivativeFill, C.derivativeLine, "dashed");
addText(
  library,
  cardX[2] + 26,
  cardY1 + 70,
  cardW - 52,
  150,
  "I\n\n∂/∂τ\n\n∂/∂ζ",
  24,
  {
    fontFamily: FONT_LATIN,
    align: "center",
    name: "library-derivative-symbols",
  },
);

addLibraryCard(4, cardX[3], cardY1, "方程损失", C.equationFill, C.equationLine, "dashed");
addText(
  library,
  cardX[3] + 26,
  cardY1 + 66,
  cardW - 52,
  158,
  "Governing equations\n\nBoundary conditions\n\nInitial conditions",
  16,
  {
    fontFamily: FONT_LATIN,
    align: "center",
    name: "library-equation-content",
  },
);

addLibraryCard(5, cardX[0], cardY2, "数据损失", "#FFFFFF", C.dataLine);
addText(
  library,
  cardX[0] + 26,
  cardY2 + 70,
  cardW - 52,
  150,
  "λ_d L_data\n\nλ_Rc L_interval",
  22,
  {
    fontFamily: FONT_LATIN,
    align: "center",
    name: "library-data-loss-content",
  },
);

addLibraryCard(6, cardX[1], cardY2, "MLP / 神经元", "#FFFFFF", "#737A82");
addText(
  library,
  cardX[1] + 42,
  cardY2 + 68,
  356,
  150,
  "论文式 MLP 单元母版\n\n见第 4 页",
  20,
  {
    color: C.muted,
    align: "center",
    name: "library-mlp-reference",
  },
);

addLibraryCard(7, cardX[2], cardY2, "连线与反馈", "#FFFFFF", C.dataLine);
addArrow(library, cardX[2] + 55, cardY2 + 92, 120, 20, "library-solid-arrow");
addLine(
  library,
  cardX[2] + 260,
  cardY2 + 102,
  95,
  1,
  C.arrow,
  1.2,
  "library-feedback-horizontal-top",
);
addLine(
  library,
  cardX[2] + 354,
  cardY2 + 61,
  1,
  42,
  C.arrow,
  1.2,
  "library-feedback-vertical-right",
);
addLine(
  library,
  cardX[2] + 258,
  cardY2 + 61,
  97,
  1,
  C.arrow,
  1.2,
  "library-feedback-horizontal-bottom",
);
addText(
  library,
  cardX[2] + 32,
  cardY2 + 137,
  cardW - 64,
  86,
  "实线：数据流\n虚线：update network parameters",
  16,
  {
    color: C.muted,
    align: "center",
    name: "library-connection-note",
  },
);

addLibraryCard(8, cardX[3], cardY2, "图例", "#FFFFFF", C.dataLine);
const legendX = cardX[3] + 34;
const legendY = cardY2 + 72;
const legendRows = [
  { fill: "#FFFFFF", line: "#737A82", dash: "solid", label: "neuron", geometry: "ellipse" },
  { fill: C.inputFill, line: C.inputLine, dash: "dashed", label: "input value", geometry: "roundRect" },
  { fill: C.predictionFill, line: C.predictionLine, dash: "dashed", label: "predicted value", geometry: "roundRect" },
  { fill: C.derivativeFill, line: C.derivativeLine, dash: "dashed", label: "Automatic Differentiation", geometry: "roundRect" },
  { fill: C.equationFill, line: C.equationLine, dash: "dashed", label: "Equation Loss", geometry: "roundRect" },
  { fill: "#FFFFFF", line: C.dataLine, dash: "solid", label: "Data Loss", geometry: "roundRect" },
];
for (const [index, row] of legendRows.entries()) {
  library.shapes.add({
    geometry: row.geometry,
    name: `library-legend-symbol-${index + 1}`,
    position: {
      left: legendX,
      top: legendY + index * 25,
      width: 17,
      height: 17,
    },
    fill: row.fill,
    line: { style: row.dash, fill: row.line, width: 1.1 },
    borderRadius: row.geometry === "roundRect" ? 4 : undefined,
  });
  addText(
    library,
    legendX + 28,
    legendY + index * 25 - 3,
    290,
    23,
    row.label,
    12,
    {
      fontFamily: FONT_LATIN,
      name: `library-legend-label-${index + 1}`,
    },
  );
}

addLine(library, 56, 744, 1936, 1, "#D7DCE2", 1, "library-footer-rule");
addText(
  library,
  56,
  766,
  1936,
  96,
  "替换方法：保留第 2 页原图作对照；在第 1 页修改标签。需要新增第三个网络时，复制一条界面网络分支，替换为 ShockNet，并单独修改它的损失框。",
  18,
  {
    color: C.muted,
    align: "center",
    name: "library-guidance",
  },
);
addText(
  library,
  56,
  892,
  1936,
  38,
  "原图：F. Xing et al., Figure 4。拆解页中所有圆、框、线、箭头和文字均为 PowerPoint 原生对象。",
  14,
  {
    color: C.muted,
    align: "center",
    name: "library-source-note",
  },
);
library.speakerNotes.textFrame.setText(
  [
    "元件库按论文 Figure 4 的视觉语法拆分为输入、预测、自动微分、方程损失、数据损失、神经元和连线。",
    "这些元件均为 PowerPoint 原生对象，可单独复制、移动、改色和删除。",
  ].join("\n"),
);

// Slide 4: enlarged, exact reusable MLP units. Each visible neuron, cropped
// connection, bracket member, ellipsis dot and label remains a native object.
const mlpMaster = presentation.slides.add({
  width: SLIDE_W,
  height: SLIDE_H,
});
mlpMaster.background.fill = "#FFFFFF";
addText(
  mlpMaster,
  56,
  30,
  1400,
  48,
  "论文 Figure 4 的 MLP 单元母版",
  34,
  { bold: true, name: "mlp-master-title" },
);
addText(
  mlpMaster,
  58,
  82,
  1700,
  34,
  "按你给的截图重建。复制时框选一个单元，所有圆、斜线、括号、点线和文字都可单独编辑。",
  17,
  { color: C.muted, name: "mlp-master-subtitle" },
);

addBox(mlpMaster, 56, 134, 934, 730, {
  name: "mlp-master-flow-card",
  fill: "#FFFFFF",
  line: "#D8DDE3",
  lineWidth: 1.2,
  radius: 14,
});
addBox(mlpMaster, 1058, 134, 934, 730, {
  name: "mlp-master-interface-card",
  fill: "#FFFFFF",
  line: "#D8DDE3",
  lineWidth: 1.2,
  radius: 14,
});
addMlpUnit(
  mlpMaster,
  230,
  188,
  590,
  10,
  32,
  "mlp-master-flow-unit",
);
addMlpUnit(
  mlpMaster,
  1230,
  188,
  590,
  5,
  50,
  "mlp-master-interface-unit",
);
addText(
  mlpMaster,
  90,
  694,
  866,
  54,
  "Flow field network 单元\n10 个隐藏层 · 每层 32 个神经元",
  19,
  { align: "center", name: "mlp-master-flow-caption" },
);
addText(
  mlpMaster,
  1092,
  694,
  866,
  54,
  "Interface network 单元\n5 个隐藏层 · 每层 50 个神经元",
  19,
  { align: "center", name: "mlp-master-interface-caption" },
);
addLine(
  mlpMaster,
  1024,
  170,
  1,
  650,
  "#E1E5EA",
  1,
  "mlp-master-divider",
);
addText(
  mlpMaster,
  56,
  902,
  1936,
  52,
  "这个单元用于替换第 1 页上下两条网络中间的旧 MLP。需要别的层数或神经元数时，直接改括号上方和中间的两个文本。",
  17,
  {
    color: C.muted,
    align: "center",
    name: "mlp-master-guidance",
  },
);
mlpMaster.speakerNotes.textFrame.setText(
  [
    "单元形态按用户提供的论文截图重建。",
    "顶部括号、4x2 可见神经元、左右扇形连接、竖向省略点、横向点线、隐藏层标签和神经元数量标签均为独立 PowerPoint 原生对象。",
  ].join("\n"),
);

await (await PresentationFile.exportPptx(presentation)).save(candidatePath);
const montage = await presentation.export({
  format: "png",
  montage: true,
  scale: 1,
});
await fs.writeFile(
  path.join(outputDir, "montage.png"),
  new Uint8Array(await montage.arrayBuffer()),
);
for (const [index, slide] of presentation.slides.items.entries()) {
  const preview = await slide.export({ format: "png", scale: 1 });
  await fs.writeFile(
    path.join(outputDir, `slide-${index + 1}.png`),
    new Uint8Array(await preview.arrayBuffer()),
  );
  const layout = await slide.export({ format: "layout" });
  await fs.writeFile(
    path.join(outputDir, `slide-${index + 1}.layout.json`),
    await layout.text(),
    "utf8",
  );
}
const snapshot = await presentation.inspect({
  kind: "deck,slide,textbox,shape,image,notes",
  maxChars: 80000,
});
await fs.writeFile(
  path.join(outputDir, "snapshot.ndjson"),
  snapshot.ndjson,
  "utf8",
);
console.log(candidatePath);
