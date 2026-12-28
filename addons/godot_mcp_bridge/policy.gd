@tool
extends RefCounted

## Local permission gate. It runs on the tablet, so the cloud side cannot lift it.
## Levels: 0 = read only, 1 = editing, 2 = full (arbitrary code execution).

const READ_PREFIXES := ["get_", "list_", "find_", "search_", "read_", "analyze_", "detect_"]
const READ_EXTRA := ["validate_script", "uid_to_project_path", "project_path_to_uid"]
const FULL_ONLY := [
	"execute_editor_script", "execute_game_script", "add_autoload", "remove_autoload",
	"set_project_setting", "reload_plugin", "reload_project",
]
const ANDROID_UNSUPPORTED := ["list_android_devices", "deploy_to_android", "export_project"]
const CODE_KEYS := ["code", "content", "source", "new_content", "old_text", "new_text", "search", "replace", "replacement", "text", "query", "pattern"]


static func is_read(method: String) -> bool:
	if method in READ_EXTRA:
		return true
	for prefix: String in READ_PREFIXES:
		if method.begins_with(prefix):
			return true
	return false


## Returns "" when allowed, otherwise the reason for the refusal.
static func refusal(method: String, params: Dictionary, level: int) -> String:
	if OS.get_name() == "Android" and method in ANDROID_UNSUPPORTED:
		return "%s is not available on Android (it needs adb or a desktop command line)" % method
	var read: bool = is_read(method)
	if level < 1 and not read:
		return "%s needs the 'editing' level (set it in the MCP Cloud panel on the tablet)" % method
	if level < 2 and method in FULL_ONLY:
		return "%s needs the 'full' level (set it in the MCP Cloud panel on the tablet)" % method
	return _check(params, "", level, read)


static func _check(value: Variant, key: String, level: int, read: bool) -> String:
	if value is Dictionary:
		for k: Variant in (value as Dictionary).keys():
			var reason: String = _check(k, "", level, read)
			if reason.is_empty():
				reason = _check(value[k], str(k), level, read)
			if not reason.is_empty():
				return reason
	elif value is Array:
		for item: Variant in value:
			var reason: String = _check(item, key, level, read)
			if not reason.is_empty():
				return reason
	elif value is String:
		var s: String = value
		if level < 2 and not read and s.contains("@tool"):
			return "@tool scripts run inside the editor and need the 'full' level"
		if key in CODE_KEYS:
			return ""
		var low: String = s.strip_edges().to_lower().replace("\\", "/")
		if low.begins_with("uid://"):
			var id: int = ResourceUID.text_to_id(s)
			if ResourceUID.has_id(id):
				low = ResourceUID.get_id_path(id).to_lower()
		if low.begins_with("user:") or low.begins_with("file:") or (low.begins_with("/") and not low.begins_with("/root")):
			return "Only res:// paths are allowed"
		var file_key: bool = (key.contains("path") and not key.contains("node")) or key.contains("file")
		if (low.begins_with("res://") or file_key) and ".." in low.split("/"):
			return "Parent directory segments are not allowed"
		var simple: String = low.simplify_path()
		if simple.contains("export_credentials") or simple.contains(".godot/"):
			return "This location is private"
		if not read and (simple.contains("addons/godot_mcp") or simple.ends_with("project.godot") or simple == "res://addons" or simple == "addons"):
			return "The MCP plugin and project.godot are protected"
	return ""
