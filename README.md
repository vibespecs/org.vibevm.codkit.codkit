# org.vibevm.codkit/codkit

VibeVM global application installer package (`kind = "app"`) for **Codkit** — minimal-intervention fork and patch-set toolchain (UPL-1.0).

## Features

- Installs the self-contained offline Codkit bundle (including all 5 project types and platform-native `@resvg/resvg-js`) and exposes `codkit` on the global VibeVM PATH (`public_commands`).
- Supports all 7 cross-platform offline bundles published via GitHub Releases and mirrored to GitVerse Releases:
  - `linux-x64` (`linux` / `x86_64`, glibc)
  - `linux-arm64` (`linux` / `aarch64`, glibc)
  - `linux-musl-x64` (`linux-musl` / `x86_64`, Alpine/musl)
  - `darwin-x64` (`macos` / `x86_64`)
  - `darwin-arm64` (`macos` / `aarch64`)
  - `win32-x64` (`windows` / `x86_64`)
  - `win32-arm64` (`windows` / `aarch64`)
- **Interactive download source selection** at `vibe install -g` time (`PROP-069` `type = "choice"` parameter `source`):
  - `gitverse` — GitVerse Releases (`https://gitverse.ru/vibevm/codkit/releases/...`, default)
  - `github` — GitHub Releases (`https://github.com/vibevm/codkit/releases/...`)
- Both sources verify the exact same SHA-256 checksum (`sha256` + `size`), support VibeVM's local `<sha256>` cache, `PROP-066` remaps, and `--offline` installs.

## Usage

Interactive install (prompts to choose GitVerse or GitHub):

```sh
vibe install -g org.vibevm.codkit/codkit
```

Unattended / CI install:

```sh
vibe install -g org.vibevm.codkit/codkit --unattended --set source=gitverse
# or
vibe install -g org.vibevm.codkit/codkit --unattended --set source=github
```

Switch download source later:

```sh
vibe app modify codkit --set source=github
```
