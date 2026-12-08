const parcelEvents = require('../events/parcelEvents');

/**
 * Registers background listeners for parcel lifecycle events.
 * Simulates an asynchronous 2-second SMS notification without blocking the HTTP response.
 */
parcelEvents.on('parcel-booked', async ({ trackingId, destinationCity, email }) => {
  try {
    const startTs = new Date().toISOString();
    console.log(
      `[NOTIFY] start | ${startTs} | Preparing SMS for ${email} | Tracking: ${trackingId} -> ${destinationCity}`
    );

    await new Promise((resolve) => setTimeout(resolve, 2000));

    const doneTs = new Date().toISOString();
    console.log(
      `[NOTIFY] done  | ${doneTs} | SMS dispatched to ${email} | Tracking: ${trackingId}`
    );
  } catch (err) {
    console.error(`[NOTIFY] error | Failed notification for ${trackingId}:`, err.message);
  }
});

module.exports = parcelEvents;
