import fs from "node:fs/promises";
import path from "node:path";
import { FileBlob, Presentation, PresentationFile } from "@oai/artifact-tool";

const outputDir = path.resolve("tmp/ppt_build/architecture_paper_style");
const candidatePath = path.join(outputDir, "三网络PINN_论文式架构_draft_v2.pptx");
await fs.mkdir(outputDir, { recursive: true });

const FONT = "Microsoft YaHei";
const COLORS = {
  ink: "#1F2933",
  muted: "#58636F",
  arrow: "#6B7280",
  inputFill: "#E9F3E4",
  inputLine: "#6AA84F",
  predictionFill: "#E3EEF9",
  predictionLine: "#6FA8DC",
  derivativeFill: "#FBE7DA",
  derivativeLine: "#E69170",
  physicsFill: "#E8E3F2",
  physicsLine: "#9B86C1",
  dataFill: "#F2F2F2",
  dataLine: "#BFBFBF",
  lossFill: "#FFFFFF",
  lossLine: "#4B5563",
  panelFill: "#FAFBFC",
  panelLine: "#AAB4BE",
};

const presentation = Presentation.create({
  slideSize: { width: 1600, height: 1000 },
});
const slide = presentation.slides.add();
slide.background.fill = "#FFFFFF";

function box({
  left,
  top,
  width,
  height,
  fill = "#FFFFFF",
  line = "#000000",
  radius = 12,
  dash = "solid",
  widthLine = 1.5,
  name,
}) {
  return slide.shapes.add({
    geometry: "roundRect",
    name,
    position: { left, top, width, height },
    fill,
    line: { style: dash, fill: line, width: widthLine },
    borderRadius: radius,
  });
}

function textBox(x, y, w, h, text, size, options = {}) {
  const shape = slide.shapes.add({
    geometry: "textbox",
    name: options.name,
    position: { left: x, top: y, width: w, height: h },
    fill: "none",
    line: { fill: "none", width: 0 },
  });
  shape.text = text;
  shape.text.style = {
    typeface: FONT,
    fontSize: size,
    bold: Boolean(options.bold),
    color: options.color ?? COLORS.ink,
    alignment: options.align ?? "left",
    verticalAlignment: options.valign ?? "middle",
    autoFit: "shrink",
  };
  return shape;
}

function labelShape(shape, text, size, options = {}) {
  shape.text = text;
  shape.text.style = {
    typeface: FONT,
    fontSize: size,
    bold: Boolean(options.bold),
    color: options.color ?? COLORS.ink,
    alignment: options.align ?? "center",
    verticalAlignment: options.valign ?? "middle",
    autoFit: "shrink",
  };
  return shape;
}

function connect(from, to, options = {}) {
  return slide.shapes.connect(from, to, {
    kind: options.kind ?? "straight",
    fromSide: options.fromSide ?? "right",
    toSide: options.toSide ?? "left",
    line: {
      style: options.dash ?? "solid",
      fill: options.color ?? COLORS.arrow,
      width: options.width ?? 1.7,
    },
    head: { type: "triangle", width: "sm", length: "sm" },
  });
}

function addMlp({
  left,
  top,
  width,
  height,
  title,
  name,
  nodeColor = "#FFFFFF",
  nodeLine = "#69727D",
}) {
  const panel = box({
    left,
    top,
    width,
    height,
    fill: COLORS.panelFill,
    line: COLORS.panelLine,
    dash: "dashed",
    widthLine: 1.1,
    radius: 16,
    name: `${name}-container`,
  });
  textBox(
    left + 10,
    top + 5,
    width - 20,
    28,
    title,
    15,
    { bold: true, align: "center", name: `${name}-label` },
  );

  const columns = [left + 54, left + width / 2, left + width - 54];
  const rows = 4;
  const radius = 10;
  const y0 = top + 48;
  const y1 = top + height - 24;
  const nodes = [];
  for (const [columnIndex, x] of columns.entries()) {
    nodes[columnIndex] = [];
    for (let row = 0; row < rows; row += 1) {
      const y = y0 + row * ((y1 - y0) / (rows - 1));
      const node = slide.shapes.add({
        geometry: "ellipse",
        name: `${name}-n${columnIndex}-${row}`,
        position: {
          left: x - radius,
          top: y - radius,
          width: radius * 2,
          height: radius * 2,
        },
        fill: nodeColor,
        line: { style: "solid", fill: nodeLine, width: 1 },
      });
      nodes[columnIndex].push(node);
    }
  }
  for (let column = 0; column < columns.length - 1; column += 1) {
    for (const source of nodes[column]) {
      for (const target of nodes[column + 1]) {
        slide.shapes.connect(source, target, {
          kind: "straight",
          fromSide: "right",
          toSide: "left",
          line: { style: "solid", fill: "#A7ADB4", width: 0.55 },
        });
      }
    }
  }
  return { panel, nodes };
}

