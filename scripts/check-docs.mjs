// Focused offline checks, not a full OpenAPI conformance validator.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
function walk(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    if (['.git', 'node_modules'].includes(entry.name)) return [];
    const path = join(directory, entry.name);
    return entry.isDirectory() ? walk(path) : [path];
  });
}

let links = 0;
for (const file of walk(root).filter(path => path.endsWith('.md'))) {
  const markdown = readFileSync(file, 'utf8');
  const targets = [
    ...[...markdown.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)].map(match => match[1]),
    ...[...markdown.matchAll(/src="([^"]+)"/g)].map(match => match[1]),
  ];
  for (const target of targets) {
    if (/^(https?:|mailto:|#)/.test(target)) continue;
    const path = decodeURIComponent(target.split('#')[0]);
    assert.ok(existsSync(resolve(dirname(file), path)), `Broken local link: ${file} -> ${target}`);
    links++;
  }
}

const spec = JSON.parse(readFileSync(join(root, 'api/openapi.json'), 'utf8'));
assert.equal(spec.openapi, '3.1.0');
const operationIds = [];
for (const path of Object.values(spec.paths)) {
  for (const [method, operation] of Object.entries(path)) {
    if (!['get', 'post', 'put', 'patch', 'delete'].includes(method)) continue;
    assert.ok(operation.operationId, `Missing operationId for ${method}`);
    assert.ok(Object.keys(operation.responses).length > 0, 'Missing responses');
    operationIds.push(operation.operationId);
  }
}
assert.equal(new Set(operationIds).size, operationIds.length, 'Duplicate operationId');
assert.deepEqual(operationIds.sort(), ['getInventoryReservationStatus', 'reserveInventoryForCart']);
const post = spec.paths['/v1/reservations'].post;
assert.ok(post.parameters.some(parameter => parameter.name === 'Idempotency-Key' && parameter.required));
assert.equal(spec.components.schemas.ReservationRequest.additionalProperties, false);
assert.ok(!('tenantId' in spec.components.schemas.ReservationRequest.properties));
assert.ok(spec.security.some(requirement => 'bearerAuth' in requirement));

let references = 0;
function check(value) {
  if (!value || typeof value !== 'object') return;
  if ('$ref' in value) {
    assert.ok(value.$ref.startsWith('#/'), 'Only local references are expected');
    const parts = value.$ref.slice(2).split('/').map(part => part.replaceAll('~1', '/').replaceAll('~0', '~'));
    assert.ok(parts.reduce((node, part) => node?.[part], spec), `Unresolved reference ${value.$ref}`);
    references++;
  }
  if (value.type === 'object' && value.properties) {
    assert.equal(value.additionalProperties, false, 'Contract objects must reject unexpected fields');
    for (const key of value.required ?? []) assert.ok(key in value.properties, `Missing required property ${key}`);
  }
  Object.values(value).forEach(check);
}
check(spec);
console.log(`Passed: ${links} local file links, ${operationIds.length} operations, ${references} schema references.`);
console.log('Scope: local file targets and selected contract structure; external URLs and full OpenAPI conformance are not checked.');
