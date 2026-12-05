"""Independent annotation-agreement metrics, not a replay of training rewards."""
from functools import lru_cache
import json
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree
from .scoring import decode_prediction
from .geometry import project, path_metrics

THRESHOLDS=(.01,.02,.05,.10)


@lru_cache(maxsize=8)
def evidence(path):
    with np.load(path,allow_pickle=False) as f:
        xyz=f['surface_xyz'].astype(float);mask=f['mask'].astype(bool)
    if xyz.ndim!=2 or xyz.shape[1]!=3 or not len(xyz) or not np.isfinite(xyz).all():
        raise ValueError('Invalid judge surface')
    return cKDTree(xyz),mask


def mask_hits(points,cam,mask):
    uv=project(points,cam)
    ij=np.floor(uv+.5).astype(int)
    valid=(ij[:,0]>=0)&(ij[:,0]<cam['width'])&(ij[:,1]>=0)&(ij[:,1]<cam['height'])
    out=np.zeros(len(points),bool)
    out[valid]=mask[ij[valid,1],ij[valid,0]]
    return out


def score(sample,gold,prediction,root):
    judge=json.loads((root/gold['judge']).read_text())
    out={k:sample[k] for k in ['id','source','task','scene_id','group_id','label_tier']}
    out.update(valid=False,agreement_1cm=0.,agreement_2cm=0.,agreement_5cm=0.,agreement_10cm=0.)
    # Input/judge failures are fatal, model format mistakes are scored as invalid.
    try:
        p=decode_prediction(prediction,sample)
        if len(p)>32 and not sample['task'].endswith('_trajectory'):
            raise ValueError('More than 32 unordered points')
    except (ValueError,TypeError,KeyError,OverflowError) as e:
        out['invalid_reason']=str(e);return out
    out['valid']=True;out['point_count']=len(p)
    task=sample['task'];refs=np.asarray(judge['reference_xyz'],float)
    if task.endswith('_trajectory'):
        metrics=path_metrics(p,refs);out.update(metrics)
        for threshold in THRESHOLDS:
            # Both path and endpoint agreement must meet the SAME stated threshold.
            out[f'agreement_{round(threshold*100)}cm']=float(metrics['ade_m']<=threshold and metrics['fde_m']<=threshold)
        out['start_error_m']=float(np.linalg.norm(p[0]-refs[0]))
        out['metric_semantics']='reference_path_agreement_not_collision_or_task_success'
        return out
    if task=='spatial_reference':
        distances=cKDTree(refs).query(p)[0];hits=np.ones(len(p),bool)
        out['metric_semantics']='agreement_with_non_exhaustive_positive_examples_not_region_success'
    else:
        tree,mask=evidence(str(root/judge['geometry']))
        if mask.shape!=(sample['camera']['height'],sample['camera']['width']):raise ValueError('Mask dimensions mismatch')
        hits=mask_hits(p,sample['camera'],mask)
        if task=='object_grounding':
            obb=judge['obb'];axes=np.asarray(obb['axes_columns']);size=np.asarray(obb['size_local_xyz'])
            if not np.allclose(axes.T@axes,np.eye(3),atol=1e-5):raise ValueError('Non-orthonormal OBB axes')
            local=(p-obb['center_xyz'])@axes
            distances=np.linalg.norm(np.maximum(np.abs(local)-size/2,0),axis=1)
            out['metric_semantics']='estimated_visible_object_obb_and_projection_membership_not_amodal_center_accuracy'
        else:
            distances=tree.query(p)[0]
            out['metric_semantics']='target_surface_and_projection_agreement_not_grasp_or_placement_feasibility'
        out['projection_hit_fraction']=float(hits.mean())
    out['target_distance_m']=float(distances.mean())
    for threshold in THRESHOLDS:
        out[f'agreement_{round(threshold*100)}cm']=float(np.mean(hits & (distances<=threshold)))
    return out
