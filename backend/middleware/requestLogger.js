/**
 * Global request logger middleware.
 * Logs [METHOD] [PATH] [STATUS] [RESPONSE-TIME ms] on response finish.
 */
const requestLogger = (req, res, next) => {
  const startTime = process.hrtime.bigint();

  res.on('finish', () => {
    const elapsedNs = process.hrtime.bigint() - startTime;
    const durationMs = (Number(elapsedNs) / 1e6).toFixed(2);
    console.log(`[${req.method}] [${req.originalUrl}] [${res.statusCode}] [${durationMs} ms]`);
  });

  next();
};

module.exports = requestLogger;
