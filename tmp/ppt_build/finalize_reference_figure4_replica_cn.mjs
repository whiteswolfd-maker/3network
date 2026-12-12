import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { FileBlob, PresentationFile } from "@oai/artifact-tool";

process.env.RUNTIME_NODE_MODULES =
  "C:/Users/work/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules";

const skillDir =
  "C:/Users/work/.codex/plugins/cache/openai-primary-runtime/presentations/26.905.11957/skills/presentations";
const workspaceDir = path.resolve(".");
const candidatePath = path.resolve(
  "tmp/ppt_build/reference_figure4_replica_cn/Figure4_双网络PINN架构_中文可编辑_draft_v2.pptx",
);
const finalPath = path.resolve(
  "outputs/paper_figures_20261210/editable/Figure4_双网络PINN架构_中文可编辑.pptx",
);
const stagingDir = path.resolve(
  "tmp/ppt_build/finalizer_reference_figure4_replica_cn",
);
await fs.mkdir(stagingDir, { recursive: true });
await fs.mkdir(path.dirname(finalPath), { recursive: true });

const presentation = await PresentationFile.importPptx(
  await FileBlob.load(candidatePath),
);
const { finalizePresentation } = await import(
  pathToFileURL(
    path.join(skillDir, "container_tools/artifact_tool_utils.mjs"),
  ).href
);

const result = await finalizePresentation({
  explicitTotalSlideCount: 1,
  requiredNativeTableOwnerSlides: [],
  requiredNativeChartOwnerSlides: [],
  workspaceDir,
  candidatePath,
  finalPath,
  pythonExecutable:
    "C:/Users/work/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe",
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
    families: ["Microsoft YaHei"],
  },
  verifyArtifactToolImport: true,
  receiptPath: path.join(
    stagingDir,
    "Figure4_双网络PINN架构_中文可编辑.validation.json",
  ),
});

console.log(JSON.stringify(result, null, 2));
console.log(finalPath);
