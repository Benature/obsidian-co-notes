import { getLanguage } from 'obsidian';
import type { CoNotesLanguage, CoNotesWeekStart } from './types';

export type ResolvedLanguage = 'zh-CN' | 'en';

type TranslationKey =
	| 'main.ribbonTooltip'
	| 'main.openCalendarCommand'
	| 'main.goToPreviousNote'
	| 'main.goToNextNote'
	| 'main.noActiveNote'
	| 'main.cannotParseDate'
	| 'main.noMoreNotes'
	| 'main.noteNotInAnySource'
	| 'settings.calendarViewsHeading'
	| 'settings.language.name'
	| 'settings.language.desc'
	| 'settings.language.option.system'
	| 'settings.language.option.zh-CN'
	| 'settings.language.option.en'
	| 'settings.weekStart.name'
	| 'settings.weekStart.desc'
	| 'settings.weekStart.option.monday'
	| 'settings.weekStart.option.sunday'
	| 'settings.highlightWeekends.name'
	| 'settings.highlightWeekends.desc'
	| 'settings.holidayCountry.name'
	| 'settings.holidayCountry.desc'
	| 'settings.holidayCountry.option.none'
	| 'settings.confirmBeforeCreate.name'
	| 'settings.confirmBeforeCreate.desc'
	| 'settings.sourceIndicatorHeight.name'
	| 'settings.sourceIndicatorHeight.desc'
	| 'settings.dayCellMinHeight.name'
	| 'settings.dayCellMinHeight.desc'
	| 'settings.transfer.name'
	| 'settings.transfer.desc'
	| 'settings.export.button'
	| 'settings.export.success'
	| 'settings.export.failed'
	| 'settings.import.button'
	| 'settings.import.success'
	| 'settings.import.failed'
	| 'settings.calendarViewsDesc'
	| 'settings.addCalendarView'
	| 'settings.pathTemplateHint'
	| 'settings.newCalendarView'
	| 'settings.newSource'
	| 'settings.viewName'
	| 'settings.icon'
	| 'settings.iconPickerTitle'
	| 'settings.openView'
	| 'settings.delete'
	| 'settings.noteSources'
	| 'settings.addSource'
	| 'settings.sourceName'
	| 'settings.pathTemplate'
	| 'settings.pathTemplatePlaceholder'
	| 'settings.checkboxProperty'
	| 'settings.checkboxPropertyPlaceholder'
	| 'settings.markerSymbol'
	| 'settings.markerSymbolDefault'
	| 'settings.template'
	| 'settings.templatePlaceholder'
	| 'settings.templateHint'
	| 'settings.dragToReorder'
	| 'settings.categories'
	| 'settings.addCategory'
	| 'settings.deleteCategory'
	| 'settings.categoryColor'
	| 'settings.categoryOrder'
	| 'settings.periodOrder'
	| 'settings.dailyPeriod'
	| 'settings.weeklyPeriod'
	| 'settings.monthlyPeriod'
	| 'settings.configure'
	| 'settings.removePeriod'
	| 'settings.sourceDetails'
	| 'settings.save'
	| 'calendar.defaultTitle'
	| 'calendar.configMissing'
	| 'calendar.loading'
	| 'calendar.referenceMissing'
	| 'calendar.today'
	| 'calendar.missingNoteSuffix'
	| 'calendar.createNoteFailed'
	| 'calendar.confirmCreateTitle'
	| 'calendar.confirmCreateDesc'
	| 'calendar.cancel'
	| 'calendar.create'
	| 'calendar.previousNote'
	| 'calendar.nextNote'
	| 'calendar.weekHeader'
	| 'calendar.yearView'
	| 'calendar.monthView'
	| 'settings.weeklySource'
	| 'settings.monthlySource'
	| 'settings.weeklySourceHint'
	| 'settings.monthlySourceHint'
	| 'settings.importFromVault.button'
	| 'settings.importFromVault.title'
	| 'settings.importFromVault.loading'
	| 'settings.importFromVault.empty'
	| 'settings.importFromVault.link'
	| 'settings.importFromVault.copy'
	| 'settings.importFromVault.added'
	| 'settings.importFromVault.success'
	| 'settings.reference.badge'
	| 'settings.reference.unlink'
	| 'settings.reference.unlinkSuccess';

