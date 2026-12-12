import fs from "node:fs/promises";
import path from "node:path";
import { FileBlob, Presentation, PresentationFile } from "@oai/artifact-tool";

const outputDir = path.resolve("tmp/ppt_build/architecture_figure4_exact");
const candidatePath = path.join(
  outputDir,
  "三网络PINN_Figure4版架构_draft_v2.pptx",
);
await fs.mkdir(outputDir, { recursive: true });

const FONT = "Microsoft YaHei";
const C = {
  ink: "#20242A",
  muted: "#626A73",
  arrow: "#555D66",
  inputFill: "#E4F1DD",
  inputLine: "#6AA84F",
  predictionFill: "#DCEAF8",
  predictionLine: "#6FA8DC",
  derivativeFill: "#F8DDD7",
  derivativeLine: "#E58E81",
  physicsFill: "#E8E2F1",
  physicsLine: "#A38AC4",
  dataFill: "#F4F4F4",
  dataLine: "#777777",
  lossLine: "#2F3439",
};

const presentation = Presentation.create({
  slideSize: { width: 1800, height: 1100 },
});
const slide = presentation.slides.add();
slide.background.fill = "#FFFFFF";

function shape({
  geometry = "roundRect",
  left,
  top,
  width,
  height,
  fill,
  line,
  dash = "solid",
  lineWidth = 1.4,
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

function text(
  left,
  top,
  width,
  height,
  content,
  fontSize,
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
  item.text = content;
  item.text.style = {
    typeface: FONT,
    fontSize,
    bold,
    color,
    alignment: align,
    verticalAlignment: valign,
    autoFit: "shrink",
  };
  return item;
}

function label(item, content, fontSize, options = {}) {
  item.text = content;
  item.text.style = {
    typeface: FONT,
    fontSize,
    bold: Boolean(options.bold),
    color: options.color ?? C.ink,
    alignment: options.align ?? "center",
    verticalAlignment: "middle",
    autoFit: "shrink",
  };
  return item;
}

function arrowRight(left, top, width = 55, height = 18) {
  return shape({
    geometry: "rightArrow",
    left,
    top,
    width,
    height,
    fill: C.arrow,
    line: C.arrow,
    lineWidth: 0.4,
  });
}

function arrowDown(left, top, width = 18, height = 55) {
  return shape({
    geometry: "downArrow",
    left,
    top,
    width,
    height,
    fill: C.arrow,
    line: C.arrow,
    lineWidth: 0.4,
  });
}

function panelLabel(textValue, x, y, width = 60) {
  text(x, y, width, 28, textValue, 19, { bold: true, name: `panel-${textValue}` });
}

function addLayer(x, y, count, nodeRadius, name) {
  const nodes = [];
  const span = 150;
  for (let index = 0; index < count; index += 1) {
    const nodeY = y + index * (span / Math.max(1, count - 1));
    const node = shape({
      geometry: "ellipse",
      left: x - nodeRadius,
      top: nodeY - nodeRadius,
      width: nodeRadius * 2,
      height: nodeRadius * 2,
      fill: "#FFFFFF",
      line: "#737A82",
      lineWidth: 1.0,
      name: `${name}-n${index}`,
    });
    nodes.push(node);
  }
  return nodes;
}

function connectLayers(first, second, color = "#AEB4BA") {
  for (const from of first) {
    for (const to of second) {
      slide.shapes.connect(from, to, {
        kind: "straight",
        fromSide: "right",
        toSide: "left",
        line: { style: "solid", fill: color, width: 0.6 },
      });
    }
  }
}

// (a) AirNet
panelLabel("(a)", 28, 22);
text(82, 22, 720, 30, "AirNet：空气流场网络", 22, {
  bold: true,
  name: "air-heading",
});

const airInput = shape({
  left: 48,
  top: 104,
  width: 190,
  height: 230,
  fill: C.inputFill,
  line: C.inputLine,
  name: "air-input",
});
label(airInput, "输入\n\nζ\nτ(t)", 18);
text(
  54,
  340,
  185,
  42,
  "ζ=(r−Rc)/(Rs−Rc)",
  12,
  { color: C.muted, align: "center", name: "air-input-rule" },
);

text(270, 70, 500, 30, "10 个隐藏层，每层 64 神经元（tanh）", 15, {
  bold: true,
  align: "center",
  name: "air-layer-label",
});
const airLayer1 = addLayer(305, 132, 6, 10, "air-l1");
const airLayer2 = addLayer(615, 132, 6, 10, "air-l2");
connectLayers(airLayer1, airLayer2);
text(455, 200, 40, 30, "⋯", 22, {
  color: C.muted,
  align: "center",
  name: "air-layer-dots",
});
arrowRight(240, 205, 55, 20);
arrowRight(660, 205, 55, 20);

const airOut = shape({
  left: 745,
  top: 123,
  width: 220,
  height: 190,
  fill: C.predictionFill,
  line: C.predictionLine,
  name: "air-output",
});
label(airOut, "预测场\n\nρ\n\nu\n\np", 18, { bold: true });

const airDt = shape({
  left: 1020,
  top: 123,
  width: 140,
  height: 88,
  fill: C.derivativeFill,
  line: C.derivativeLine,
  name: "air-dt",
});
label(airDt, "自动微分\n∂/∂t", 15);
const airDz = shape({
  left: 1020,
  top: 226,
  width: 140,
  height: 88,
  fill: C.derivativeFill,
  line: C.derivativeLine,
  name: "air-dzeta",
});
label(airDz, "自动微分\n∂/∂ζ", 15);
arrowRight(970, 208, 42, 18);

const airPhysics = shape({
  left: 1205,
  top: 115,
  width: 225,
  height: 215,
  fill: C.physicsFill,
  line: C.physicsLine,
  dash: "dashed",
  name: "air-physics",
});
label(
  airPhysics,
  "Euler 方程\n质量 / 动量 / 能量\n\n界面条件\n激波 RH 边界",
  15,
);
arrowRight(1165, 208, 42, 18);

const airLoss = shape({
  left: 1480,
  top: 115,
  width: 260,
  height: 215,
  fill: "#FFFFFF",
  line: C.lossLine,
  lineWidth: 1.8,
  name: "air-loss",
});
label(
  airLoss,
  "L_air\n\nλd L_data + λp L_PDE\n+ L_interface + L_RH",
  15,
);
arrowRight(1435, 208, 42, 18);

const airData = shape({
  left: 1480,
  top: 52,
  width: 260,
  height: 48,
  fill: C.dataFill,
  line: C.dataLine,
  name: "air-data",
});
label(airData, "ALE 数据  ρ, u, p", 13);
arrowDown(1601, 100, 18, 15);

// Divider
slide.shapes.add({
  geometry: "line",
  position: { left: 30, top: 485, width: 1740, height: 1 },
  fill: "none",
  line: { style: "solid", fill: "#D9D9D9", width: 1 },
});

// (b) Boundary networks
panelLabel("(b)", 28, 512);
text(
  82,
  512,
  1260,
  30,
  "ContactNet 与 ShockNet：同构 MLP，独立参数和独立损失",
  21,
  { bold: true, name: "boundary-heading" },
);

const tauInput = shape({
  left: 55,
  top: 700,
  width: 145,
  height: 95,
  fill: C.inputFill,
  line: C.inputLine,
  name: "tau-input",
});
label(tauInput, "共享输入\nτ(t)", 16);

// Branch line to the two boundary networks.
slide.shapes.add({
  geometry: "line",
  position: { left: 200, top: 635, width: 1.8, height: 235 },
  fill: "none",
  line: { style: "solid", fill: C.arrow, width: 1.4 },
});
slide.shapes.add({
  geometry: "line",
  position: { left: 200, top: 747, width: 38, height: 1.8 },
  fill: "none",
  line: { style: "solid", fill: C.arrow, width: 1.4 },
});
arrowRight(238, 567, 45, 18);
arrowRight(238, 727, 45, 18);

// Contact path
text(292, 545, 400, 26, "ContactNet", 16, {
  bold: true,
  name: "contact-title",
});
const contactLayer1 = addLayer(322, 594, 5, 9, "contact-l1");
const contactLayer2 = addLayer(565, 594, 5, 9, "contact-l2");
connectLayers(contactLayer1, contactLayer2);
text(430, 645, 38, 25, "⋯", 19, {
  color: C.muted,
  align: "center",
  name: "contact-dots",
});
text(292, 680, 360, 24, "5 个隐藏层 × 50 + 线性残差", 12, {
  color: C.muted,
  name: "contact-arch",
});
arrowRight(610, 575, 40, 18);

const contactOut = shape({
  left: 664,
  top: 567,
  width: 205,
  height: 88,
  fill: C.predictionFill,
  line: C.predictionLine,
  name: "contact-output",
});
label(contactOut, "Rc = R0 · f_c(τ)", 15, { bold: true });
arrowRight(872, 575, 40, 18);

const contactDt = shape({
  left: 925,
  top: 567,
  width: 135,
  height: 88,
  fill: C.derivativeFill,
  line: C.derivativeLine,
  name: "contact-derivative",
});
label(contactDt, "自动微分\nRc_dot = dRc/dt", 13);
arrowRight(1062, 575, 40, 18);

const contactPhysics = shape({
  left: 1115,
  top: 555,
  width: 180,
  height: 118,
  fill: C.physicsFill,
  line: C.physicsLine,
  dash: "dashed",
  name: "contact-physics",
});
label(contactPhysics, "界面连续\nEuler / 初始条件", 13);
arrowRight(1298, 575, 40, 18);

const contactLoss = shape({
  left: 1360,
  top: 555,
  width: 250,
  height: 118,
  fill: "#FFFFFF",
  line: C.lossLine,
  lineWidth: 1.7,
  name: "contact-loss",
});
label(
  contactLoss,
  "L_contact\nλp L_PDE + L_if + L_interval\n+ L_IC + ws L_PCHIP",
  12,
);
const contactData = shape({
  left: 1115,
  top: 506,
  width: 495,
  height: 34,
  fill: C.dataFill,
  line: C.dataLine,
  name: "contact-data",
});
label(contactData, "ALE 接触区间 [Rc_low, Rc_up]", 12);
arrowDown(1614, 540, 18, 15);

// Shock path
text(292, 775, 400, 26, "ShockNet", 16, {
  bold: true,
  name: "shock-title",
});
const shockLayer1 = addLayer(322, 824, 5, 9, "shock-l1");
const shockLayer2 = addLayer(565, 824, 5, 9, "shock-l2");
connectLayers(shockLayer1, shockLayer2);
text(430, 875, 38, 25, "⋯", 19, {
  color: C.muted,
  align: "center",
  name: "shock-dots",
});
text(292, 910, 360, 24, "5 个隐藏层 × 50 + 线性残差", 12, {
  color: C.muted,
  name: "shock-arch",
});
arrowRight(610, 805, 40, 18);

const shockOut = shape({
  left: 664,
  top: 797,
  width: 205,
  height: 88,
  fill: C.predictionFill,
  line: C.predictionLine,
  name: "shock-output",
});
label(shockOut, "Rs = R0 · f_s(τ)", 15, { bold: true });
arrowRight(872, 805, 40, 18);

const shockDt = shape({
  left: 925,
  top: 797,
  width: 135,
  height: 88,
  fill: C.derivativeFill,
  line: C.derivativeLine,
  name: "shock-derivative",
});
label(shockDt, "自动微分\nDs = dRs/dt", 13);
arrowRight(1062, 805, 40, 18);

const shockPhysics = shape({
  left: 1115,
  top: 785,
  width: 180,
  height: 118,
  fill: C.physicsFill,
  line: C.physicsLine,
  dash: "dashed",
  name: "shock-physics",
});
label(shockPhysics, "激波 RH\nEuler-PDE", 13);
arrowRight(1298, 805, 40, 18);

const shockLoss = shape({
  left: 1360,
  top: 785,
  width: 250,
  height: 118,
  fill: "#FFFFFF",
  line: C.lossLine,
  lineWidth: 1.7,
  name: "shock-loss",
});
label(
  shockLoss,
  "L_shock\nwdλd L_data + L_IC + L_RH\n+ λp L_PDE\n+ wv L_speed + wm L_mono",
  11,
);
const shockData = shape({
  left: 1115,
  top: 736,
  width: 495,
  height: 34,
  fill: C.dataFill,
  line: C.dataLine,
  name: "shock-data",
});
label(shockData, "ALE 激波轨迹 Rs(t)", 12);
arrowDown(1614, 770, 18, 15);

// Cross-network geometry and optimizer ownership.
const coupling = shape({
  left: 1120,
  top: 403,
  width: 640,
  height: 52,
  fill: C.physicsFill,
  line: C.physicsLine,
  dash: "dashed",
  name: "shared-geometry",
});
label(
  coupling,
  "ζ ← Rc, Rs, Ds（跨网络 detach）    r = Rc + ζ(Rs − Rc)",
  14,
);

text(
  30,
  1048,
  1740,
  22,
  "θ_air ← L_air      θ_contact ← L_contact      θ_shock ← L_shock       R0 不属于任何网络输入",
  13,
  { color: C.muted, name: "optimizer-ownership" },
);

slide.speakerNotes.textFrame.setText(
  [
    "版式参考：Fulin Xing et al., Modeling Dynamic Gas-Liquid Interfaces in Underwater Explosions Using Interval-Constrained Physics-Informed Neural Networks, Figure 4.",
    "Panel (a): AirNet. Input is zeta and tau only; output is rho, u, p.",
    "Panel (b): ContactNet and ShockNet. They have the same MLP structure but separate parameters and losses.",
    "Rc and Rs are direct network outputs. Rc_dot and Ds are obtained by automatic differentiation.",
    "R0 is only a physical output-radius scale and is not an input feature.",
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
