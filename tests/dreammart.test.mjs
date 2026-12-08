import test from 'node:test';
import assert from 'node:assert/strict';
import { DreamMart, InboxConsumer, exampleRequest } from '../examples/dreammart.mjs';

test('a duplicate intent reserves once and replays the original response', () => {
  const shop = new DreamMart();
  const first = shop.reserve(exampleRequest());
  assert.deepEqual(shop.reserve(exampleRequest({ agentRunId: 'run-retry' })), first);
  assert.equal(shop.snapshot().reservations.size, 1);
  assert.equal(shop.snapshot().stock.get('SHOE-RED'), 4);
  assert.equal(shop.snapshot().outbox.length, 1);
});

test('changed intent under one key is rejected without side effects', () => {
  const shop = new DreamMart();
  shop.reserve(exampleRequest());
  const before = shop.snapshot();
  const response = shop.reserve(exampleRequest({ quantity: 2 }));
  assert.equal(response.error.code, 'IDEMPOTENCY_CONFLICT');
  assert.equal(response.error.retryable, false);
  assert.deepEqual(shop.snapshot(), before);
});

test('tenant namespaces are isolated and status reads enforce ownership', () => {
  const shop = new DreamMart();
  const first = shop.reserve(exampleRequest());
  const second = shop.reserve(exampleRequest({ tenantId: 'another-tenant' }));
  assert.notEqual(first.data.reservationId, second.data.reservationId);
  assert.equal(shop.getStatus('another-tenant', first.data.reservationId).error.code, 'NOT_FOUND');
  const before = shop.snapshot();
  assert.equal(shop.resolvePayment('another-tenant', first.data.reservationId, 'DECLINED').error.code, 'NOT_FOUND');
  assert.deepEqual(shop.snapshot(), before);
});

test('failure before commit leaves no reservation, key, event, or stock mutation', () => {
  const shop = new DreamMart();
  const before = shop.snapshot();
  assert.throws(() => shop.reserve(exampleRequest(), { failBeforeCommit: true }), /before local commit/);
  assert.deepEqual(shop.snapshot(), before);
  assert.equal(shop.reserve(exampleRequest()).data.reservationId, 'res-1');
});

test('insufficient stock is a nonretryable business rejection', () => {
  const shop = new DreamMart({ 'SHOE-RED': 0 });
  const before = shop.snapshot();
  const response = shop.reserve(exampleRequest());
  assert.equal(response.error.code, 'OUT_OF_STOCK');
  assert.equal(response.error.nextAction, 'SHOW_ALTERNATIVES');
  assert.deepEqual(shop.snapshot(), before);
});

test('sequential distinct intents cannot oversell the available stock', () => {
  const shop = new DreamMart({ 'SHOE-RED': 1 });
  assert.equal(shop.reserve(exampleRequest()).data.status, 'HELD');
  assert.equal(shop.reserve(exampleRequest({ idempotencyKey: 'another-intent' })).error.code, 'OUT_OF_STOCK');
  assert.equal(shop.snapshot().stock.get('SHOE-RED'), 0);
});

test('invalid or unexpected inputs do not mutate state', () => {
  const shop = new DreamMart();
  const before = shop.snapshot();
  for (const input of [null, [], exampleRequest({ quantity: 0 }), exampleRequest({ quantity: 1.5 }),
    exampleRequest({ quantity: 101 }), exampleRequest({ idempotencyKey: '' }),
    exampleRequest({ extra: true }), exampleRequest({ sku: 'MISSING' })]) {
    assert.ok(shop.reserve(input).error);
    assert.deepEqual(shop.snapshot(), before);
  }
});

test('relay redelivery after lost acknowledgement applies a consumer effect once', () => {
  const shop = new DreamMart();
  const consumer = new InboxConsumer();
  shop.reserve(exampleRequest());
  assert.throws(() => shop.publishPending(event => consumer.accept(event), { failAfterDelivery: true }), /after delivery/);
  assert.equal(shop.snapshot().outbox[0].published, false);
  assert.equal(consumer.snapshot().effects.length, 1);
  assert.equal(shop.publishPending(event => consumer.accept(event)), 1);
  assert.equal(consumer.snapshot().effects.length, 1);
  assert.equal(shop.publishPending(event => consumer.accept(event)), 0);
});

