/**
 * In-memory teaching model. No HTTP, LLM, real payments, persistence, or concurrency.
 * A copy-and-swap commit makes local atomicity visible; use real DB transactions
 * and durable uniqueness constraints in a service.
 */
import { pathToFileURL } from 'node:url';

const VERSION = 'inventory.v1';
const clone = value => structuredClone(value);
const validString = (value, max = 64) =>
  typeof value === 'string' && value.trim().length > 0 && value.length <= max;

function failure(code, status, nextAction, agentRunId, detail) {
  return {
    data: null,
    error: { code, status, retryable: false, nextAction, detail },
    meta: { agentRunId: validString(agentRunId) ? agentRunId : 'unavailable', schemaVersion: VERSION },
  };
}

function result(reservation) {
  const nextAction = reservation.status === 'CONFIRMED' ? 'STOP'
    : reservation.status === 'RELEASED' ? 'SHOW_ALTERNATIVES'
    : reservation.paymentOutcome === 'UNKNOWN' ? 'CHECK_PAYMENT_STATUS'
    : 'AUTHORIZE_PAYMENT';
  return {
    data: {
      reservationId: reservation.id,
      status: reservation.status,
      paymentOutcome: reservation.paymentOutcome,
      nextAction,
    },
    error: null,
    meta: { agentRunId: reservation.agentRunId, schemaVersion: VERSION },
  };
}

function appendEvent(state, reservation, type) {
  state.outbox.push({
    id: `evt-${state.nextEvent++}`,
    type,
    tenantId: reservation.tenantId,
    reservationId: reservation.id,
    agentRunId: reservation.agentRunId,
    published: false,
  });
}

export class DreamMart {
  #state;

