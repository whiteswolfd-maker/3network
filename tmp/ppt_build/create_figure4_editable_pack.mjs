import fs from "node:fs/promises";
import path from "node:path";
import { FileBlob, PresentationFile } from "@oai/artifact-tool";

const sourceDeck = path.resolve(
  "outputs/paper_figures_20261210/editable/Figure4_双网络PINN架构_中文可编辑.pptx",
);
const originalImage = path.resolve(
  "outputs/paper_figures_20261210/Figure4_论文原图.png",
);
const outputDir = path.resolve("tmp/ppt_build/figure4_editable_pack");
const candidatePath = path.join(
  outputDir,
  "论文Figure4_原图与可编辑拆解_draft.pptx",
);
await fs.mkdir(outputDir, { recursive: true });

const FONT = "Microsoft YaHei";
const palette = {
  ink: "#20242A",
  muted: "#626A73",
  inputFill: "#E5F1DF",
  inputLine: "#6BAA4F",
  predFill: "#DDEBF8",
  predLine: "#6FA8DC",
  adFill: "#F8DDDA",
  adLine: "#E1847D",
  eqFill: "#E8E2F1",
  eqLine: "#9D86C1",
  dataLine: "#4B5157",
};

const presentation = await PresentationFile.importPptx(
  await FileBlob.load(sourceDeck),
);
const originalBytes = await fs.readFile(originalImage);

function addText(slide, left, top, width, height, text, size, options = {}) {
  const shape = slide.shapes.add({
    geometry: "textbox",
    name: options.name,
    position: { left, top, width, height },
    fill: "none",
    line: { fill: "none", width: 0 },
  });
  shape.text = text;
  shape.text.style = {
    typeface: FONT,
    fontSize: size,
    bold: Boolean(options.bold),
    color: options.color ?? palette.ink,
    alignment: options.align ?? "left",
    verticalAlignment: options.valign ?? "middle",
    autoFit: "shrink",
  };
  return shape;
}

