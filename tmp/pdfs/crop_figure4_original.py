from pathlib import Path

from pypdf import PdfReader, PdfWriter
from pypdf.generic import RectangleObject


source = Path(
    "F:/文献/物理神经网络/Modeling Dynamic Gas–Liquid Interfaces in.pdf"
)
output = Path(
    "F:/2-codex-coupled-handoff-pinn/pinn/outputs/paper_figures_20261210/"
    "Figure4_论文原图_矢量裁剪.pdf"
)

reader = PdfReader(source)
page = reader.pages[9]
width = float(page.mediabox.width)
height = float(page.mediabox.height)
scale = 72.0 / 600.0
x0, y0, crop_width, crop_height = 250.0, 180.0, 3800.0, 1700.0
crop = RectangleObject(
    [
        x0 * scale,
        height - (y0 + crop_height) * scale,
        (x0 + crop_width) * scale,
        height - y0 * scale,
    ]
)
page.cropbox = crop
writer = PdfWriter()
writer.add_page(page)
output.parent.mkdir(parents=True, exist_ok=True)
with output.open("wb") as stream:
    writer.write(stream)

print(
    {
        "page_size": [width, height],
        "cropbox": [float(value) for value in crop],
        "output": str(output),
    }
)
