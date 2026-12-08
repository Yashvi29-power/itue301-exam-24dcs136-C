const express = require('express');
const Parcel = require('../models/Parcel');
const Hub = require('../models/Hub');
const Customer = require('../models/Customer');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateParcel = require('../middleware/validateParcel');
const parcelEvents = require('../events/parcelEvents');

const router = express.Router();

const FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

/**
 * Computes parcel shipping charge using scenario rules:
 * charge = ₹50 + ₹20 * weightKg; multiply by 1.5 for express; round to nearest rupee.
 */
const calculateCharge = (weightKg, serviceType) => {
  const base = 50 + 20 * weightKg;
  const total = serviceType === 'express' ? base * 1.5 : base;
  return Math.round(total);
};

/**
 * Generates a unique SwiftParcel tracking ID (e.g. SP8472914032).
 */
const generateTrackingId = () => {
  const tsPart = Date.now().toString().slice(-6);
  const randPart = Math.floor(1000 + Math.random() * 9000);
  return `SP${tsPart}${randPart}`;
};

/**
 * POST /api/v1/parcels
 * Customer only: Validates body, checks hub operational status, computes charge server-side,
 * saves parcel, emits async 'parcel-booked' event, and returns 201 immediately.
 */
router.post('/', authGuard, authorize('customer'), validateParcel, async (req, res, next) => {
  try {
    const { originHubId, destinationCity, weightKg, serviceType = 'standard' } = req.body;

    const hub = await Hub.findById(originHubId);
    if (!hub || !hub.isOperational) {
      return res.status(400).json({
        success: false,
        message: 'Selected origin hub does not exist or is not operational',
      });
    }

    const computedCharge = calculateCharge(weightKg, serviceType);
    const trackingId = generateTrackingId();

    const parcel = await Parcel.create({
      trackingId,
      customerId: req.user.id,
      originHubId,
      destinationCity: destinationCity.trim(),
      weightKg,
      serviceType,
      charge: computedCharge,
      status: 'booked',
    });

    const customer = await Customer.findById(req.user.id).select('email').lean();
    parcelEvents.emit('parcel-booked', {
      trackingId: parcel.trackingId,
      destinationCity: parcel.destinationCity,
      email: customer ? customer.email : 'customer@swiftparcel.in',
    });

    const populatedParcel = await Parcel.findById(parcel._id).populate('originHubId', 'name city');

    return res.status(201).json({
      success: true,
      message: 'Parcel booked successfully',
      parcel: populatedParcel,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/v1/parcels/my
 * Customer only: Lists logged-in customer's parcels sorted newest first.
 */
router.get('/my', authGuard, authorize('customer'), async (req, res, next) => {
  try {
    const parcels = await Parcel.find({ customerId: req.user.id })
      .sort({ createdAt: -1 })
      .populate('originHubId', 'name city');

    return res.status(200).json({
      success: true,
      parcels,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/v1/parcels
 * Agent / Admin: Lists all parcels for dispatch operations in AgentPanel.
 */
router.get('/', authGuard, authorize('agent', 'admin'), async (req, res, next) => {
  try {
    const parcels = await Parcel.find()
      .sort({ createdAt: -1 })
      .populate('originHubId', 'name city')
      .populate('customerId', 'name email');

    return res.status(200).json({
      success: true,
      parcels,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * PATCH /api/v1/parcels/:id/cancel
 * Owner only: Cancels parcel if caller is owner (403 otherwise) and status is 'booked' (400 otherwise).
 */
router.patch('/:id/cancel', authGuard, async (req, res, next) => {
  try {
    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found',
      });
    }

    if (parcel.customerId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can only cancel your own parcels',
      });
    }

    if (parcel.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel parcel in "${parcel.status}" status. Only "booked" parcels can be cancelled.`,
      });
    }

    parcel.status = 'cancelled';
    await parcel.save();
    await parcel.populate('originHubId', 'name city');

    return res.status(200).json({
      success: true,
      message: 'Parcel cancelled successfully',
      parcel,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * PATCH /api/v1/parcels/:id/status
 * Agent only: Advances parcel status strictly forward along FLOW.
 */
router.patch('/:id/status', authGuard, authorize('agent'), async (req, res, next) => {
  try {
    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found',
      });
    }

    const currentIndex = FLOW.indexOf(parcel.status);
    if (currentIndex === -1 || currentIndex === FLOW.length - 1) {
      return res.status(400).json({
        success: false,
        message: `Parcel in "${parcel.status}" status cannot be advanced further`,
      });
    }

    const { status } = req.body;
    const nextIndex = FLOW.indexOf(status);

    if (nextIndex !== currentIndex + 1) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from "${parcel.status}" to "${status}". Next allowed status is "${FLOW[currentIndex + 1]}".`,
      });
    }

    parcel.status = FLOW[nextIndex];
    await parcel.save();
    await parcel.populate('originHubId', 'name city');

    return res.status(200).json({
      success: true,
      message: `Parcel status updated to "${parcel.status}"`,
      parcel,
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
