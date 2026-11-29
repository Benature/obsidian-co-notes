import { App, Modal, Notice } from 'obsidian';
import type CoNotesPlugin from '../main';
import type { CalendarViewConfig } from '../types';
import {
	findNestedVaults,
	getPluginFolderName,
	loadNestedVaultViews,
	type NestedVault,
} from '../utils/nestedVaults';

interface ImportEntry {
	vault: NestedVault;
	views: CalendarViewConfig[];
}

export class NestedVaultImportModal extends Modal {
	private readonly plugin: CoNotesPlugin;
	private readonly onImported: () => void;

	constructor(app: App, plugin: CoNotesPlugin, onImported: () => void) {
		super(app);
		this.plugin = plugin;
		this.onImported = onImported;
	}

	onOpen(): void {
		const { contentEl } = this;
		contentEl.empty();
		contentEl.addClass('co-notes-nested-vault-modal');

		contentEl.createEl('h3', { text: this.plugin.t('settings.importFromVault.title') });
		const status = contentEl.createDiv({
			text: this.plugin.t('settings.importFromVault.loading'),
			cls: 'co-notes-nested-vault-status',
		});

		void this.loadEntries()
			.then((entries) => {
				status.remove();
				this.renderEntries(contentEl, entries);
			})
			.catch(() => {
				status.remove();
				contentEl.createDiv({
					text: this.plugin.t('settings.importFromVault.empty'),
					cls: 'co-notes-nested-vault-empty',
				});
			});
	}

	private async loadEntries(): Promise<ImportEntry[]> {
		const adapter = this.app.vault.adapter;
		// `manifest.dir` is the full vault path (e.g. ".obsidian/plugins/co-notes");
		// the nested vault's data.json lives at "<vault>/.obsidian/plugins/<folder>/data.json".
		const pluginDir = getPluginFolderName(this.plugin.manifest);
		const vaults = await findNestedVaults(adapter, pluginDir, this.app.vault.configDir);

		const entries: ImportEntry[] = [];
		for (const vault of vaults) {
			try {
				const views = await loadNestedVaultViews(adapter, vault);
				if (views.length > 0) {
					entries.push({ vault, views });
				}
			} catch {
				// Skip nested vaults without a readable Co Notes config.
			}
		}
		return entries;
	}

	private renderEntries(container: HTMLElement, entries: ImportEntry[]): void {
		if (entries.length === 0) {
			container.createDiv({
				text: this.plugin.t('settings.importFromVault.empty'),
				cls: 'co-notes-nested-vault-empty',
			});
			return;
		}

		for (const entry of entries) {
			container.createDiv({
				text: entry.vault.name,
				cls: 'co-notes-nested-vault-name',
			});
			container.createDiv({
				text: entry.vault.path,
				cls: 'co-notes-nested-vault-path',
			});

			const list = container.createDiv('co-notes-nested-vault-views');
			for (const view of entry.views) {
				const row = list.createDiv('co-notes-nested-vault-view');
				row.createSpan({
					text: view.name,
					cls: 'co-notes-nested-vault-view-name',
				});
				const addBtn = row.createEl('button', {
					text: this.plugin.t('settings.importFromVault.add'),
					cls: 'co-notes-btn',
					attr: { type: 'button' },
				});
				addBtn.addEventListener('click', () => {
					void this.addView(view, addBtn);
				});
			}
		}
	}

	private async addView(view: CalendarViewConfig, button: HTMLButtonElement): Promise<void> {
		this.plugin.settings.calendarViews.push(view);
		await this.plugin.saveSettings();

		button.disabled = true;
		button.setText(this.plugin.t('settings.importFromVault.added'));
		new Notice(this.plugin.t('settings.importFromVault.success', { name: view.name }));
		this.onImported();
	}

	onClose(): void {
		this.contentEl.empty();
	}
}
