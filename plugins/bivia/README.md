# Bivia plugin for Claude Code

Bivia is a fast decision model: it answers yes/no, choice, score and set questions with a calibrated probability, and abstains when it is not sure. This plugin puts Bivia inside Claude Code:
- **Guard:** asks before irreversible actions, checks risky actions against your prompts, asks before secret reads, and scans tool output and skills for prompt injection.
- **Decide:** answers yes/no, choice, list, number and rank questions — including questions grounded in your workspace files, git state, attached images, or recent session context — at high confidence, as a hint to Claude or alone (Solo).
- **Focus:** trims noisy non-code tool outputs (logs, tracebacks, HTML, raw JSON) with `/span` while leaving source code, directory trees, images, and secret files untouched.
- **Bivia MCP:** gives Claude the `ask` (text, multimodal images, and `/ground` bounding-box localization) and `ask_batch` tools, for any single or batch decision Claude wants to make.
- **Band, cards and cost:** a status line above the prompt, cards when Bivia acts, and an estimate of the tokens and money saved by Decide Solo and Focus.

Bivia is off after installation: it sends nothing and gives Claude no tools until you run `/bivia on`. `/bivia on` turns on Guard, Decide (standard mode), Focus, and Bivia MCP; `/bivia off` turns all of them off. Remote checks call the Bivia API (`https://api.articul8.ai/bivia`), which does not keep the content it checks and does not train on it (see [Privacy](#privacy-and-local-files)).

Requires Claude Code 2.1.295 or later.

Contents:
- [Quick install](#quick-install)
- [What you need](#what-you-need)
- [Install](#install)
- [Turn on and check](#turn-on-and-check)
- [Sign in and API key](#sign-in-and-api-key)
- [Update and uninstall](#update-and-uninstall)
- [Troubleshooting](#troubleshooting)
- [For coding agents](#for-coding-agents)
- [How it works](#how-it-works) and the feature sections after it

## Quick install

Inside Claude Code (macOS, Linux, or Windows):

```bash
/plugin marketplace add articul8/bivia-plugins
/plugin install bivia@articul8
```

Or from your terminal for a single project:

```bash
cd /path/to/your/project
claude plugin marketplace add articul8/bivia-plugins
claude plugin install bivia@articul8 --scope local
claude
```

On first run, the plugin launcher automatically downloads and SHA256-verifies the signed Bivia engine binary for your OS and CPU from [articul8/bivia Releases](https://github.com/articul8/bivia/releases) and caches it locally (no Go toolchain or manual unzip required).

Then, in Claude Code: `/bivia login` (opens your browser to sign in with Articul8 on macOS, Linux, or Windows; or `/bivia signup` to create a free account; API key options in [Sign in and API key](#sign-in-and-api-key)), `/bivia account test`, `/bivia doctor`, `/bivia on`.

Offline / air-gapped release ZIP: see [(b) Offline release ZIP](#b-offline-release-zip). Windows: see [Windows](#windows).

## What you need

| Item | macOS | Linux | Windows |
|---|---|---|---|
| CPU | `arm64` (Apple silicon), `amd64` (Intel) | `amd64`, `arm64` | `amd64`, `arm64` |
| Claude Code CLI | 2.1.295 or later | 2.1.295 or later | 2.1.295 or later |
| Claude Code Desktop (optional) | yes | no Desktop app | yes |
| Git for Windows (Git Bash, `sh.exe`) | no | no | **required** |

- Check the Claude Code version: `claude --version`. Update it if it is older than 2.1.295.
- The engine is one compiled Go binary per OS and CPU, cached in `plugins/bivia/libexec/`. It needs no Node, npm, Python, or Go toolchain.
- **Marketplace install (`articul8/bivia-plugins`):** Downloads and SHA256-verifies only your OS/CPU signed binary from [articul8/bivia Releases](https://github.com/articul8/bivia/releases) on first run, then runs from the local cache with zero network overhead. Set `BIVIA_NO_AUTO_DOWNLOAD=1` in air-gapped environments.
- **Offline release ZIP:** Bundles all six engine binaries for air-gapped installs with no GitHub access.
- Guard reads commands of the `Bash` tool only; it does not check `PowerShell` tool calls.

Engine binary per system (in `plugins/bivia/libexec/`):

| System | Check the CPU | Output | Binary |
|---|---|---|---|
| macOS Apple silicon | `uname -m` | `arm64` | `bivia-darwin-arm64` |
| macOS Intel | `uname -m` | `x86_64` | `bivia-darwin-amd64` |
| Linux x86-64 | `uname -m` | `x86_64` | `bivia-linux-amd64` |
| Linux ARM | `uname -m` | `aarch64` | `bivia-linux-arm64` |
| Windows x64 | PowerShell: `$env:PROCESSOR_ARCHITECTURE` | `AMD64` | `bivia-windows-amd64.exe` |
| Windows on Arm | PowerShell: `$env:PROCESSOR_ARCHITECTURE` | `ARM64` | `bivia-windows-arm64.exe` (the amd64 binary is used if it is the only one) |

## Install

The marketplace name is `articul8`. The plugin is `bivia`. The install id is `bivia@articul8`.

What the install does:
- `claude plugin marketplace add articul8/bivia-plugins` (or a local folder for offline ZIP installs) records the marketplace in `~/.claude/plugins/known_marketplaces.json`. If you install from a local folder, keep that folder so updates can read it again.
- `claude plugin install bivia@articul8` copies `plugins/bivia/` into the plugin cache, `~/.claude/plugins/cache/articul8/bivia/<version>/`, and records the install in `~/.claude/plugins/installed_plugins.json` (path, scope, project, version). Claude Code runs the plugin from the cache copy.
- On first run after a GitHub marketplace install, `libexec/bivia` downloads and SHA256-verifies the single matching signed engine binary from [articul8/bivia Releases](https://github.com/articul8/bivia/releases) into the plugin cache.
- On success it prints `Successfully installed plugin: bivia@articul8 (scope: local)`. It can also say that a userConfig option is not set, with a hint to pass `--config KEY=VALUE`. Do not pass a key with `--config`: your shell history keeps it. Sign in with `/bivia login` or set a key as in [Sign in and API key](#sign-in-and-api-key).

### Scope

`--scope` decides where the plugin loads:
- `local` (recommended): only for you, in the folder where you ran the install command (it does not load in other folders).
- `user`: for you, in every project.
- `project`: for everyone who opens this project and trusts its settings (Claude Code writes it to the project's shared settings).

Run `install`, `uninstall` and `update` with `--scope local` in the same project folder.

### (a) From the GitHub marketplace (recommended)

Inside Claude Code:
```bash
/plugin marketplace add articul8/bivia-plugins
/plugin install bivia@articul8
```

Or from your terminal in the project folder where you want Bivia:
```bash
cd /path/to/your/project
claude plugin marketplace add articul8/bivia-plugins
claude plugin install bivia@articul8 --scope local
```

Continue with [Turn on and check](#turn-on-and-check). Windows users: make sure Git for Windows is installed first (see [Windows](#windows)).

### (b) Offline release ZIP

For air-gapped environments without GitHub access, the release ZIP bundles all six binaries under `bivia-plugin/plugins/bivia/libexec/`.

macOS and Linux:
1. Unzip in a folder that you keep, for example your home folder:
   ```bash
   cd ~
   unzip ~/Downloads/bivia-claude-plugin-<version>.zip
   ```
   This makes `~/bivia-plugin`.
2. macOS: if macOS adds a download quarantine mark to the ZIP, remove it before installing:
   ```bash
   xattr -dr com.apple.quarantine ~/bivia-plugin
   ```
3. Linux: some unzip tools drop the execute bits. Set them again (no harm if they are set):
   ```bash
   chmod +x ~/bivia-plugin/plugins/bivia/libexec/bivia-*
   ```
4. Do not move or rename the binaries. The launcher looks for them only in `plugins/bivia/libexec/`, by exact name.
5. In the project folder where you want Bivia:
   ```bash
   cd /path/to/your/project
   claude plugin marketplace add ~/bivia-plugin
   claude plugin install bivia@articul8 --scope local
   ```
6. Continue with [Turn on and check](#turn-on-and-check).

Windows: see [Windows](#windows).

### (c) CLI and Desktop

- **CLI:** Start `claude` in the project folder. A session started before the install does not load the plugin: start a new one.
- **One CLI session, no install:** `claude --plugin-dir /path/to/bivia-plugin/plugins/bivia`. This runs the plugin from your folder, not from the cache. Its data folder is `~/.claude/plugins/data/bivia-inline/` (not `bivia-articul8`). Desktop does not support this: Desktop needs an install.
- **Desktop (macOS, Windows):** Install with the `claude plugin` commands in a terminal, as above. Desktop reads the same install. Then open a new **local** session in the project folder. Plugins load in local and SSH sessions; they do not load in WSL or cloud sessions.
- Desktop does not need a restart after an install or update: a new session loads the current install.
- Desktop shows no plugin settings for a local-scope install. Use `/bivia login`, `/bivia key` (macOS), an environment variable, or `~/.bivia/config` (see [Sign in and API key](#sign-in-and-api-key)).
- Environment variables: Desktop on Windows does not read PowerShell profiles; use Windows user variables. On macOS, use `/bivia login` or `/bivia key` (Desktop may not inherit variables from your shell profile). After you change a user environment variable, quit and reopen Desktop.

### (d) System notes

#### macOS

- Uses `bivia-darwin-arm64` on Apple silicon and `bivia-darwin-amd64` on Intel.
- Release binaries from `articul8/bivia` are signed and notarized. If you installed from a manually downloaded ZIP and macOS quarantined it, run `xattr -dr com.apple.quarantine <plugin folder>` before reinstalling.

#### Linux

- Use `bivia-linux-amd64` on x86-64 and `bivia-linux-arm64` on ARM.
- If the execute bits are missing, the SessionStart message is `[Bivia] Bivia is inactive: engine binary bivia-linux-amd64 is not executable. …`. Run `chmod +x` on the binaries in your folder, then reinstall (see [Update](#update)).
- There is no Desktop app on Linux. Use the CLI.

#### Windows

Why Git Bash: Plugin hooks start the engine through `libexec/bivia`, a short `sh` script. On Windows, Claude Code runs plugin hooks with Git Bash from Git for Windows. Without Git Bash, the hooks run in PowerShell, `/bin/sh` fails, and each hook shows an error. Tool calls are not blocked by these errors, but Bivia does nothing.

1. Install Git for Windows: https://git-scm.com/downloads/win. On the PATH page, select "Use Git and optional Unix tools from the Command Prompt". This puts `sh.exe` on `PATH`, which the Bivia MCP server needs.
2. Check Git Bash. In PowerShell:
   ```powershell
   Test-Path "C:\Program Files\Git\bin\bash.exe"
   ```
   It must print `True`. If Git is in another folder, set `CLAUDE_CODE_GIT_BASH_PATH` to its `bash.exe` as a user environment variable, for example:
   ```powershell
   setx CLAUDE_CODE_GIT_BASH_PATH "D:\Tools\Git\bin\bash.exe"
   ```
   Then open a new PowerShell window (and quit and reopen Desktop).
3. Check `sh.exe` (for Bivia MCP). In a new PowerShell window:
   ```powershell
   Get-Command sh.exe
   ```
   If it is not found, add `C:\Program Files\Git\usr\bin` to your user `PATH`.
4. In PowerShell, in the project folder where you want Bivia:
   ```powershell
   cd C:\path\to\your\project
   claude plugin marketplace add articul8/bivia-plugins
   claude plugin install bivia@articul8 --scope local
   ```
   For an offline ZIP install instead, unzip to a folder without spaces (for example `C:\bivia-plugin`), run `Get-ChildItem -Recurse C:\bivia-plugin | Unblock-File`, and pass `C:\bivia-plugin` to `claude plugin marketplace add`.
5. Start `claude` in that folder (or a new local Desktop session), then run `/bivia login` (or set an API key, see [Sign in and API key](#sign-in-and-api-key)) and continue with [Turn on and check](#turn-on-and-check). The `Engine` line of `/bivia doctor` must show `(windows/amd64)` or `(windows/arm64)`.

More Windows facts:
- Hooks and the plugin mod pick the binary in different ways. Hooks (Git Bash) use `bivia-windows-<arch>.exe`, else the other Windows binary: Git Bash on Windows on Arm reports `x86_64`, and the amd64 binary runs there too. The mod reads `PROCESSOR_ARCHITECTURE` and runs only that binary. For offline ZIP installs, keep both Windows binaries.
- Desktop does not read PowerShell profiles. Set environment variables as Windows user variables.
- If antivirus software blocks or quarantines a downloaded `.exe` and `/bivia doctor` does not answer, restore the file or reinstall the plugin (and run `Unblock-File` if using an offline ZIP).
- Guard checks only the `Bash` tool. On Windows, Claude Code can also use a `PowerShell` tool: Guard does not check those calls.

## Turn on and check

1. Start Claude Code in the project folder (CLI: `claude`; Desktop: a new local session).
2. Sign in with `/bivia login` (opens your browser to sign in with Articul8; or use `/bivia signup` for a free account, or set an API key — see [Sign in and API key](#sign-in-and-api-key)).
3. Check the setup:
   ```
   /bivia doctor
   ```
   It checks local files only and does not contact Bivia. Every line starts with `✓` (good) or `!` (needs action). A good result looks like this (paths differ):
   ```
   [Bivia] Setup check (local only; Bivia is not contacted)

   - ✓ Engine: 0.5.1 (darwin/arm64) at ~/.claude/plugins/cache/articul8/bivia/0.5.1/libexec/bivia-darwin-arm64
   - ✓ Data folder: ~/.claude/plugins/data/bivia-articul8
   - ✓ Account: Signed in with Articul8 (tenant acme, group g1234567…12345, write; local check only)
   - ✓ API base: https://api.articul8.ai/bivia
   - ✓ Policy file: Absent at ~/.bivia/bivia.md; defaults apply (starter template: `/bivia doctor --starter`)
   - ✓ Legacy Bivia 0.2: None detected
   - ✓ Mod: Running in this session (cards, band, model spend)
   - ✓ Claude Code: 2.1.296 (requires 2.1.295 or newer)
   ```
4. Turn Bivia on:
   ```
   /bivia on
   ```
   Reply: `[Bivia] On: Guard, Decide, Focus.` The band above the prompt shows `Bivia · on`.
5. Check the state at any time:
   ```
   /bivia status
   ```
   Reply: the capabilities that are on, and the session counts, for example `This session: 0 checks, 0 flagged.`
6. `/bivia help` lists all commands. `/bivia off` turns Bivia off (`Off. Nothing is sent to Bivia.`).

What each doctor line means:
- **Engine:** The version, OS and CPU of the binary that ran, and its path. The OS and CPU must match your system. If doctor gives no answer at all, the engine did not run: see [Engine missing](#engine-missing-or-not-executable).
- **Data folder:** Where Bivia keeps its local files. `(created on first write)` is normal before the first use. `! None resolved`: Bivia found no home folder.
- **Account:** How you are connected (Articul8 OAuth sign-in with tenant/group/permission, or masked API key from `BIVIA_API_KEY`, plugin option `api_key`, `~/.bivia/credentials.json`, macOS Keychain, or `~/.bivia/config`). Doctor checks local files only; run `/bivia account test` to test live connectivity. `! Not signed in`: see [Sign in and API key](#sign-in-and-api-key).
- **API base:** The Bivia API URL. Default `https://api.articul8.ai/bivia`. `BIVIA_API_BASE` changes it.
- **Policy file:** Your optional `~/.bivia/bivia.md` (`BIVIA_MD` changes the path). `! … has mode: off — Bivia makes no API calls`: see [mode: off](#policy-file-has-mode-off).
- **Legacy Bivia 0.2:** An old standalone Bivia (hooks in `settings.json`, a proxy in `ANTHROPIC_BASE_URL`, or a launchd agent). Plugin checks pause until you remove it. The line under it tells you how.
- **Older Bivia skill** (only when found): The skill of the old installer, in `~/.claude/skills/bivia`, takes over `/bivia`. Remove that folder.
- **Mod:** If the plugin mod runs. `Running in this session` is the full experience. `Inactive in this session` or `Not yet active`: see [Mod not running](#mod-not-running).
- **Claude Code:** The version. `Version unknown outside mod sessions` is normal when the mod does not run (hooks do not get the version). `! … is older than 2.1.295`: update Claude Code.
- **Managed setting `allowManagedHooksOnly`**, **`allowManagedModsOnly`**, **`disableAllHooks`**, **Setting `disableAllHooks`** (only when set): A setting blocks Bivia's hooks or mod. Ask your admin, or remove `disableAllHooks` from your own settings.

## Sign in and API key

Bivia needs an Articul8 sign-in or an API key for remote checks. Without credentials, Guard's local rules still work, but nothing is sent and the band shows `Bivia · ! not signed in`.

**Never type an API key in a chat message or after a `/bivia` command.** That text goes to the transcript and to the model. `/bivia key <text>` and `/bivia login --key` save nothing in chat. If a key was pasted into chat, rotate it.

### Articul8 sign-in (recommended, macOS / Linux / Windows)

How `/bivia login` works:
1. Type `/bivia login` in Claude Code. Bivia starts a local loopback helper, opens your browser to Articul8, and replies right away with the sign-in URL (the helper waits up to 5 minutes for the callback so Claude Code never stalls).
2. Sign in to Articul8 in your browser, choose your organization and group, and approve access.
3. When the browser shows that sign-in succeeded, return to Claude Code. Tokens are saved to `~/.bivia/credentials.json` (`0600`) and shared with the Bivia CLI and MCP tools. Guard, Decide, and Bivia MCP pick up the sign-in immediately—no restart or `/reload-plugins` is needed.
4. Optional: run `/bivia account test` to verify live connectivity (`Test: OK.`), then `/bivia on`.

All account commands in Claude Code:
- **`/bivia login [--url URL]`:** Signs in with Articul8 via OAuth 2.1 + PKCE in your browser. Access tokens refresh automatically before expiry and retry once on `401`.
- **`/bivia login --switch [--url URL]`:** Registers a fresh OAuth client and re-opens the consent screen (`prompt=login`) so you can pick another organization or group. To switch to a different Articul8 user account, sign out of Articul8 in your browser first, then run `/bivia login --switch`.
- **`/bivia signup [--url URL]`:** Opens the free Articul8 registration page in your browser. Once your account is ready, run `/bivia login`.
- **`/bivia account` / `/bivia account test`:** Shows your active connection (tenant, group, permission, or masked API key source) and endpoint locally; add `test` to run one real Bivia call (`POST /boolean`).
- **`/bivia logout`:** Removes `~/.bivia/credentials.json`. Saved API keys in macOS Keychain or `~/.bivia/config` stay untouched and become active again if present.

Outside Claude Code (in a regular terminal), the same commands work directly on the `bivia` binary (`bivia login`, `bivia login --switch`, `bivia login --key`, `bivia signup`, `bivia account [test]`, `bivia logout`, `bivia key <API_KEY> [--force]`). Mutating auth commands are refused if run from Claude Code's Bash tool so an agent cannot change your sign-in or endpoint.

### Ways to set an API key

1. **`/bivia key` (macOS, CLI and Desktop).** Type `/bivia key` with nothing after it. A masked window asks for the key (it closes after 5 minutes) and stores it in the macOS Keychain (item `"Bivia API key"`, account = your Claude config folder, `~/.claude` by default). If `~/.bivia/credentials.json` exists, Bivia verifies the key with one API call before saving and clearing the OAuth session; a rejected or unreachable key leaves your existing sign-in untouched. Guard, Decide, and Bivia MCP pick up the change immediately. On Linux and Windows use `/bivia login`, `/plugin configure bivia`, or an environment variable.
2. **`/plugin configure bivia` (CLI).** Opens "Configure bivia" with one masked row, "Bivia API key". Claude Code stores it in the system keychain and reloads plugins. Desktop shows no plugin settings for a local-scope install.
3. **The `BIVIA_API_KEY` environment variable.** Set in the environment that starts Claude Code.
   - macOS or Linux, one shell (not saved in shell history):
     ```bash
     read -rs BIVIA_API_KEY && export BIVIA_API_KEY
     claude
     ```
   - Windows, permanent for your user, for CLI and Desktop:
     ```powershell
     rundll32 sysdm.cpl,EditEnvironmentVariables
     ```
     Then open a new terminal, and quit and reopen Desktop.
4. **The file `~/.bivia/config`** (`%USERPROFILE%\.bivia\config` on Windows). One `KEY=VALUE` per line; `#` starts a comment:
   ```
   BIVIA_API_KEY=<key>
   ```
   CLI `bivia key <API_KEY>` writes this file (`0600`) and verifies the key before replacing an active OAuth session (pass `--force` to skip verification). The file can also hold `BIVIA_API_BASE=<url>`. `BIVIA_HOME` changes the folder.

API keys stored in Keychain must be printable ASCII, with no spaces, quotes or backslashes, and at most 4096 characters.

### Credential precedence

When more than one source is set, the first one wins:
1. `BIVIA_API_KEY` (environment)
2. Plugin option `api_key` (`/plugin configure bivia`)
3. `~/.bivia/credentials.json` (Articul8 OAuth sign-in from `/bivia login`, or API key saved by Node MCP)
4. `/bivia key` Keychain item (macOS)
5. `~/.bivia/config`

`/bivia account` and `/bivia doctor` show which source is active. If `BIVIA_API_KEY` or plugin option `api_key` overrides an Articul8 sign-in, `/bivia login` and `/bivia account` warn you explicitly.

### Sign out or remove a key

- OAuth sign-in: run `/bivia logout` (removes `~/.bivia/credentials.json`).
- `/bivia key`: run `/bivia key` again to replace it, or remove the macOS Keychain item:
  ```bash
  security delete-generic-password -s "Bivia API key" -a "$HOME/.claude"
  ```
- Plugin option: run `/plugin configure bivia` again. An uninstall from the last scope also deletes stored plugin options.
- `BIVIA_API_KEY`: unset it in your shell profile, or delete the user variable on Windows, then start a new session.
- `~/.bivia/config`: remove the `BIVIA_API_KEY` line.

Check `/bivia account` or `/bivia doctor` after changing credentials.

## Update and uninstall

### Update

From the GitHub marketplace (`articul8/bivia-plugins`):
```bash
claude plugin marketplace update articul8
claude plugin update bivia@articul8
```
This keeps your data folder and switches (for example, Bivia on), and fetches the matching signed engine binary on the next session start.

From an offline release ZIP:
1. Unzip the new ZIP over the old folder (replace the files). Then run `xattr -dr com.apple.quarantine ~/bivia-plugin` (macOS), `chmod +x …/libexec/bivia-*` (Linux) or `Unblock-File` (Windows) if needed.
2. In the project folder, reinstall while keeping your data:
   ```bash
   claude plugin uninstall bivia@articul8 --scope local --keep-data
   claude plugin install bivia@articul8 --scope local
   ```
3. Start a new session (CLI or Desktop). `/bivia doctor` shows the active cache path and engine version in the `Engine` line.

### Uninstall

In the project folder:
```bash
claude plugin uninstall bivia@articul8 --scope local
```

- Without `--keep-data`, the uninstall from the last scope deletes the plugin's data folder and its stored options (the plugin-option key). With `--keep-data`, the data folder stays, and a later install brings back your switches (for example, Bivia on).
- To remove the marketplace too: `claude plugin marketplace remove articul8`.

What stays on your computer, and what it holds:
- `~/.claude/plugins/cache/articul8/bivia/<version>/`: the copy of the plugin that Claude Code runs. Claude Code removes old version folders after 14 days.
- `~/.claude/plugins/data/bivia-articul8/`: Bivia's local files (ledger, session logs, switches; see [Privacy](#privacy-and-local-files)). Deleted by an uninstall without `--keep-data`. `bivia-inline/` is the data folder of `--plugin-dir` sessions; an uninstall does not touch it.
- `~/.claude/plugins/installed_plugins.json` and `~/.claude/plugins/known_marketplaces.json`: Claude Code's records of installs and marketplaces. Change them only with `claude plugin` commands.
- `~/.bivia/bivia.md` (your policy file), `~/.bivia/credentials.json` (your Articul8 sign-in, cleared by `/bivia logout`), and `~/.bivia/config` (key file): yours.
- The `/bivia key` Keychain item (macOS): see [Sign out or remove a key](#sign-out-or-remove-a-key).
- Any local unzipped folder (if you installed from an offline ZIP): yours.

## Troubleshooting

Start with `/bivia doctor`. It names most problems.

### `/bivia` is unknown, or nothing answers

- **Cause:** The plugin is not installed for this folder (local scope is per project), or the session started before the install.
- **Fix:** Check `~/.claude/plugins/installed_plugins.json` for a `bivia@articul8` entry whose `projectPath` is this folder. If there is none, run the install in this folder. Then start a new session.
- **Cause:** Desktop: the session is a WSL or cloud session.
- **Fix:** Open a local session.
- **Cause:** The reply is `Bivia did not answer. Try again, or restart Claude Code.` The mod did not run and the hook did not answer.
- **Fix:** Start a new session. Then check `/bivia doctor` and [Hooks do not run](#hooks-do-not-run).

### Another skill named `bivia` takes over `/bivia`

- **Cause:** A project or personal skill or command named `bivia`. The old Bivia installer put one in `~/.claude/skills/bivia`; doctor flags only that one (`! Older Bivia skill`).
- **Fix:** Type `/bivia:bivia` (for example `/bivia:bivia on`). Or rename or remove the other skill. When the mod runs, the plugin answers `/bivia` first. Without the mod, Bivia blocks a typed `/bivia` that another file defines and tells you to use `/bivia:bivia`.

### Engine missing or not executable

- **Symptom:** The session starts with `[Bivia] Bivia is inactive: no engine binary for <os>-<arch>. Check your network connection or reinstall the plugin.`, `… downloaded engine binary failed SHA256 verification.`, or `… engine binary <name> is not executable.` Bivia does nothing; Claude Code works as usual.
- **Cause:** The first-run download from [articul8/bivia Releases](https://github.com/articul8/bivia/releases) could not reach GitHub (offline, corporate proxy/firewall, or `BIVIA_NO_AUTO_DOWNLOAD=1`), antivirus removed the cached binary, or an offline ZIP is missing execute bits.
- **Fix:** Check network access to `https://github.com/articul8/bivia/releases` and make sure `BIVIA_NO_AUTO_DOWNLOAD` is not set, then start a new session or reinstall (see [Update](#update)). In air-gapped environments, install from the offline release ZIP and ensure execute bits are set (`chmod +x`). `/bivia doctor` must show the right `(os/arch)`.
- A binary for the wrong CPU that is executable can give a hook error (exit code 126) instead of the message above. Same fix.

### Band shows `Bivia · ! not signed in`

- **Symptom:** The band shows `! not signed in`. At session start: `[Bivia] Bivia is on, but not signed in, so the checks make no call.`
- **Cause:** No active sign-in or API key in any of the five credential sources, or `BIVIA_API_KEY` is not exported into this Claude Code process.
- **Fix:** Run `/bivia login`, or set an API key (see [Sign in and API key](#sign-in-and-api-key)). Check with `/bivia account` or `/bivia doctor`.

### Sign-in (`/bivia login`) fails or does not take effect

- **Browser did not open (or remote/SSH session):** Open the sign-in URL printed by `/bivia login` in a browser on the same machine within 5 minutes. On a headless remote host without a local browser, use an API key (`BIVIA_API_KEY`, `/plugin configure bivia`, or `~/.bivia/config`) instead.
- **Timed out before finishing:** The loopback callback closes after 5 minutes. Run `/bivia login` again.
- **Sign-in succeeded, but `/bivia account` still shows an API key:** `BIVIA_API_KEY` (environment) and `/plugin configure bivia` (`api_key`) take priority over `~/.bivia/credentials.json`. Unset `BIVIA_API_KEY` or clear the plugin option so the OAuth sign-in becomes active.
- **`/bivia account test` fails with `401` / `403`:** Your token or key was revoked or expired beyond refresh. Run `/bivia login` to sign in again, or replace the key.

### Mod not running

- **Symptom:** `/bivia doctor` shows `Mod: Inactive in this session` or `Not yet active with this data folder`. No band, no cards. In the terminal, a `/bivia` reply can show under a `UserPromptExpansion operation blocked by hook` banner.
- **What still works:** Guard, Decide in standard mode, Focus, Bivia MCP and all `/bivia` commands (through the `bivia` skill and a hook). Solo falls back to standard mode. There is no band, no cards and no model spend or savings.
- **Causes and fixes:**
  - Claude Code is older than 2.1.295: update it.
  - The managed setting `allowManagedModsOnly` blocks plugin mods (doctor shows it): ask your admin.
  - Windows: the mod runs `bivia-windows-<arch>.exe` directly (arch from `PROCESSOR_ARCHITECTURE`). If that file is missing, the mod shows nothing. Keep both Windows binaries.
  - The session started before the install: start a new session.

### Hooks do not run

- **Symptom:** `/bivia on` works, but `/bivia status` stays at `0 checks` after tool calls.
- **Causes and fixes:**
  - Bivia is off: `/bivia on`.
  - `disableAllHooks` is set in your settings or in managed settings, or `allowManagedHooksOnly` is set: doctor shows it. Remove `disableAllHooks` from your settings, or ask your admin.
  - An old standalone Bivia 0.2 is present: doctor shows `! Legacy Bivia 0.2` and the fix.
  - Windows: see [Windows hook errors](#windows-hook-errors).

### Desktop shows an old version

- **Cause:** Claude Code runs the cache copy. Each install entry in `~/.claude/plugins/installed_plugins.json` (one per project) has an `installPath`. An entry for another project can still point to an old cache folder.
- **Fix:** Update or reinstall in each project folder that has an entry (see [Update](#update)). Start a new Desktop session. Compare the `Engine` path of `/bivia doctor` with the `installPath`. Do not edit `installed_plugins.json` by hand.

### Windows hook errors

- **Symptom:** Every hook shows an error; `/bin/sh` is not found.
- **Cause:** Claude Code did not find Git Bash, so it ran the hooks in PowerShell.
- **Fix:** Install Git for Windows, or set `CLAUDE_CODE_GIT_BASH_PATH` to `bash.exe`. Open a new terminal; quit and reopen Desktop. Tool calls are not blocked by these errors.
- **Symptom:** `/mcp` shows the Bivia server as failed. **Cause:** `sh.exe` is not on `PATH`. **Fix:** Add `C:\Program Files\Git\usr\bin` to your user `PATH`. Guard, Decide, the band and the cards still work without it.
- **Status line:** Use forward slashes in the path (see [Band, cards and cost](#band-cards-and-cost)).

### Linux: permission denied

- **Symptom:** `engine binary bivia-linux-<arch> is not executable`.
- **Fix:** `chmod +x <folder>/plugins/bivia/libexec/bivia-*`, then reinstall (see [Update](#update)).

### macOS: binary blocked

- **Symptom:** The engine does not start after a download (see [Engine missing](#engine-missing-or-not-executable)), and the binaries still have the quarantine mark (`xattr -l <binary>` lists `com.apple.quarantine`).
- **Fix:** `xattr -dr com.apple.quarantine <folder>`, then reinstall (see [Update](#update)).

### Policy file has `mode: off`

- **Symptom:** Doctor shows `! Policy file: … has mode: off — Bivia makes no API calls`. At session start: `[Bivia] Bivia is on, but … has mode: off — no Bivia calls.`
- **Fix:** Edit `~/.bivia/bivia.md` (or the `BIVIA_MD` file) and remove `mode: off`, or delete the line. The plugin never writes this file.

### Network or API errors

- Checks fail open: if the Bivia API is down, slow or unreachable, tool calls run as if Bivia were off. Guard's local rule for irreversible actions still asks. The band can show `Bivia · Decide paused`.
- Check the URL in the `API base` line of `/bivia doctor`. Remove a wrong `BIVIA_API_BASE` from your environment or `~/.bivia/config`.
- Check that your network reaches the API (any HTTP status code means it does; a connection error means it does not):
  ```bash
  curl -sS -o /dev/null -w '%{http_code}\n' https://api.articul8.ai/bivia
  ```
- `/bivia log` shows the last checks.

### Antivirus flags the binary or ZIP

- Prefer installing from the GitHub marketplace (`articul8/bivia-plugins`), which fetches signed, SHA256-verified binaries directly from [articul8/bivia Releases](https://github.com/articul8/bivia/releases).
- If antivirus software removed or quarantined the cached binary (or a file from an offline ZIP), restore it or reinstall the plugin (see [Update](#update)).

### Claude Code is too old

- **Symptom:** At session start: `[Bivia] Bivia needs Claude Code 2.1.295 or newer (this is <version>): Update Claude Code.` Or doctor: `! Claude Code: … is older than 2.1.295`.
- **Fix:** Update Claude Code (`claude update`, or update the Desktop app), then start a new session.

## For coding agents

Rules:
- Never ask for an API key in chat, never type it, never put it in a command line or file in the transcript. Tell the user to type `/bivia login`, `/bivia key` (macOS), or `/plugin configure bivia`, or to set `BIVIA_API_KEY` themselves.
- Do not edit `~/.claude/plugins/installed_plugins.json`, `known_marketplaces.json` or the cache. Use `claude plugin` commands.
- Do not move or rename files in `plugins/bivia/libexec/`.
- `/bivia` commands are typed by the user in Claude Code. Ask the user to type them and paste the reply.

Checklist (macOS or Linux; on Windows use the PowerShell forms above). Run the steps in the user's project folder.

1. Claude Code version:
   ```bash
   claude --version
   ```
   Expect 2.1.295 or later.
2. Install from the GitHub marketplace:
   ```bash
   claude plugin marketplace add articul8/bivia-plugins
   claude plugin install bivia@articul8 --scope local
   ```
   Expect `Successfully installed plugin: bivia@articul8 (scope: local)`.
3. Install record:
   ```bash
   cat ~/.claude/plugins/installed_plugins.json
   ```
   Expect a `bivia@articul8` entry with `"scope": "local"`, `projectPath` = this folder, and an `installPath` under `~/.claude/plugins/cache/articul8/bivia/`.
4. Verify the engine downloads and runs from the cache:
   ```bash
   /bin/sh <installPath>/libexec/bivia --home ~/.claude/plugins/data/bivia-articul8 doctor
   ```
   On first run this fetches and SHA256-verifies the matching signed engine binary from `articul8/bivia` Releases into `<installPath>/libexec/`. Expect `- ✓ **Engine:** … (<os>/<arch>) at …`. Check only this line here: outside a session, the `Account` and `Mod` lines do not show what a session sees. If you see `[Bivia] no engine binary for …` or `… is not executable`, check network access to GitHub (or use the offline release ZIP) and repeat steps 2–4.
5. Ask the user to start a new session, sign in (`/bivia login`, or `/bivia key` on macOS), and run `/bivia account test` and `/bivia doctor`. Expect `Test: OK.`, no `!` lines in doctor, `Account: Signed in with Articul8 …` (or `Account: API key …`), and on a full setup `Mod: Running in this session`.
6. Ask the user to type `/bivia on`. Expect `[Bivia] On: Guard, Decide, Focus.`, then `/bivia status`.

## How it works

- **Go engine:** One compiled binary (`libexec/bivia-<os>-<arch>`, started by the `libexec/bivia` shell launcher) does all the work: the Claude Code hooks (`SessionStart`, `UserPromptSubmit`, `PreToolUse`, `PostToolUse`, `Stop` and others), the Bivia API calls, the local rules, the ledger, the MCP server, `/bivia` commands and the status line. It needs no Node, npm or Python. If the binary is missing, the plugin stays inactive and Claude Code works as usual.
- **Plugin mod:** A small TypeScript mod (`hooks/register.ts`, `mod/`, `cards/`) that Claude Code loads. It answers `/bivia` commands, draws the band and the cards, shows Solo answers and reads Claude Code's model usage for the cost estimate. Without mods, `/bivia` runs as a skill and Solo falls back to standard mode.

## Guard (`/bivia guard on | off`)

1. **Irreversible actions:** Guard always asks before irreversible operations, such as file deletions (including `find`/`xargs` delete forms, `rsync --delete`, and `rclone sync`), file truncations, hard branch resets, forced `git switch`/`checkout` discarding changes, stash drops, table wipes (including SQL inside inline interpreters), filesystem formatting, raw disk writes, world-readable secret files, or bulk uploads of local files to external destinations. This check runs locally, with no network call, also when Bivia is not signed in or not reachable.
   Guard also asks before a shell command replaces the content of an existing file that git cannot restore (outside a git repo, untracked, or ignored). This covers `>`, `tee`, `sed -i` / `perl -i` without a backup suffix, and `cp`/`mv` onto an unrecoverable file. It exempts files Claude created in this session, rebuildable build/cache folders (`.venv`, `~/.cache`, `~/Library/Caches`), git-ignored `.log` files, empty files, and appends. Changes made by `Write` and `Edit` do not ask: Claude Code restores them with `/rewind`.
2. **Reversible risky actions:** For operations that can be recovered (such as force pushes, a push to `main` or `master`, branch deletions, permission changes, package publishing, or service changes), Guard asks Bivia before the call whether your prompts asked for the action. If Bivia says they did not, Claude Code asks you. If you asked for it, the call runs with no ask. If Bivia gives no answer in time, the call runs.
3. **Secrets:** A read of a secret file (`.env`, SSH keys, `~/.aws/credentials` and other credential files), by `Read` or in Bash, asks once per file per session.
4. **Prompt injection:** Output of `Read`, `WebFetch`, `WebSearch`, `Bash` and MCP tools goes through a local prefilter: instructions aimed at an AI agent (also in code comments, CSV cells, HTML, or split over lines), fake chat-role tags, and hidden Unicode characters. Only marked passages go to Bivia. If Bivia confirms instructions, a second call checks whether the text only quotes them as examples, as security docs and test fixtures do; if so, nothing is flagged. Confirmed injected lines are flagged before Claude reads them, telling Claude not to follow them.
5. **Skills:** Before Claude loads a skill, Guard checks the skill file for harmful instructions, whatever purpose the skill states: sending local files or secrets out, destructive commands, hiding steps from you, or turning off checks, permissions or Bivia. A line that tells the agent to hide its steps or commands from you, an `@` reference to a secret file (Claude Code attaches that file when the skill loads), or a command that Guard would always ask about (rule 1) in a shell code block, in a ``!`command` `` span or a ` ```! ` block (Claude Code runs both when it expands the text; Guard finds them as Claude Code does, anywhere in the text, also mid-line, inside other fences or quotes, across lines, and after Claude Code puts in the arguments, also when none are given) or on a line the local scan marks, makes Claude Code ask you with no network call. A span or ` ```! ` block that reads a secret file asks too, as its output goes into the chat. Guard reads these commands as text, not against your files or git state: the rule 1 asks apply, but a file overwrite asks only for a file outside the project or a secret file, and a discard of uncommitted changes (`git checkout -- f`, `git restore f`) always asks. A skill with more than 500 such lines asks, and so does one that grows too large to check when Claude Code puts in the arguments, or that takes more than a second to check. For other marked lines, such as rules about what to tell you, Claude Code asks you if Bivia confirms the risk. A skill or command that you type yourself (`/name`) gets the same check before Claude Code expands it. Claude Code has no permission dialog for a typed command, so Guard blocks it instead and tells you how to run it anyway (`/bivia guard off`). Guard does not check the output of a ``!`command` `` span or a ` ```! ` block: it enters the chat after the check.

Ask texts have at most 20 words and name the act in plain words. Routine work gets no ask.

Guard reads commands of the `Bash` tool. It does not check the `PowerShell` tool.

## Decide (`/bivia decide on | solo | off`)

For each question prompt, the engine gathers useful non-secret local context when relevant and runs two parallel Bivia calls:
1. a classifier for the question form: yes/no, choice, set, number, rank, question plus follow-up task, task, or consent reply;
2. the answer, on the endpoint for that form: `/boolean`, `/choice`, `/set`, `/score` (the number is then checked with `/boolean`), pairwise `/choice` for ranks, or `/decide`.

When the question references workspace files or symbols, asks about git state, or points to recent session activity, Decide attaches the relevant non-secret context:
- named or symbol-matched workspace files (bounded to at most 56 KB across up to 5 files);
- read-only git metadata (`git status -sb`, `git diff --stat HEAD`, `git log -n 10 --stat`, plus local branches and tags when asked);
- attached or referenced non-secret images and screenshots (via Vision extraction from prompt blocks, `@path` mentions, URLs, or recent session captures);
- recent non-secret tool call summaries and the prior assistant reply when anaphoric or asking what just ran (omitting stale assistant prose whenever fresh file, git, or image evidence is read).

Secret files (`.env*`, `.envrc`, SSH/TLS private keys, cloud and Kubernetes credentials) are never read or sent, and outbound requests mask inline secrets as `[redacted:<kind>]`. Decide uses an answer only at confidence 0.95 or higher (`BIVIA_DECIDE_MIN_CONF`). Action imperatives ("Fix the bug", "Run the tests"), open questions, consent replies, and questions requiring missing local state go straight to Claude.
- `on` (standard, the default): Bivia's answer goes to Claude as prompt context before Claude replies. Works on all surfaces.
- `solo`: for a standalone question, the plugin shows the answer as `[Bivia · NN%] <answer>` and Claude is not called. The transcript keeps the plain answer and a hidden note that the Bivia plugin wrote it and that Claude stands by it. A question with a follow-up task ("Do the tests pass? If so, commit"), or a session without the plugin mod, uses standard mode. Solo is off unless you run `/bivia decide solo`; `/bivia on` starts Decide in on mode.
- `off`: Guard, Focus and Bivia MCP stay on.

## Focus (`/bivia focus on | off`)

Focus is on by default when you run `/bivia on` (toggle independently with `/bivia focus on | off`). It categorizes `PostToolUse` outputs using local structural signals and Bivia `/choice` (`logs`, `traceback`, `html`, `raw_json`, `code`, `nodes`, `other`) and trims bloated non-code outputs (`logs`, `traceback`, `html`, `raw_json`) with category-specific `/span` queries grounded in your task:
- **Pass-through safety:** Source code, configuration files, unified diffs, directory/symbol trees (`nodes`), small outputs, images, session-written files, Guard-flagged outputs, and secret-gated files (including symlinks) pass through unchanged. If `/span` abstains, truncates, times out, or finds no spans, Focus keeps the full output unchanged.
- **Full recovery and deterministic token count:** Whenever Focus trims an output, it expands spans to clean line/frame/record boundaries with `[... N chars trimmed by Bivia Focus ...]` markers, counts `trimmed_chars // 4` trimmed tokens, and saves the secret-redacted original in `sessions/<id>.focus.jsonl` (pruned after 14 days).

## Bivia MCP

The plugin includes a stdio MCP server (`bivia mcp`, the same Go engine) and a guidance skill (`skills/bivia-guide/SKILL.md`). While Bivia is on, Claude has two tools:
- `ask`: one `boolean`, `choice`, `score`, `set`, `decide`, or `ground` question over text and/or `images` (file paths, HTTPS URLs, `data:` URIs, `session:latest`, or `session:screenshot`; `ground` returns `[0, 1000]` boxes and viewport pixel coordinates);
- `ask_batch`: one question over many items, for batch decisions.

The engine CLI also provides `bivia ask <type> "<question>" [--image <ref>]... [--state "<text>"] [--choices a,b,c]` for the Bivia skill, supporting repeatable `--image` flags (local image paths, HTTPS URLs, `data:image/...` URIs, `session:latest`, and `session:screenshot`).

Each answer has a probability and quoted evidence; Bivia abstains when it is not sure. Claude can use the tools for any decision it makes: single judgments, visual verification or UI coordinate grounding, triage of many items, filters in automations, and so on. On every prompt while Bivia is on (except prompts that Solo answered), the engine adds one line to Claude's context: "Bivia MCP is a fast decision model. Use … ask or … ask_batch for any single or batch decision. Calls are billed but extremely cheap." `/bivia off` removes the tools from Claude's tool list at once. The standalone `@articul8/bivia-mcp` npm package is not needed. The first call shows a Claude Code permission prompt.

## Band, cards and cost

- **Band:** A line above the prompt shows Bivia's state, money saved, and Focus trimmed tokens: `Bivia · on`, `Bivia · Solo` (Decide Solo is on), `Bivia · Solo · saved ~$0.04`, `Bivia · saved ~$0.06 · 8.4k tok trimmed`, `Bivia · 650 tok trimmed`, `Bivia · Decide paused` (Bivia did not answer in time), `Bivia · ! not signed in`, or `Bivia · off`.
- **Cards (`/bivia cards on | off`, on by default):** A card shows under a prompt or tool call only when Bivia acts or asks you: an ask, a flagged injection, a Decide hint, a Focus trim, or a Vision note. Clean checks draw nothing. Desktop shows Bivia's ask text in its own permission dialog, so it draws no card for an open ask; the terminal draws an amber card.
- **Status line (optional):** Add to `~/.claude/settings.json` (replace `<installPath>` with the path from `/bivia doctor` or `~/.claude/plugins/installed_plugins.json`):
  ```json
  {"statusLine": {"type": "command", "command": "/bin/sh <installPath>/libexec/bivia --home ~/.claude/plugins/data/bivia-articul8 statusline"}}
  ```
- **Bivia cost:** US$0.042 per 1M input tokens, with a minimum of 1,000 tokens per call. Every call counts, also cancelled ones.
- **Saved estimate:** `/bivia stats` combines two savings sources minus all Bivia spend (Guard, Decide, Focus, Vision, and MCP):
  - **Decide Solo:** For each Solo answer, the engine estimates the Claude call that did not happen: the cached context Claude would have read, plus the reply Claude would have written (empirical Bayes shrinkage from a model-family/effort prior toward the median of Claude's last 25 direct answers).
  - **Focus (`trimmed_chars // 4`):** Each Focus trim deterministically avoids `trimmed_chars // 4` tokens on the ingesting turn (at the model's cache-write or uncached-input rate) plus `trimmed_chars // 4` cached-read tokens on every subsequent model turn in that session and agent scope until compaction.
  Model rates start from each model family's list price and fit a live scale factor to the session costs reported by Claude Code (including 2-turn calibration for unknown gateway models). `/bivia stats` shows checks, cost, model spend and savings; `--all` shows the per-window Solo and Focus breakdown.

## Privacy and local files

Retention: Bivia does not keep the content it checks and does not train on it (Articul8 Terms, EULA 2.14: https://articul8.ai/terms, Privacy Policy: https://articul8.ai/bivia/privacy). Bivia sends whatever non-secret workspace files, read-only git metadata, tool outputs, and session context are useful to a check. Secret files (`.env*`, `.envrc`, SSH/TLS keys, cloud and Kubernetes credentials, `~/.bivia/config`) and secret-printing commands are gated locally and never sent; before any request leaves your machine, best-effort redaction masks known secret formats, API keys, tokens, URL credentials, private keys, and sensitive assignments as `[redacted:<kind>]`. `/bivia scope` shows what each capability sends.

Local files stay on this computer, in `~/.claude/plugins/data/bivia-articul8/` (`%USERPROFILE%\.claude\plugins\data\bivia-articul8` on Windows; `bivia-inline` with `--plugin-dir`):
- `ledger.jsonl`: one entry per check, MCP call and local skip; not pruned. It holds digests, counts, verdicts, actions and a short summary of each checked call (program or file names, such as `run git` or `Write .env`); no prompt text or tool output. See `/bivia log` and `/bivia stats`.
- `sessions/`, `display/`, `mcp/`: session logs (your prompts and Claude's tool calls, with the contents of written or edited files masked), card records and MCP batch results. A file is pruned 14 days after its last write.
- `usage.jsonl`, `state.json`, `mod-heartbeat.json`: model token and cost snapshots, the switches and the mod status; not pruned.
- `~/.bivia/bivia.md` (optional, yours): `mode: off` stops all Bivia calls. `/bivia doctor --starter` prints a starter file.
- `~/.bivia/credentials.json` (`0600`): Articul8 OAuth sign-in tokens, cleared by `/bivia logout`.
- `~/.bivia/oauth_clients.json` (`0600`): cached OAuth dynamic client registration IDs.
- `~/.bivia/config` (`0600`, optional): `BIVIA_API_KEY` and `BIVIA_API_BASE` written by CLI `bivia key` or by hand; untouched by OAuth sign-in and logout.

## Commands

- `/bivia login [--switch] [--url URL]`: signs in with Articul8 in your browser (`--switch` picks another organization or group).
- `/bivia signup [--url URL]`: opens the free Articul8 registration page.
- `/bivia account [test]`: shows your active account and endpoint (`test` makes one real Bivia call).
- `/bivia logout`: signs out of Articul8 (`~/.bivia/credentials.json`).
- `/bivia on`, `/bivia off`: turn Bivia on or off.
- `/bivia` or `/bivia status [--coverage]`: what is on, and the session counts. `--coverage` shows the coverage matrix.
- `/bivia guard on | off`, `/bivia decide on | solo | off`, `/bivia focus on | off`, `/bivia cards on | off`: one capability.
- `/bivia stats [--all]`: checks, flagged items, Solo answers, cost, model spend and savings. `--all` adds tokens and latency per check, model spend and the savings details, for this session and all sessions.
- `/bivia log [-n N] [--skips] [--json]`: the last checks (default 10). `--skips` adds local skips; `--json` prints ledger entries.
- `/bivia scope`: what is sent to Bivia and what stays local.
- `/bivia doctor [--starter]`: checks the local setup without contacting Bivia.
- `/bivia key`: saves the API key in the macOS Keychain.
- `/bivia help`: lists the commands.

## Layout

- `.claude-plugin/plugin.json`: manifest, `api_key` option, MCP server entry.
- `hooks/hooks.json`: hooks, run through `libexec/bivia`.
- `hooks/register.ts`, `mod/`, `cards/`: plugin mod (answers `/bivia`, band, cards, Solo, model usage).
- `skills/bivia/SKILL.md`: the `/bivia` command when the mod does not answer it.
- `skills/bivia-guide/SKILL.md`: guidance for Claude's Bivia tools.
- `libexec/bivia`: launcher (runs the cached engine binary, or auto-downloads and SHA256-verifies the matching signed binary from `articul8/bivia` Releases on first run).
