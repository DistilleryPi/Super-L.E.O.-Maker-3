# Super L.E.O. Math (Home Assistant app)

Runs `dist/` (the number line and ten frames math game) inside Home Assistant and keeps one
shared copy of every player's progress in the app's `/data/math-progress.json`, so each child's
name, character, stars, settings and practice memories follow them from device to device. Home Assistant backups include it.

- **Sidebar panel:** "Super L.E.O. Math", through Home Assistant's login (non-admin users too).
- **Open address:** `http://<home-assistant>:8770/` on the home network or Tailscale, no login.
  Anyone who can reach it can play and change the progress. Turn the port off in the app's
  Network settings to keep only the sidebar.

Each browser also keeps a copy in localStorage. If Home Assistant can't be reached, the game keeps
playing and sends the progress when it is back. Copies are merged player by player (the one with more
changes wins), so two children playing at once on two devices both keep their progress.

Install or update from the repository root with `scripts/push-ha-app.sh` (raise `version` in
`config.yaml` first when updating). The server is `server.py` (Python standard library);
`tests/test_math_server.py` tests it.