const translations: Record<ResolvedLanguage, Record<TranslationKey, string>> = {
	'zh-CN': {
		'main.ribbonTooltip': 'Co Notes 日历',
		'main.openCalendarCommand': '打开日历：{{name}}',
		'main.goToPreviousNote': '跳转到上一篇日历笔记',
		'main.goToNextNote': '跳转到下一篇日历笔记',
		'main.noActiveNote': '当前没有打开的笔记。',
		'main.cannotParseDate': '无法从当前笔记路径中解析日期。',
		'main.noMoreNotes': '该方向上没有更多已创建的笔记。',
		'main.noteNotInAnySource': '当前笔记不属于任何日历来源。',
		'settings.calendarViewsHeading': '日历视图',
		'settings.language.name': '语言',
		'settings.language.desc': '设置插件界面的显示语言。',
		'settings.language.option.system': '跟随系统',
		'settings.language.option.zh-CN': '中文',
		'settings.language.option.en': 'English',
		'settings.weekStart.name': '每周开始于',
		'settings.weekStart.desc': '设置月历每行的起始星期；周数仍按 ISO 8601 计算。',
		'settings.weekStart.option.monday': '周一',
		'settings.weekStart.option.sunday': '周日',
		'settings.highlightWeekends.name': '突出显示周末',
		'settings.highlightWeekends.desc': '使用灰色背景和文字区分周末；关闭后与工作日一致。',
		'settings.holidayCountry.name': '节假日国家/地区',
		'settings.holidayCountry.desc': '在线获取并按年缓存公共假日；中国数据包含调休，失败时回退到普通周末规则。',
		'settings.holidayCountry.option.none': '不启用',
		'settings.confirmBeforeCreate.name': '创建笔记前确认',
		'settings.confirmBeforeCreate.desc': '点击缺失笔记时，先确认是否创建。',
		'settings.sourceIndicatorHeight.name': '来源格高度',
		'settings.sourceIndicatorHeight.desc':
			'设置所有日历视图里每个笔记来源小格的高度（像素）。',
		'settings.dayCellMinHeight.name': '日期格最低高度',
		'settings.dayCellMinHeight.desc':
			'设置所有日历视图中每天那个大格子的最低高度（像素）。',
		'settings.transfer.name': '配置备份',
		'settings.transfer.desc': '导出全部配置为 JSON，或导入 JSON 替换当前配置。',
		'settings.export.button': '导出配置',
		'settings.export.success': '配置已导出。',
		'settings.export.failed': '配置导出失败，请重试。',
		'settings.import.button': '导入配置',
		'settings.import.success': '配置导入成功。',
		'settings.import.failed': '配置导入失败，请选择有效的 Co Notes JSON 配置文件。',
		'settings.calendarViewsDesc': '配置日历视图及每个视图的笔记来源。',
		'settings.addCalendarView': '+ 添加日历视图',
		'settings.pathTemplateHint':
			'路径模板只解析花括号内的 moment 风格格式，例如 {YYYY}、{MM}、{DD}、{ddd}。花括号外的文本会原样保留，并会自动补上 .md 后缀。',
		'settings.newCalendarView': '新日历视图',
		'settings.newSource': '来源 {{label}}',
		'settings.viewName': '视图名称',
		'settings.icon': '图标',
		'settings.iconPickerTitle': '选择图标',
		'settings.openView': '打开视图',
		'settings.delete': '删除',
		'settings.noteSources': '笔记来源',
		'settings.addSource': '+ 添加笔记来源',
		'settings.sourceName': '名称',
		'settings.pathTemplate': '路径模板',
		'settings.pathTemplatePlaceholder': '例如：daily/{YYYY}/{MM}/{YYYY-MM-DD}_{ddd}',
		'settings.checkboxProperty': 'Checkbox 属性',
		'settings.checkboxPropertyPlaceholder': '例如：done（留空则不标记）',
		'settings.markerSymbol': '标记符号',
		'settings.markerSymbolDefault': '默认 (✓)',
		'settings.template': '笔记模板',
		'settings.templatePlaceholder': '例如：template/daily.md（留空则创建空白笔记）',
		'settings.templateHint': '新建笔记时复制该模板文件的内容；支持与路径模板相同的 {YYYY}、{MM}、{DD} 等日期占位符。',
		'settings.dragToReorder': '拖拽调整顺序',
		'settings.categories': '来源分类',
		'settings.addCategory': '+ 添加分类',
		'settings.deleteCategory': '删除分类及其所有周期笔记来源',
		'settings.categoryColor': '分类颜色',
		'settings.categoryOrder': '分类 / 顺序',
		'settings.periodOrder': '日报、周报、月报顺序',
		'settings.dailyPeriod': '日报',
		'settings.weeklyPeriod': '周报',
		'settings.monthlyPeriod': '月报',
		'settings.configure': '配置',
		'settings.removePeriod': '移除此周期来源',
		'settings.sourceDetails': '来源详细配置',
		'settings.save': '保存',
		'calendar.defaultTitle': '日历',
		'calendar.configMissing': '未找到日历配置，请在插件设置中检查。',
		'calendar.loading': '加载中…',
		'calendar.referenceMissing': '引用配置不可用，请检查嵌套 vault 中的 Co Notes 配置。',
		'calendar.today': '今天',
		'calendar.missingNoteSuffix': '（未创建）',
		'calendar.createNoteFailed': '创建笔记失败：{{path}}',
		'calendar.confirmCreateTitle': '创建笔记？',
		'calendar.confirmCreateDesc': '目标文件不存在，是否创建并打开？',
		'calendar.cancel': '取消',
		'calendar.create': '创建',
		'calendar.previousNote': '上一篇笔记',
		'calendar.nextNote': '下一篇笔记',
		'calendar.weekHeader': '周',
		'calendar.yearView': '年历',
		'calendar.monthView': '月历',
		'settings.weeklySource': '周记来源',
		'settings.monthlySource': '月记来源',
		'settings.weeklySourceHint': '在月历每周行左侧显示，路径模板可用 {WW} 等周格式。',
		'settings.monthlySourceHint': '在年历视图中显示，路径模板可用 {YYYY}、{MM}。',
		'settings.importFromVault.button': '从嵌套 vault 导入',
		'settings.importFromVault.title': '从嵌套 vault 导入视图',
		'settings.importFromVault.loading': '正在扫描嵌套 vault…',
		'settings.importFromVault.empty': '未找到包含 Co Notes 配置的嵌套 vault。',
		'settings.importFromVault.link': '引用',
		'settings.importFromVault.copy': '复制',
		'settings.importFromVault.added': '已添加',
		'settings.importFromVault.success': '已添加视图「{{name}}」。',
		'settings.reference.badge': '引用自 {{path}}',
		'settings.reference.unlink': '解除引用',
		'settings.reference.unlinkSuccess': '已解除引用。',
	},
	en: {
		'main.ribbonTooltip': 'Co Notes calendar',
		'main.openCalendarCommand': 'Open calendar: {{name}}',
		'main.goToPreviousNote': 'Go to previous calendar note',
		'main.goToNextNote': 'Go to next calendar note',
		'main.noActiveNote': 'No active note.',
		'main.cannotParseDate': 'Cannot parse a date from the current note path.',
		'main.noMoreNotes': 'No more existing notes in that direction.',
		'main.noteNotInAnySource': 'The current note does not belong to any calendar source.',
		'settings.calendarViewsHeading': 'Calendar views',
		'settings.language.name': 'Language',
		'settings.language.desc': 'Choose which language the plugin UI uses.',
		'settings.language.option.system': 'Follow system',
		'settings.language.option.zh-CN': 'Chinese',
		'settings.language.option.en': 'English',
		'settings.weekStart.name': 'Week starts on',
		'settings.weekStart.desc': 'Choose the first weekday of each month-calendar row. Week numbers still follow ISO 8601.',
		'settings.weekStart.option.monday': 'Monday',
		'settings.weekStart.option.sunday': 'Sunday',
		'settings.highlightWeekends.name': 'Highlight weekends',
		'settings.highlightWeekends.desc': 'Use gray backgrounds and text to distinguish weekends from workdays.',
		'settings.holidayCountry.name': 'Holiday country/region',
		'settings.holidayCountry.desc': 'Fetch and cache public holidays by year. China includes adjusted workdays; fall back to weekends when unavailable.',
		'settings.holidayCountry.option.none': 'Disabled',
		'settings.confirmBeforeCreate.name': 'Create note confirmation',
		'settings.confirmBeforeCreate.desc':
			'Ask for confirmation before creating a missing note.',
		'settings.sourceIndicatorHeight.name': 'Source cell height',
		'settings.sourceIndicatorHeight.desc':
			'Set the height of each source indicator cell in all calendar views (px).',
		'settings.dayCellMinHeight.name': 'Day cell minimum height',
		'settings.dayCellMinHeight.desc':
			'Set the minimum height of each day cell in all calendar views (px).',
		'settings.transfer.name': 'Settings backup',
		'settings.transfer.desc':
			'Export all settings as JSON, or import JSON to replace the current settings.',
		'settings.export.button': 'Export settings',
		'settings.export.success': 'Settings exported.',
		'settings.export.failed': 'Could not export settings. Please try again.',
		'settings.import.button': 'Import settings',
		'settings.import.success': 'Settings imported.',
		'settings.import.failed': 'Could not import settings. Choose a valid Co Notes JSON file.',
		'settings.calendarViewsDesc':
			'Configure calendar views and the note sources shown in each view.',
		'settings.addCalendarView': '+ Add calendar view',
		'settings.pathTemplateHint':
			'Only moment-style formats inside braces are parsed, such as {YYYY}, {MM}, {DD}, and {ddd}. Text outside braces is kept as-is, and .md is appended automatically.',
		'settings.newCalendarView': 'New calendar view',
		'settings.newSource': 'Source {{label}}',
		'settings.viewName': 'View name',
		'settings.icon': 'Icon',
		'settings.iconPickerTitle': 'Choose an icon',
		'settings.openView': 'Open view',
		'settings.delete': 'Delete',
		'settings.noteSources': 'Note sources',
		'settings.addSource': '+ Add note source',
		'settings.sourceName': 'Name',
		'settings.pathTemplate': 'Path template',
		'settings.pathTemplatePlaceholder': 'e.g. daily/{YYYY}/{MM}/{YYYY-MM-DD}_{ddd}',
		'settings.checkboxProperty': 'Checkbox property',
		'settings.checkboxPropertyPlaceholder': 'e.g. done (empty to disable)',
		'settings.markerSymbol': 'Marker symbol',
		'settings.markerSymbolDefault': 'Default (✓)',
		'settings.template': 'Note template',
		'settings.templatePlaceholder': 'e.g. template/daily.md (empty creates a blank note)',
		'settings.templateHint': 'Copies the template file content when creating a note; supports the same {YYYY}, {MM}, {DD} date tokens as path templates.',
		'settings.dragToReorder': 'Drag to reorder',
		'settings.categories': 'Source categories',
		'settings.addCategory': '+ Add category',
		'settings.deleteCategory': 'Delete category and all its period sources',
		'settings.categoryColor': 'Category color',
		'settings.categoryOrder': 'Category / order',
		'settings.periodOrder': 'Daily, weekly, and monthly order',
		'settings.dailyPeriod': 'Daily',
		'settings.weeklyPeriod': 'Weekly',
		'settings.monthlyPeriod': 'Monthly',
		'settings.configure': 'Configure',
		'settings.removePeriod': 'Remove this period source',
		'settings.sourceDetails': 'Source details',
		'settings.save': 'Save',
		'calendar.defaultTitle': 'Calendar',
		'calendar.configMissing': 'Calendar config not found. Check the plugin settings.',
		'calendar.loading': 'Loading…',
		'calendar.referenceMissing': 'Linked config is unavailable. Check the Co Notes settings in the nested vault.',
		'calendar.today': 'Today',
		'calendar.missingNoteSuffix': ' (missing)',
		'calendar.createNoteFailed': 'Failed to create note: {{path}}',
		'calendar.confirmCreateTitle': 'Create note?',
		'calendar.confirmCreateDesc': 'The target file does not exist. Create and open it?',
		'calendar.cancel': 'Cancel',
		'calendar.create': 'Create',
		'calendar.previousNote': 'Previous note',
		'calendar.nextNote': 'Next note',
		'calendar.weekHeader': 'W',
		'calendar.yearView': 'Year',
		'calendar.monthView': 'Month',
		'settings.weeklySource': 'Weekly note source',
		'settings.monthlySource': 'Monthly note source',
		'settings.weeklySourceHint': 'Shown in a left column of each week row. Week tokens like {WW} are supported.',
		'settings.monthlySourceHint': 'Shown in the year view. Tokens like {YYYY} and {MM} are supported.',
		'settings.importFromVault.button': 'Import from nested vault',
		'settings.importFromVault.title': 'Import views from nested vault',
		'settings.importFromVault.loading': 'Scanning nested vaults…',
		'settings.importFromVault.empty': 'No nested vaults with a Co Notes config were found.',
		'settings.importFromVault.link': 'Link',
		'settings.importFromVault.copy': 'Copy',
		'settings.importFromVault.added': 'Added',
		'settings.importFromVault.success': 'Added view "{{name}}".',
		'settings.reference.badge': 'Linked to {{path}}',
		'settings.reference.unlink': 'Unlink',
		'settings.reference.unlinkSuccess': 'Unlinked.',
	},
};

