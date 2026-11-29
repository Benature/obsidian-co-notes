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
