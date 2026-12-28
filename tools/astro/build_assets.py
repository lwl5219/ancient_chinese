"""Build with Blender 4.5 and a system python3 with Pillow.

blender -b --factory-startup --python-exit-code 1 -P tools/astro/build_assets.py -- /tmp/astro-v2

Input directory contains raw/{bennu,eros}.stl and aligned {moon,mars}_height16.png.
The other planets derive relief from the checked-in albedo maps. Optional second argument
selects just one build target, e.g. moon, rocks, or fields.
"""
import sys
import subprocess
import tempfile
from pathlib import Path
from math import pi, tau, sin, cos, exp, asin, atan2
from random import Random

import bmesh
import bpy
import numpy as np
from mathutils import Vector, noise

args = sys.argv[sys.argv.index('--') + 1:]
source = Path(args[0])
assets = Path(__file__).resolve().parents[2] / 'www/astro/assets'
tex = assets / 'textures'
models = assets / 'models'
models.mkdir(exist_ok=True, parents=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 1
scene.cycles.device = 'CPU'
scene.render.bake.margin = 4
scene.render.bake.normal_space = 'TANGENT'
scene.view_settings.view_transform = 'Standard'
noise.seed_set(1345)
rng = Random(1345)


def select(obj):
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj


def export(obj, name):
    select(obj)
    obj.name = obj.data.name = name
    bpy.ops.export_scene.gltf(
        filepath=str(models / (name + '.glb')), use_selection=True,
        export_materials='NONE', export_vertex_color='ACTIVE',
        export_active_vertex_color_when_no_material=True, export_animations=False,
        export_draco_mesh_compression_enable=False, export_yup=True)
    bpy.data.objects.remove(obj, do_unlink=True)


def bake(obj, name, size, kind='NORMAL'):
    nodes = obj.active_material.node_tree.nodes
    target = nodes.new('ShaderNodeTexImage')
    image = bpy.data.images.new(name, *size, alpha=False, is_data=kind == 'NORMAL')
    target.image = image
    nodes.active = target
    select(obj)
    bpy.ops.object.bake(type=kind)
    with tempfile.TemporaryDirectory() as tmp:
        image.filepath_raw = str(Path(tmp) / 'pass.png')
        image.file_format = 'PNG'
        image.save()
        subprocess.run(['python3', '-c',
                        'from PIL import Image; import sys; Image.open(sys.argv[1]).convert("RGB").save(sys.argv[2],quality=int(sys.argv[3]),method=6)',
                        image.filepath_raw, str(tex / (name + '.webp')),
                        '86' if kind == 'NORMAL' else '91'], check=True)
    nodes.remove(target)
    bpy.data.images.remove(image)


def material(obj):
    m = bpy.data.materials.new('relief')
    m.use_nodes = True
    obj.data.materials.append(m)
    tree = m.node_tree
    return tree.nodes.new, tree.links.new, tree.nodes.get('Principled BSDF')


class Grid:
    """Combine parametric patches. Points use browser axes, Y up."""
    def __init__(self):
        self.xyz, self.faces, self.uv, self.colors = [], [], [], []

    def patch(self, nx, ny, point):
        for j in range(ny + 1):
            for i in range(nx + 1):
                u, v = i / nx, j / ny
                x, y, z, *color = point(u, v)
                k = len(self.xyz)
                self.xyz.append((x, -z, y))
                self.uv.append((u, v))
                if color:
                    self.colors.append((*color, 1))
                if i and j:
                    self.faces.append((k - nx - 2, k - nx - 1, k, k - 1))

    def object(self):
        data = bpy.data.meshes.new('surface')
        data.from_pydata(self.xyz, [], self.faces)
        uv = data.uv_layers.new()
        for loop in data.loops:
            uv.data[loop.index].uv = self.uv[loop.vertex_index]
        if self.colors:
            col = data.color_attributes.new('gas', 'BYTE_COLOR', 'POINT')
            for cell, color in zip(col.data, self.colors):
                cell.color = color
        for p in data.polygons:
            p.use_smooth = True
        obj = bpy.data.objects.new('patch', data)
        scene.collection.objects.link(obj)
        return obj


def read_pixels(image):
    pixels = np.empty(image.size[0] * image.size[1] * 4, dtype=np.float32)
    image.pixels.foreach_get(pixels)
    return pixels.reshape(image.size[1], image.size[0], 4)


def check_normal(height, name):
    # Compare the actual exported WebP, including UV and channel orientation,
    # with the height gradients. Both arrays use Blender's bottom-left origin.
    image = bpy.data.images.load(str(tex / (name + '_normal.webp')))
    image.colorspace_settings.name = 'Non-Color'
    rgb = read_pixels(image)
    for channel, axis in enumerate((1, 0)):
        slope = -np.gradient(height, axis=axis)
        correlation = np.corrcoef(slope[::4].ravel(), rgb[::4, :, channel].ravel())[0, 1]
        if not correlation > .25:
            raise ValueError(f'{name}: misaligned normal channel {channel}, r={correlation}')
    bpy.data.images.remove(image)


def relief(name, distance):
    # The plane is 2x1 so X/Y slopes use the same physical texel pitch.
    # Blender image pixels run bottom up. Keep +Y (OpenGL) for Three.js.
    path = source / (name + '_height16.png')
    if name not in ('moon', 'mars'):
        path = tex / (name + '.webp')
    image = bpy.data.images.load(str(path))
    image.colorspace_settings.name = 'Non-Color'
    bpy.ops.mesh.primitive_plane_add()
    plane = bpy.context.object
    plane.scale.y = .5
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    new, link, shader = material(plane)
    height = new('ShaderNodeTexImage')
    height.image = image
    bump = new('ShaderNodeBump')
    bump.inputs['Distance'].default_value = distance
    link(height.outputs[0], bump.inputs['Height'])
    link(bump.outputs[0], shader.inputs['Normal'])
    bake(plane, name + '_normal', tuple(image.size))
    bpy.data.objects.remove(plane, do_unlink=True)
    height = read_pixels(image)[:, :, 0]
    check_normal(height, name)
    if name in ('pluto', 'ceres'):
        w, h = image.size

        def terrain(u, v):
            a, b = tau*u, pi*(v-.5)
            x, y = int(u*w) % w, int(v*(h-1))
            z = height[max(0, y-6):y+7, max(0, x-6):x+7].mean()
            r = 1 + (z-.5)*.021*cos(b)
            return -r*cos(a)*cos(b), r*sin(b), r*sin(a)*cos(b)

        grid = Grid()
        grid.patch(128, 64, terrain)
        sphere = grid.object()
        # Weld the poles and prime-meridian edge while retaining per-loop UVs.
        bm = bmesh.new()
        bm.from_mesh(sphere.data)
        bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=.00001)
        bm.to_mesh(sphere.data)
        bm.free()
        export(sphere, name)