const WEEKDAY_LABELS: Record<ResolvedLanguage, string[]> = {
	'zh-CN': ['日', '一', '二', '三', '四', '五', '六'],
	en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
};

const MONTH_LABELS: Record<ResolvedLanguage, string[]> = {
	'zh-CN': ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
	en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};

export function resolveLanguage(language: CoNotesLanguage): ResolvedLanguage {
	if (language === 'zh-CN' || language === 'en') {
		return language;
	}

	const obsidianLanguage = getLanguage();
	const browserLanguage = typeof navigator !== 'undefined' ? navigator.language : '';
	return normalizeLanguage(obsidianLanguage) ?? normalizeLanguage(browserLanguage) ?? 'en';
}

export function getWeekdayLabels(
	language: ResolvedLanguage,
	weekStart: CoNotesWeekStart = 'monday',
): string[] {
	const labels = WEEKDAY_LABELS[language];
	const offset = weekStart === 'monday' ? 1 : 0;
	return Array.from({ length: 7 }, (_, index) => labels[(index + offset) % 7] ?? '');
}

export function getMonthLabels(language: ResolvedLanguage): string[] {
	return MONTH_LABELS[language];
}

export function formatMonthLabel(date: Date, language: ResolvedLanguage): string {
	const locale = language === 'zh-CN' ? 'zh-CN' : 'en-US';
	return new Intl.DateTimeFormat(locale, {
		month: 'long',
		year: 'numeric',
	}).format(date);
}

export function t(
	language: ResolvedLanguage,
	key: TranslationKey,
	vars?: Record<string, string>,
): string {
	const template = translations[language][key];
	if (!vars) {
		return template;
	}

	return template.replace(/\{\{(\w+)\}\}/g, (_, name: string) => vars[name] ?? '');
}

function normalizeLanguage(value: string | null | undefined): ResolvedLanguage | null {
	if (!value) {
		return null;
	}

	return value.toLowerCase().startsWith('zh') ? 'zh-CN' : 'en';
}
