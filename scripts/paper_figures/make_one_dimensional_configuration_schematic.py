#!/usr/bin/env python3
"""Create the one-dimensional ALE and three-network data configuration figure."""

from __future__ import annotations

import os
import sys
from pathlib import Path

os.environ.setdefault("MPLBACKEND", "Agg")

import matplotlib as mpl
import matplotlib.pyplot as plt
import numpy as np
from PIL import Image
from matplotlib.patches import Arc, Circle, FancyArrowPatch, FancyBboxPatch, Wedge

SKILL_ROOT = Path("C:/Users/work/.codex/skills/scientific-visualization")
sys.path[:0] = [
    str(SKILL_ROOT / "scripts"),
    str(SKILL_ROOT / "assets"),
]

from figure_export import export_figure
from style_presets import style_context


ROOT = Path(__file__).resolve().parents[2]
OUTPUT_BASE = (
    ROOT
    / "outputs"
    / "paper_figures_20261212"
    / "one_dimensional_configuration"
    / "one_dimensional_configuration_schematic"
)
SOURCE_CONFIG = (
    ROOT
    / "configs"
    / "contact_air"
    / "r50_direct_boundary_paper_final.yaml"
)

COLORS = {
    "ink": "#111111",
    "muted": "#56616B",
    "grid": "#D6DCE1",
    "air": "#56B4E9",
    "air_fill": "#DCEEF8",
    "product_fill": "#F8DFBE",
    "charge_fill": "#E69F00",
    "contact": "#009E73",
    "shock": "#D55E00",
    "air_net": "#DDEAF7",
    "contact_net": "#E3F1DB",
    "shock_net": "#F8DDDA",
    "shared": "#E7E0F1",
    "white": "#FFFFFF",
}


def add_arrow(
    ax: plt.Axes,
    start: tuple[float, float],
    end: tuple[float, float],
    *,
    color: str = COLORS["ink"],
    width: float = 1.0,
    mutation_scale: float = 8.0,
    linestyle: str = "-",
    connectionstyle: str = "arc3",
) -> FancyArrowPatch:
    arrow = FancyArrowPatch(
        start,
        end,
        arrowstyle="-|>",
        mutation_scale=mutation_scale,
        linewidth=width,
        linestyle=linestyle,
        color=color,
        shrinkA=0,
        shrinkB=0,
        connectionstyle=connectionstyle,
    )
    ax.add_patch(arrow)
    return arrow


def add_round_box(
    ax: plt.Axes,
    xy: tuple[float, float],
    width: float,
    height: float,
    *,
    text: str,
    facecolor: str,
    edgecolor: str,
    fontsize: float = 7.6,
    bold: bool = False,
    linestyle: str = "solid",
    zorder: int = 3,
) -> FancyBboxPatch:
    box = FancyBboxPatch(
        xy,
        width,
        height,
        boxstyle="round,pad=0.008,rounding_size=0.018",
        facecolor=facecolor,
        edgecolor=edgecolor,
        linewidth=0.9,
        linestyle=linestyle,
        zorder=zorder,
    )
    ax.add_patch(box)
    ax.text(
        xy[0] + width / 2,
        xy[1] + height / 2,
        text,
        ha="center",
        va="center",
        fontsize=fontsize,
        color=COLORS["ink"],
        fontweight="bold" if bold else "normal",
        linespacing=1.2,
        zorder=zorder + 1,
    )
    return box


