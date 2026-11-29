import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { after, before, test } from 'node:test';
import { build } from 'esbuild';

let tempDir;
let ReferenceService;

before(async () => {
	tempDir = await mkdtemp(join(tmpdir(), 'co-notes-references-'));
	const outfile = join(tempDir, 'references.mjs');

	await build({
		entryPoints: ['src/utils/references.ts'],
		bundle: true,
		format: 'esm',
		platform: 'node',
		outfile,
	});

	({ ReferenceService } = await import(pathToFileURL(outfile).href));
});

after(async () => {
	await rm(tempDir, { recursive: true, force: true });
});

class FakeAdapter {
	constructor(files, stats) {
		this.files = files;
		this.stats = stats;
		this.reads = 0;
		this.writes = {};
	}

	async read(path) {
		this.reads += 1;
		if (!(path in this.files)) {
			throw new Error(`Not found: ${path}`);
		}
		return this.files[path];
	}

	async stat(path) {
		if (!(path in this.stats)) {
			return null;
		}
		return { type: 'file', mtime: this.stats[path], ctime: 0, size: 0 };
	}

	async write(path, data) {
		this.writes[path] = data;
	}
}

const DATA_PATH = 'SubVault/.obsidian/plugins/co-notes/data.json';

function sourceSettings(name = 'Diary', pathTemplate = 'daily/{YYYY-MM-DD}') {
	return JSON.stringify({
		confirmBeforeCreate: true,
		globalSourceIndicatorHeight: 8,
		globalDayCellMinHeight: 22,
		highlightWeekends: true,
		holidayCountry: '',
		language: 'en',
		weekStart: 'monday',
		calendarViews: [
			{
				id: 'view-1',
				name,
				categories: [{ id: 'c1', name, color: '#4a9eff' }],
				sources: [
					{ id: 's1', categoryId: 'c1', name, pathTemplate, color: '#4a9eff' },
				],
			},
		],
	});
}

function refView(overrides = {}) {
	return {
		id: 'linked-1',
		name: 'Linked',
		sources: [],
		reference: { vaultPath: 'SubVault', sourceViewId: 'view-1' },
		...overrides,
	};
}

test('returns non-reference views unchanged', async () => {
	const service = new ReferenceService(new FakeAdapter({}, {}), 'co-notes', '.obsidian');
	const view = { id: 'plain', name: 'Plain', sources: [] };
	assert.equal(await service.resolve(view), view);
});

test('resolves a reference into a prefixed concrete view', async () => {
	const adapter = new FakeAdapter(
		{ [DATA_PATH]: sourceSettings() },
		{ [DATA_PATH]: 100 },
	);
	const service = new ReferenceService(adapter, 'co-notes', '.obsidian');

	const resolved = await service.resolve(refView());

	assert.equal(resolved.id, 'linked-1');
	assert.equal(resolved.name, 'Linked');
	assert.equal(resolved.sources[0].pathTemplate, 'SubVault/daily/{YYYY-MM-DD}');
	assert.equal(resolved.reference, undefined);
});

test('caches by mtime and re-reads only when the file changes', async () => {
	const adapter = new FakeAdapter(
		{ [DATA_PATH]: sourceSettings() },
		{ [DATA_PATH]: 100 },
	);
	const service = new ReferenceService(adapter, 'co-notes', '.obsidian');

	await service.resolve(refView());
	await service.resolve(refView());
	assert.equal(adapter.reads, 1);

	adapter.stats[DATA_PATH] = 200;
	adapter.files[DATA_PATH] = sourceSettings('Diary', 'renamed/{YYYY-MM-DD}');
	const resolved = await service.resolve(refView());
	assert.equal(adapter.reads, 2);
	assert.equal(resolved.sources[0].pathTemplate, 'SubVault/renamed/{YYYY-MM-DD}');
});

test('returns null when the source view no longer exists', async () => {
	const adapter = new FakeAdapter(
		{ [DATA_PATH]: sourceSettings() },
		{ [DATA_PATH]: 100 },
	);
	const service = new ReferenceService(adapter, 'co-notes', '.obsidian');

	const resolved = await service.resolve(refView({ reference: { vaultPath: 'SubVault', sourceViewId: 'gone' } }));
	assert.equal(resolved, null);
});

test('returns null when the nested vault config is missing', async () => {
	const service = new ReferenceService(new FakeAdapter({}, {}), 'co-notes', '.obsidian');
	assert.equal(await service.resolve(refView()), null);
});

test('hasChanged reports only after a change from the cached mtime', async () => {
	const adapter = new FakeAdapter(
		{ [DATA_PATH]: sourceSettings() },
		{ [DATA_PATH]: 100 },
	);
	const service = new ReferenceService(adapter, 'co-notes', '.obsidian');

	assert.equal(await service.hasChanged(refView()), false);
	await service.resolve(refView());
	assert.equal(await service.hasChanged(refView()), false);

	adapter.stats[DATA_PATH] = 200;
	assert.equal(await service.hasChanged(refView()), true);
});

test('loadSourceView returns the raw (unprefixed) source view', async () => {
	const adapter = new FakeAdapter(
		{ [DATA_PATH]: sourceSettings() },
		{ [DATA_PATH]: 100 },
	);
	const service = new ReferenceService(adapter, 'co-notes', '.obsidian');

	const source = await service.loadSourceView({ vaultPath: 'SubVault', sourceViewId: 'view-1' });

	assert.equal(source.id, 'view-1');
	assert.equal(source.name, 'Diary');
	assert.equal(source.sources[0].pathTemplate, 'daily/{YYYY-MM-DD}');
});

test('writeSourceView replaces the source view and keeps other fields', async () => {
	const adapter = new FakeAdapter(
		{ [DATA_PATH]: sourceSettings() },
		{ [DATA_PATH]: 100 },
	);
	const service = new ReferenceService(adapter, 'co-notes', '.obsidian');

	const source = await service.loadSourceView({ vaultPath: 'SubVault', sourceViewId: 'view-1' });
	source.name = 'Renamed';
	source.sources.push({
		id: 's2',
		categoryId: 'c1',
		name: 'Renamed',
		pathTemplate: 'notes/{YYYY-MM-DD}',
		color: '#51cf66',
	});

	await service.writeSourceView({ vaultPath: 'SubVault', sourceViewId: 'view-1' }, source);

	const written = JSON.parse(adapter.writes[DATA_PATH]);
	assert.equal(written.calendarViews[0].name, 'Renamed');
	assert.equal(written.calendarViews[0].sources.length, 2);
	assert.equal(written.calendarViews[0].sources[1].pathTemplate, 'notes/{YYYY-MM-DD}');
	// Top-level settings are preserved
	assert.equal(written.confirmBeforeCreate, true);
	assert.equal(written.globalSourceIndicatorHeight, 8);
});
