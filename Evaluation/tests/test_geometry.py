import numpy as np
from bench.geometry import segment_hits_box, collision_free, resample, camera, to_camera, to_world, project, backproject


def test_segment_collision_catches_tunneling():
    assert segment_hits_box([-2,0,0],[2,0,0],[-.1,-1,-1],[.1,1,1])
    assert not segment_hits_box([-2,2,0],[2,2,0],[-.1,-1,-1],[.1,1,1])
    assert segment_hits_box([0,0,0],[0,0,0],[-1]*3,[1]*3)


def test_volume_not_point_and_surface_contact():
    moving=[dict(lo=[-.2]*3,hi=[.2]*3)]
    obstacle=[dict(lo=[0,-1,-1],hi=[.1,1,1])]
    assert not collision_free([[-.1,-2,0],[-.1,2,0]],moving,obstacle)
    assert collision_free([[-.2,-2,0],[-.2,2,0]],moving,obstacle)


def test_coordinate_roundtrip():
    cam=camera([.1,-1,1],[0,0,0])
    world=np.array([[.1,.2,.3],[-.1,-.2,0.]])
    points=to_camera(world,cam)
    assert np.allclose(to_world(points,cam),world)
    assert np.allclose(backproject(np.c_[project(points,cam),points[:,2]],cam),points)


def test_arc_length_duplicate_handling():
    p=resample([[0,0,0],[0,0,0],[2,0,0]],3)
    assert np.allclose(p,[[0,0,0],[1,0,0],[2,0,0]])
    assert np.allclose(resample([[2,3,4]]*8,4),[[2,3,4]]*4)
