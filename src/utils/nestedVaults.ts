import type { DataAdapter, ListedFiles } from 'obsidian';
import type { CalendarViewConfig, NoteSource } from '../types';
import { generateId } from '../types';
import { parseSettingsImport } from './settingsTransfer';

export interface NestedVault {
	/** Vault-relative path of the nested vault root, e.g. "Projects/SubVault". */
	path: string;
	/** Folder name shown in the UI. */
	name: string;
	/** Vault-relative path to the nested vault's Co Notes data.json. */
	configPath: string;
}

/** Extract the plugin folder name from its manifest, e.g. ".obsidian/plugins/co-notes" → "co-notes". */
export function getPluginFolderName(manifest: { dir?: string; id: string }): string {
	return manifest.dir?.split('/').filter(Boolean).pop() ?? manifest.id;
}

/** Folders that are never Obsidian vaults and should be skipped while scanning. */
const IGNORED_FOLDERS = new Set(['node_modules']);

/** Maximum folder nesting to scan; also guards against symlink cycles. */
const MAX_DEPTH = 8;

/**
 * Recursively find nested Obsidian vaults inside the current vault. A folder is
 * treated as a nested vault when it contains the configured config directory
 * (`.obsidian` by default).
 *
 * Hidden folders (`.obsidian`, `.git`, `.trash`, …) are skipped entirely.
 */
export async function findNestedVaults(
	adapter: DataAdapter,
	pluginDir: string,
	configDir: string,
): Promise<NestedVault[]> {
	const vaults: NestedVault[] = [];
	await scanFolder(adapter, '', pluginDir, configDir, vaults, 0);
	return vaults;
}

async function scanFolder(
	adapter: DataAdapter,
	base: string,
	pluginDir: string,
	configDir: string,
	vaults: NestedVault[],
	depth: number,
): Promise<void> {
	if (depth > MAX_DEPTH) {
		return;
	}

	let listing: ListedFiles;
	try {
		listing = await adapter.list(base);
	} catch {
		return;
	}

	for (const folder of listing.folders) {
		if (folder.startsWith('.') || IGNORED_FOLDERS.has(folder)) {
			continue;
		}

		const folderPath = base ? `${base}/${folder}` : folder;
		const configPath = `${folderPath}/${configDir}`;

		try {
			if (await adapter.exists(configPath)) {
				vaults.push({
					path: folderPath,
					name: folder,
					configPath: `${configPath}/plugins/${pluginDir}/data.json`,
				});
				// A nested vault is its own scope; do not descend into it.
				continue;
			}
		} catch {
			// Ignore folders that cannot be inspected and keep scanning siblings.
		}

		await scanFolder(adapter, folderPath, pluginDir, configDir, vaults, depth + 1);
	}
}

/** Load the raw source views stored in a nested vault's Co Notes data.json. */
export async function loadNestedVaultSourceViews(
	adapter: DataAdapter,
	vault: NestedVault,
): Promise<CalendarViewConfig[]> {
	const contents = await adapter.read(vault.configPath);
	return parseSettingsImport(contents).calendarViews;
}

/** Load the calendar views stored in a nested vault's Co Notes data.json. */
export async function loadNestedVaultViews(
	adapter: DataAdapter,
	vault: NestedVault,
): Promise<CalendarViewConfig[]> {
	const sourceViews = await loadNestedVaultSourceViews(adapter, vault);
	return sourceViews.map((view) => importCalendarView(vault.path, view));
}

/** Build a live reference to a nested vault view instead of copying its sources. */
export function createReferenceView(
	vaultPath: string,
	source: CalendarViewConfig,
): CalendarViewConfig {
	return {
		id: generateId(),
		name: source.name,
		sources: [],
		reference: { vaultPath, sourceViewId: source.id },
	};
}

/**
 * Copy a calendar view so its paths point into the nested vault and it receives
 * a fresh, unique id (safe to add to the parent vault's settings).
 */
export function importCalendarView(
	vaultPath: string,
	view: CalendarViewConfig,
): CalendarViewConfig {
	return prefixCalendarView(vaultPath, { ...view, id: generateId() });
}

/** Rewrite a view's note paths to point into a nested vault, keeping its id and name. */
export function prefixCalendarView(
	vaultPath: string,
	view: CalendarViewConfig,
): CalendarViewConfig {
	return {
		...view,
		sources: view.sources.map((source) => prefixSourcePath(vaultPath, source)),
		weeklySources: (view.weeklySources ?? []).map((source) =>
			prefixSourcePath(vaultPath, source),
		),
		monthlySources: (view.monthlySources ?? []).map((source) =>
			prefixSourcePath(vaultPath, source),
		),
	};
}

function prefixSourcePath(vaultPath: string, source: NoteSource): NoteSource {
	return {
		...source,
		pathTemplate: prefixPath(vaultPath, source.pathTemplate),
		template: source.template ? prefixPath(vaultPath, source.template) : source.template,
	};
}

/** Prefix a vault-relative path template with a nested vault path. */
export function prefixPath(vaultPath: string, template: string): string {
	const trimmed = template.replace(/^\/+/, '').replace(/\/+$/, '');
	if (!trimmed) {
		return vaultPath;
	}
	return `${vaultPath}/${trimmed}`.replace(/\/{2,}/g, '/');
}
