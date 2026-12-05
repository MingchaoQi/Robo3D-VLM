"""Core Point agreement and Trace RMSE/axis-averaged MAE in camera XYZ."""
import json
import numpy as np
from .existing_metrics import score as score_point
from .geometry import resample
from .scoring import decode_prediction


def trajectory_errors(pred, ref):
    a, b = resample(pred, 64), resample(ref, 64)
    error = a - b
    return dict(rmse_m=float(np.sqrt(np.mean(np.sum(error**2, axis=1)))),
                mae_m=float(np.mean(np.abs(error))))


def score(sample, gold, prediction, root):
    trace = sample['task'].endswith('_trajectory')
    if sample.get('expected_points') != (8 if trace else 1):
        raise ValueError('Core protocol requires exactly one point or eight trajectory points')
    if not trace:
        out = score_point(sample, gold, prediction, root)
        # An invalid prediction is a failed point question, including 2D hits.
        if sample['task'] != 'spatial_reference':
            out.setdefault('projection_hit_fraction', 0.)
        return out
    judge = json.loads((root/gold['judge']).read_text())
    ref = np.asarray(judge['reference_xyz'], float)
    if ref.shape != (8, 3) or not np.isfinite(ref).all() or np.any(ref[:, 2] <= 0):
        raise ValueError('Invalid trajectory reference')
    out = {k: sample[k] for k in ['id', 'source', 'task', 'scene_id', 'group_id', 'label_tier']}
    out.update(valid=False, rmse_m=None, mae_m=None,
               metric_semantics='reference_3d_path_error_not_task_success')
    try:
        pred = decode_prediction(prediction, sample)
    except (ValueError, TypeError, KeyError, OverflowError) as e:
        out['invalid_reason'] = str(e)
        return out
    out.update(valid=True, point_count=len(pred), **trajectory_errors(pred, ref))
    return out
