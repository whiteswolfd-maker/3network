import fs from "node:fs/promises";
import path from "node:path";
import { FileBlob, PresentationFile } from "@oai/artifact-tool";

const sourcePath = path.resolve(
  "outputs/paper_figures_20261210/editable/Figure4_双网络PINN架构_中文可编辑.pptx",
);
const outputDir = path.resolve(
  "tmp/ppt_build/reference_figure4_replica_cn/final_review",
);
await fs.mkdir(outputDir, { recursive: true });
const presentation = await PresentationFile.importPptx(
  await FileBlob.load(sourcePath),
);
const slide = presentation.slides.getItem(0);
const preview = await presentation.export({
  slide,
  format: "png",
  scale: 2,
});
await fs.writeFile(
  path.join(outputDir, "slide.png"),
  new Uint8Array(await preview.arrayBuffer()),
);
const layout = await slide.export({ format: "layout" });
await fs.writeFile(
  path.join(outputDir, "layout.json"),
  await layout.text(),
  "utf8",
);
const snapshot = await presentation.inspect({
  kind: "deck,slide,textbox,shape,image,table,chart,notes",
  maxChars: 40000,
});
await fs.writeFile(
  path.join(outputDir, "snapshot.ndjson"),
  snapshot.ndjson,
  "utf8",
);
console.log(snapshot.ndjson);
