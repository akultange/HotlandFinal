"""The second step of a wall (tools/wall/README.md): its heights, lit. Three renders of each, WORK/NAME-….npy: `flat`, the whole wall
under a hard low light from one side; `cold`, the broken one under the same; `red`, the light of what is behind it, coming out
through the break.

    python3 tools/wall/light.py WORK [name …]

Python with Blender in it (pip install bpy). A few minutes for each wall."""

import json
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector

WORK = Path(sys.argv[1]).resolve()
WALLS = json.loads((Path(__file__).parent / 'walls.json').read_text())
SAMPLES = 36

scene = bpy.context.scene
for thing in list(bpy.data.objects):
    bpy.data.objects.remove(thing)
scene.render.engine = 'CYCLES'
cycles = scene.cycles
cycles.device = 'CPU'
cycles.samples = SAMPLES
cycles.use_adaptive_sampling, cycles.adaptive_threshold = True, 0.02
cycles.max_bounces, cycles.diffuse_bounces = 5, 4
cycles.use_denoising, cycles.denoiser = True, 'OPENIMAGEDENOISE'
cycles.caustics_reflective = cycles.caustics_refractive = False
cycles.sample_clamp_indirect = 4
cycles.use_light_tree = True
scene.view_settings.view_transform = 'Raw'
scene.render.image_settings.file_format = 'OPEN_EXR'
scene.render.image_settings.color_depth = '16'
scene.world = bpy.data.worlds.new('dark')
scene.world.use_nodes = True
scene.world.node_tree.nodes['Background'].inputs[1].default_value = 0

stone = bpy.data.materials.new('stone')
stone.use_nodes = True
nodes = stone.node_tree
nodes.nodes.clear()
matt = nodes.nodes.new('ShaderNodeBsdfDiffuse')
matt.inputs[0].default_value, matt.inputs[1].default_value = (0.5, 0.5, 0.5, 1), 0.6
nodes.links.new(matt.outputs[0], nodes.nodes.new('ShaderNodeOutputMaterial').inputs[0])


def surface(heights):
    """The map of heights as a mesh, a corner to every point of it; as tall as 1."""
    h, w = heights.shape
    ys, xs = np.mgrid[0:h, 0:w].astype(np.float32)
    corners = np.stack([(xs + 0.5) / h, (h - ys - 0.5) / h, heights], -1).astype(np.float32)
    i = np.arange(h * w, dtype=np.int32).reshape(h, w)
    faces = np.stack([i[1:, :-1], i[1:, 1:], i[:-1, 1:], i[:-1, :-1]], -1).reshape(-1, 4)
    mesh = bpy.data.meshes.new('wall')
    mesh.vertices.add(h * w)
    mesh.vertices.foreach_set('co', corners.ravel())
    mesh.loops.add(faces.size)
    mesh.loops.foreach_set('vertex_index', faces.ravel())
    mesh.polygons.add(len(faces))
    mesh.polygons.foreach_set('loop_start', np.arange(0, faces.size, 4, dtype=np.int32))
    mesh.update(calc_edges=False)
    mesh.materials.append(stone)
    wall = bpy.data.objects.new('wall', mesh)
    scene.collection.objects.link(wall)
    return wall


def lamp(kind, **how):
    light = bpy.data.lights.new('lamp', kind)
    for name, value in how.items():
        setattr(light, name, value)
    thing = bpy.data.objects.new('lamp', light)
    scene.collection.objects.link(thing)
    return thing


def shoot(out):
    scene.render.filepath = str(out.with_suffix('.exr'))
    bpy.ops.render.render(write_still=True)
    image = bpy.data.images.load(scene.render.filepath)
    pixels = np.empty(image.size[0] * image.size[1] * 4, np.float32)
    image.pixels.foreach_get(pixels)
    pixels = pixels.reshape(image.size[1], image.size[0], 4)[::-1, :, :3]
    np.save(out.with_suffix('.npy'), pixels.mean(-1).astype(np.float32))
    bpy.data.images.remove(image)
    out.with_suffix('.exr').unlink()
    print(out.name)


for name in sys.argv[2:] or WALLS:
    made = np.load(WORK / f'{name}.npz')
    h, w = made['h'].shape
    size = WALLS[name]['big']
    camera = bpy.data.objects.new('camera', bpy.data.cameras.new('camera'))
    camera.data.type, camera.data.ortho_scale = 'ORTHO', max(w / h, 1)
    camera.location = (w / h / 2, 0.5, 3)
    scene.collection.objects.link(camera)
    scene.camera = camera
    scene.render.resolution_x, scene.render.resolution_y = w, h

    # hard, low, from the left and a little above
    sun = lamp('SUN', angle=np.radians(0.55), energy=3.2)
    side, low = np.radians(152), np.radians(17)
    from_ = Vector((np.cos(side) * np.cos(low), np.sin(side) * np.cos(low), np.sin(low)))
    sun.rotation_euler = from_.to_track_quat('Z', 'Y').to_euler()
    for tag, heights in (('flat', made['flat']), ('cold', made['h'])):
        wall = surface(heights)
        shoot(WORK / f'{name}-{tag}')
        bpy.data.objects.remove(wall)
    bpy.data.objects.remove(sun)

    # the lamps behind it are never seen, only what they fall on: along the break, brighter where it is wide
    wall = surface(made['h'])
    lamps = []
    for x, y, _, wide in made['path'][np.linspace(0, len(made['path']) - 1, 110).astype(int)]:
        much = np.clip(wide * 26 / size, 0, 1.6)
        for depth, energy, radius in (
            (-0.085 * size, 0.052 * much**1.3 + 0.0012, 0.010),
            (0.040 * size + 0.3 * wide, 0.0085 * much**1.2, 0.02),
        ):
            one = lamp('POINT', energy=energy * size**2, shadow_soft_size=radius * size)
            one.location = (x * w / h, 1 - y, depth)
            lamps.append(one)
    shoot(WORK / f'{name}-red')
    for thing in (wall, camera, *lamps):
        bpy.data.objects.remove(thing)
