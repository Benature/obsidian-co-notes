import { App, Modal, setIcon } from 'obsidian';
import type CoNotesPlugin from '../main';
import { getIconOptions } from '../utils/icons';

export class IconPickerModal extends Modal {
	private readonly plugin: CoNotesPlugin;
	private readonly currentIcon: string;
	private readonly onSelect: (icon: string) => void;

	constructor(
		app: App,
		plugin: CoNotesPlugin,
		currentIcon: string,
		onSelect: (icon: string) => void,
	) {
		super(app);
		this.plugin = plugin;
		this.currentIcon = currentIcon;
		this.onSelect = onSelect;
	}

	onOpen(): void {
		const { contentEl } = this;
		contentEl.empty();
		contentEl.addClass('co-notes-icon-picker-modal');
		contentEl.createEl('h3', { text: this.plugin.t('settings.iconPickerTitle') });

		const grid = contentEl.createDiv('co-notes-icon-grid');
		for (const icon of getIconOptions(this.currentIcon)) {
			const button = grid.createEl('button', {
				cls: `co-notes-icon-option${icon === this.currentIcon ? ' is-selected' : ''}`,
				attr: { type: 'button', 'aria-label': icon, title: icon },
			});
			setIcon(button, icon);
			button.addEventListener('click', () => {
				this.onSelect(icon);
				this.close();
			});
		}
	}

	onClose(): void {
		this.contentEl.empty();
	}
}
