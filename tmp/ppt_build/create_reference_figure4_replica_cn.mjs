import fs from "node:fs/promises";
import path from "node:path";
import { Presentation, PresentationFile } from "@oai/artifact-tool";

const outputDir = path.resolve("tmp/ppt_build/reference_figure4_replica_cn");
const candidatePath = path.join(
  outputDir,
  "Figure4_双网络PINN架构_中文可编辑_draft_v2.pptx",
);
await fs.mkdir(outputDir, { recursive: true });

const FONT = "Microsoft YaHei";
const C = {
  ink: "#1E2328",
  muted: "#60676E",
  arrow: "#555B61",
  inputFill: "#E5F1DF",
  inputLine: "#6BAA4F",
  predFill: "#DDEBF8",
  predLine: "#6FA8DC",
  adFill: "#F8DDDA",
  adLine: "#E1847D",
  eqFill: "#E8E2F1",
  eqLine: "#9D86C1",
  dataFill: "#FFFFFF",
  dataLine: "#4B5157",
};

const presentation = Presentation.create({
  slideSize: { width: 2048, height: 1000 },
});
const slide = presentation.slides.add();
slide.background.fill = "#FFFFFF";

function addShape({
  geometry = "roundRect",
  left,
  top,
  width,
  height,
  fill,
  line,
  dash = "solid",
  lineWidth = 1.3,
  name,
}) {
  return slide.shapes.add({
    geometry,
    name,
    position: { left, top, width, height },
    fill,
    line: { style: dash, fill: line, width: lineWidth },
    borderRadius: geometry === "roundRect" ? 9 : undefined,
  });
}

function addText(
  left,
  top,
  width,
  height,
  value,
  size,
  {
    bold = false,
    color = C.ink,
    align = "left",
    valign = "middle",
    name,
  } = {},
) {
  const item = slide.shapes.add({
    geometry: "textbox",
    name,
    position: { left, top, width, height },
    fill: "none",
    line: { fill: "none", width: 0 },
  });
  item.text = value;
  item.text.style = {
    typeface: FONT,
    fontSize: size,
    bold,
    color,
    alignment: align,
    verticalAlignment: valign,
    autoFit: "shrink",
  };
  return item;
}

function setText(item, value, size, options = {}) {
  item.text = value;
  item.text.style = {
    typeface: FONT,
    fontSize: size,
    bold: Boolean(options.bold),
    color: options.color ?? C.ink,
    alignment: options.align ?? "center",
    verticalAlignment: "middle",
    autoFit: "shrink",
  };
  return item;
}

function arrowRight(left, top, width = 48, height = 16, color = C.arrow) {
  return addShape({
    geometry: "rightArrow",
    left,
    top,
    width,
    height,
    fill: color,
    line: color,
    lineWidth: 0.2,
  });
}

function arrowDown(left, top, width = 16, height = 42, color = C.arrow) {
  return addShape({
    geometry: "downArrow",
    left,
    top,
    width,
    height,
    fill: color,
    line: color,
    lineWidth: 0.2,
  });
}

function arrowUp(left, top, width = 16, height = 42, color = C.arrow) {
  return addShape({
    geometry: "upArrow",
    left,
    top,
    width,
    height,
    fill: color,
    line: color,
    lineWidth: 0.2,
  });
}

function line(left, top, width, height, color = C.arrow, dash = "solid") {
  return slide.shapes.add({
    geometry: "line",
    position: { left, top, width, height },
    fill: "none",
    line: { style: dash, fill: color, width: 1.2 },
  });
}

function node(x, y, radius, name) {
  return addShape({
    geometry: "ellipse",
    left: x - radius,
    top: y - radius,
    width: radius * 2,
    height: radius * 2,
    fill: "#FFFFFF",
    line: "#70777E",
    lineWidth: 0.9,
    name,
  });
}

function fanConnections(leftNodes, rightNodes, name) {
  for (const [fromIndex, from] of leftNodes.entries()) {
    for (const [toIndex, to] of rightNodes.entries()) {
      slide.shapes.connect(from, to, {
        kind: "straight",
        fromSide: "right",
        toSide: "left",
        line: {
          style: "solid",
          fill: "#A6ADB4",
          width: 0.45,
        },
      });
    }
  }
}

