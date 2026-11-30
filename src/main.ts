import { Notice, Plugin, TFile } from 'obsidian';
import type { CoNotesSettings, CalendarViewConfig, NoteSource } from './types';
import { DEFAULT_SETTINGS, CoNotesSettingTab } from './settings';
import { CALENDAR_VIEW_TYPE, CalendarView } from './views/CalendarView';
import { resolveLanguage, t, type ResolvedLanguage } from './i18n';
import {
	extractDateFromPath,
	extractMonthlyDateFromPath,
	extractWeeklyDateFromPath,
	getFilePath,
} from './utils/dateUtils';
import { HolidayService, isHolidayCountry } from './utils/holidays';
import { getPluginFolderName } from './utils/nestedVaults';
import { ReferenceService } from './utils/references';
import { normalizeSourceCategories } from './utils/sourceCategories';
import {
	DEFAULT_DAY_CELL_MIN_HEIGHT,
	DEFAULT_SOURCE_INDICATOR_HEIGHT,
	normalizeDayCellMinHeight,
	normalizeSourceIndicatorHeight,
} from './types';

export default class CoNotesPlugin extends Plugin {
	settings: CoNotesSettings;
	holidays: HolidayService;
	references: ReferenceService;
	lastActiveFilePath: string | null = null;

	async onload(): Promise<void> {
		await this.loadSettings();
		this.holidays = new HolidayService(
			() => this.settings.holidayCountry,
			() => this.refreshAllCalendarViews(),
		);
		this.references = new ReferenceService(
			this.app.vault.adapter,
			getPluginFolderName(this.manifest),
			this.app.vault.configDir,
		);
		this.startReferencePolling();

		this.lastActiveFilePath = this.app.workspace.getActiveFile()?.path ?? null;

		this.registerEvent(
			this.app.workspace.on('file-open', (file) => {
				if (file) {
					this.lastActiveFilePath = file.path;
				}
			}),
		);

		this.registerEvent(
			this.app.workspace.on('active-leaf-change', () => {
				const file = this.app.workspace.getActiveFile();
				if (file) {
					this.lastActiveFilePath = file.path;
				}
			}),
		);

		this.registerView(
			CALENDAR_VIEW_TYPE,
			(leaf) => new CalendarView(leaf, this),
		);

		this.addSettingTab(new CoNotesSettingTab(this.app, this));
		this.registerVaultRefreshEvents();

		this.registerCalendarCommands();
		this.registerNavigationCommands();

		this.addRibbonIcon(
			this.settings.calendarViews[0]?.icon ?? 'calendar',
			this.t('main.ribbonTooltip'),
			() => {
				const first = this.settings.calendarViews[0];
				if (first) {
					void this.openCalendarView(first.id);
				}
			},
		);
	}

	onunload(): void {}

	private registerVaultRefreshEvents(): void {
		this.registerEvent(
			this.app.vault.on('create', () => {
				this.refreshAllCalendarViews();
			}),
		);
		this.registerEvent(
			this.app.vault.on('delete', () => {
				this.refreshAllCalendarViews();
			}),
		);
		this.registerEvent(
			this.app.vault.on('rename', () => {
				this.refreshAllCalendarViews();
			}),
		);
		// Refresh markers when a note's frontmatter changes
		this.registerEvent(
			this.app.metadataCache.on('changed', () => {
				this.refreshAllCalendarViews();
			}),
		);
	}

	private registerCalendarCommands(): void {
		for (const config of this.settings.calendarViews) {
			this.addCommand({
				id: `open-calendar-${config.id}`,
				name: this.t('main.openCalendarCommand', { name: config.name }),
				icon: config.icon ?? 'calendar',
				callback: () => {
					void this.openCalendarView(config.id);
				},
			});
		}
	}

	private registerNavigationCommands(): void {
		this.addCommand({
			id: 'go-to-previous-note',
			name: this.t('main.goToPreviousNote'),
			callback: () => {
				void this.navigateToAdjacentNote('prev');
			},
		});

		this.addCommand({
			id: 'go-to-next-note',
			name: this.t('main.goToNextNote'),
			callback: () => {
				void this.navigateToAdjacentNote('next');
			},
		});
	}

