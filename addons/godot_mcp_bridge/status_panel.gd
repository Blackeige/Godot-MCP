@tool
extends VBoxContainer

## Settings live in EditorSettings (outside the project, never committed).

const KEY_URL := "godot_mcp_cloud/url"
const KEY_TOKEN := "godot_mcp_cloud/token"
const KEY_LEVEL := "godot_mcp_cloud/level"

var client: Node

var _url: LineEdit
var _token: LineEdit
var _level: OptionButton
var _status: Label


func _ready() -> void:
	custom_minimum_size = Vector2(0, 220)
	_url = _field("https://votre-projet.vercel.app", false)
	_token = _field("Jeton BRIDGE_TOKEN", true)
	_level = OptionButton.new()
	for label: String in ["Lecture seule", "Édition", "Complet (exécution de code)"]:
		_level.add_item(label)
	_level.item_selected.connect(_on_level)
	add_child(_level)
	var row := HBoxContainer.new()
	add_child(row)
	_button(row, "Connecter", _on_connect)
	_button(row, "Déconnecter", func() -> void: client.stop())
	_status = Label.new()
	add_child(_status)


func setup(cloud_client: Node) -> void:
	client = cloud_client
	client.status_changed.connect(func(text: String) -> void: _status.text = text)
	_url.text = _load("GODOT_MCP_URL", KEY_URL, "")
	_token.text = _load("GODOT_MCP_TOKEN", KEY_TOKEN, "")
	_level.select(clampi(int(_load("GODOT_MCP_LEVEL", KEY_LEVEL, "0")), 0, 2))
	_apply()
	if not client.url.is_empty() and not client.token.is_empty():
		client.start()
	else:
		_status.text = "Non configuré"


func _load(env: String, key: String, fallback: String) -> String:
	if OS.has_environment(env):
		return OS.get_environment(env)
	var settings := EditorInterface.get_editor_settings()
	return str(settings.get_setting(key)) if settings.has_setting(key) else fallback


func _apply() -> void:
	client.url = _url.text.strip_edges()
	client.token = _token.text.strip_edges()
	client.level = _level.selected


func _on_level(index: int) -> void:
	EditorInterface.get_editor_settings().set_setting(KEY_LEVEL, index)
	client.level = index


func _on_connect() -> void:
	var settings := EditorInterface.get_editor_settings()
	settings.set_setting(KEY_URL, _url.text.strip_edges())
	settings.set_setting(KEY_TOKEN, _token.text.strip_edges())
	_apply()
	client.start()


func _field(hint: String, secret: bool) -> LineEdit:
	var edit := LineEdit.new()
	edit.placeholder_text = hint
	edit.secret = secret
	add_child(edit)
	return edit


func _button(parent: Node, text: String, action: Callable) -> void:
	var button := Button.new()
	button.text = text
	button.pressed.connect(action)
	parent.add_child(button)
