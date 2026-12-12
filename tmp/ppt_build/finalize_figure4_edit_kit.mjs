import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const workspaceDir = path.resolve(".");
const skillDir =
  "C:/Users/work/.codex/plugins/cache/openai-primary-runtime/presentations/26.905.11957/skills/presentations";
const runtimePython =
  "C:/Users/work/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe";
process.env.RUNTIME_NODE =
  "C:/Users/work/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node.exe";
process.env.RUNTIME_NODE_MODULES =
  "C:/Users/work/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules";
process.env.RUNTIME_BIN_DIR =
  "C:/Users/work/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin/override";
process.env.RUNTIME_PYTHON = runtimePython;
const candidatePath = path.resolve(
  "tmp/ppt_build/final_figure4_edit_kit/论文Figure4_原图_拆解_可编辑_draft.pptx",
);
const finalPath = path.resolve(
  "outputs/paper_figures_20261210/editable/论文Figure4_原图_可编辑拆解_单元版_完成.pptx",
);
const stagingDir = path.resolve(".codex-finalizer/figure4_edit_kit");
await fs.mkdir(stagingDir, { recursive: true });
await fs.mkdir(path.dirname(finalPath), { recursive: true });

const { finalizePresentation } = await import(
  pathToFileURL(
    path.join(skillDir, "container_tools/artifact_tool_utils.mjs"),
  ).href
);

const requirements = {
  explicitTotalSlideCount: 4,
  requiredNativeTableOwnerSlides: [],
  requiredNativeChartOwnerSlides: [],
};

const result = await finalizePresentation({
  ...requirements,
  workspaceDir,
  candidatePath,
  finalPath,
  pythonExecutable: runtimePython,
  integrityValidatorPath: path.join(
    skillDir,
    "container_tools/inspect_presentation_package_integrity.py",
  ),
  layoutValidatorPath: path.join(
    skillDir,
    "container_tools/inspect_presentation_layout_geometry.py",
  ),
  layoutArgs: [
    "--expected-slide-size-emu",
    "19507200,9525000",
    "--validate-bullet-geometry",
    "--validate-heading-fit",
  ],
  fontPolicy: {
    basis: "design",
    families: ["Times New Roman", "Microsoft YaHei", "Calibri"],
  },
  verifyArtifactToolImport: true,
  receiptPath: path.join(
    stagingDir,
    "论文Figure4_原图_可编辑拆解_单元版_完成.validation.json",
  ),
});

console.log(JSON.stringify(result, null, 2));