// Title
textBox(42, 20, 1150, 46, "三网络 PINN 网络架构", 32, {
  bold: true,
  name: "main-title",
});
textBox(
  42,
  66,
  1260,
  28,
  "参考气液界面论文 Figure 4：时间/几何输入 → 网络 → 物理预测量 → 损失",
  15,
  { color: COLORS.muted, name: "subtitle" },
);

// AirNet
textBox(42, 106, 920, 34, "AirNet｜空气流场网络", 21, {
  bold: true,
  name: "air-title",
});
const airInput = box({
  left: 42,
  top: 150,
  width: 235,
  height: 180,
  fill: COLORS.inputFill,
  line: COLORS.inputLine,
  name: "air-input",
});
labelShape(airInput, "输入\n\nζ = (r − Rc)/(Rs − Rc)\n\nτ(t)", 18, {
  bold: false,
});
const airMlp = addMlp({
  left: 315,
  top: 140,
  width: 485,
  height: 205,
  title: "10 个隐藏层 × 64 神经元，tanh",
  name: "air-mlp",
});
const airOut = box({
  left: 860,
  top: 165,
  width: 205,
  height: 150,
  fill: COLORS.predictionFill,
  line: COLORS.predictionLine,
  name: "air-output",
});
labelShape(airOut, "预测\n\nρ\n\nu\n\np", 20, { bold: true });
const airPde = box({
  left: 1110,
  top: 155,
  width: 185,
  height: 170,
  fill: COLORS.physicsFill,
  line: COLORS.physicsLine,
  name: "air-physics",
});
labelShape(airPde, "自动微分\n\n∂/∂t，∂/∂ζ", 17);
const airLoss = box({
  left: 1340,
  top: 138,
  width: 220,
  height: 210,
  fill: COLORS.lossFill,
  line: COLORS.lossLine,
  widthLine: 1.8,
  name: "air-loss",
});
labelShape(
  airLoss,
  "L_air\n\nλd L_data + λp L_PDE\n+ L_interface + L_RH",
  16,
);
const airData = box({
  left: 1340,
  top: 76,
  width: 220,
  height: 45,
  fill: COLORS.dataFill,
  line: COLORS.dataLine,
  widthLine: 1.0,
  radius: 8,
  name: "air-data",
});
labelShape(airData, "ALE 空气数据  ρ, u, p", 14);

connect(airInput, airMlp.panel);
connect(airMlp.panel, airOut);
connect(airOut, airPde);
connect(airPde, airLoss);
connect(airData, airLoss, { fromSide: "bottom", toSide: "top" });

// Shared boundary input
const boundaryInput = box({
  left: 42,
  top: 465,
  width: 205,
  height: 300,
  fill: COLORS.inputFill,
  line: COLORS.inputLine,
  name: "boundary-input",
});
labelShape(
  boundaryInput,
  "边界网络输入\n\nτ(t)\n\n\nR0 仅作为\n半径输出尺度\n不是网络输入",
  16,
);

textBox(310, 385, 860, 32, "边界网络｜ContactNet 与 ShockNet 同构，参数和损失独立", 20, {
  bold: true,
  name: "boundary-title",
});

// ContactNet
const contactTop = 425;
const contactMlp = addMlp({
  left: 310,
  top: contactTop,
  width: 485,
  height: 175,
  title: "5 个隐藏层 × 50 神经元 + 线性残差",
  name: "contact-mlp",
});
const contactOut = box({
  left: 845,
  top: contactTop + 36,
  width: 215,
  height: 105,
  fill: COLORS.predictionFill,
  line: COLORS.predictionLine,
  name: "contact-output",
});
labelShape(contactOut, "Rc = R0 · MLP_c(τ)", 18, {
  bold: true,
});
const contactDerivative = box({
  left: 1105,
  top: contactTop + 36,
  width: 145,
  height: 105,
  fill: COLORS.derivativeFill,
  line: COLORS.derivativeLine,
  name: "contact-derivative",
});
labelShape(contactDerivative, "自动微分\n\nRc_dot = dRc/dt", 16);
const contactLoss = box({
  left: 1295,
  top: contactTop,
  width: 265,
  height: 175,
  fill: COLORS.lossFill,
  line: COLORS.lossLine,
  widthLine: 1.8,
  name: "contact-loss",
});
labelShape(
  contactLoss,
  "L_contact\n\nλp L_PDE + L_interface\n+ L_interval + L_IC\n+ ws L_PCHIP",
  15,
);
const contactData = box({
  left: 1295,
  top: contactTop - 34,
  width: 265,
  height: 30,
  fill: COLORS.dataFill,
  line: COLORS.dataLine,
  widthLine: 1.0,
  radius: 7,
  name: "contact-data",
});
labelShape(contactData, "ALE 接触区间 [Rc_low, Rc_up]", 13);

