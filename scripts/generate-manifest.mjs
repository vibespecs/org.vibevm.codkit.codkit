#!/usr/bin/env node

// Generates vibe.toml for org.vibevm.codkit/codkit from a published GitHub Release
// of vibevm/codkit (mirrored to GitVerse Releases with identical verified SHA-256).
//
// Usage:
//   node scripts/generate-manifest.mjs <release-tag>
//   (e.g. node scripts/generate-manifest.mjs v1.2.0)

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const THIS_DIR = dirname(fileURLToPath(import.meta.url));
const PKG_ROOT = resolve(THIS_DIR, '..');

const PLATFORMS = [
	{
		id: 'linux-x64',
		assetTarget: 'linux-x64',
		label: 'Linux x64 (glibc)',
		platform: 'linux',
		platformName: 'Linux (glibc)',
		arch: 'x86_64',
		archName: 'Intel/AMD 64-bit',
		format: 'tar_gz',
		ext: 'tar.gz',
		executable: 'bin/codkit'
	},
	{
		id: 'linux-arm64',
		assetTarget: 'linux-arm64',
		label: 'Linux arm64 (glibc)',
		platform: 'linux',
		platformName: 'Linux (glibc)',
		arch: 'aarch64',
		archName: 'ARM 64-bit',
		format: 'tar_gz',
		ext: 'tar.gz',
		executable: 'bin/codkit'
	},
	{
		id: 'linux-musl-x64',
		assetTarget: 'linux-x64-musl',
		label: 'Linux x64 (musl / Alpine)',
		platform: 'linux-musl',
		platformName: 'Linux (musl: Alpine and others)',
		arch: 'x86_64',
		archName: 'Intel/AMD 64-bit',
		format: 'tar_gz',
		ext: 'tar.gz',
		executable: 'bin/codkit'
	},
	{
		id: 'darwin-x64',
		assetTarget: 'darwin-x64',
		label: 'macOS Intel x64',
		platform: 'macos',
		platformName: 'macOS',
		arch: 'x86_64',
		archName: 'Intel 64-bit',
		format: 'tar_gz',
		ext: 'tar.gz',
		executable: 'bin/codkit'
	},
	{
		id: 'darwin-arm64',
		assetTarget: 'darwin-arm64',
		label: 'macOS Apple Silicon arm64',
		platform: 'macos',
		platformName: 'macOS',
		arch: 'aarch64',
		archName: 'Apple Silicon (ARM 64-bit)',
		format: 'tar_gz',
		ext: 'tar.gz',
		executable: 'bin/codkit'
	},
	{
		id: 'win32-x64',
		assetTarget: 'win32-x64',
		label: 'Windows x64',
		platform: 'windows',
		platformName: 'Windows',
		arch: 'x86_64',
		archName: 'Intel/AMD 64-bit',
		format: 'zip',
		ext: 'zip',
		executable: 'bin/codkit.cmd'
	},
	{
		id: 'win32-arm64',
		assetTarget: 'win32-arm64',
		label: 'Windows arm64',
		platform: 'windows',
		platformName: 'Windows',
		arch: 'aarch64',
		archName: 'ARM 64-bit',
		format: 'zip',
		ext: 'zip',
		executable: 'bin/codkit.cmd'
	}
];

function readGithubToken() {
	for (const k of ['VIBEVM_PUBLISH_TOKEN_GITHUB', 'GITHUB_TOKEN']) {
		if (process.env[k]?.trim()) return process.env[k].trim();
	}
	const dir = process.env.VIBE_SETTINGS?.trim() || join(homedir(), '.vibe');
	const file = join(dir, 'github.publish.token');
	if (existsSync(file)) return readFileSync(file, 'utf8').trim();
	return null;
}

function parseSha256Sums(text) {
	const map = new Map();
	for (const line of text.split(/\r?\n/)) {
		const m = /^([0-9a-f]{64})\s+\*?(.+)$/i.exec(line.trim());
		if (m) map.set(m[2].trim(), m[1].toLowerCase());
	}
	return map;
}

