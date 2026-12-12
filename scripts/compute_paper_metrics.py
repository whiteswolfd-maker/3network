#!/usr/bin/env python
"""Compute paper-style errors for an autonomous checkpoint.

Flow-field errors follow the relative L2 convention used in the reference
gas-liquid interface paper.  Contact accuracy remains interval based because
the ALE label is an interval, not a unique point.
"""
from __future__ import annotations

import argparse
import json
import math
from pathlib import Path

import numpy as np
import torch

from spherical_blast_pinn.config import load_config
from spherical_blast_pinn.contact_air import experiment_cli as ec
from spherical_blast_pinn.contact_air import experiment_eval
from spherical_blast_pinn.contact_air.experiments import (
    file_sha256,
    fixed_batch_for_split,
    load_manifest,
)
from spherical_blast_pinn.contact_air.models import TimeInput


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--config", required=True)
    parser.add_argument("--manifest", required=True)
    parser.add_argument("--experiment-dir", required=True)
    parser.add_argument("--split", choices=("validation", "test"), required=True)
    parser.add_argument("--output", required=True)
    args = parser.parse_args()

    config = load_config(args.config)
    section = ec._cli()._section(config)
    manifest = load_manifest(args.manifest)
    specs = ec._train_specs(section, "r50_full")
    case = ec._load_cases(
        config, section, specs, allow_synthetic=False
    )[0]
    batch = fixed_batch_for_split(case, manifest, args.split)

    contact_net, air_net = ec._cli()._networks(section)
    shock_net = ec._cli()._shock_network(section)
    if shock_net is None:
        raise RuntimeError("paper metrics require an autonomous ShockNet")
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
    inside = np.asarray(air["inside"], dtype=bool)
    valid = {
        key: np.asarray(air["valid"][key], dtype=bool)
        for key in ("rho", "u", "p")
    }
    target = air["target"]
    prediction = air["prediction"]
    field_metrics = {}
    for key in ("rho", "u", "p"):
        mask = inside & valid[key] & np.isfinite(prediction[key])
        reference = target[key][mask]
        residual = prediction[key][mask] - reference
        relative_l2 = float(
            100.0 * np.linalg.norm(residual) / np.linalg.norm(reference)
        )
        r2 = float(
            1.0
            - np.sum(residual * residual)
            / np.sum((reference - np.mean(reference)) ** 2)
        )
        field_metrics[key] = {
            "n": int(mask.sum()),
            "relative_L2_percent": relative_l2,
            "R2": r2,
            "rmse_physical": float(
                np.sqrt(np.mean(residual * residual))
            ),
        }

    test_shock = shock_fn(batch.t_contact)
    predicted_shock = test_shock.radius.detach().cpu().numpy().reshape(-1)
    measured_shock, _ = case.shock.position_and_derivative_torch(
        batch.t_contact
    )
    measured_shock = measured_shock.detach().cpu().numpy().reshape(-1)
    shock_residual = predicted_shock - measured_shock
    shock_metrics = {
        "n": int(shock_residual.size),
        "relative_L2_percent": float(
            100.0
            * np.linalg.norm(shock_residual)
            / np.linalg.norm(measured_shock)
        ),
        "R2": float(
            1.0
            - np.sum(shock_residual * shock_residual)
            / np.sum((measured_shock - np.mean(measured_shock)) ** 2)
        ),
        "rmse_mm": float(
            1000.0 * np.sqrt(np.mean(shock_residual * shock_residual))
        ),
        "max_abs_mm": float(1000.0 * np.max(np.abs(shock_residual))),
    }

    r0_contact = torch.full_like(batch.t_contact, float(case.charge_radius_m))
    with torch.enable_grad():
        contact = contact_net(
            batch.t_contact.reshape(-1, 1),
            r0_contact.reshape(-1, 1),
            test_shock.radius.detach().reshape(-1, 1),
            test_shock.speed.detach().reshape(-1, 1),
            experiment_eval._closure_for(case),
            time_input=time_input,
            create_graph=False,
        )
    radius = contact.radius.detach().reshape(-1)
    distance = (
        torch.clamp(batch.low_contact - radius, min=0.0)
        + torch.clamp(radius - batch.up_contact, min=0.0)
    ).detach().cpu().numpy()
    contact_metrics = {
        "n": int(distance.size),
        "inside_interval_frames": int(np.count_nonzero(distance == 0.0)),
        "inside_interval_fraction": float(np.mean(distance == 0.0)),
        "violation_rmse_mm": float(
            1000.0 * np.sqrt(np.mean(distance * distance))
        ),
        "violation_mae_mm": float(1000.0 * np.mean(distance)),
        "violation_p95_mm": float(
            1000.0 * np.percentile(distance, 95.0)
        ),
        "violation_max_mm": float(1000.0 * np.max(distance)),
    }

    result = {
        "schema_version": 1,
        "split": args.split,
        "checkpoint": str(checkpoint),
        "checkpoint_sha256": file_sha256(checkpoint),
        "checkpoint_loop": int(payload.get("loop", -1)),
        "manifest_digest": manifest.metadata.get("manifest_digest"),
        "air": {
            "requested_per_field": int(inside.size),
            "evaluable_per_field": int(np.count_nonzero(inside)),
            "coverage": float(np.mean(inside)),
            "fields": field_metrics,
        },
        "contact": contact_metrics,
        "shock": shock_metrics,
        "definitions": {
            "relative_L2_percent": (
                "100 * ||prediction-reference||_2 / ||reference||_2"
            ),
            "contact": (
                "distance from predicted Rc to ALE interval [low, up]; "
                "no midpoint truth is constructed"
            ),
            "shock": "prediction and reference Rs(t) on held-out frames",
        },
    }
    output = Path(args.output)
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(result, indent=2))
    print(f"written: {output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
