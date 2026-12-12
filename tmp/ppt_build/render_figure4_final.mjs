import fs from "node:fs/promises";
import path from "node:path";
import { FileBlob, PresentationFile } from "@oai/artifact-tool";

const finalPath = path.resolve(
  "outputs/paper_figures_20261210/editable/论文Figure4_原图_可编辑拆解_单元版_完成.pptx",
);
const renderDir = path.resolve(
  "tmp/ppt_build/final_figure4_edit_kit/final_review",
);
await fs.mkdir(renderDir, { recursive: true });

const presentation = await PresentationFile.importPptx(
  await FileBlob.load(finalPath),
);
for (const [index, slide] of presentation.slides.items.entries()) {
  const preview = await slide.export({ format: "png", scale: 1 });
  await fs.writeFile(
    path.join(renderDir, `slide-${index + 1}.png`),
    new Uint8Array(await preview.arrayBuffer()),
  );
}
const montage = await presentation.export({
  format: "png",
  montage: true,
  scale: 1,
});
await fs.writeFile(
  path.join(renderDir, "montage.png"),
  new Uint8Array(await montage.arrayBuffer()),
);
const snapshot = await presentation.inspect({
  kind: "deck,slide,textbox,shape,image,notes,layout",
  maxChars: 120000,
});
await fs.writeFile(
  path.join(renderDir, "snapshot.ndjson"),
  snapshot.ndjson,
  "utf8",
);
console.log(finalPath);