async function main() {
	const [tag] = process.argv.slice(2);
	if (!tag) {
		console.error('Usage: node scripts/generate-manifest.mjs <release-tag>');
		process.exit(2);
	}
	const pkgVersion = tag.replace(/^v/, '');
	const ghToken = readGithubToken();
	const headers = {
		Accept: 'application/vnd.github+json',
		'User-Agent': 'codkit-vibevm-manifest-gen',
		...(ghToken ? { Authorization: `Bearer ${ghToken}` } : {})
	};
	const relRes = await fetch(`https://api.github.com/repos/vibevm/codkit/releases/tags/${encodeURIComponent(tag)}`, { headers });
	if (!relRes.ok) throw new Error(`GitHub release ${tag} fetch failed (${relRes.status}): ${await relRes.text()}`);
	const release = await relRes.json();
	const assets = release.assets ?? [];

	const sumsAsset = assets.find((a) => a.name === 'SHA256SUMS' || a.name === 'SHA256SUMS.txt');
	if (!sumsAsset) throw new Error(`Release ${tag} has no SHA256SUMS`);
	const sumsRes = await fetch(sumsAsset.browser_download_url, {
		headers: ghToken ? { Authorization: `Bearer ${ghToken}`, 'User-Agent': 'codkit-vibevm-manifest-gen' } : {},
		redirect: 'follow'
	});
	if (!sumsRes.ok) throw new Error(`Failed to download SHA256SUMS (${sumsRes.status})`);
	const sums = parseSha256Sums(await sumsRes.text());

	const lines = [
		'[package]',
		'name = "codkit"',
		'group = "org.vibevm.codkit"',
		'kind = "app"',
		`version = "${pkgVersion}"`,
		'epoch = 1',
		'format = "normal"',
		'authors = ["Oleg Chirukhin <oleg@vibevm.org>"]',
		'license = "UPL-1.0"',
		`description = "Codkit ${pkgVersion} — minimal-intervention fork and patch-set toolchain (offline bundle with all project types), downloadable from GitVerse or GitHub"`,
		'keywords = ["codkit", "patchset", "fork", "cli", "application"]',
		'homepage = "https://github.com/vibevm/codkit"',
		'',
		'[compatibility]',
		'min_vibe_version = "1.0.13"',
		'requires_kinds = []',
		'',
		'[application]',
		'id = "codkit"',
		'portable = true',
		'keywords = ["codkit", "patchset", "development"]',
		''
	];

	for (const p of PLATFORMS) {
		const dirName = `codkit-${pkgVersion}-${p.assetTarget}`;
		const assetName = `${dirName}.${p.ext}`;
		const asset = assets.find((a) => a.name === assetName);
		if (!asset) throw new Error(`Missing release asset ${assetName} in ${tag}`);
		const sha256 = sums.get(assetName);
		if (!sha256) throw new Error(`Missing sha256 for ${assetName} in SHA256SUMS`);

		const gitverseUrl = `https://gitverse.ru/vibevm/codkit/releases/download/${tag}/${assetName}`;
		const githubUrl = `https://github.com/vibevm/codkit/releases/download/${tag}/${assetName}`;

		lines.push(
			'[[installer_options]]',
			`id = "${p.id}"`,
			`name = "Codkit ${pkgVersion} (${p.label})"`,
			`platform = "${p.platform}"`,
			`platform_name = "${p.platformName}"`,
			`arch = "${p.arch}"`,
			`arch_name = "${p.archName}"`,
			'result = "owned"',
			'',
			'[[installer_options.configuration.parameters]]',
			'id = "source"',
			'name = "Download source"',
			'description = "Choose whether to download the verified Codkit offline bundle from GitVerse or GitHub"',
			'type = "choice"',
			'default = "gitverse"',
			'choices = [',
			'  { value = "gitverse", name = "GitVerse (gitverse.ru)" },',
			'  { value = "github", name = "GitHub (github.com)" },',
			']',
			'',
			'[[installer_options.steps]]',
			'id = "fetch-gitverse"',
			`title = "Download and unpack Codkit ${pkgVersion} from GitVerse"`,
			'kind = "archive"',
			`format = "${p.format}"`,
			`source = "${gitverseUrl}"`,
			`sha256 = "${sha256}"`,
			`size = ${asset.size}`,
			`payload_root = "${dirName}"`,
			'when = [{ param_equals = { id = "source", value = "gitverse" } }]',
			'',
			'[[installer_options.steps]]',
			'id = "fetch-github"',
			`title = "Download and unpack Codkit ${pkgVersion} from GitHub"`,
			'kind = "archive"',
			`format = "${p.format}"`,
			`source = "${githubUrl}"`,
			`sha256 = "${sha256}"`,
			`size = ${asset.size}`,
			`payload_root = "${dirName}"`,
			'when = [{ param_equals = { id = "source", value = "github" } }]',
			'',
			'[[installer_options.launchers]]',
			'id = "codkit"',
			'name = "codkit"',
			'description = "Codkit command line (runs on the `node` found on PATH)"',
			'executable = "command:node"',
			'args = ["$app_root/node_modules/codkit/bin/codkit.mjs"]',
			'kind = "command"',
			'default = true',
			'',
			'[[installer_options.public_commands]]',
			'name = "codkit"',
			'launcher = "codkit"',
			''
		);
	}

	writeFileSync(join(PKG_ROOT, 'vibe.toml'), `${lines.join('\n')}`, 'utf8');
	console.log(`Generated ${join(PKG_ROOT, 'vibe.toml')} for ${tag} (${PLATFORMS.length} platforms).`);
}

main().catch((err) => {
	console.error(`error: ${err instanceof Error ? err.message : String(err)}`);
	process.exit(1);
});
