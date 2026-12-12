from __future__ import annotations

import json
from pathlib import Path

import numpy as np

from spherical_blast_pinn.contact_air.one_d import (
    contact_interval_from_fractions,
    read_standard_1d,
)


root = Path(__file__).resolve().parents[1]
source = read_standard_1d(root / "outputs/fullframes/standard/r50_full.npz")
selected = [20, 100, 300, 600, 900, 1000]
rows = []
for frame_index in selected:
    frame = source.frames[frame_index]
    low, up, valid, reason = contact_interval_from_fractions(frame)
    if not valid:
        rows.append(
            {
                "frame_index": frame_index,
                "time_raw_s": frame.time_raw_s,
                "valid": False,
                "reason": reason,
            }
        )
        continue
    product = np.asarray(frame.alpha_product, dtype=float)
    non_product = np.flatnonzero(product < 0.95)
    start = int(non_product[0]) if non_product.size else product.size
    lo_index = max(0, start - 2)
    hi_index = min(product.size, start + 7)
    rows.append(
        {
            "frame_index": frame_index,
            "time_raw_s": float(frame.time_raw_s),
            "valid": True,
            "interval_low_m": float(low),
            "interval_up_m": float(up),
            "interval_width_mm": 1000.0 * float(up - low),
            "cells": [
                {
                    "index": int(index),
                    "r_left_m": float(frame.r_left[index]),
                    "r_right_m": float(frame.r_right[index]),
                    "radius_m": float(frame.radius[index]),
                    "alpha_product": float(product[index]),
                }
                for index in range(lo_index, hi_index)
            ],
        }
    )

print(json.dumps(rows, indent=2))