	async navigateToAdjacentNote(direction: 'prev' | 'next'): Promise<void> {
		// When the calendar view itself is focused, getActiveFile() returns null.
		// Fall back to the last opened file so navigation still works.
		let activeFile = this.app.workspace.getActiveFile();
		if (!activeFile && this.lastActiveFilePath) {
			const cached = this.app.vault.getAbstractFileByPath(this.lastActiveFilePath);
			if (cached instanceof TFile) {
				activeFile = cached;
			}
		}
		if (!activeFile) {
			new Notice(this.t('main.noActiveNote'));
			return;
		}

		const activeFilePath = activeFile.path;
		const dailyDate = extractDateFromPath(activeFilePath);
		const weeklyDate = dailyDate ? null : extractWeeklyDateFromPath(activeFilePath);
		const monthlyDate = dailyDate || weeklyDate ? null : extractMonthlyDateFromPath(activeFilePath);
		const date = dailyDate ?? weeklyDate ?? monthlyDate;
		const period = dailyDate ? 'day' : weeklyDate ? 'week' : monthlyDate ? 'month' : null;
		if (!date || !period) {
			new Notice(this.t('main.cannotParseDate'));
			return;
		}

		// Match the active note against sources of the same period.
		for (const config of this.settings.calendarViews) {
			const resolved = await this.resolveConfig(config);
			if (!resolved) {
				continue;
			}
			const sources =
				period === 'day'
					? resolved.sources
					: period === 'week'
						? (resolved.weeklySources ?? [])
						: (resolved.monthlySources ?? []);
			for (const source of sources) {
				if (getFilePath(source.pathTemplate, date) !== activeFilePath) {
					continue;
				}

				const step = direction === 'prev' ? -1 : 1;
				const currentDate = new Date(date);
				const maxSteps = period === 'day' ? 365 : period === 'week' ? 520 : 120;

				for (let i = 0; i < maxSteps; i++) {
					if (period === 'month') {
						currentDate.setMonth(currentDate.getMonth() + step);
					} else {
						currentDate.setDate(currentDate.getDate() + step * (period === 'week' ? 7 : 1));
					}
					const filePath = getFilePath(source.pathTemplate, currentDate);
					const file = this.app.vault.getAbstractFileByPath(filePath);
					if (file instanceof TFile) {
						// Open in a markdown leaf, not in the calendar view itself.
						let leaf = this.app.workspace.getMostRecentLeaf();
						if (!leaf || leaf.view.getViewType() === CALENDAR_VIEW_TYPE) {
							const markdownLeaves = this.app.workspace.getLeavesOfType('markdown');
							leaf = markdownLeaves.length > 0 ? markdownLeaves[0]! : this.app.workspace.getLeaf('tab');
						}
						await leaf.openFile(file, { active: true });
						await this.app.workspace.revealLeaf(leaf);
						this.lastActiveFilePath = file.path;
						// Sync calendar views to the month of the opened note
						for (const calLeaf of this.app.workspace.getLeavesOfType(CALENDAR_VIEW_TYPE)) {
							if (calLeaf.view instanceof CalendarView) {
								calLeaf.view.setMonth(currentDate.getFullYear(), currentDate.getMonth());
							}
						}
						return;
					}
				}

				new Notice(this.t('main.noMoreNotes'));
				return;
			}
		}

		new Notice(this.t('main.noteNotInAnySource'));
	}

	async openCalendarView(configId: string, newLeaf = false): Promise<void> {
		const leaf = this.app.workspace.getLeaf(newLeaf);
		await leaf.setViewState({
			type: CALENDAR_VIEW_TYPE,
			state: { configId },
		});
		void this.app.workspace.revealLeaf(leaf);
	}

