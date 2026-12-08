const parcelEvents = require('../events/parcelEvents');

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

parcelEvents.on('parcel-booked', async (payload) => {
  try {
    const { trackingId, destinationCity, customerEmail } = payload || {};
    console.log(
      `[NOTIFY] start [${new Date().toISOString()}] Sending SMS for ${trackingId} -> ${destinationCity} (${customerEmail})`
    );
    await delay(2000);
    console.log(
      `[NOTIFY] done  [${new Date().toISOString()}] SMS notification sent for ${trackingId} (${customerEmail})`
    );
  } catch (err) {
    console.error(`[NOTIFY] error [${new Date().toISOString()}]:`, err.message);
  }
});

module.exports = parcelEvents;