  constructor(stock = { 'SHOE-RED': 5 }) {
    if (Object.values(stock).some(n => !Number.isSafeInteger(n) || n < 0)) {
      throw new TypeError('Stock must contain nonnegative safe integers.');
    }
    this.#state = {
      stock: new Map(Object.entries(stock)), reservations: new Map(),
      keys: new Map(), outbox: [], nextReservation: 1, nextEvent: 1,
    };
  }

  snapshot() { return clone(this.#state); }

  reserve(input, { failBeforeCommit = false } = {}) {
    const fields = ['tenantId', 'cartId', 'sku', 'quantity', 'idempotencyKey', 'agentRunId'];
    const run = input?.agentRunId;
    if (!input || typeof input !== 'object' || Array.isArray(input)
      || Object.keys(input).some(key => !fields.includes(key))
      || fields.filter(key => key !== 'quantity').some(key =>
        !validString(input[key], key === 'idempotencyKey' ? 128 : 64))
      || !Number.isSafeInteger(input.quantity) || input.quantity < 1 || input.quantity > 100) {
      return failure('INVALID_INPUT', 422, 'FIX_INPUT', run, 'Provide the documented fields and quantity 1..100.');
    }

    // In a real API, tenantId comes from verified auth, not a model argument.
    const key = JSON.stringify([input.tenantId, 'reserveInventoryForCart', input.idempotencyKey]);
    const intent = JSON.stringify([input.cartId, input.sku, input.quantity]);
    const prior = this.#state.keys.get(key);
    if (prior) {
      return prior.intent === intent ? clone(prior.response)
        : failure('IDEMPOTENCY_CONFLICT', 409, 'REVIEW_INTENT', run,
          'This key is already bound to different business inputs.');
    }
    if (!this.#state.stock.has(input.sku)) {
      return failure('UNKNOWN_SKU', 422, 'FIX_INPUT', run, 'The SKU does not exist.');
    }
    if (this.#state.stock.get(input.sku) < input.quantity) {
      return failure('OUT_OF_STOCK', 409, 'SHOW_ALTERNATIVES', run, 'Insufficient available inventory.');
    }

    const draft = clone(this.#state);
    const reservation = {
      id: `res-${draft.nextReservation++}`, tenantId: input.tenantId,
      cartId: input.cartId, sku: input.sku, quantity: input.quantity,
      agentRunId: input.agentRunId, status: 'HELD', paymentOutcome: 'PENDING',
    };
    draft.stock.set(input.sku, draft.stock.get(input.sku) - input.quantity);
    draft.reservations.set(reservation.id, reservation);
    appendEvent(draft, reservation, 'InventoryReserved');
    const response = result(reservation);
    draft.keys.set(key, { intent, response: clone(response) });
    if (failBeforeCommit) throw new Error('Injected failure before local commit');
    this.#state = draft;
    return response;
  }

  getStatus(tenantId, reservationId) {
    const reservation = this.#state.reservations.get(reservationId);
    if (!reservation || reservation.tenantId !== tenantId) {
      return failure('NOT_FOUND', 404, 'REVIEW_INTENT', 'unavailable', 'Reservation not found.');
    }
    return result(reservation);
  }

  // Trusted provider-result simulation, not an agent-accessible payment tool.
  resolvePayment(tenantId, reservationId, outcome) {
    const current = this.getStatus(tenantId, reservationId);
    if (current.error) return current;
    if (!['AUTHORIZED', 'DECLINED', 'UNKNOWN'].includes(outcome)) {
      return failure('INVALID_INPUT', 422, 'FIX_INPUT', current.meta.agentRunId, 'Unknown payment outcome.');
    }
    if (current.data.paymentOutcome === outcome) return current;
    if (current.data.status !== 'HELD') {
      return failure('TERMINAL_CONFLICT', 409, 'ESCALATE', current.meta.agentRunId,
        'Contradictory result for a terminal reservation requires reconciliation.');
    }

    const draft = clone(this.#state);
    const reservation = draft.reservations.get(reservationId);
    reservation.paymentOutcome = outcome;
    if (outcome === 'DECLINED') {
      reservation.status = 'RELEASED';
      draft.stock.set(reservation.sku, draft.stock.get(reservation.sku) + reservation.quantity);
      appendEvent(draft, reservation, 'InventoryReleased');
    } else if (outcome === 'AUTHORIZED') {
      reservation.status = 'CONFIRMED';
      appendEvent(draft, reservation, 'CheckoutConfirmed');
    } else {
      // An unknown result must not release a potentially paid-for reservation.
      appendEvent(draft, reservation, 'PaymentOutcomeUnknown');
    }
    this.#state = draft;
    return result(reservation);
  }

  publishPending(consume, { failAfterDelivery = false } = {}) {
    let deliveries = 0;
    for (const pending of this.#state.outbox.filter(event => !event.published)) {
      consume(clone(pending));
      deliveries++;
      if (failAfterDelivery) throw new Error('Injected relay failure after delivery, before acknowledgement');
      const draft = clone(this.#state);
      draft.outbox.find(event => event.id === pending.id).published = true;
      this.#state = draft;
    }
    return deliveries;
  }
}

export class InboxConsumer {
  #state = { seen: new Set(), effects: [] };

  accept(event, { failBeforeCommit = false } = {}) {
    if (this.#state.seen.has(event.id)) return false;
    const draft = clone(this.#state);
    draft.seen.add(event.id);
    draft.effects.push({ eventId: event.id, type: event.type, reservationId: event.reservationId });
    if (failBeforeCommit) throw new Error('Injected consumer failure before local commit');
    this.#state = draft;
    return true;
  }

  snapshot() { return clone(this.#state); }
}

export const exampleRequest = (overrides = {}) => ({
  tenantId: 'dreammart', cartId: 'cart-101', sku: 'SHOE-RED', quantity: 1,
  idempotencyKey: 'reserve-cart-101-v1', agentRunId: 'run-101', ...overrides,
});

export function runDemo() {
  const shop = new DreamMart();
  const consumer = new InboxConsumer();
  const request = exampleRequest();
  const first = shop.reserve(request);
  const duplicate = shop.reserve(request);
  console.log('1. Duplicate request:', JSON.stringify({
    sameResponse: JSON.stringify(first) === JSON.stringify(duplicate),
    reservations: shop.snapshot().reservations.size,
    stockRemaining: shop.snapshot().stock.get('SHOE-RED'),
  }));
  console.log('2. Changed intent:', shop.reserve({ ...request, quantity: 2 }).error.code);
  try { shop.publishPending(event => consumer.accept(event), { failAfterDelivery: true }); }
  catch (error) { console.log('3. Simulated relay failure:', error.message); }
  const redelivered = shop.publishPending(event => consumer.accept(event));
  console.log('   Recovery:', JSON.stringify({ redelivered, effectsApplied: consumer.snapshot().effects.length }));
  const declined = shop.resolvePayment('dreammart', first.data.reservationId, 'DECLINED');
  shop.resolvePayment('dreammart', first.data.reservationId, 'DECLINED');
  console.log('4. Declined payment:', JSON.stringify({
    status: declined.data.status, stockRestored: shop.snapshot().stock.get('SHOE-RED'),
  }));
  const second = shop.reserve(exampleRequest({ cartId: 'cart-102', idempotencyKey: 'reserve-cart-102-v1' }));
  const unknown = shop.resolvePayment('dreammart', second.data.reservationId, 'UNKNOWN');
  console.log('5. Unknown payment:', JSON.stringify(unknown.data));
  console.log('   Reconciled:', shop.resolvePayment('dreammart', second.data.reservationId, 'AUTHORIZED').data.status);
  console.log('\nTeaching model only: all state is in memory; no real payment or service calls.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) runDemo();
