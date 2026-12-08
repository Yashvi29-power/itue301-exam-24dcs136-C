const ALLOWED_SERVICE_TYPES = ['standard', 'express'];

/**
 * Pre-database input validator for POST /api/v1/parcels.
 * Checks destinationCity, weightKg, and serviceType before any DB call.
 */
const validateParcel = (req, res, next) => {
  const { destinationCity, weightKg, serviceType, originHubId } = req.body;

  if (!originHubId || typeof originHubId !== 'string' || originHubId.trim() === '') {
    return res.status(400).json({
      success: false,
      message: 'Validation failed: originHubId is required',
    });
  }

  if (typeof destinationCity !== 'string' || destinationCity.trim().length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed: destinationCity must be a non-empty string',
    });
  }

  if (typeof weightKg !== 'number' || Number.isNaN(weightKg) || !Number.isFinite(weightKg)) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed: weightKg must be a valid number',
    });
  }

  if (serviceType !== undefined && !ALLOWED_SERVICE_TYPES.includes(serviceType)) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed: serviceType must be either "standard" or "express"',
    });
  }

  return next();
};

module.exports = validateParcel;