test('consumer failure commits neither dedupe receipt nor effect', () => {
  const shop = new DreamMart();
  const consumer = new InboxConsumer();
  shop.reserve(exampleRequest());
  assert.throws(() => shop.publishPending(event => consumer.accept(event, { failBeforeCommit: true })), /before local commit/);
  assert.equal(consumer.snapshot().seen.size, 0);
  assert.equal(consumer.snapshot().effects.length, 0);
  assert.equal(shop.snapshot().outbox[0].published, false);
  shop.publishPending(event => consumer.accept(event));
  assert.equal(consumer.snapshot().effects.length, 1);
});

test('repeated verified declines release inventory exactly once in this model', () => {
  const shop = new DreamMart();
  const id = shop.reserve(exampleRequest()).data.reservationId;
  const first = shop.resolvePayment('dreammart', id, 'DECLINED');
  assert.deepEqual(shop.resolvePayment('dreammart', id, 'DECLINED'), first);
  assert.equal(first.data.status, 'RELEASED');
  assert.equal(shop.snapshot().stock.get('SHOE-RED'), 5);
  assert.equal(shop.snapshot().outbox.filter(event => event.type === 'InventoryReleased').length, 1);
});

test('unknown payment preserves the hold until a verified result arrives', () => {
  const shop = new DreamMart();
  const id = shop.reserve(exampleRequest()).data.reservationId;
  const pending = shop.resolvePayment('dreammart', id, 'UNKNOWN');
  assert.equal(pending.data.status, 'HELD');
  assert.equal(pending.data.nextAction, 'CHECK_PAYMENT_STATUS');
  assert.equal(shop.snapshot().stock.get('SHOE-RED'), 4);
  shop.resolvePayment('dreammart', id, 'UNKNOWN');
  assert.equal(shop.snapshot().outbox.length, 2);
  assert.equal(shop.resolvePayment('dreammart', id, 'AUTHORIZED').data.status, 'CONFIRMED');
  assert.equal(shop.snapshot().stock.get('SHOE-RED'), 4);
});

test('unknown payment can reconcile to a verified decline', () => {
  const shop = new DreamMart();
  const id = shop.reserve(exampleRequest()).data.reservationId;
  shop.resolvePayment('dreammart', id, 'UNKNOWN');
  assert.equal(shop.resolvePayment('dreammart', id, 'DECLINED').data.status, 'RELEASED');
  assert.equal(shop.snapshot().stock.get('SHOE-RED'), 5);
});

test('contradictory terminal results require escalation without mutation', () => {
  const shop = new DreamMart();
  const id = shop.reserve(exampleRequest()).data.reservationId;
  shop.resolvePayment('dreammart', id, 'AUTHORIZED');
  const before = shop.snapshot();
  assert.equal(shop.resolvePayment('dreammart', id, 'DECLINED').error.nextAction, 'ESCALATE');
  assert.deepEqual(shop.snapshot(), before);
});

test('replay preserves the original response; status reports later progress', () => {
  const shop = new DreamMart();
  const request = exampleRequest();
  const original = shop.reserve(request);
  shop.resolvePayment('dreammart', original.data.reservationId, 'AUTHORIZED');
  assert.deepEqual(shop.reserve(request), original);
  assert.equal(shop.getStatus('dreammart', original.data.reservationId).data.status, 'CONFIRMED');
});

test('callers cannot mutate committed state through returned objects', () => {
  const shop = new DreamMart();
  const response = shop.reserve(exampleRequest());
  response.data.status = 'RELEASED';
  shop.snapshot().stock.set('SHOE-RED', 900);
  assert.equal(shop.reserve(exampleRequest()).data.status, 'HELD');
  assert.equal(shop.snapshot().stock.get('SHOE-RED'), 4);
});