	async loadSettings(): Promise<void> {
		const savedData: unknown = await this.loadData();
		const saved = isRecord(savedData) ? (savedData as Partial<CoNotesSettings>) : null;
		const migratedHeights = getMigratedGlobalHeights(saved?.calendarViews);
		const migratedViews = migrateOptionalSources(saved?.calendarViews);
		this.settings = {
			...DEFAULT_SETTINGS,
			...migratedHeights,
			...(saved ?? {}),
			calendarViews: migratedViews ?? DEFAULT_SETTINGS.calendarViews,
			highlightWeekends: saved?.highlightWeekends !== false,
			holidayCountry: isHolidayCountry(saved?.holidayCountry) ? saved.holidayCountry : '',
			weekStart: saved?.weekStart === 'sunday' ? 'sunday' : 'monday',
			globalSourceIndicatorHeight: normalizeSourceIndicatorHeight(
				saved?.globalSourceIndicatorHeight ?? migratedHeights.globalSourceIndicatorHeight,
			),
			globalDayCellMinHeight: normalizeDayCellMinHeight(
				saved?.globalDayCellMinHeight ?? migratedHeights.globalDayCellMinHeight,
			),
		};
	}

	async saveSettings(): Promise<void> {
		this.references.invalidate();
		await this.saveData(this.settings);
		this.refreshAllCalendarViews();
	}

	async resolveConfig(config: CalendarViewConfig): Promise<CalendarViewConfig | null> {
		return this.references.resolve(config);
	}

	invalidateReferences(viewId?: string): void {
		this.references.invalidate(viewId);
	}

	private startReferencePolling(): void {
		this.registerInterval(
			window.setInterval(() => {
				void this.checkReferenceChanges();
			}, 30_000),
		);
	}

	private async checkReferenceChanges(): Promise<void> {
		const referenceViews = this.settings.calendarViews.filter((view) => view.reference);
		if (referenceViews.length === 0) return;

		let changed = false;
		for (const view of referenceViews) {
			if (await this.references.hasChanged(view)) {
				changed = true;
				break;
			}
		}
		if (changed) {
			this.refreshAllCalendarViews();
		}
	}

	refreshAllCalendarViews(): void {
		for (const leaf of this.app.workspace.getLeavesOfType(CALENDAR_VIEW_TYPE)) {
			if (leaf.view instanceof CalendarView) {
				leaf.view.refresh();
			}
		}
	}

	getLanguage(): ResolvedLanguage {
		return resolveLanguage(this.settings.language);
	}

	t(key: Parameters<typeof t>[1], vars?: Record<string, string>): string {
		return t(this.getLanguage(), key, vars);
	}
}

function migrateOptionalSources(
	calendarViews: CalendarViewConfig[] | undefined,
): CalendarViewConfig[] | undefined {
	if (!calendarViews) {
		return calendarViews;
	}
	return calendarViews.map((view) => {
		const legacy = view as CalendarViewConfig & {
			weeklySource?: NoteSource;
			monthlySource?: NoteSource;
		};
		if (!legacy.weeklySource && !legacy.monthlySource) {
			return normalizeSourceCategories(view);
		}

		const migrated: CalendarViewConfig = { ...view };
		if (legacy.weeklySource && !migrated.weeklySources) {
			migrated.weeklySources = [legacy.weeklySource];
		}
		if (legacy.monthlySource && !migrated.monthlySources) {
			migrated.monthlySources = [legacy.monthlySource];
		}
		const record = migrated as unknown as Record<string, unknown>;
		delete record['weeklySource'];
		delete record['monthlySource'];
		return normalizeSourceCategories(migrated);
	});
}

function getMigratedGlobalHeights(
	calendarViews: CalendarViewConfig[] | undefined,
): Pick<CoNotesSettings, 'globalSourceIndicatorHeight' | 'globalDayCellMinHeight'> {
	const firstSourceIndicatorHeight = calendarViews?.find(
		(view) => typeof view.sourceIndicatorHeight === 'number',
	)?.sourceIndicatorHeight;
	const firstDayCellMinHeight = calendarViews?.find(
		(view) => typeof view.dayCellMinHeight === 'number',
	)?.dayCellMinHeight;

	return {
		globalSourceIndicatorHeight: normalizeSourceIndicatorHeight(
			firstSourceIndicatorHeight ?? DEFAULT_SOURCE_INDICATOR_HEIGHT,
		),
		globalDayCellMinHeight: normalizeDayCellMinHeight(
			firstDayCellMinHeight ?? DEFAULT_DAY_CELL_MIN_HEIGHT,
		),
	};
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null;
}
