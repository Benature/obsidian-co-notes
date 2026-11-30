export interface NoteCategory {
	id: string;
	name: string;
	color: string;
}

export interface NoteSource {
	id: string;
	/** Shared category across daily, weekly, and monthly sources. */
	categoryId?: string;
	name: string;
	/** Full path template without .md extension, e.g. "daily/{YYYY}/{MM}/{YYYY-MM-DD}_{ddd}". */
	pathTemplate: string;
	color: string;
	/** Frontmatter checkbox property name to read, e.g. "done". Leave empty to disable. */
	checkboxProperty?: string;
	/** Symbol shown on the calendar day when the checkbox is true, e.g. "✓". */
	markerSymbol?: string;
	/** Vault-relative path to a template note whose content seeds newly created notes. Empty disables templates. */
	template?: string;
}

export interface CalendarViewConfig {
	id: string;
	name: string;
	categories?: NoteCategory[];
	sources: NoteSource[];
	/** Optional weekly note sources shown in a left column of the month calendar. */
	weeklySources?: NoteSource[];
	/** Optional monthly note sources shown in the year calendar. */
	monthlySources?: NoteSource[];
	sourceIndicatorHeight?: number;
	dayCellMinHeight?: number;
	/** Lucide icon shown on the view tab, ribbon, and command palette entry. */
	icon?: string;
	/** When set, mirror a view from a nested vault instead of storing sources locally. */
	reference?: CalendarViewReference;
}

/** A live link to a calendar view stored in a nested vault's Co Notes settings. */
export interface CalendarViewReference {
	/** Vault-relative path to the nested vault root, e.g. "Projects/SubVault". */
	vaultPath: string;
	/** The id of the source view inside the nested vault's Co Notes settings. */
	sourceViewId: string;
}

export interface CoNotesSettings {
	calendarViews: CalendarViewConfig[];
	confirmBeforeCreate: boolean;
	globalSourceIndicatorHeight: number;
	globalDayCellMinHeight: number;
	highlightWeekends: boolean;
	/** ISO 3166-1 alpha-2 country code; empty disables online holidays. */
	holidayCountry: string;
	language: CoNotesLanguage;
	weekStart: CoNotesWeekStart;
}

export type CoNotesLanguage = 'system' | 'zh-CN' | 'en';
export type CoNotesWeekStart = 'monday' | 'sunday';

export const DEFAULT_COLORS = [
	'#4a9eff',
	'#ff6b6b',
	'#51cf66',
	'#ffd43b',
	'#cc5de8',
	'#ff922b',
];

export const DEFAULT_SOURCE_INDICATOR_HEIGHT = 8;
export const MIN_SOURCE_INDICATOR_HEIGHT = 2;
export const MAX_SOURCE_INDICATOR_HEIGHT = 48;
export const DEFAULT_DAY_CELL_MIN_HEIGHT = 22;
export const MIN_DAY_CELL_MIN_HEIGHT = 16;
export const MAX_DAY_CELL_MIN_HEIGHT = 160;

export function normalizeSourceIndicatorHeight(value: unknown): number {
	const numericValue =
		typeof value === 'number'
			? value
			: typeof value === 'string'
				? Number.parseInt(value, 10)
				: Number.NaN;

	if (!Number.isFinite(numericValue)) {
		return DEFAULT_SOURCE_INDICATOR_HEIGHT;
	}

	return Math.min(
		MAX_SOURCE_INDICATOR_HEIGHT,
		Math.max(MIN_SOURCE_INDICATOR_HEIGHT, Math.round(numericValue)),
	);
}

export function normalizeDayCellMinHeight(value: unknown): number {
	const numericValue =
		typeof value === 'number'
			? value
			: typeof value === 'string'
				? Number.parseInt(value, 10)
				: Number.NaN;

	if (!Number.isFinite(numericValue)) {
		return DEFAULT_DAY_CELL_MIN_HEIGHT;
	}

	return Math.min(
		MAX_DAY_CELL_MIN_HEIGHT,
		Math.max(MIN_DAY_CELL_MIN_HEIGHT, Math.round(numericValue)),
	);
}

export function generateId(): string {
	return Date.now().toString(36) + Math.random().toString(36).slice(2);
}