def draw_configuration_panel(ax: plt.Axes) -> None:
    """Draw the quarter-wedge view of the 1D spherical ALE configuration."""
    theta_max = 42.0
    r_charge = 0.34
    r_contact = 0.68
    r_shock = 1.00
    contact_halfwidth = 0.022

    ax.set_aspect("equal")
    ax.set_xlim(-0.10, 1.10)
    ax.set_ylim(-0.07, 0.84)
    ax.axis("off")

    # Ambient domain and the air layer.
    outer_wedge = Wedge(
        (0.0, 0.0),
        r_shock,
        0.0,
        theta_max,
        facecolor=COLORS["air_fill"],
        edgecolor="#9CCBEA",
        linewidth=0.8,
        zorder=1,
    )
    ax.add_patch(outer_wedge)

    # Product-filled inner region.
    product_wedge = Wedge(
        (0.0, 0.0),
        r_contact,
        0.0,
        theta_max,
        facecolor=COLORS["product_fill"],
        edgecolor="#C89F73",
        linewidth=0.7,
        zorder=2,
    )
    ax.add_patch(product_wedge)

    # Initial charge radius R0.
    charge_wedge = Wedge(
        (0.0, 0.0),
        r_charge,
        0.0,
        theta_max,
        facecolor=COLORS["charge_fill"],
        edgecolor="none",
        alpha=0.42,
        zorder=3,
    )
    ax.add_patch(charge_wedge)

    # 1D radial shell discretization shown as concentric arcs.
    shell_radii = np.linspace(r_contact, r_shock, 9)[1:-1]
    for radius in shell_radii:
        ax.add_patch(
            Arc(
                (0.0, 0.0),
                2 * radius,
                2 * radius,
                theta1=0,
                theta2=theta_max,
                color="#759DB8",
                linewidth=0.45,
                alpha=0.65,
                zorder=4,
            )
        )

    # Contact interval from the ALE mixture band.
    for radius, linewidth, alpha in (
        (r_contact - contact_halfwidth, 0.6, 0.18),
        (r_contact + contact_halfwidth, 0.6, 0.18),
    ):
        arc = Arc(
            (0.0, 0.0),
            2 * radius,
            2 * radius,
            theta1=0,
            theta2=theta_max,
            color=COLORS["contact"],
            linewidth=0.8,
            linestyle=":",
            alpha=0.9,
            zorder=5,
        )
        ax.add_patch(arc)
    ax.add_patch(
        Arc(
            (0.0, 0.0),
            2 * r_contact,
            2 * r_contact,
            theta1=0,
            theta2=theta_max,
            color=COLORS["contact"],
            linewidth=1.4,
            linestyle="--",
            zorder=6,
        )
    )

    # Shock front.
    ax.add_patch(
        Arc(
            (0.0, 0.0),
            2 * r_shock,
            2 * r_shock,
            theta1=0,
            theta2=theta_max,
            color=COLORS["shock"],
            linewidth=1.5,
            zorder=7,
        )
    )

    # Wedge edges and radial axis.
    for angle in (0.0, theta_max):
        ax.plot(
            [0.0, r_shock * np.cos(np.deg2rad(angle))],
            [0.0, r_shock * np.sin(np.deg2rad(angle))],
            color="#7A8791",
            linewidth=0.65,
            linestyle=":",
            zorder=4,
        )
    ax.plot(
        [0.0, r_shock * 1.05],
        [0.0, 0.0],
        color=COLORS["ink"],
        linewidth=0.9,
        zorder=8,
    )
    add_arrow(
        ax,
        (0.0, 0.0),
        (1.06, 0.0),
        width=0.8,
        mutation_scale=7.0,
    )
    ax.text(
        1.075,
        -0.025,
        r"$r$",
        ha="left",
        va="top",
        fontsize=8,
    )

    # Sample points along one radial ray.
    ray_angle = np.deg2rad(25.0)
    sample_radii = np.linspace(r_contact, r_shock, 7)[1:-1]
    ax.scatter(
        sample_radii * np.cos(ray_angle),
        sample_radii * np.sin(ray_angle),
        s=11,
        facecolor=COLORS["white"],
        edgecolor=COLORS["air"],
        linewidth=0.7,
        zorder=9,
    )

    # Labels.
    ax.text(
        r_charge * 0.46 * np.cos(np.deg2rad(21)),
        r_charge * 0.46 * np.sin(np.deg2rad(21)),
        "TNT",
        ha="center",
        va="center",
        fontsize=7.2,
        color="#6F4800",
        fontweight="bold",
    )
    ax.text(
        0.50 * np.cos(np.deg2rad(21)),
        0.50 * np.sin(np.deg2rad(21)),
        "Product",
        ha="center",
        va="center",
        fontsize=7.2,
        color="#6C5230",
    )
    ax.text(
        0.84 * np.cos(np.deg2rad(21)),
        0.84 * np.sin(np.deg2rad(21)),
        "Air",
        ha="center",
        va="center",
        fontsize=7.6,
        color="#175D80",
        fontweight="bold",
    )

    label_specs = [
        (r_charge, r"$R_0$", 0.14, COLORS["ink"], ":"),
        (r_contact, r"$R_c(t)$", 0.22, COLORS["contact"], "--"),
        (r_shock, r"$R_s(t)$", 0.31, COLORS["shock"], "-"),
    ]
    for radius, text, y_value, color, linestyle in label_specs:
        ax.plot(
            [radius * 0.93, radius * 0.93],
            [0.0, y_value * 0.93],
            color=color,
            linewidth=0.6,
            linestyle=linestyle,
            alpha=0.75,
            zorder=8,
        )
        ax.text(
            radius * 0.97,
            y_value,
            text,
            color=color,
            fontsize=7.4,
            ha="left",
            va="center",
            zorder=10,
        )

    ax.annotate(
        "ALE radial shells",
        xy=(0.84 * np.cos(ray_angle), 0.84 * np.sin(ray_angle)),
        xytext=(0.73, 0.63),
        fontsize=6.9,
        color=COLORS["muted"],
        ha="left",
        va="center",
        arrowprops=dict(
            arrowstyle="-",
            color=COLORS["muted"],
            linewidth=0.55,
            shrinkA=1,
            shrinkB=2,
        ),
        zorder=11,
    )
    ax.annotate(
        "interval from\nmaterial fractions",
        xy=(
            r_contact * np.cos(np.deg2rad(36)),
            r_contact * np.sin(np.deg2rad(36)),
        ),
        xytext=(0.35, 0.72),
        fontsize=6.5,
        color=COLORS["contact"],
        ha="center",
        va="bottom",
        arrowprops=dict(
            arrowstyle="-",
            color=COLORS["contact"],
            linewidth=0.55,
            shrinkA=1,
            shrinkB=2,
        ),
        zorder=11,
    )

    ax.text(
        0.52,
        -0.058,
        r"Schematic, not to scale  |  $\partial/\partial\theta=\partial/\partial\phi=0$",
        fontsize=6.4,
        color=COLORS["muted"],
        ha="center",
        va="top",
        style="italic",
    )
    ax.text(
        0.02,
        1.02,
        "(a)",
        transform=ax.transAxes,
        fontsize=9,
        fontweight="bold",
        ha="left",
        va="bottom",
    )
    ax.text(
        0.09,
        1.02,
        " 1D spherical ALE configuration (R50)",
        transform=ax.transAxes,
        fontsize=8.4,
        fontweight="bold",
        ha="left",
        va="bottom",
    )


