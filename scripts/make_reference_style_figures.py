#!/usr/bin/env python
"""Recreate the reference paper's interface and field-evolution figures."""
from __future__ import annotations

import argparse
import json
import math
import sys
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib import colors
import numpy as np
import torch

SKILL_ROOT = Path(
    "C:/Users/work/.codex/skills/scientific-visualization"
)
sys.path[:0] = [
    str(SKILL_ROOT / "scripts"),
    str(SKILL_ROOT / "assets"),
]

from figure_export import export_figure  # noqa: E402
from style_presets import style_context  # noqa: E402

from spherical_blast_pinn.config import load_config  # noqa: E402
from spherical_blast_pinn.contact_air import experiment_cli as ec  # noqa: E402
from spherical_blast_pinn.contact_air import experiment_eval  # noqa: E402
from spherical_blast_pinn.contact_air.experiments import load_manifest  # noqa: E402
from spherical_blast_pinn.contact_air.models import TimeInput  # noqa: E402


ROOT = Path(__file__).resolve().parents[1]


def _panel_label(axis, label: str, *, x: float = -0.10) -> None:
    axis.text(
        x,
        1.03,
        label,
        transform=axis.transAxes,
        fontsize=11,
        fontweight="bold",
        ha="left",
        va="bottom",
    )


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--config",
        default=str(
            ROOT
            / "configs/contact_air/r50_direct_boundary_paper_final.yaml"
        ),
    )
    parser.add_argument(
        "--manifest",
        default=str(
            ROOT
            / "outputs/r50_direct_boundary_detached/split_final_paper"
            / "split_manifest.npz"
        ),
    )
    parser.add_argument(
        "--experiment-dir",
        default=str(
            ROOT / "outputs/r50_direct_boundary_detached/final_paper_6600"
        ),
    )
    parser.add_argument(
        "--output-dir",
        default=str(
            ROOT / "outputs/paper_figures_20261210/final_validation"
        ),
    )
    parser.add_argument("--frame-stride", type=int, default=2)
    parser.add_argument("--radial-points", type=int, default=128)
    parser.add_argument("--overwrite", action="store_true")
    args = parser.parse_args()

    config = load_config(args.config)
    section = ec._cli()._section(config)
    manifest = load_manifest(args.manifest)
    specs = ec._train_specs(section, "r50_full")
    case = ec._load_cases(
        config, section, specs, allow_synthetic=False
    )[0]

    contact_net, air_net = ec._cli()._networks(section)
    shock_net = ec._cli()._shock_network(section)
    if shock_net is None:
        raise RuntimeError("reference-style figures require ShockNet")
    checkpoint = Path(args.experiment_dir) / "last.pt"
    payload = ec._cli()._load_checkpoint(
        checkpoint, contact_net, air_net, shock_net
    )

    window = section.get("networks", {}).get("time_input_window_s")
    time_input = (
        TimeInput(
            float(case.t0),
            float(case.time_scale),
            window=float(window),
        )
        if window is not None
        else case.time_input
    )
    c_inf = math.sqrt(
        float(case.gamma_air)
        * float(case.ambient_pressure)
        / float(case.ambient_density)
    )

    def shock_fn(t: torch.Tensor):
        t = torch.as_tensor(t, dtype=torch.float64).reshape(-1)
        r0 = torch.full_like(t, float(case.charge_radius_m))
        with torch.enable_grad():
            return shock_net(
                t,
                r0,
                t0=float(case.t0),
                c_inf=c_inf,
                time_input=time_input,
            )

    output_dir = Path(args.output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)
    interface_path = output_dir / "interface_interval_reference_style"
    field_path = output_dir / "field_evolution_reference_vs_pinn"
    field_source_path = output_dir / "field_evolution_source_data.npz"
    interface_source_path = output_dir / "interface_interval_source_data.npz"
    for path in (
        field_source_path,
        interface_source_path,
    ):
        if path.exists() and not args.overwrite:
            raise FileExistsError(path)

    # Interface figure: the reference paper compares R(t) with CFD interval
    # bounds rather than a midpoint truth.
    contact_time = np.asarray(case.contact.times, dtype=np.float64)
    contact_low = np.asarray(case.contact.low, dtype=np.float64)
    contact_up = np.asarray(case.contact.up, dtype=np.float64)
    keep = (
        np.isfinite(contact_time)
        & np.isfinite(contact_low)
        & np.isfinite(contact_up)
        & (contact_time >= float(case.t0))
        & (contact_time <= float(case.t_end))
    )
    contact_time = contact_time[keep]
    contact_low = contact_low[keep]
    contact_up = contact_up[keep]
    contact_tensor = torch.as_tensor(
        contact_time, dtype=torch.float64
    ).reshape(-1, 1)
    contact_shock = shock_fn(contact_tensor.reshape(-1))
    with torch.enable_grad():
        predicted_contact = contact_net(
            contact_tensor,
            torch.full_like(contact_tensor, float(case.charge_radius_m)),
            contact_shock.radius.detach().reshape(-1, 1),
            contact_shock.speed.detach().reshape(-1, 1),
            experiment_eval._closure_for(case),
            time_input=time_input,
            create_graph=False,
        ).radius.detach().cpu().numpy().reshape(-1)

    np.savez_compressed(
        interface_source_path,
        time_s=contact_time,
        ale_low_m=contact_low,
        ale_up_m=contact_up,
        pinn_contact_radius_m=predicted_contact,
    )

    with style_context("default", palette_name="okabe_ito_on_white"):
        interface_figure, interface_axis = plt.subplots(
            figsize=(7.2, 4.2),
            layout="constrained",
        )
        interface_axis.fill_between(
            1000.0 * contact_time,
            contact_low,
            contact_up,
            step="post",
            color="#BDBDBD",
            alpha=0.45,
            linewidth=0.0,
            label="ALE interval",
        )
        interface_axis.step(
            1000.0 * contact_time,
            contact_low,
            where="post",
            color="#0072B2",
            linewidth=1.0,
            linestyle="--",
            label=r"ALE lower bound",
        )
        interface_axis.step(
            1000.0 * contact_time,
            contact_up,
            where="post",
            color="#009E73",
            linewidth=1.0,
            linestyle=":",
            label=r"ALE upper bound",
        )
        interface_axis.plot(
            1000.0 * contact_time,
            predicted_contact,
            color="#D55E00",
            linewidth=1.8,
            label=r"PINN $R_c$",
        )
        interface_axis.set(
            xlabel="Time (ms)",
            ylabel=r"Interface radius $R_c$ (m)",
        )
        interface_axis.legend(frameon=False, fontsize=7, ncol=2)
        interface_axis.grid(
            color="#D9D9D9",
            linestyle=":",
            linewidth=0.65,
        )

        # A small late-time inset reveals the physical interval width.
        late = contact_time >= np.quantile(contact_time, 0.86)
        inset = interface_axis.inset_axes([0.57, 0.15, 0.39, 0.35])
        inset.fill_between(
            1000.0 * contact_time[late],
            contact_low[late],
            contact_up[late],
            step="post",
            color="#BDBDBD",
            alpha=0.65,
            linewidth=0.0,
        )
        inset.plot(
            1000.0 * contact_time[late],
            predicted_contact[late],
            color="#D55E00",
            linewidth=1.2,
        )
        inset_values = np.concatenate(
            [contact_low[late], contact_up[late], predicted_contact[late]]
        )
        inset_margin = max(0.25e-3, 0.12 * float(np.ptp(inset_values)))
        inset.set_ylim(
            float(inset_values.min() - inset_margin),
            float(inset_values.max() + inset_margin),
        )
        inset.tick_params(labelsize=5, length=2)
        inset.set_ylabel(r"$R_c$ (m)", fontsize=6, labelpad=1)
        inset.set_xlabel(r"Time (ms)", fontsize=6, labelpad=1)
        inset.grid(color="#DDDDDD", linestyle=":", linewidth=0.4)

        interface_report = export_figure(
            interface_figure,
            interface_path,
            formats=["pdf", "png", "svg"],
            dpi=600,
            bbox_inches=None,
            facecolor="white",
            overwrite=bool(args.overwrite),
            metadata={"Title": "Gas-liquid interface reconstruction"},
            provenance={
                "checkpoint": str(checkpoint.relative_to(ROOT)),
                "source_data": str(interface_source_path.relative_to(ROOT)),
                "transformations": [
                    "PINN Rc compared with ALE interval bounds",
                    "no midpoint truth constructed",
                    "late-time inset is a graphical zoom only",
                ],
                "missing_data": "no contact frame is filled or interpolated",
            },
        )

        # Field-evolution figures: ALE reference and PINN prediction use one
        # common color scale per physical field.
        observations = case.observations
        frame_ids = np.unique(observations.frame_index)
        stride = max(1, int(args.frame_stride))
        frame_rows = []
        for frame_id in frame_ids[::stride]:
            rows = np.where(observations.frame_index == frame_id)[0]
            if rows.size < 4:
                continue
            raw_t = float(observations.time[rows[0]])
            t_model = (
                float(case.t0)
                + raw_t
                - float(case.event_alignment["event_time_raw_s"])
            )
            if t_model < float(case.t0) or t_model > float(case.t_end):
                continue
            frame_rows.append((frame_id, t_model, rows))
        if not frame_rows:
            raise RuntimeError("no model-time observation frames")

        t_plot = np.asarray([row[1] for row in frame_rows], dtype=float)
        t_tensor = torch.as_tensor(t_plot, dtype=torch.float64)
        shock_plot = shock_fn(t_tensor)
        with torch.enable_grad():
            contact_plot = contact_net(
                t_tensor.reshape(-1, 1),
                torch.full_like(t_tensor, float(case.charge_radius_m)).reshape(-1, 1),
                shock_plot.radius.detach().reshape(-1, 1),
                shock_plot.speed.detach().reshape(-1, 1),
                experiment_eval._closure_for(case),
                time_input=time_input,
                create_graph=False,
            )

        zeta = torch.linspace(
            0.02, 0.98, int(args.radial_points), dtype=torch.float64
        ).reshape(1, -1)
        n_time = len(frame_rows)
        zeta_grid = zeta.expand(n_time, -1)
        radius_grid = (
            contact_plot.radius.detach()
            + zeta_grid
            * (shock_plot.radius.detach() - contact_plot.radius.detach())
        ).cpu().numpy()
        t_grid = np.repeat(t_plot[:, None], int(args.radial_points), axis=1)

        prediction_fields = {}
        with torch.no_grad():
            for start in range(0, n_time, 128):
                stop = min(start + 128, n_time)
                t_chunk = torch.as_tensor(
                    t_grid[start:stop], dtype=torch.float64
                ).reshape(-1)
                fields = air_net(
                    zeta_grid[start:stop].reshape(-1, 1),
                    t_chunk.reshape(-1, 1),
                    torch.full_like(
                        t_chunk, float(case.charge_radius_m)
                    ).reshape(-1, 1),
                    experiment_eval._scales_for(case),
                    time_input=time_input,
                )
                for key, values in (
                    ("rho", fields.density),
                    ("u", fields.velocity),
                    ("p", fields.pressure),
                ):
                    prediction_fields.setdefault(key, []).append(
                        values.cpu().numpy().reshape(
                            stop - start, int(args.radial_points)
                        )
                    )
        prediction_fields = {
            key: np.concatenate(values, axis=0)
            for key, values in prediction_fields.items()
        }

        reference_fields = {
            "rho": np.full_like(radius_grid, np.nan),
            "u": np.full_like(radius_grid, np.nan),
            "p": np.full_like(radius_grid, np.nan),
        }
        for row_index, (_frame_id, _time, rows) in enumerate(frame_rows):
            valid = (
                observations.valid_density[rows]
                & observations.valid_velocity[rows]
                & observations.valid_pressure[rows]
            )
            radius = np.asarray(observations.radius[rows][valid], dtype=float)
            order = np.argsort(radius)
            radius = radius[order]
            if radius.size < 2:
                continue
            target_radius = radius_grid[row_index]
            for key, source in (
                ("rho", observations.density),
                ("u", observations.velocity),
                ("p", observations.pressure),
            ):
                values = np.asarray(source[rows][valid], dtype=float)[order]
                reference_fields[key][row_index] = np.interp(
                    target_radius,
                    radius,
                    values,
                    left=np.nan,
                    right=np.nan,
                )

        np.savez_compressed(
            field_source_path,
            time_s=t_grid,
            radius_m=radius_grid,
            reference_rho=reference_fields["rho"],
            reference_u=reference_fields["u"],
            reference_p=reference_fields["p"],
            prediction_rho=prediction_fields["rho"],
            prediction_u=prediction_fields["u"],
            prediction_p=prediction_fields["p"],
        )

        field_figure, field_axes = plt.subplots(
            3,
            2,
            figsize=(7.2, 7.8),
            sharex=True,
            layout="constrained",
        )
        field_specs = [
            ("rho", "Density", r"$\rho$ (kg m$^{-3}$)", "viridis"),
            ("u", "Velocity", r"$u$ (m s$^{-1}$)", "plasma"),
            ("p", "Pressure", r"$p$ (MPa)", "cividis"),
        ]
        for row, (key, name, unit, cmap_name) in enumerate(field_specs):
            reference = reference_fields[key].copy()
            prediction = prediction_fields[key].copy()
            if key == "p":
                reference *= 1.0e-6
                prediction *= 1.0e-6
            finite = np.concatenate(
                [reference[np.isfinite(reference)], prediction[np.isfinite(prediction)]]
            )
            vmin, vmax = float(np.min(finite)), float(np.max(finite))
            if not vmax > vmin:
                vmax = vmin + 1.0
            norm = colors.Normalize(vmin=vmin, vmax=vmax)
            cmap = plt.colormaps[cmap_name].with_extremes(bad="#777777")
            meshes = []
            for column, values in enumerate((reference, prediction)):
                axis = field_axes[row, column]
                mesh = axis.pcolormesh(
                    1000.0 * radius_grid,
                    1000.0 * t_grid,
                    values,
                    cmap=cmap,
                    norm=norm,
                    shading="gouraud",
                    rasterized=True,
                )
                meshes.append(mesh)
                axis.set_ylabel("Time (ms)")
                if row == 0:
                    axis.set_title(
                        "ALE reference" if column == 0 else "PINN prediction",
                        fontsize=10,
                    )
                if column == 1:
                    axis.tick_params(labelleft=False)
                _panel_label(
                    axis,
                    f"{chr(65 + 2 * row + column)}",
                    x=-0.12 if column == 0 else -0.03,
                )
            color_axis = field_figure.colorbar(
                meshes[-1],
                ax=field_axes[row, :],
                location="right",
                shrink=0.92,
                pad=0.015,
                label=unit,
            )
            color_axis.ax.set_ylabel(unit, fontsize=8)
            field_axes[row, 0].text(
                -0.25,
                0.5,
                name,
                transform=field_axes[row, 0].transAxes,
                rotation=90,
                fontsize=9,
                fontweight="bold",
                ha="center",
                va="center",
            )

        field_figure.supxlabel("Radius (mm)")
        field_report = export_figure(
            field_figure,
            field_path,
            formats=["pdf", "png", "svg"],
            dpi=600,
            bbox_inches=None,
            facecolor="white",
            overwrite=bool(args.overwrite),
            metadata={"Title": "ALE and PINN field evolution"},
            provenance={
                "checkpoint": str(checkpoint.relative_to(ROOT)),
                "source_data": str(field_source_path.relative_to(ROOT)),
                "transformations": [
                    "AirNet evaluated on a common zeta grid using predicted Rc and Rs",
                    "ALE cell values interpolated to the plotted physical-radius grid for display only",
                    "pressure displayed in MPa",
                    "every second ALE frame displayed",
                ],
                "uncertainty": "none displayed",
                "missing_data": "out-of-range interpolated reference values retained as NaN and shown in gray",
            },
        )

    print(json.dumps({
        "checkpoint_loop": int(payload.get("loop", -1)),
        "interface": interface_report,
        "fields": field_report,
    }, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
