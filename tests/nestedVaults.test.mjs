import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { after, before, test } from 'node:test';
import { build } from 'esbuild';

let tempDir;
let findNestedVaults;
let loadNestedVaultViews;
let loadNestedVaultSourceViews;
let importCalendarView;
let prefixCalendarView;
let createReferenceView;
let prefixPath;
let getPluginFolderName;

before(async () => {
	tempDir = await mkdtemp(join(tmpdir(), 'co-notes-nested-vaults-'));
	const outfile = join(tempDir, 'nestedVaults.mjs');

	await build({
		entryPoints: ['src/utils/nestedVaults.ts'],
		bundle: true,
		format: 'esm',
		platform: 'node',
		outfile,
	});

	({
		findNestedVaults,
		loadNestedVaultViews,
		loadNestedVaultSourceViews,
		importCalendarView,
		prefixCalendarView,
		createReferenceView,
		prefixPath,
		getPluginFolderName,
	} = await import(pathToFileURL(outfile).href));
});

after(async () => {
	await rm(tempDir, { recursive: true, force: true });
});

class FakeAdapter {
	constructor(tree, files) {
		this.tree = tree;
		this.files = files;
	}

	async list(path) {
		return this.tree[path] ?? { folders: [], files: [] };
	}

	async exists(path) {
		return path in this.tree || path in this.files;
	}

	async read(path) {
		if (!(path in this.files)) {
			throw new Error(`Not found: ${path}`);
		}
		return this.files[path];
	}
}

function validSettings(calendarViews) {
	return JSON.stringify({
		confirmBeforeCreate: true,
		globalSourceIndicatorHeight: 8,
		globalDayCellMinHeight: 22,
		highlightWeekends: true,
		holidayCountry: '',
		language: 'en',
		weekStart: 'monday',
		calendarViews,
	});
}

function fakeView(overrides = {}) {
	return {
		id: 'view-1',
		name: 'Diary',
		categories: [{ id: 'category-1', name: 'Diary', color: '#4a9eff' }],
		sources: [
			{
				id: 'source-1',
				categoryId: 'category-1',
				name: 'Diary',
				pathTemplate: 'daily/{YYYY-MM-DD}',
				color: '#4a9eff',
				template: 'template/daily.md',
			},
		],
		weeklySources: [
			{
				id: 'weekly-1',
				categoryId: 'category-1',
				name: 'Diary',
				pathTemplate: 'weekly/{GGGG}-W{WW}',
				color: '#4a9eff',
			},
		],
		monthlySources: [
			{
				id: 'monthly-1',
				categoryId: 'category-1',
				name: 'Diary',
				pathTemplate: 'monthly/{YYYY}-{MM}',
				color: '#4a9eff',
			},
		],
		...overrides,
	};
}

test('prefixes a path template with the nested vault path', () => {
	assert.equal(prefixPath('SubVault', 'daily/{YYYY}/{MM}'), 'SubVault/daily/{YYYY}/{MM}');
});

test('derives the plugin folder name from the manifest dir', () => {
	assert.equal(getPluginFolderName({ id: 'co-notes', dir: '.obsidian/plugins/co-notes' }), 'co-notes');
	assert.equal(getPluginFolderName({ id: 'co-notes', dir: 'co-notes' }), 'co-notes');
	assert.equal(getPluginFolderName({ id: 'co-notes', dir: undefined }), 'co-notes');
	assert.equal(getPluginFolderName({ id: 'co-notes', dir: '.obsidian/plugins/my-custom-folder' }), 'my-custom-folder');
});

test('strips leading and trailing slashes when prefixing', () => {
	assert.equal(prefixPath('SubVault', '/daily/{YYYY}'), 'SubVault/daily/{YYYY}');
	assert.equal(prefixPath('SubVault', 'daily/{YYYY}/'), 'SubVault/daily/{YYYY}');
});

test('returns the vault path when the template is empty', () => {
	assert.equal(prefixPath('SubVault', '///'), 'SubVault');
});

