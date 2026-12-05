import json
import re
from functools import lru_cache
from pathlib import Path
import numpy as np
from .geometry import (backproject, project, to_world, to_camera, distance_box,
                       collision_free, path_metrics)


def decode_prediction(pred, sample):
    """Only final answer content is parsed. No guessing units or repairing Z."""
    if pred.get('status','ok')!='ok':
        raise RuntimeError('Infrastructure/model invocation failure: '+sample['id'])
    if sample['task']=='relation':
        value=pred.get('answer')
        if value is None:
            text=pred.get('text','')
            found=re.findall(r'<answer>\s*([AB])\s*</answer>',text)
            if len(found)!=1 or len(re.findall(r'<answer>',text))!=1:
                raise ValueError('Expected exactly one final A/B answer')
            value=found[0]
        if value not in ['A','B']:raise ValueError('Invalid choice')
        return value
    points=pred.get('points')
    if points is None:
        text=pred.get('text','')
        ans=re.findall(r'<answer>(.*?)</answer>',text,flags=re.S)
        if len(ans)!=1 or len(re.findall('<answer>',text))!=1:
            raise ValueError('Expected one answer block')
        match=re.fullmatch(r'\s*<(point3d|traj3d)>\s*(.*?)\s*</\1>\s*',ans[0],flags=re.S)
        if not match:raise ValueError('Expected point3d or traj3d only inside final answer')
        points=json.loads(match[2])
    if not isinstance(points,list) or not points:
        raise ValueError('Expected nonempty points list')
    if any(not isinstance(p,list) or len(p)!=3 or any(type(v) not in (int,float) for v in p) for p in points):
        raise ValueError('Each point must be three real numbers, excluding bool')
    a=np.asarray(points,dtype=float)
    if not np.isfinite(a).all():raise ValueError('Non-finite coordinates')
    if sample.get('expected_points') is not None and len(a)!=sample['expected_points']:
        raise ValueError('Incorrect number of points')
    if len(a)>256:raise ValueError('Too many points')
    space=pred.get('coordinate_space')
    cam=sample['camera']
    if space=='camera_xyz':
        p=a
    elif space in ['raw_uvz','pixel_uvz','bbox_uvz']:
        if space=='raw_uvz':
            if np.any((a[:,:2]<0)|(a[:,:2]>1)):raise ValueError('UV outside [0,1]')
            a[:,:2]*=[cam['width'],cam['height']]
        elif space=='bbox_uvz':
            if np.any((a[:,:2]<0)|(a[:,:2]>1000)) or np.any((a[:,2]<0)|(a[:,2]>999)) or np.any(a[:,2]!=np.floor(a[:,2])):
                raise ValueError('Invalid bbox_uvz encoding')
            # Only preprocessing metadata from the INPUT is authoritative; never
            # accept a transform chosen by the model/prediction file.
            meta=sample.get('point3d_transform')
            if not meta:raise ValueError('bbox_uvz needs trusted input-side transform')
            scale=meta['scaling']
            if not np.isfinite(scale) or scale<=0:raise ValueError('Invalid transform')
            a[:,:2]*=[cam['width']/1000,cam['height']/1000]
            a[:,2]=(a[:,2]*.002-meta['shift1_z'])/scale+meta['shift1_z']+meta['shift0_z']
        p=backproject(a,cam)
    else:raise ValueError('Explicit coordinate_space required')
    if np.any(p[:,2]<=0):raise ValueError('Camera depth must be positive')
    if np.max(np.abs(p))>10000:raise ValueError('Coordinates outside supported numeric range')
    return p


def goal_valid(p, scene):
    lo=np.asarray(scene['goal_lo_world']);hi=np.asarray(scene['goal_hi_world'])
    planar=bool(np.all(p[:2]>=lo[:2]-1e-9) and np.all(p[:2]<=hi[:2]+1e-9))
    height=abs(p[2]-lo[2])<=scene['thresholds']['support_height_m']
    # The allowed support-height uncertainty is not a penetration allowance.
    free=collision_free(np.array([p,p]),scene['moving_parts'],scene['obstacles'])
    return planar and height and free


def route_valid(path, scene):
    crossings=[]
    plane=scene['route_plane_y']
    for a,b in zip(path[:-1],path[1:]):
        if (a[1]-plane)*(b[1]-plane)<=0:
            if abs(b[1]-a[1])<1e-12:
                if abs(a[1]-plane)<1e-12:crossings.extend([float(a[0]),float(b[0])])
            else:
                t=(plane-a[1])/(b[1]-a[1]);crossings.append(float(a[0]+t*(b[0]-a[0])))
    if not crossings:return False
    if scene['route_sign']<0:return max(crossings)<=scene['route_boundary']
    return min(crossings)>=scene['route_boundary']


@lru_cache(maxsize=16)
def load_scene(path):
    return json.loads(Path(path).read_text())


@lru_cache(maxsize=8)
def load_masks(path):
    with np.load(path,allow_pickle=False) as f:return {k:f[k] for k in f.files}


def score_synthetic(sample, gold, prediction, root):
    scene=load_scene(str(root/gold['scene']))
    out=dict(id=sample['id'],scene_id=sample['scene_id'],group_id=sample['group_id'],
             pair_id=sample['pair_id'],task=sample['task'],family=gold['family'],valid=False,success=False)
    try:p=decode_prediction(prediction,sample)
    except (ValueError,TypeError,KeyError,OverflowError) as e:
        out['invalid_reason']=str(e);return out
    out['valid']=True
    task=sample['task'];th=scene['thresholds']
    if task=='relation':
        out['success']=p==scene['relation_answer'];return out
    world=to_world(p,scene['camera'])
    out['prediction_camera_xyz']=p.tolist()
    if task in ['object','compositional']:
        err=float(np.linalg.norm(world[0]-scene['start_world']))
        inside=distance_box(world,scene['object_box']['lo'],scene['object_box']['hi'])[0]<=1e-9
        out.update(center_error_m=err,success=bool(inside and err<=th['object_center_m']))
    elif task=='affordance':
        masks=load_masks(str(root/gold['masks']))
        uv=project(p,scene['camera'])[0]
        x,y=np.floor(uv+.5).astype(int)
        inside=0<=x<scene['camera']['width'] and 0<=y<scene['camera']['height']
        visible=bool(inside and masks['affordance_mask'][y,x] and abs(p[0,2]-masks['depth'][y,x])<=th['visibility_depth_m'])
        aff=scene['affordance_box'];dist=float(distance_box(world,aff['lo'],aff['hi'],True)[0])
        out.update(surface_distance_m=dist,visible_part_hit=visible,
                   success=visible and dist<=th['affordance_surface_m'])
    elif task=='placement':
        out.update(success=bool(goal_valid(world[0],scene)),
                   goal_set_distance_m=float(distance_box(world,scene['goal_lo_world'],scene['goal_hi_world'])[0]))
    elif task=='trajectory':
        start=bool(np.linalg.norm(world[0]-scene['start_world'])<=th['endpoint_m'])
        end=bool(goal_valid(world[-1],scene))
        free=collision_free(world,scene['moving_parts'],scene['obstacles'])
        route=route_valid(world,scene)
        workspace=bool(np.all(world>=np.array(scene['workspace_lo'])-1e-8) and np.all(world<=np.array(scene['workspace_hi'])+1e-8))
        out.update(path_metrics(world,scene['reference_world']))
        out.update(start_success=start,end_success=end,collision_free=free,route_success=route,
                   workspace_success=workspace,success=start and end and free and route and workspace)
    else:raise ValueError('Unknown task '+task)
    return out