def draw_pipeline_panel(ax: plt.Axes) -> None:
    """Draw data extraction and parameter mapping into the three networks."""
    ax.set_xlim(0.0, 1.0)
    ax.set_ylim(0.0, 1.0)
    ax.axis("off")

    ax.text(
        0.0,
        1.02,
        "(b)",
        transform=ax.transAxes,
        fontsize=9,
        fontweight="bold",
        ha="left",
        va="bottom",
    )
    ax.text(
        0.075,
        1.02,
        " Data packaging for the three networks",
        transform=ax.transAxes,
        fontsize=8.4,
        fontweight="bold",
        ha="left",
        va="bottom",
    )

    add_round_box(
        ax,
        (0.015, 0.27),
        0.18,
        0.54,
        text="ALE1D\nreference\nstates",
        facecolor="#F3F5F7",
        edgecolor="#6E7881",
        fontsize=7.5,
        bold=True,
    )

    row_y = [0.78, 0.54, 0.30]
    extraction_boxes = [
        ("Air-cell data\n" + r"$(\rho,u,p)$", COLORS["air_fill"], COLORS["air"]),
        (
            "Contact band\n" + r"$[R_{c,\mathrm{low}},R_{c,\mathrm{up}}]$",
            "#E8F4E1",
            COLORS["contact"],
        ),
        (
            "Shock trajectory\n" + r"$R_s(t)$",
            "#FBE6D8",
            COLORS["shock"],
        ),
    ]
    network_boxes = [
        ("AirNet\n" + r"$(\zeta,\tau^*)\rightarrow(\rho,u,p)$", COLORS["air_net"], "#6FA8DC"),
        ("ContactNet\n" + r"$\tau^*\rightarrow R_c$", COLORS["contact_net"], COLORS["contact"]),
        ("ShockNet\n" + r"$\tau^*\rightarrow R_s$", COLORS["shock_net"], "#E2837B"),
    ]

    for y, (text, face, edge), (net_text, net_face, net_edge) in zip(
        row_y, extraction_boxes, network_boxes
    ):
        add_round_box(
            ax,
            (0.27, y - 0.095),
            0.28,
            0.18,
            text=text,
            facecolor=face,
            edgecolor=edge,
            fontsize=7.0,
        )
        add_round_box(
            ax,
            (0.68, y - 0.105),
            0.285,
            0.20,
            text=net_text,
            facecolor=net_face,
            edgecolor=net_edge,
            fontsize=7.1,
            bold=False,
        )
        add_arrow(
            ax,
            (0.195, 0.60 if y == 0.54 else y),
            (0.265, y),
            width=0.8,
            mutation_scale=7,
            connectionstyle="arc3,rad=0.0",
        )
        add_arrow(
            ax,
            (0.55, y),
            (0.675, y),
            width=0.8,
            mutation_scale=7,
        )

    add_round_box(
        ax,
        (0.27, 0.055),
        0.695,
        0.105,
        text=(
            "Shared physical constraints: mapped Euler PDE + interface condition + finite-Mach RH\n"
            r"$\zeta=(r-R_c)/(R_s-R_c)$,  $L=R_s-R_c$"
        ),
        facecolor=COLORS["shared"],
        edgecolor="#9D86C1",
        fontsize=6.7,
        linestyle="dashed",
    )
    # Route the three detached couplings outside the network boxes.
    for y in row_y:
        ax.plot(
            [0.965, 0.985],
            [y, y],
            color=COLORS["muted"],
            linewidth=0.65,
            linestyle="--",
            zorder=2,
        )
    ax.plot(
        [0.985, 0.985],
        [0.16, row_y[0]],
        color=COLORS["muted"],
        linewidth=0.65,
        linestyle="--",
        zorder=2,
    )
    add_arrow(
        ax,
        (0.985, 0.16),
        (0.972, 0.16),
        width=0.65,
        mutation_scale=6.5,
        linestyle="--",
    )

    ax.text(
        0.995,
        0.49,
        "detach",
        ha="center",
        va="center",
        rotation=90,
        fontsize=6.2,
        color=COLORS["muted"],
        style="italic",
        bbox={"facecolor": "white", "edgecolor": "none", "pad": 0.5},
    )