test('finds nested vaults and skips hidden and ignored folders', async () => {
	const adapter = new FakeAdapter(
		{
			'': { folders: ['Daily', 'Projects', 'node_modules', '.obsidian', '.git'], files: [] },
			Daily: { folders: [], files: [] },
			Projects: { folders: ['.obsidian', 'Sub'], files: [] },
			'Projects/.obsidian': { folders: [], files: [] },
			'Projects/Sub': { folders: [], files: [] },
			node_modules: { folders: ['pkg'], files: [] },
		},
		{},
	);

	const vaults = await findNestedVaults(adapter, 'co-notes', '.obsidian');
	assert.deepEqual(vaults, [
		{
			path: 'Projects',
			name: 'Projects',
			configPath: 'Projects/.obsidian/plugins/co-notes/data.json',
		},
	]);
});

test('loads and rewrites a nested vault config to point into that vault', async () => {
	const adapter = new FakeAdapter(
		{ '': { folders: ['SubVault'], files: [] }, SubVault: { folders: ['.obsidian'], files: [] }, 'SubVault/.obsidian': { folders: [], files: [] } },
		{
			'SubVault/.obsidian/plugins/co-notes/data.json': validSettings([fakeView()]),
		},
	);

	const [vault] = await findNestedVaults(adapter, 'co-notes', '.obsidian');
	const views = await loadNestedVaultViews(adapter, vault);

	assert.equal(views.length, 1);
	assert.equal(views[0].name, 'Diary');
	assert.equal(views[0].sources[0].pathTemplate, 'SubVault/daily/{YYYY-MM-DD}');
	assert.equal(views[0].sources[0].template, 'SubVault/template/daily.md');
	assert.equal(views[0].weeklySources[0].pathTemplate, 'SubVault/weekly/{GGGG}-W{WW}');
	assert.equal(views[0].monthlySources[0].pathTemplate, 'SubVault/monthly/{YYYY}-{MM}');
});

test('rejects a nested vault without a valid Co Notes config', async () => {
	const adapter = new FakeAdapter(
		{ '': { folders: ['SubVault'], files: [] }, SubVault: { folders: ['.obsidian'], files: [] }, 'SubVault/.obsidian': { folders: [], files: [] } },
		{
			'SubVault/.obsidian/plugins/co-notes/data.json': 'not json',
		},
	);

	const [vault] = await findNestedVaults(adapter, 'co-notes', '.obsidian');
	await assert.rejects(() => loadNestedVaultViews(adapter, vault));
});

test('importCalendarView assigns a fresh id and keeps categories intact', () => {
	const view = fakeView();
	const imported = importCalendarView('SubVault', view);

	assert.notEqual(imported.id, view.id);
	assert.equal(imported.categories[0].id, 'category-1');
	assert.equal(imported.sources[0].categoryId, 'category-1');
	assert.equal(imported.sources[0].color, '#4a9eff');
});

test('prefixCalendarView rewrites paths but keeps id and name', () => {
	const view = fakeView();
	const prefixed = prefixCalendarView('SubVault', view);

	assert.equal(prefixed.id, view.id);
	assert.equal(prefixed.name, view.name);
	assert.equal(prefixed.sources[0].pathTemplate, 'SubVault/daily/{YYYY-MM-DD}');
});

test('loadNestedVaultSourceViews returns raw (unprefixed) views', async () => {
	const adapter = new FakeAdapter(
		{ '': { folders: ['SubVault'], files: [] }, SubVault: { folders: ['.obsidian'], files: [] }, 'SubVault/.obsidian': { folders: [], files: [] } },
		{
			'SubVault/.obsidian/plugins/co-notes/data.json': validSettings([fakeView()]),
		},
	);

	const [vault] = await findNestedVaults(adapter, 'co-notes', '.obsidian');
	const views = await loadNestedVaultSourceViews(adapter, vault);

	assert.equal(views.length, 1);
	assert.equal(views[0].id, 'view-1');
	assert.equal(views[0].sources[0].pathTemplate, 'daily/{YYYY-MM-DD}');
});

test('createReferenceView builds a live link with no local sources', () => {
	const view = fakeView();
	const linked = createReferenceView('SubVault', view);

	assert.deepEqual(linked.reference, { vaultPath: 'SubVault', sourceViewId: 'view-1' });
	assert.equal(linked.name, 'Diary');
	assert.deepEqual(linked.sources, []);
	assert.notEqual(linked.id, view.id);
});
