const EventEmitter = require('events');

/**
 * Custom EventEmitter for parcel lifecycle domain events.
 * Exported as a single shared singleton instance.
 */
class ParcelEventEmitter extends EventEmitter {}

module.exports = new ParcelEventEmitter();