function addColumn(left, top, count, radius, name) {
  const span = 210;
  return Array.from({ length: count }, (_, index) =>
    node(
      left,
      top + index * (span / Math.max(1, count - 1)),
      radius,
      `${name}-${index}`,
    ),
  );
}

// Panel labels and panel titles only; original figure has no large in-figure title.
addText(28, 20, 80, 34, "(a)", 20, {
  bold: true,
  name: "panel-a",
});
addText(82, 20, 760, 34, "流场网络", 23, {
  bold: true,
  name: "flow-title",
});

// Raw/top normalized inputs.
const rawInput = addShape({
  geometry: "ellipse",
  left: 38,
  top: 250,
  width: 68,
  height: 44,
  fill: "#FFFFFF",
  line: C.dataLine,
  lineWidth: 1.3,
  name: "raw-input-circle",
});
setText(rawInput, "τ", 18);
const normBox = addShape({
  left: 165,
  top: 120,
  width: 130,
  height: 300,
  fill: C.inputFill,
  line: C.inputLine,
  dash: "dashed",
  name: "flow-normalized-inputs",
});
setText(normBox, "归一化输入\n\nζ*\n\nτ*", 16);
arrowRight(110, 262, 52, 17);
addText(112, 281, 55, 22, "τ", 12, {
  color: C.muted,
  align: "center",
});

// Air MLP.
addText(
  345,
  83,
  600,
  28,
  "10 个全连接隐藏层，每层 32 个神经元",
  14,
  { bold: true, align: "center", name: "flow-network-label" },
);
const airNodes1 = addColumn(380, 145, 6, 10, "flow-node-left");
const airNodes2 = addColumn(700, 145, 6, 10, "flow-node-right");
fanConnections(airNodes1, airNodes2, "flow-fan");
addText(525, 218, 50, 30, "⋯", 22, {
  color: C.muted,
  align: "center",
  name: "flow-layer-dots",
});
arrowRight(297, 253, 58, 18);
arrowRight(713, 253, 58, 18);

// Flow-field predictions.
const flowOutput = addShape({
  left: 785,
  top: 125,
  width: 240,
  height: 280,
  fill: C.predFill,
  line: C.predLine,
  dash: "dashed",
  name: "flow-predictions",
});
setText(flowOutput, "预测值\n\nu*\n\np*\n\nρ*", 17, { bold: true });

// Automatic differentiation and transformed derivatives.
const flowTimeAD = addShape({
  left: 1070,
  top: 150,
  width: 115,
  height: 210,
  fill: C.adFill,
  line: C.adLine,
  dash: "dashed",
  name: "flow-time-ad",
});
setText(flowTimeAD, "I\n\n∂/∂τ", 16);
arrowRight(1028, 245, 38, 16);
const flowTimeDerivative = addShape({
  left: 1218,
  top: 150,
  width: 115,
  height: 210,
  fill: C.predFill,
  line: C.predLine,
  dash: "dashed",
  name: "flow-time-derivative",
});
setText(flowTimeDerivative, "u\np\nρ\n\n∂u/∂τ\n∂p/∂τ\n∂ρ/∂τ", 11);
arrowRight(1187, 245, 28, 16);
const flowSpaceAD = addShape({
  left: 1366,
  top: 150,
  width: 115,
  height: 210,
  fill: C.adFill,
  line: C.adLine,
  dash: "dashed",
  name: "flow-space-ad",
});
setText(flowSpaceAD, "I\n\n∂/∂ζ", 16);
arrowRight(1335, 245, 28, 16);

// Physics equation loss.
const flowEquation = addShape({
  left: 1515,
  top: 115,
  width: 230,
  height: 285,
  fill: C.eqFill,
  line: C.eqLine,
  dash: "dashed",
  name: "flow-equation-loss",
});
setText(
  flowEquation,
  "控制方程\n质量 / 动量 / 能量\n\n边界条件\n\n初始条件",
  15,
);
arrowRight(1485, 245, 27, 16);