function addBox(slide, left, top, width, height, fill, line, options = {}) {
  const shape = slide.shapes.add({
    geometry: "roundRect",
    name: options.name,
    position: { left, top, width, height },
    fill,
    line: {
      style: options.dash ?? "solid",
      fill: line,
      width: options.lineWidth ?? 1.4,
    },
    borderRadius: 10,
  });
  if (options.text !== undefined) {
    shape.text = options.text;
    shape.text.style = {
      typeface: FONT,
      fontSize: options.fontSize ?? 16,
      bold: Boolean(options.bold),
      color: options.color ?? palette.ink,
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

function addArrow(slide, left, top, width = 60, height = 20) {
  return slide.shapes.add({
    geometry: "rightArrow",
    position: { left, top, width, height },
    fill: "#555B61",
    line: { fill: "#555B61", width: 0.2 },
  });
}

// Slide 1: untouched source figure.
const originalSlide = presentation.slides.add();
originalSlide.moveTo(1);
originalSlide.background.fill = "#FFFFFF";
addText(
  originalSlide,
  54,
  20,
  1200,
  40,
  "论文 Figure 4 原始架构图",
  26,
  { bold: true, name: "original-title" },
);
addText(
  originalSlide,
  56,
  58,
  1350,
  28,
  "原始图像仅作对照；第 2 页为可编辑拆解版",
  13,
  { color: palette.muted, name: "original-subtitle" },
);
const image = originalSlide.images.add({
  blob: originalBytes,
  contentType: "image/png",
  alt: "论文 Figure 4 原始双网络 PINN 架构图",
  fit: "contain",
  position: { left: 54, top: 95, width: 1940, height: 870 },
});
image.lockAspectRatio = true;
originalSlide.speakerNotes.textFrame.setText(
  "原始图像裁自 Fulin Xing et al. 的论文 Figure 4，用作重画和替换内容的参照。",
);

// Existing slide becomes slide 2. Add a small page label without changing
// any of its decomposed native architecture objects.
const editableSlide = presentation.slides.getItem(1);
addText(
  editableSlide,
  1540,
  16,
  470,
  34,
  "中文可编辑拆解版",
  13,
  { color: palette.muted, align: "right", name: "editable-badge" },
);
editableSlide.speakerNotes.textFrame.setText(
  [
    "版式参考：Fulin Xing et al., Modeling Dynamic Gas–Liquid Interfaces in Underwater Explosions Using Interval-Constrained Physics-Informed Neural Networks, Figure 4.",
    "本页是论文 Figure 4 的中文可编辑复刻。所有方框、神经元、箭头、文字和公式均为独立对象。",
    "可直接在本页替换网络名称、输入变量、预测变量、层数、损失项和物理说明。",
  ].join("\n"),
);

// Slide 3: detached, reusable component library.
const library = presentation.slides.add();
library.moveTo(3);
library.background.fill = "#FFFFFF";
addText(library, 54, 25, 1180, 42, "Figure 4 可替换元件库", 28, {
  bold: true,
  name: "library-title",
});
addText(
  library,
  56,
  67,
  1500,
  30,
  "复制任意元件到第 2 页，再修改文字、尺寸、颜色或层级",
  14,
  { color: palette.muted, name: "library-subtitle" },
);

const cards = [
  { x: 55, y: 130, title: "输入变量", body: "在此填写\n输入变量与单位", fill: palette.inputFill, line: palette.inputLine },
  { x: 535, y: 130, title: "预测变量", body: "在此填写\n输出变量与符号", fill: palette.predFill, line: palette.predLine },
  { x: 1015, y: 130, title: "自动微分", body: "∂/∂τ\n∂/∂ζ", fill: palette.adFill, line: palette.adLine },
  { x: 1495, y: 130, title: "控制方程", body: "方程残差\n边界条件\n初始条件", fill: palette.eqFill, line: palette.eqLine },
  { x: 55, y: 500, title: "数据损失", body: "λ_data L_data\n\n填写数据项", fill: "#FFFFFF", line: palette.dataLine },
  { x: 535, y: 500, title: "方程损失", body: "λ_eq L_eq\n\n填写物理残差", fill: palette.eqFill, line: palette.eqLine },
  { x: 1015, y: 500, title: "界面/区间数据", body: "R⁻ ≤ R ≤ R⁺\n\n填写区间或标签", fill: "#FFFFFF", line: palette.dataLine },
  { x: 1495, y: 500, title: "箭头与连线", body: "删除后从“插入 → 形状”\n重新添加即可", fill: "#FFFFFF", line: "#7A828A" },
];

for (const [index, card] of cards.entries()) {
  const box = addBox(
    library,
    card.x,
    card.y,
    430,
    300,
    card.fill,
    card.line,
    {
      name: `library-card-${index + 1}`,
      lineWidth: 1.5,
      dash: index === 7 ? "dashed" : "solid",
    },
  );
  addText(
    library,
    card.x + 24,
    card.y + 20,
    382,
    36,
    card.title,
    20,
    { bold: true, name: `library-card-title-${index + 1}` },
  );
  addText(
    library,
    card.x + 24,
    card.y + 78,
    382,
    180,
    card.body,
    17,
    {
      color: palette.muted,
      align: "center",
      name: `library-card-body-${index + 1}`,
    },
  );
}

// A small editable MLP swatch in the first row, second card.
const swatchNodes = [];
for (const [column, x] of [630, 830].entries()) {
  for (let row = 0; row < 4; row += 1) {
    swatchNodes.push(
      addCircle(
        library,
        x - 8,
        230 + row * 40,
        16,
        `library-node-${column}-${row}`,
      ),
    );
  }
}
for (const from of swatchNodes.slice(0, 4)) {
  for (const to of swatchNodes.slice(4)) {
    library.shapes.connect(from, to, {
      kind: "straight",
      fromSide: "right",
      toSide: "left",
      line: { style: "solid", fill: "#AAB0B6", width: 0.45 },
    });
  }
}
addText(
  library,
  573,
  348,
  320,
  40,
  "在此填写层数、宽度和激活函数",
  12,
  { color: palette.muted, align: "center", name: "library-network-placeholder" },
);
addArrow(library, 1170, 310, 190, 22);
addText(
  library,
  1275,
  340,
  170,
  34,
  "可复制箭头",
  12,
  { color: palette.muted, align: "center", name: "library-arrow-note" },
);

addText(
  library,
  55,
  860,
  1900,
  50,
  "建议：保留第 1 页作为原图参考，在第 2 页修改主图；本章节拆解件可无限复制。",
  14,
  { color: palette.muted, align: "center", name: "library-guidance" },
);
library.speakerNotes.textFrame.setText(
  "元件库中的输入、预测、自动微分、方程、数据损失和箭头均为独立对象，可复制到第 2 页后替换。",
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
}
const snapshot = await presentation.inspect({
  kind: "deck,slide,textbox,shape,image,notes",
  maxChars: 40000,
});
await fs.writeFile(
  path.join(outputDir, "snapshot.ndjson"),
  snapshot.ndjson,
  "utf8",
);
console.log(candidatePath);
