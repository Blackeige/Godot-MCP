@tool
extends Node

## Outbound-only HTTPS client: polls Vercel for commands and posts results.

signal status_changed(text: String)

const Policy := preload("res://addons/godot_mcp_bridge/policy.gd")
const MAX_RESULT_BYTES := 3_000_000

var command_router: Node
var url: String = ""
var token: String = ""
var level: int = 0
var status: String = "Déconnecté"

var _generation: int = 0
var _http: HTTPRequest


func _ready() -> void:
	_http = HTTPRequest.new()
	_http.timeout = 30.0
	_http.use_threads = true
	_http.max_redirects = 0
	add_child(_http)


static func url_is_safe(value: String) -> bool:
	return value.begins_with("https://") or value.begins_with("http://127.0.0.1:")


func start() -> void:
	stop()
	if not url_is_safe(url) or token.is_empty():
		_set_status("Renseignez l'URL https:// et le jeton")
		return
	_set_status("Connexion…")
	_loop(_generation)


func stop() -> void:
	_generation += 1
	if _http != null:
		_http.cancel_request()
	_set_status("Déconnecté")


func _set_status(text: String) -> void:
	if status == text:
		return
	status = text
	print("[MCP] %s" % text)
	status_changed.emit(text)


func _loop(generation: int) -> void:
	await get_tree().process_frame
	var idle: float = 0.0
	var backoff: float = 2.0
	var last_heartbeat: int = -100000
	while generation == _generation:
		var heartbeat: bool = Time.get_ticks_msec() - last_heartbeat > 15000
		var reply: Dictionary = await _post("/bridge/poll", {"heartbeat": heartbeat})
		if generation != _generation:
			return
		if reply.code == 401:
			_set_status("Jeton refusé")
			return
		if reply.code != 200:
			_set_status("Hors ligne (HTTP %d), nouvelle tentative" % reply.code)
			await get_tree().create_timer(backoff).timeout
			backoff = minf(backoff * 2.0, 30.0)
			last_heartbeat = -100000
			continue
		backoff = 2.0
		if heartbeat:
			last_heartbeat = Time.get_ticks_msec()
		_set_status("Connecté")
		var command: Variant = reply.body.get("command")
		if command is Dictionary:
			idle = 0.0
			await _run(command, generation)
			continue
		# Adaptive delay keeps Redis and Vercel usage low when nothing happens.
		var delay: float = 1.0 if idle < 60.0 else (3.0 if idle < 600.0 else 8.0)
		idle += delay
		await get_tree().create_timer(delay).timeout


func _run(command: Dictionary, generation: int) -> void:
	var method: String = str(command.get("method", ""))
	var params: Variant = command.get("params", {})
	if not params is Dictionary:
		params = {}
	var out: Dictionary
	var reason: String = Policy.refusal(method, params, level)
	if reason.is_empty():
		out = await command_router.execute(method, params)
	else:
		out = {"error": {"code": -32010, "message": reason}}
	if JSON.stringify(out).to_utf8_buffer().size() > MAX_RESULT_BYTES:
		out = {"error": {"code": -32011, "message": "Result too large for Vercel; narrow the request (for screenshots use half_resolution)"}}
	var message: Dictionary = {"id": command.get("id"), "result": out.get("result"), "error": out.get("error")}
	for attempt: int in 3:
		if generation != _generation:
			return
		var reply: Dictionary = await _post("/bridge/result", message)
		if reply.code == 200 or reply.code == 410:
			return
		await get_tree().create_timer(1.0 + attempt).timeout
	push_warning("[MCP] could not deliver the result of %s" % method)


func _post(path: String, body: Dictionary) -> Dictionary:
	var headers := PackedStringArray(["Content-Type: application/json", "Authorization: Bearer %s" % token])
	var err: int = _http.request(url.trim_suffix("/") + path, headers, HTTPClient.METHOD_POST, JSON.stringify(body))
	if err != OK:
		return {"code": 0, "body": {}}
	var done: Array = await _http.request_completed
	if done[0] != HTTPRequest.RESULT_SUCCESS:
		return {"code": 0, "body": {}}
	var parsed: Variant = JSON.parse_string((done[3] as PackedByteArray).get_string_from_utf8())
	return {"code": done[1], "body": parsed if parsed is Dictionary else {}}
