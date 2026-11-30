export const ICON_OPTIONS = [
	'calendar',
	'calendar-days',
	'calendar-check',
	'calendar-clock',
	'calendar-heart',
	'book-open',
	'book',
	'notebook-pen',
	'notebook',
	'pen-line',
	'file-text',
	'sticky-note',
	'layers',
	'grid-3x3',
	'list',
	'list-checks',
	'check-square',
	'star',
	'heart',
	'flame',
	'sun',
	'moon',
	'zap',
	'target',
	'briefcase',
	'folder',
	'inbox',
	'mail',
	'message-square',
	'quote',
	'hash',
	'award',
	'trophy',
	'sparkles',
	'lightbulb',
	'leaf',
	'feather',
];

/** Icon options, keeping a previously saved custom icon selectable even if it is not a preset. */
export function getIconOptions(currentIcon?: string): string[] {
	return currentIcon && !ICON_OPTIONS.includes(currentIcon)
		? [currentIcon, ...ICON_OPTIONS]
		: ICON_OPTIONS;
}