// Flow data and final data loss.
const flowData = addShape({
  left: 1770,
  top: 48,
  width: 230,
  height: 70,
  fill: C.dataFill,
  line: C.dataLine,
  name: "flow-training-data",
});
setText(flowData, "训练数据\n\n归一化", 13);
const flowLoss = addShape({
  left: 1770,
  top: 145,
  width: 230,
  height: 165,
  fill: "#FFFFFF",
  line: C.dataLine,
  lineWidth: 1.8,
  name: "flow-data-loss",
});
setText(flowLoss, "流场损失\n\nλ_d L_data\n+ λ_eq L_eq", 14);
arrowRight(1748, 245, 20, 16);
arrowDown(1879, 120, 14, 22);

// Cross-network detachment marker.
line(1275, 368, 0, 0.8, C.muted, "dashed");
line(1275, 368, 0.8, 145, C.muted, "dashed");
addText(1290, 430, 135, 24, "断梯度", 11, {
  color: C.muted,
  name: "detach-note",
});

// Panel b divider.
line(25, 475, 1998, 0.8, "#D7D7D7");
addText(28, 496, 80, 34, "(b)", 20, {
  bold: true,
  name: "panel-b",
});
addText(82, 496, 900, 34, "界面网络（区间约束）", 23, {
  bold: true,
  name: "interface-title",
});

// Bottom normalized interface input.
const interfaceInput = addShape({
  left: 165,
  top: 580,
  width: 130,
  height: 300,
  fill: C.inputFill,
  line: C.inputLine,
  dash: "dashed",
  name: "interface-normalized-input",
});
setText(interfaceInput, "归一化输入\n\nτ*", 16);
line(70, 276, 0.8, 430, C.arrow);
line(70, 706, 95, 0.8, C.arrow);
addText(84, 660, 78, 22, "归一化", 11, {
  color: C.muted,
  align: "center",
});
arrowRight(297, 700, 58, 18);

// Interface MLP.
addText(
  345,
  540,
  600,
  28,
  "6 个全连接隐藏层，每层 50 个神经元",
  14,
  { bold: true, align: "center", name: "interface-network-label" },
);
const interfaceNodes1 = addColumn(380, 605, 6, 10, "interface-node-left");
const interfaceNodes2 = addColumn(700, 605, 6, 10, "interface-node-right");
fanConnections(interfaceNodes1, interfaceNodes2, "interface-fan");
addText(525, 678, 50, 30, "⋯", 22, {
  color: C.muted,
  align: "center",
  name: "interface-layer-dots",
});
arrowRight(713, 710, 58, 18);

// Interface predictions and derivatives.
const interfaceOutput = addShape({
  left: 785,
  top: 600,
  width: 220,
  height: 220,
  fill: C.predFill,
  line: C.predLine,
  dash: "dashed",
  name: "interface-prediction",
});
setText(interfaceOutput, "预测值\n\nR*", 17, { bold: true });
const interfaceTimeAD = addShape({
  left: 1045,
  top: 620,
  width: 115,
  height: 180,
  fill: C.adFill,
  line: C.adLine,
  dash: "dashed",
  name: "interface-time-ad",
});
setText(interfaceTimeAD, "I\n\n∂/∂τ", 16);
arrowRight(1008, 710, 32, 16);
const interfaceTimeDerivative = addShape({
  left: 1195,
  top: 620,
  width: 120,
  height: 180,
  fill: C.predFill,
  line: C.predLine,
  dash: "dashed",
  name: "interface-time-derivative",
});
setText(interfaceTimeDerivative, "R\nL\nR_dot\nL_dot", 14);
arrowRight(1163, 710, 27, 16);
const interfaceSpaceAD = addShape({
  left: 1350,
  top: 620,
  width: 115,
  height: 180,
  fill: C.adFill,
  line: C.adLine,
  dash: "dashed",
  name: "interface-space-ad",
});
setText(interfaceSpaceAD, "I\n\n∂/∂ζ", 16);
arrowRight(1318, 710, 28, 16);
const interfaceEquation = addShape({
  left: 1500,
  top: 575,
  width: 220,
  height: 270,
  fill: C.eqFill,
  line: C.eqLine,
  dash: "dashed",
  name: "interface-equation-loss",
});
setText(interfaceEquation, "控制方程\n\n初始条件", 15);
arrowRight(1468, 710, 27, 16);

