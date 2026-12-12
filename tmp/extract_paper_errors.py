from __future__ import annotations

import json
from pathlib import Path

import pdfplumber


SOURCE = Path("F:/文献/物理神经网络")
OUTPUT = Path("tmp/pdfs/paper_errors")
OUTPUT.mkdir(parents=True, exist_ok=True)

FILES = [
    "Physics-informed machine learning model for prediction of ground__reflected wave peak overpressure.pdf",
    "Physics-informed machine learning.pdf",
    "Physics-informed neural network model for predicting projectile.pdf",
    "Physics-informed neural networks for solving two-phase.pdf",
    "Physics Informed Deep Learning (Part I) Data-driven.pdf",
    "Physics Informed Deep Learning (Part II) Data-driven.pdf",
    "Physics-informed machine l...ted wave peak overpressure_Haoyu Zhang.pdf",
    "Modeling Dynamic Gas–Liquid Interfaces in.pdf",
    "Challenges and advancements in modeling shock fronts withphysics-informed neural networks A review and benchmarking study.pdf",
]

mapping = {}
for index, name in enumerate(FILES, start=1):
    path = SOURCE / name
    output = OUTPUT / f"paper_{index:02d}.txt"
    with pdfplumber.open(path) as document:
        pages = []
        for page_number, page in enumerate(document.pages, start=1):
            text = page.extract_text() or ""
            pages.append(f"\n\n===== PAGE {page_number} =====\n{text}")
    output.write_text("".join(pages), encoding="utf-8")
    mapping[f"paper_{index:02d}"] = {
        "name": name,
        "pages": len(pages),
        "text_path": str(output),
    }

(OUTPUT / "mapping.json").write_text(
    json.dumps(mapping, ensure_ascii=False, indent=2),
    encoding="utf-8",
)
print(json.dumps(mapping, ensure_ascii=False, indent=2))