connect(boundaryInput, contactMlp.panel, {
  kind: "elbow",
  fromSide: "right",
  toSide: "left",
});
connect(contactMlp.panel, contactOut);
connect(contactOut, contactDerivative);
connect(contactDerivative, contactLoss);
connect(contactData, contactLoss, { fromSide: "bottom", toSide: "top" });

// ShockNet
const shockTop = 700;
const shockMlp = addMlp({
  left: 310,
  top: shockTop,
  width: 485,
  height: 175,
  title: "5 个隐藏层 × 50 神经元 + 线性残差",
  name: "shock-mlp",
});
const shockOut = box({
  left: 845,
  top: shockTop + 36,
  width: 215,
  height: 105,
  fill: COLORS.predictionFill,
  line: COLORS.predictionLine,
  name: "shock-output",
});
labelShape(shockOut, "Rs = R0 · MLP_s(τ)", 18, {
  bold: true,
});
const shockDerivative = box({
  left: 1105,
  top: shockTop + 36,
  width: 145,
  height: 105,
  fill: COLORS.derivativeFill,
  line: COLORS.derivativeLine,
  name: "shock-derivative",
});
labelShape(shockDerivative, "自动微分\n\nDs = dRs/dt", 16);
const shockLoss = box({
  left: 1295,
  top: shockTop,
  width: 265,
  height: 175,
  fill: COLORS.lossFill,
  line: COLORS.lossLine,
  widthLine: 1.8,
  name: "shock-loss",
});
labelShape(
  shockLoss,
  "L_shock\n\nwdλd L_data + L_IC + L_RH\n+ λp L_PDE\n+ wv L_speed + wm L_mono",
  14,
);
const shockData = box({
  left: 1295,
  top: shockTop - 34,
  width: 265,
  height: 30,
  fill: COLORS.dataFill,
  line: COLORS.dataLine,
  widthLine: 1.0,
  radius: 7,
  name: "shock-data",
});
labelShape(shockData, "ALE 激波轨迹 Rs(t)", 13);

connect(boundaryInput, shockMlp.panel, {
  kind: "elbow",
  fromSide: "right",
  toSide: "left",
});
connect(shockMlp.panel, shockOut);
connect(shockOut, shockDerivative);
connect(shockDerivative, shockLoss);
connect(shockData, shockLoss, { fromSide: "bottom", toSide: "top" });

// Geometry and cross-network coupling.
const geometry = box({
  left: 845,
  top: 640,
  width: 405,
  height: 48,
  fill: COLORS.physicsFill,
  line: COLORS.physicsLine,
  widthLine: 1.2,
  radius: 9,
  name: "geometry-coupling",
});
labelShape(
  geometry,
  "ζ = (r − Rc)/(Rs − Rc)；Rc、Rs、Ds 跨网络 detach",
  14,
);
connect(contactOut, geometry, {
  kind: "elbow",
  fromSide: "bottom",
  toSide: "left",
  color: COLORS.physicsLine,
  dash: "dashed",
  width: 1.2,
});
connect(shockOut, geometry, {
  kind: "elbow",
  fromSide: "top",
  toSide: "left",
  color: COLORS.physicsLine,
  dash: "dashed",
  width: 1.2,
});

// Footer: the three losses own separate parameter sets.
textBox(
  42,
  905,
  1500,
  30,
  "总目标：L = L_air + L_contact + L_shock。跨网络边界值 detach，三个常驻 Adam 分别更新所属网络。",
  15,
  { bold: true, name: "gradient-contract" },
);
textBox(
  42,
  940,
  1500,
  30,
  "θ_air ← L_air      θ_contact ← L_contact      θ_shock ← L_shock      R0 不作为任何网络的输入特征",
  14,
  { color: COLORS.muted, name: "architecture-contract" },
);

slide.speakerNotes.textFrame.setText(
  [
    "版式参考：Fulin Xing et al., Modeling Dynamic Gas-Liquid Interfaces in Underwater Explosions Using Interval-Constrained Physics-Informed Neural Networks, Figure 4.",
    "网络结构和输入输出以当前正式配置和代码为准。",
    "AirNet 输入为 (ζ, τ)，不输入 R0。ContactNet 与 ShockNet 均只输入 τ，R0 只作为物理半径输出尺度。",
    "Rc 和 Rs 由各自 MLP 直接预测，速度由自动微分得到。",
    "跨网络边界值在损失中 detach，三个常驻 Adam 分别更新 AirNet、ContactNet 和 ShockNet。",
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
