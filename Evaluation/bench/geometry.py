import numpy as np


def camera(eye, look, width=640, height=480, focal=570.):
    eye, look = np.asarray(eye, float), np.asarray(look, float)
    f = look-eye; f /= np.linalg.norm(f)
    right = np.cross(f, [0., 0., 1.]); right /= np.linalg.norm(right)
    down = np.cross(f, right)
    r = np.stack([right, down, f])
    return dict(K=[[focal, 0., width/2], [0., focal, height/2], [0., 0., 1.]],
                R_world_to_camera=r.tolist(), eye_world=eye.tolist(),
                width=width, height=height, frame='opencv_camera', unit='m',
                pixel_convention='integer_pixel_centers_uv_divided_by_width_height')


def to_camera(points, cam):
    return (np.asarray(points)-cam['eye_world']) @ np.asarray(cam['R_world_to_camera']).T


def to_world(points, cam):
    return np.asarray(points) @ np.asarray(cam['R_world_to_camera']) + cam['eye_world']


def project(points, cam):
    p = np.asarray(points, float)
    h = p @ np.asarray(cam['K']).T
    return h[:, :2]/h[:, 2:3]


def backproject(uvz, cam):
    p = np.asarray(uvz, float)
    return np.c_[p[:, :2], np.ones(len(p))] @ np.linalg.inv(cam['K']).T * p[:, 2:3]


def distance_box(points, lo, hi, surface=False):
    p, lo, hi = np.asarray(points), np.asarray(lo), np.asarray(hi)
    outside = np.linalg.norm(np.maximum(np.maximum(lo-p, p-hi), 0), axis=-1)
    if not surface:
        return outside
    inside = np.maximum(0, np.min(np.minimum(p-lo, hi-p), axis=-1))
    return np.where(outside > 0, outside, inside)


def segment_hits_box(a, b, lo, hi):
    """Closed segment versus closed AABB, including parallel and zero-length cases."""
    a, b, lo, hi = map(lambda v: np.asarray(v, float), (a, b, lo, hi))
    d = b-a
    t0, t1 = 0., 1.
    for j in range(3):
        if abs(d[j]) < 1e-12:
            if a[j] < lo[j] or a[j] > hi[j]:
                return False
        else:
            x, y = sorted(((lo[j]-a[j])/d[j], (hi[j]-a[j])/d[j]))
            t0, t1 = max(t0, x), min(t1, y)
            if t0 > t1:
                return False
    return True


def collision_free(path, moving_parts, obstacles, penetration_tolerance=1e-6):
    """Exact swept AABB-union collision for fixed-orientation linear translations.

    Target parts are offsets from a declared anchor. Minkowski expansion tests
    every segment, not just waypoints. Boundary contact is allowed; penetration
    beyond the fixed numerical tolerance fails. No robot or dynamics claim.
    """
    path = np.asarray(path)
    for part in moving_parts:
        for obstacle in obstacles:
            lo = np.asarray(obstacle['lo'])-part['hi']+penetration_tolerance
            hi = np.asarray(obstacle['hi'])-part['lo']-penetration_tolerance
            if np.any(lo > hi):
                continue
            for a, b in zip(path[:-1], path[1:]):
                if segment_hits_box(a, b, lo, hi):
                    return False
    return True


def resample(path, n=64):
    p = np.asarray(path, float)
    lengths = np.linalg.norm(np.diff(p, axis=0), axis=1)
    keep = np.r_[True, lengths > 1e-12]
    p = p[keep]
    if len(p) == 1:
        return np.repeat(p, n, axis=0)
    t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
    return np.stack([np.interp(np.linspace(0, t[-1], n), t, p[:, j]) for j in range(3)], axis=1)


def frechet(a, b):
    a, b = np.asarray(a), np.asarray(b)
    d = np.linalg.norm(a[:, None]-b[None], axis=-1)
    c = np.full(d.shape, np.inf)
    for i in range(len(a)):
        for j in range(len(b)):
            prev = min(c[i-1,j] if i else np.inf, c[i,j-1] if j else np.inf,
                       c[i-1,j-1] if i and j else np.inf)
            c[i,j] = max(d[i,j], 0 if i == j == 0 else prev)
    return float(c[-1,-1])


def path_metrics(pred, ref):
    a, b = resample(pred), resample(ref)
    e = np.linalg.norm(a-b, axis=-1)
    return dict(ade_m=float(e.mean()), rmse_m=float(np.sqrt(np.mean(e*e))),
                fde_m=float(np.linalg.norm(np.asarray(pred)[-1]-np.asarray(ref)[-1])),
                frechet_m=frechet(a,b), path_length_m=float(np.linalg.norm(np.diff(pred,axis=0),axis=1).sum()))
