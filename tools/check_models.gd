# Measures every finished model against models/list.md.
#   "$GODOT_PATH" --headless --path . --script tools/check_models.gd
# The last line must be "models good". Read the lines, not the exit code.
extends SceneTree

func _init() -> void:
	var bad := 0
	var done := 0
	var missing: PackedStringArray = []
	for line in FileAccess.get_file_as_string("res://models/list.md").split("\n"):
		if not line.begins_with("| `"):
			continue
		var c := Array(line.split("|")).map(func(x): return x.strip_edges())
		var thing := {name = c[1].trim_prefix("`").trim_suffix("`"), size = Vector3(float(c[2]), float(c[4]), float(c[3])), grid = 6.25 if c[5] == "big" else 0.5, zero = c[6], most = int(c[7])}
		var path := "res://assets/models/%s.glb" % thing.name
		if not FileAccess.file_exists(path):
			missing.append(thing.name)
			continue
		done += 1
		var faults := check(path, thing)
		bad += 1 if faults.size() > 0 else 0
		print("%s %s%s" % ["FAIL" if faults.size() > 0 else "ok  ", thing.name, ": " + "; ".join(faults) if faults.size() > 0 else ""])
	for file in DirAccess.get_files_at("res://assets/models") if DirAccess.dir_exists_absolute("res://assets/models") else PackedStringArray():
		if file.ends_with(".glb") and not FileAccess.get_file_as_string("res://models/list.md").contains("| `%s` |" % file.trim_suffix(".glb")):
			bad += 1
			print("FAIL %s: is not in models/list.md" % file)
	if missing.size() > 0:
		print("not built yet: " + ", ".join(missing))
	print("models good (%d)" % done if bad == 0 else "%d models NOT good" % bad)
	quit(1 if bad > 0 else 0)

func check(path: String, thing: Dictionary) -> PackedStringArray:
	var faults: PackedStringArray = []
	var doc := GLTFDocument.new()
	var state := GLTFState.new()
	if doc.append_from_file(ProjectSettings.globalize_path(path), state) != OK:
		return PackedStringArray(["can't be loaded"])
	var root := doc.generate_scene(state)
	var points: PackedVector3Array = []
	var materials := {}
	var triangles := 0
	for node in root.find_children("*", "", true, false):
		if node is Node3D and not node.transform.basis.is_equal_approx(Basis.IDENTITY):
			faults.append("%s is scaled or turned, apply it in Blender" % node.name)
		var mesh: Mesh = null
		if node is MeshInstance3D:
			mesh = node.mesh
		elif node is ImporterMeshInstance3D:
			mesh = node.mesh.get_mesh()
		if mesh == null:
			continue
		triangles += mesh.get_faces().size() / 3
		var place := Transform3D.IDENTITY
		var up: Node = node
		while up is Node3D:
			place = up.transform * place
			up = up.get_parent()
		for p in mesh.get_faces():
			points.append(place * p * 100.0)
		for i in mesh.get_surface_count():
			materials[mesh.surface_get_material(i)] = true
	root.free()
	if points.is_empty():
		return PackedStringArray(["has no mesh"])
	var low := points[0]
	var high := points[0]
	var off := 0
	for p in points:
		low = low.min(p)
		high = high.max(p)
		var rest: Vector3 = (p / thing.grid - (p / thing.grid).round()).abs() * thing.grid
		# Things of odd width stand half a step beside the grid
		var half: Vector3 = (p / thing.grid * 2.0 - (p / thing.grid * 2.0).round()).abs() * thing.grid / 2.0
		if max(half.x, half.z) > 0.05 or (rest.y > 0.05 and thing.zero == "floor"):
			off += 1
	var size := high - low
	if (size - thing.size).abs()[(size - thing.size).abs().max_axis_index()] > 0.1:
		faults.append("is %s wide, %s deep, %s high, should be %s, %s, %s" % [snappedf(size.x, 0.1), snappedf(size.z, 0.1), snappedf(size.y, 0.1), thing.size.x, thing.size.z, thing.size.y])
	var middle := (low + high) / 2.0
	var zero := {floor = Vector3(middle.x, low.y, middle.z), wall = Vector3(middle.x, middle.y, low.z), middle = middle}
	if zero[thing.zero].length() > 0.3:
		faults.append("zero point is wrong by %s" % zero[thing.zero].snappedf(0.1))
	if off > 0:
		faults.append("%d corners are not on the grid" % off)
	if triangles > thing.most:
		faults.append("%d triangles, at most %d" % [triangles, thing.most])
	if materials.size() > 1:
		faults.append("%d materials, only one is allowed" % materials.size())
	return faults
