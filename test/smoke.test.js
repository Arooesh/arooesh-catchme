import test from 'node:test';
import assert from 'node:assert/strict';

test('package metadata matches project name', async () => {
  const pkg = JSON.parse(
    await import('node:fs/promises').then((fs) =>
      fs.readFile(new URL('../package.json', import.meta.url), 'utf8'),
    ),
  );
  assert.equal(pkg.name, 'arooesh-catchme');
  assert.ok(pkg.scripts.dev);
  assert.ok(pkg.scripts.start);
});