for body, scale in [('moon', .012), ('mars', .045), ('mercury', .003),
                    ('pluto', .004), ('ceres', .002)]:
    if len(args) == 1 or body in args:
        relief(body, scale)


def reduce_to(obj, count):
    select(obj)
    mod = obj.modifiers.new('retopology', 'DECIMATE')
    mod.ratio = min(1., count / len(obj.data.polygons))
    bpy.ops.object.modifier_apply(modifier=mod.name)


def join_eros(obj):
    # The NASA print STL packs two capped halves flat on the print bed.
    # Register the cut contours, remove both caps and weld the matching edges.
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    upper = {max(bm.verts, key=lambda v: v.co.y)}
    queue = list(upper)
    while queue:
        v = queue.pop()
        for edge in v.link_edges:
            other = edge.other_vert(v)
            if other not in upper:
                upper.add(other)
                queue.append(other)
    for v in bm.verts:
        x, y, z = v.co
        z += 1.82235
        if v in upper:
            x, y, z = (-.9659258*x+.258819*y-4.402728,
                       .258819*x+.9659258*y-25.190325, -z)
        v.co = x, y, 0 if abs(z) < .001 else z
    caps = [f for f in bm.faces if all(v.co.z == 0 for v in f.verts)]
    bmesh.ops.delete(bm, geom=caps, context='FACES')
    bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=.001)
    bm.to_mesh(obj.data)
    bm.free()