// Interface interval data and loss.
const intervalData = addShape({
  left: 1710,
  top: 710,
  width: 285,
  height: 95,
  fill: C.dataFill,
  line: C.dataLine,
  name: "interval-data",
});
setText(intervalData, "区间数据\nR_s⁻ ≤ R ≤ R_s⁺", 13);
const interfaceLoss = addShape({
  left: 1710,
  top: 585,
  width: 285,
  height: 105,
  fill: "#FFFFFF",
  line: C.dataLine,
  lineWidth: 1.8,
  name: "interface-data-loss",
});
setText(
  interfaceLoss,
  "界面损失\nλ_Rc L_interval + λ_Req L_eq",
  13,
);
arrowUp(1852, 692, 14, 18);
addText(
  1765,
  510,
  260,
  35,
  "R_s 为给定数据",
  12,
  { color: C.muted, align: "center", name: "given-rs-note" },
);

// Backpropagation back to both networks.
line(1852, 915, 0.8, 55, C.arrow, "dashed");
line(372, 969, 1480, 0.8, C.arrow, "dashed");
line(372, 738, 0, 231, C.arrow, "dashed");
arrowRight(340, 742, 42, 14);
addText(
  870,
  940,
  500,
  30,
  "反向传播：更新网络参数",
  12,
  { color: C.muted, align: "center", name: "backpropagation" },
);

// Compact translated legend.
const legendTop = 930;
addText(1420, 890, 120, 28, "图例", 14, {
  bold: true,
  name: "legend-title",
});
const legendItems = [
  ["neuron", "神经元", "ellipse", "#FFFFFF", "#70777E", false],
  ["input", "输入量", "roundRect", C.inputFill, C.inputLine, true],
  ["prediction", "预测值", "roundRect", C.predFill, C.predLine, true],
  ["ad", "自动微分", "roundRect", C.adFill, C.adLine, true],
  ["equation", "方程损失", "roundRect", C.eqFill, C.eqLine, true],
  ["data", "数据损失", "roundRect", "#FFFFFF", C.dataLine, false],
];
let legendX = 1420;
for (const [key, label, geometry, fill, lineColor, dashed] of legendItems) {
  addShape({
    geometry,
    left: legendX,
    top: 920,
    width: 22,
    height: 22,
    fill,
    line: lineColor,
    dash: dashed ? "dashed" : "solid",
    name: `legend-${key}-shape`,
  });
  addText(legendX + 28, 914, 74, 34, label, 11, {
    color: C.muted,
    name: `legend-${key}-label`,
  });
  legendX += 100;
}

slide.speakerNotes.textFrame.setText(
  [
    "中文翻译依据：Fulin Xing et al., Modeling Dynamic Gas–Liquid Interfaces in Underwater Explosions Using Interval-Constrained Physics-Informed Neural Networks, Figure 4.",
    "本页是原论文 Figure 4 的可编辑中文复刻，不叠加本项目的三网络设计。",
    "所有框、神经元、连线、箭头、文字和图例都可以在 PowerPoint 中单独选中和修改。",
  ].join("\n"),
);

await (await PresentationFile.exportPptx(presentation)).save(candidatePath);
const preview = await presentation.export({
  slide,
  format: "png",
  scale: 2,
});
await fs.writeFile(
  path.join(outputDir, "slide-1.png"),
  new Uint8Array(await preview.arrayBuffer()),
);
const layout = await slide.export({ format: "layout" });
await fs.writeFile(
  path.join(outputDir, "slide-1.layout.json"),
  await layout.text(),
  "utf8",
);
const snapshot = await presentation.inspect({
  kind: "deck,slide,textbox,shape,notes,layout",
  maxChars: 40000,
});
await fs.writeFile(
  path.join(outputDir, "snapshot.ndjson"),
  snapshot.ndjson,
  "utf8",
);
console.log(candidatePath);