def main() -> None:
    OUTPUT_BASE.parent.mkdir(parents=True, exist_ok=True)

    with style_context("default", palette_name="okabe_ito_on_white"):
        mpl.rcParams.update(
            {
                "font.family": "DejaVu Sans",
                "font.size": 8,
                "axes.linewidth": 0.7,
                "savefig.dpi": 450,
                "pdf.fonttype": 42,
                "ps.fonttype": 42,
                "svg.fonttype": "none",
            }
        )
        fig = plt.figure(figsize=(180 / 25.4, 104 / 25.4), layout="constrained")
        grid = fig.add_gridspec(
            1,
            2,
            width_ratios=(0.87, 1.13),
            wspace=0.02,
        )
        ax_config = fig.add_subplot(grid[0, 0])
        ax_pipeline = fig.add_subplot(grid[0, 1])

        draw_configuration_panel(ax_config)
        draw_pipeline_panel(ax_pipeline)

        fig.text(
            0.5,
            0.008,
            (
                "The wedge is an axisymmetric visualization of the 1D spherically symmetric model; "
                "angles do not carry additional degrees of freedom."
            ),
            ha="center",
            va="bottom",
            fontsize=6.6,
            color=COLORS["muted"],
        )

        report = export_figure(
            fig,
            OUTPUT_BASE,
            formats=["png", "pdf", "svg"],
            dpi=450,
            bbox_inches=None,
            facecolor="white",
            font_mode="truetype",
            overwrite=True,
            mkdir=True,
            provenance={
                "raw_data": "Schematic; no result data encoded",
                "configuration_source": str(SOURCE_CONFIG.relative_to(ROOT)),
                "transformations": [
                    "R0, Rc and Rs shown schematically without numerical scaling",
                    "AirNet, ContactNet and ShockNet mapping shown from the final configuration",
                ],
                "missing_data": "Not applicable",
                "uncertainty": "Not applicable",
            },
            write_manifest=True,
        )
        plt.close(fig)

        # The export is visually opaque; normalize the PNG to RGB for submission.
        png_path = Path(report["outputs"][0]["path"])
        with Image.open(png_path) as rendered:
            if "A" in rendered.getbands() and rendered.getchannel("A").getextrema() != (255, 255):
                raise RuntimeError("PNG contains transparent pixels")
            rendered.convert("RGB").save(
                png_path,
                format="PNG",
                dpi=(450, 450),
            )

    print("\n".join(output["path"] for output in report["outputs"]))


if __name__ == "__main__":
    main()