def rocks():
    for k, name in enumerate(('bennu', 'eros', 'basalt', 'ice')):
        if k < 2:
            bpy.ops.wm.stl_import(filepath=str(source / 'raw' / (name + '.stl')))
        else:
            bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=6, calc_uvs=False)
        obj = bpy.context.object
        if name == "eros":
            join_eros(obj)
        verts = obj.data.vertices
        xyz = np.array([v.co[:] for v in verts])
        center = Vector((xyz.min(0) + xyz.max(0)) * .5)
        scale = max((v.co-center).length for v in verts)
        pits = [(Vector(rng.choices(np.arange(-1., 1., .01), k=3)).normalized(),
                 rng.uniform(.07, .255)) for _ in range(16)]
        for vertex in verts:
            p = (vertex.co-center)/scale
            n = p.normalized()
            d = noise.fractal(n * 11, .78, 2, 4)*.022
            if k >= 2:
                d += noise.fractal(n * 1.7, .89, 2, 4)*.19
                p.y *= .64 if k == 2 else .86
                p.z *= .85 if k == 2 else .54
            for axis, width in pits:
                t = (axis-n).length / width
                if t < 1.5:
                    d += min(p.length, 1.)*width*(.13*exp(-((t-1)*6)**2) - .46*max(0, 1-t*t))
            vertex.co = p+n*d
        reduce_to(obj, 10000 if k < 2 else 6800)
        low = obj.copy()
        low.data = obj.data.copy()
        scene.collection.objects.link(low)
        reduce_to(low, 42)
        for rock, suffix in [(obj, ''), (low, '_low')]:
            data = rock.data
            uv = data.uv_layers.new()
            for face in data.polygons:
                face.use_smooth = not suffix
                directions = [data.vertices[i].co.normalized() for i in face.vertices]
                us = [atan2(v.y, v.x)/tau+.5 for v in directions]
                seam = max(us)-min(us) > .5
                for i, u, v in zip(face.loop_indices, us, directions):
                    uv.data[i].uv = (u+int(seam and u < .5), asin(v.z)/pi+.5)
            export(rock, name + suffix)

    # Bake seamless fractal noise onto a common spherical unwrap.
    bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=48)
    ball = bpy.context.object
    bpy.ops.object.shade_smooth()
    new, link, shader = material(ball)
    grains = new('ShaderNodeTexNoise')
    grains.inputs['Scale'].default_value = 22
    grains.inputs['Detail'].default_value = 7
    grains.inputs['Roughness'].default_value = .68
    ramp = new('ShaderNodeValToRGB')
    for element, pos, rgb in zip(ramp.color_ramp.elements, (.32, .72),
                                  [(.012, .015, .018), (.43, .41, .39)]):
        element.position = pos
        element.color = (*rgb, 1)
    link(grains.outputs[0], ramp.inputs[0])
    link(ramp.outputs[0], shader.inputs['Emission Color'])
    shader.inputs['Emission Strength'].default_value = 1.
    bump = new('ShaderNodeBump')
    bump.inputs['Distance'].default_value = .009
    link(grains.outputs[0], bump.inputs['Height'])
    link(bump.outputs[0], shader.inputs['Normal'])
    bake(ball, 'rock', (1024, 512), 'EMIT')
    bake(ball, 'rock_normal', (1024, 512))


def fields():
    disk = Grid()
    disk.patch(1, 384, lambda u, v: ((1.18+1.12*u)*cos(tau*v), 0, -(1.18+1.12*u)*sin(tau*v)))
    export(disk.object(), 'rings')

    loops = Grid()
    for layer, length in enumerate((1.27, 2.05, 2.92)):
        for i in range(10):
            a = tau*(i+layer*.35)/10
            out = Vector((cos(a), 0, sin(a)))
            side = Vector((-sin(a), 0, cos(a)))
            up = Vector((0, 1, 0))

            def tube(u, v):
                theta = .32+(pi-.64)*v
                s, c = sin(theta), cos(theta)
                radial = s*out+c*up
                normal = ((s*s-2*c*c)*out+3*s*c*up).normalized()
                return length*s*s*radial+.018*(cos(tau*u)*normal+sin(tau*u)*side)

            loops.patch(5, 54, tube)
    export(loops.object(), 'dipole')
    jets = Grid()
    for sign in (-1, 1):
        for radius in (.034, .102, .31):
            def jet(u, v):
                a = tau*u+sign*v*3
                r = radius*(1-.75*v**1.7)*(1+.05*sin(19*v)+.035*sin(7*a-21*v))
                return r*cos(a), sign*(.34+v*4.5), r*sin(a)
            jets.patch(16, 32, jet)
    export(jets.object(), 'jets')
    shells = Grid()
    for i in range(6):
        def lobe(u, v):
            a, b = tau*u, pi*(v-.5)
            n = Vector((cos(a)*cos(b), sin(b), sin(a)*cos(b)))
            grain = noise.fractal(3*n+Vector((1.3*i, 0, 0)), .8, 2, 4)
            r = (1.18+.228*i)*(1+.13*grain+.05*sin(12*a+6*b)*cos(b))
            waist = .68+.77*sin(b)**2
            rgb = [(.04, .8, 1.), (.13, .42, 1.), (.26, .94, .88),
                   (1., .18, .35), (1., .33, .06), (.51, .07, .29)][i]
            return (n.x*r*waist, n.y*r*1.43, n.z*r*waist,
                    *(c*(.66+.31*grain) for c in rgb))
        shells.patch(48, 28, lobe)
    export(shells.object(), 'nebula')


if len(args) == 1 or 'fields' in args:
    fields()
if len(args) == 1 or 'rocks' in args:
    rocks()
