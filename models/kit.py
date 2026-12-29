"""What all models share: boxes on the grid, one material with the palette, markers, export, picture.
Sizes in centimetres. x = right, y = up, z = to the front, as in Godot. A model is a list of boxes, nothing else.

    import sys, os; sys.path.append(os.path.dirname(__file__))
    from kit import Model
    m = Model('router', grid='small')
    m.box(-11, -1.25, -6.25, 11, 1.25, 4.75, 'dark')                # from corner to corner
    m.plate(-11, -1.25, 4.75, 11, 1.25, 6.25, 'dark', holes=[(x, -0.75, x + 1.5, 0.75) for x in range(-9, 7, 2)])
    m.marker('port-1', -8.25, 0, 6.25)                              # where Godot puts a plug, a light or a screen
    m.save()

It stops with a message when a corner is not on the grid, or when two boxes show a face in the same place:
such faces flicker. Ports are therefore real holes (plate), never a dark box painted on.
The picture in .mcp/models/ is darker than the game. Judge shapes by it, colours only in Godot.
Run: "$BLENDER_PATH" --background --factory-startup --python-exit-code 1 --python models/router.py
"""
import bpy, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PALETTE = {  # colours of design.md, section 3, and the few greys that devices need
    'wall': 'F2EFE8', 'oak': 'C79A66', 'orange': 'E8622C', 'dark': '24303D', 'black': '1B1F24', 'grey': '8A9096',
    'light-grey': 'C9CDD1', 'white': 'FFFFFF', 'skin': 'E3B08C', 'hole': '0C0E10', 'glass': 'A9CFE4',
}
GRID = {'big': 6.25, 'small': 0.5}


def linear(h):
    out = []
    for i in (0, 2, 4):
        c = int(h[i:i + 2], 16) / 255
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return (*out, 1.0)


class Model:
    def __init__(self, name, grid):
        self.name, self.grid, self.boxes, self.markers = name, GRID[grid], [], []

    def box(self, x0, y0, z0, x1, y1, z1, colour):
        assert x0 < x1 and y0 < y1 and z0 < z1, f'{self.name}: corners in the wrong order {x0, y0, z0, x1, y1, z1}'
        self.boxes.append(((x0, y0, z0), (x1, y1, z1), PALETTE[colour]))

    def plate(self, x0, y0, z0, x1, y1, z1, colour, holes, ground='hole'):
        """A plate that looks to the front, with square holes (x0, y0, x1, y1). The ground of each hole lies one step inside."""
        assert z1 - z0 >= 2 * self.grid, f'{self.name}: a plate with holes must be at least two steps thick'
        rows = sorted({y0, y1, *(h[1] for h in holes), *(h[3] for h in holes)})
        for low, high in zip(rows, rows[1:]):
            x = x0
            for h in sorted(h for h in holes if h[1] <= low and h[3] >= high):
                if h[0] > x:
                    self.box(x, low, z0, h[0], high, z1, colour)
                x = h[2]
            if x < x1:
                self.box(x, low, z0, x1, high, z1, colour)
        for h in holes:
            self.box(h[0], h[1], z0 - self.grid, h[2], h[3], z0 + self.grid, ground)

    def check(self):
        for lo, hi, _ in self.boxes:
            for i, axis in enumerate('xyz'):
                for v in (lo[i], hi[i]):
                    # Things of odd size stand half a step beside the grid
                    assert abs(v / self.grid * 2 - round(v / self.grid * 2)) < 0.01, f'{self.name}: {axis} = {v} is not on the grid of {self.grid}'
        for n, (lo, hi, colour) in enumerate(self.boxes):
            for lo2, hi2, colour2 in self.boxes[n + 1:]:
                if colour == colour2:
                    continue
                for i in range(3):
                    a, b = [k for k in range(3) if k != i]
                    over = all(min(hi[k], hi2[k]) - max(lo[k], lo2[k]) > 0.001 for k in (a, b))
                    assert not (over and (lo[i] == lo2[i] or hi[i] == hi2[i])), f'{self.name}: two boxes show a face in the same place, it will flicker: {lo, hi} and {lo2, hi2}'

    def marker(self, name, x, y, z):
        self.markers.append((name, x, y, z))

    def save(self, picture=True):
        self.check()
        bpy.ops.wm.read_factory_settings(use_empty=True)
        verts, faces, colours = [], [], []
        for lo, hi, colour in self.boxes:
            b = len(verts)
            # Godot (x, y, z) is Blender (x, -z, y)
            verts += [(x / 100, -z / 100, y / 100) for x in (lo[0], hi[0]) for y in (lo[1], hi[1]) for z in (lo[2], hi[2])]
            faces += [tuple(b + i for i in f) for f in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3))]
            colours += [linear(colour)] * 6
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(verts, [], faces)
        layer = mesh.color_attributes.new('Color', 'FLOAT_COLOR', 'CORNER')
        for face, colour in zip(mesh.polygons, colours):
            face.use_smooth = False
            for i in face.loop_indices:
                layer.data[i].color = colour
        mesh.materials.append(material())
        thing = bpy.data.objects.new(self.name, mesh)
        bpy.context.scene.collection.objects.link(thing)
        for name, x, y, z in self.markers:
            e = bpy.data.objects.new(name, None)
            e.location = (x / 100, -z / 100, y / 100)
            bpy.context.scene.collection.objects.link(e)
        folder = os.path.join(ROOT, 'assets', 'models')
        os.makedirs(folder, exist_ok=True)
        bpy.ops.export_scene.gltf(filepath=os.path.join(folder, self.name + '.glb'), export_format='GLB', export_yup=True, export_apply=True)
        if picture:
            self.picture(thing)
        print(f'{self.name}: {len(self.boxes)} boxes, {len(self.markers)} markers')

    def picture(self, thing):
        scene = bpy.context.scene
        size = max(thing.dimensions)
        corners = [thing.matrix_world @ type(thing.location)(c) for c in thing.bound_box]
        middle = (corners[0] + corners[6]) / 2
        cam = bpy.data.objects.new('camera', bpy.data.cameras.new('camera'))
        cam.data.type, cam.data.ortho_scale = 'ORTHO', size * 1.6
        cam.location = middle + type(middle)((size, -size * 1.6, size * 1.1))
        cam.rotation_euler = (middle - cam.location).to_track_quat('-Z', 'Y').to_euler()
        cam.data.clip_end = 100
        scene.collection.objects.link(cam)
        scene.camera = cam
        scene.render.engine = 'BLENDER_WORKBENCH'
        scene.display.shading.light, scene.display.shading.color_type = 'STUDIO', 'VERTEX'
        scene.view_settings.view_transform = 'Standard'
        scene.render.resolution_x = scene.render.resolution_y = 480
        scene.render.filepath = os.path.join(ROOT, '.mcp', 'models', self.name + '.png')
        bpy.ops.render.render(write_still=True)


def material():
    m = bpy.data.materials.new('itpro')
    m.use_nodes = True
    nodes, links = m.node_tree.nodes, m.node_tree.links
    shader = next(n for n in nodes if n.type == 'BSDF_PRINCIPLED')
    shader.inputs['Roughness'].default_value = 1.0
    attribute = nodes.new('ShaderNodeVertexColor')
    attribute.layer_name = 'Color'
    links.new(attribute.outputs['Color'], shader.inputs['Base Color'])
    return m
