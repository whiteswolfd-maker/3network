#!/usr/bin/env python
"""Paper-style overview of the autonomous three-network test result."""
from __future__ import annotations

import argparse
import json
import math
import sys
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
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
from spherical_blast_pinn.contact_air.experiments import (  # noqa: E402
    fixed_batch_for_split,
    load_manifest,
)
from spherical_blast_pinn.contact_air.models import TimeInput  # noqa: E402


ROOT = Path(__file__).resolve().parents[1]


def _panel_label(axis, label: str) -> None:
    axis.text(
        -0.11,
        1.04,
        label,
        transform=axis.transAxes,
        fontsize=11,
        fontweight="bold",
        ha="left",
        va="bottom",
    )


def _contiguous_segments(times: np.ndarray) -> list[np.ndarray]:
    """Split test-frame times at genuine gaps, without filling them."""
    order = np.argsort(times)
    sorted_times = np.asarray(times[order], dtype=float)
    gaps = np.diff(sorted_times)
    positive = gaps[gaps > 0.0]
    if positive.size == 0:
        return [order]
    threshold = max(3.0 * float(np.median(positive)), 2.0e-6)
    cuts = np.where(gaps > threshold)[0] + 1
    return np.split(order, cuts)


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
        "--test-report",
        default=str(
            ROOT
            / "outputs/r50_direct_boundary_detached/evaluations/fixed_budget"
            / "final_paper_6600/test_autonomous.json"
        ),
    )
    parser.add_argument(
        "--output-dir",
        default=str(
            ROOT / "outputs/paper_figures_20261210/final_validation"
        ),
    )
    parser.add_argument("--overwrite", action="store_true")
    args = parser.parse_args()

    config = load_config(args.config)
    section = ec._cli()._section(config)
    manifest = load_manifest(args.manifest)
    specs = ec._train_specs(section, "r50_full")
    case = ec._load_cases(
        config, section, specs, allow_synthetic=False
    )[0]
    batch = fixed_batch_for_split(case, manifest, "test")
    report = json.loads(Path(args.test_report).read_text(encoding="utf-8"))
    case_report = report["cases"][0]

    contact_net, air_net = ec._cli()._networks(section)
    shock_net = ec._cli()._shock_network(section)
    if shock_net is None:
        raise RuntimeError("this figure requires the autonomous ShockNet")
    checkpoint = Path(args.experiment_dir) / "last.pt"
    ec._cli()._load_checkpoint(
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

    settings = ec._evaluation_settings(section)
    air = experiment_eval._air_fields_at(
        contact_net,
        air_net,
        case,
        batch,
        chunk_size=settings.chunk_size,
        shock_fn=shock_fn,
        time_input=time_input,
    )

    t_dense = torch.linspace(
        float(case.t0),
        float(case.t_end),
        1400,
        dtype=torch.float64,
    )
    dense_shock = shock_fn(t_dense)
    r0_dense = torch.full_like(t_dense, float(case.charge_radius_m))
    with torch.enable_grad():
        dense_contact = contact_net(
            t_dense.reshape(-1, 1),
            r0_dense.reshape(-1, 1),
            dense_shock.radius.detach().reshape(-1, 1),
            dense_shock.speed.detach().reshape(-1, 1),
            experiment_eval._closure_for(case),
            time_input=time_input,
            create_graph=False,
        )

    t_test = batch.t_contact.detach().cpu().numpy().reshape(-1)
    predicted_test_shock = (
        shock_fn(batch.t_contact).radius.detach().cpu().numpy().reshape(-1)
    )
    measured_test_shock, _ = case.shock.position_and_derivative_torch(
        batch.t_contact
    )
    measured_test_shock = measured_test_shock.detach().cpu().numpy().reshape(-1)
    shock_error = np.abs(predicted_test_shock - measured_test_shock) / float(
        case.length_scale
    )
    # The case report's aggregate JSON intentionally omits per-row arrays.
    # Recompute the contact interval distance from the checkpoint.
    test_shock = shock_fn(batch.t_contact)
    r0_contact = torch.full_like(batch.t_contact, float(case.charge_radius_m))
    with torch.enable_grad():
        test_contact = contact_net(
            batch.t_contact.reshape(-1, 1),
            r0_contact.reshape(-1, 1),
            test_shock.radius.detach().reshape(-1, 1),
            test_shock.speed.detach().reshape(-1, 1),
            experiment_eval._closure_for(case),
            time_input=time_input,
            create_graph=False,
        )
    contact_radius = test_contact.radius.detach().reshape(-1)
    contact_distance = (
        torch.clamp(batch.low_contact - contact_radius, min=0.0)
        + torch.clamp(contact_radius - batch.up_contact, min=0.0)
    ).detach().cpu().numpy()
    contact_error = contact_distance / float(case.length_scale)

    unique_times = np.unique(
        np.round(batch.t_data.detach().cpu().numpy(), decimals=15)
    )
    selected_times = []
    for quantile in (0.20, 0.50, 0.80):
        target = float(np.quantile(unique_times, quantile))
        selected_times.append(
            float(unique_times[np.argmin(np.abs(unique_times - target))])
        )

    t_rows = batch.t_data.detach().cpu().numpy().reshape(-1)
    radius_rows = batch.radius_data.detach().cpu().numpy().reshape(-1)
    inside = np.asarray(air["inside"], dtype=bool)
    valid = {
        field: np.asarray(air["valid"][field], dtype=bool)
        for field in ("rho", "u", "p")
    }
    target = air["target"]
    prediction = air["prediction"]
    field_relative_l2 = {}
    field_r2 = {}
    for key in ("rho", "u", "p"):
        mask = inside & valid[key] & np.isfinite(prediction[key])
        reference = target[key][mask]
        residual = prediction[key][mask] - reference
        field_relative_l2[key] = float(
            100.0 * np.linalg.norm(residual) / np.linalg.norm(reference)
        )
        field_r2[key] = float(
            1.0
            - np.sum(residual * residual)
            / np.sum((reference - np.mean(reference)) ** 2)
        )
    shock_relative_l2 = float(
        100.0
        * np.linalg.norm(predicted_test_shock - measured_test_shock)
        / np.linalg.norm(measured_test_shock)
    )
    contact_inside = np.asarray(contact_distance == 0.0, dtype=bool)

    time_colors = ["#0072B2", "#D55E00", "#009E73"]
    time_styles = ["-", "--", "-."]
    time_markers = ["o", "s", "^"]

    output_dir = Path(args.output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)
    diagnostic_dir = output_dir / "diagnostics"
    diagnostic_dir.mkdir(parents=True, exist_ok=True)
    output_path = diagnostic_dir / "profile_summary_diagnostic"
    source_path = diagnostic_dir / "profile_summary_diagnostic_source_data.npz"
    metrics_path = output_dir / "test_results_paper_style_metrics.json"
    if source_path.exists() and not args.overwrite:
        raise FileExistsError(source_path)
    if metrics_path.exists() and not args.overwrite:
        raise FileExistsError(metrics_path)

    figure, grid = plt.subplots(
        3,
        2,
        figsize=(7.2, 7.2),
        layout="constrained",
    )

    with style_context("default", palette_name="okabe_ito_on_white"):
        contact_axis = grid[0, 0]
        contact_axis.plot(
            1000.0 * t_dense.detach().cpu().numpy(),
            dense_contact.radius.detach().cpu().numpy(),
            color="#0072B2",
            linewidth=1.7,
            label=r"$R_c$",
        )
        low_test = batch.low_contact.detach().cpu().numpy().reshape(-1)
        up_test = batch.up_contact.detach().cpu().numpy().reshape(-1)
        for segment_index, segment in enumerate(
            _contiguous_segments(t_test)
        ):
            times = 1000.0 * t_test[segment]
            if times.size < 2:
                continue
            contact_axis.fill_between(
                times,
                low_test[segment],
                up_test[segment],
                step="mid",
                color="#9E9E9E",
                alpha=0.35,
                linewidth=0.0,
                label="ALE interval" if segment_index == 0 else None,
            )
        zoom_segment = min(
            _contiguous_segments(t_test),
            key=lambda segment: float(
                np.ptp(up_test[segment])
            ),
        )
        zoom = contact_axis.inset_axes([0.56, 0.16, 0.40, 0.34])
        zoom_t = 1.0e6 * t_test[zoom_segment]
        zoom.fill_between(
            zoom_t,
            1000.0 * low_test[zoom_segment],
            1000.0 * up_test[zoom_segment],
            step="mid",
            color="#9E9E9E",
            alpha=0.55,
            linewidth=0.0,
        )
        zoom.plot(
            zoom_t,
            1000.0 * contact_radius[zoom_segment].detach().cpu().numpy(),
            color="#0072B2",
            linewidth=1.3,
        )
        zoom_values = np.concatenate(
            [
                1000.0 * low_test[zoom_segment],
                1000.0 * up_test[zoom_segment],
                1000.0
                * contact_radius[zoom_segment].detach().cpu().numpy(),
            ]
        )
        zoom_margin = max(0.15, 0.12 * float(np.ptp(zoom_values)))
        zoom.set_ylim(
            float(zoom_values.min() - zoom_margin),
            float(zoom_values.max() + zoom_margin),
        )
        zoom.tick_params(labelsize=5, length=2)
        zoom.set_xlabel(r"$t$ ($\mu$s)", fontsize=6, labelpad=1)
        zoom.set_ylabel(r"$R_c$ (mm)", fontsize=6, labelpad=1)
        zoom.grid(color="#DDDDDD", linestyle=":", linewidth=0.4)
        contact_axis.set(xlabel="Time (ms)", ylabel=r"$R_c$ (m)")
        contact_axis.legend(
            frameon=False,
            ncol=2,
            loc="upper left",
            fontsize=7,
            handlelength=2.2,
            columnspacing=1.2,
        )
        contact_axis.grid(
            True,
            which="major",
            color="#D9D9D9",
            linestyle=":",
            linewidth=0.7,
        )
        _panel_label(contact_axis, "A")

        shock_axis = grid[0, 1]
        shock_axis.plot(
            1000.0 * t_dense.detach().cpu().numpy(),
            dense_shock.radius.detach().cpu().numpy(),
            color="#D55E00",
            linewidth=1.7,
            linestyle="--",
            label=(
                r"$R_s$ prediction "
                f"({shock_relative_l2:.3g}% rel. $L^2$)"
            ),
        )
        shock_axis.scatter(
            1000.0 * t_test,
            measured_test_shock,
            marker="o",
            s=9,
            facecolors="white",
            edgecolors="#333333",
            linewidths=0.6,
            label=r"ALE $R_s$",
        )
        shock_axis.set(
            xlabel="Time (ms)",
            ylabel=r"$R_s$ (m)",
        )
        shock_axis.legend(
            frameon=False,
            fontsize=7,
            ncol=2,
            loc="lower right",
        )
        shock_axis.grid(
            True,
            color="#D9D9D9",
            linestyle=":",
            linewidth=0.7,
        )
        _panel_label(shock_axis, "B")

        profile_specs = {
            "rho": ("rho", r"Density, $\rho$ (kg m$^{-3}$)", 1.0, grid[1, 0]),
            "u": ("u", r"Velocity, $u$ (m s$^{-1}$)", 1.0, grid[1, 1]),
            "p": ("p", r"Pressure, $p$ (MPa)", 1.0e-6, grid[2, 0]),
        }
        for field, (key, ylabel, factor, axis) in profile_specs.items():
            for index, (selected_t, color, linestyle, marker) in enumerate(
                zip(selected_times, time_colors, time_styles, time_markers)
            ):
                mask = (
                    np.isclose(t_rows, selected_t, rtol=0.0, atol=1.0e-15)
                    & inside
                    & valid[key]
                    & np.isfinite(prediction[key])
                )
                order = np.argsort(radius_rows[mask])
                radius = radius_rows[mask][order]
                reference = factor * target[key][mask][order]
                predicted = factor * prediction[key][mask][order]
                axis.plot(
                    radius,
                    predicted,
                    color=color,
                    linestyle=linestyle,
                    linewidth=1.5,
                    label=f"t={1000.0 * selected_t:g} ms",
                )
                axis.plot(
                    radius,
                    reference,
                    linestyle="none",
                    marker=marker,
                    markersize=2.2,
                    markerfacecolor="white",
                    markeredgecolor=color,
                    markeredgewidth=0.5,
                )
            axis.set(xlabel="Radius (m)", ylabel=ylabel)
            axis.grid(
                True,
                color="#D9D9D9",
                linestyle=":",
                linewidth=0.65,
            )
            if key == "rho":
                axis.legend(frameon=False, fontsize=7, loc="upper right")
                axis.text(
                    0.02,
                    0.04,
                    "open markers: ALE",
                    transform=axis.transAxes,
                    fontsize=6.5,
                    color="#555555",
                    ha="left",
                    va="bottom",
                )
            _panel_label(axis, {"rho": "C", "u": "D", "p": "E"}[key])

        error_axis = grid[2, 1]
        keys = ("rho", "u", "p")
        colors = ("#6F6F6F", "#6F6F6F", "#6F6F6F")
        bars = error_axis.bar(
            np.arange(3),
            [field_relative_l2[key] for key in keys],
            color=colors,
            width=0.62,
            edgecolor="white",
            linewidth=0.8,
        )
        for bar, key in zip(bars, keys):
            error_axis.text(
                bar.get_x() + bar.get_width() / 2.0,
                bar.get_height(),
                (
                    f"{field_relative_l2[key]:.2f}%\n"
                    f"$R^2$={field_r2[key]:.4f}"
                ),
                ha="center",
                va="bottom",
                fontsize=7,
            )
        error_axis.set(
            xticks=np.arange(3),
            xticklabels=[r"$\rho$", r"$u$", r"$p$"],
            ylabel=r"Relative $L^2$ error (%)",
            ylim=(0.0, max(field_relative_l2.values()) * 1.35),
        )
        error_axis.grid(
            True,
            axis="y",
            color="#D9D9D9",
            linestyle=":",
            linewidth=0.65,
        )
        error_axis.spines["top"].set_visible(False)
        error_axis.spines["right"].set_visible(False)
        _panel_label(error_axis, "F")

        source_payload = {
            "dense_time_s": t_dense.detach().cpu().numpy(),
            "dense_contact_radius_m": dense_contact.radius.detach().cpu().numpy(),
            "dense_shock_radius_m": dense_shock.radius.detach().cpu().numpy(),
            "test_contact_time_s": t_test,
            "test_contact_low_m": low_test,
            "test_contact_up_m": up_test,
            "test_contact_error_Rsep": contact_error,
            "test_contact_inside_interval": contact_inside,
            "test_shock_error_Rsep": shock_error,
            "test_air_row_index": batch.data_row_index,
            "test_air_time_s": t_rows,
            "test_air_radius_m": radius_rows,
            "test_air_inside": inside,
            "selected_profile_times_s": np.asarray(selected_times),
            "case_rho_scale": float(case.rho_scale),
            "case_u_scale": float(case.u_scale),
            "case_p_scale": float(case.p_scale),
            "field_relative_L2_percent_rho": field_relative_l2["rho"],
            "field_relative_L2_percent_u": field_relative_l2["u"],
            "field_relative_L2_percent_p": field_relative_l2["p"],
            "field_R2_rho": field_r2["rho"],
            "field_R2_u": field_r2["u"],
            "field_R2_p": field_r2["p"],
            "shock_relative_L2_percent": shock_relative_l2,
        }
        for key in ("rho", "u", "p"):
            source_payload[f"test_air_target_{key}"] = target[key]
            source_payload[f"test_air_prediction_{key}"] = prediction[key]
            source_payload[f"test_air_valid_{key}"] = valid[key]
        np.savez_compressed(source_path, **source_payload)
        metrics_payload = {
            "split": "test",
            "n_air_evaluable_per_field": int(np.count_nonzero(inside)),
            "n_air_requested_per_field": int(inside.size),
            "air_coverage": float(np.mean(inside)),
            "relative_L2_percent": field_relative_l2,
            "R2": field_r2,
            "contact": {
                "evaluable_frames": int(contact_error.size),
                "inside_interval_frames": int(contact_inside.sum()),
                "inside_interval_fraction": float(contact_inside.mean()),
                "violation_rmse_mm": float(
                    1000.0 * np.sqrt(np.mean(contact_distance ** 2))
                ),
                "violation_mae_mm": float(
                    1000.0 * np.mean(contact_distance)
                ),
                "violation_p95_mm": float(
                    1000.0 * np.percentile(contact_distance, 95.0)
                ),
                "violation_max_mm": float(
                    1000.0 * np.max(contact_distance)
                ),
            },
            "shock": {
                "relative_L2_percent": shock_relative_l2,
                "rmse_over_Rsep_percent": float(
                    100.0 * np.sqrt(np.mean(shock_error ** 2))
                ),
                "max_abs_over_Rsep_percent": float(
                    100.0 * np.max(shock_error)
                ),
            },
            "note": (
                "Relative L2 errors follow the gas-liquid interface paper's "
                "field-error convention. Contact accuracy is shown against "
                "the ALE interval without constructing a midpoint truth."
            ),
        }
        metrics_path.write_text(
            json.dumps(metrics_payload, indent=2) + "\n",
            encoding="utf-8",
        )

        export_report = export_figure(
            figure,
            output_path,
            formats=["pdf", "png", "svg"],
            dpi=600,
            bbox_inches=None,
            facecolor="white",
            overwrite=bool(args.overwrite),
            metadata={
                "Title": (
                    "Autonomous three-network PINN test-set reconstruction"
                )
            },
            provenance={
                "checkpoint": str(checkpoint.relative_to(ROOT)),
                "test_report": str(Path(args.test_report).relative_to(ROOT)),
                "source_data": str(source_path.relative_to(ROOT)),
                "paper_metrics": str(metrics_path.relative_to(ROOT)),
                "transformations": [
                    "AirNet evaluated with predicted Rs and Ds",
                    "relative L2 errors use each field's reference L2 norm",
                    "pressure displayed in MPa only for plotting",
                    "representative test frames selected at 20%, 50%, 80%",
                    "no smoothing or interpolation of reference data",
                ],
                "uncertainty": (
                    "none displayed; deterministic held-out test metrics"
                ),
                "missing_data": (
                    "out-of-domain air rows excluded from profile curves "
                    "and retained in coverage counts"
                ),
            },
        )

    print(json.dumps(export_report, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
