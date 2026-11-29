import type { DataAdapter, Stat } from 'obsidian';
import type { CalendarViewConfig, CalendarViewReference } from '../types';
import { prefixCalendarView } from './nestedVaults';
import { parseSettingsImport } from './settingsTransfer';

interface CacheEntry {
	mtime: number;
	config: CalendarViewConfig | null;
}

/**
 * Resolves "reference" calendar views into concrete views by reading the source
 * view from a nested vault's Co Notes data.json on demand. Results are cached
 * by modification time so a linked view stays fresh without re-parsing on every
 * render.
 */
export class ReferenceService {
	private readonly cache = new Map<string, CacheEntry>();

	constructor(
		private readonly adapter: DataAdapter,
		private readonly pluginDir: string,
		private readonly configDir: string,
	) {}

	/** Resolve a view. Non-reference views are returned unchanged. */
	async resolve(view: CalendarViewConfig): Promise<CalendarViewConfig | null> {
		const reference = view.reference;
		if (!reference) {
			return view;
		}

		const dataPath = this.dataPath(reference);
		const mtime = await this.readMtime(dataPath);
		const cached = this.cache.get(view.id);

		if (cached && cached.mtime === mtime) {
			return cached.config ? { ...cached.config, id: view.id, name: view.name } : null;
		}

		const config = await this.load(reference, view);
		this.cache.set(view.id, { mtime, config });
		return config;
	}

	/** True when a previously resolved reference points at a changed data.json. */
	async hasChanged(view: CalendarViewConfig): Promise<boolean> {
		const reference = view.reference;
		if (!reference) return false;

		const cached = this.cache.get(view.id);
		if (!cached) return false;

		const mtime = await this.readMtime(this.dataPath(reference));
		return cached.mtime !== mtime;
	}

	invalidate(viewId?: string): void {
		if (viewId === undefined) {
			this.cache.clear();
		} else {
			this.cache.delete(viewId);
		}
	}

	/** Load the raw (unprefixed) source view for editing. */
	async loadSourceView(
		reference: CalendarViewReference,
	): Promise<CalendarViewConfig | null> {
		try {
			const contents = await this.adapter.read(this.dataPath(reference));
			const settings = parseSettingsImport(contents);
			return (
				settings.calendarViews.find((view) => view.id === reference.sourceViewId) ?? null
			);
		} catch {
			return null;
		}
	}

	/** Write an edited source view back into the nested vault's data.json. */
	async writeSourceView(
		reference: CalendarViewReference,
		source: CalendarViewConfig,
	): Promise<void> {
		const dataPath = this.dataPath(reference);
		const contents = await this.adapter.read(dataPath);
		const data: unknown = JSON.parse(contents);
		if (!isRecord(data) || !Array.isArray(data.calendarViews)) {
			throw new Error('Invalid nested vault config');
		}

		const views = data.calendarViews as unknown[];
		const index = views.findIndex(
			(view) => isRecord(view) && view.id === reference.sourceViewId,
		);
		if (index < 0) {
			throw new Error('Source view not found');
		}

		views[index] = source;
		await this.adapter.write(dataPath, `${JSON.stringify(data, null, 2)}\n`);
		this.invalidate();
	}

	private dataPath(reference: CalendarViewReference): string {
		return `${reference.vaultPath}/${this.configDir}/plugins/${this.pluginDir}/data.json`;
	}

	private async readMtime(dataPath: string): Promise<number> {
		try {
			const stat: Stat | null = await this.adapter.stat(dataPath);
			return stat?.mtime ?? 0;
		} catch {
			return 0;
		}
	}

	private async load(
		reference: CalendarViewReference,
		local: CalendarViewConfig,
	): Promise<CalendarViewConfig | null> {
		try {
			const contents = await this.adapter.read(this.dataPath(reference));
			const settings = parseSettingsImport(contents);
			const source = settings.calendarViews.find(
				(view) => view.id === reference.sourceViewId,
			);
			if (!source) {
				return null;
			}
			return {
				...prefixCalendarView(reference.vaultPath, source),
				id: local.id,
				name: local.name,
			};
		} catch {
			return null;
		}
	}
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}
