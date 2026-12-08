const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const connectDB = require('./config/db');
const Hub = require('./models/Hub');
const Customer = require('./models/Customer');
const Parcel = require('./models/Parcel');

const seedData = async () => {
  try {
    await connectDB();

    await Hub.deleteMany({});
    await Customer.deleteMany({});
    await Parcel.deleteMany({});

    const hubs = await Hub.insertMany([
      {
        name: 'Ahmedabad Central Dispatch',
        city: 'Ahmedabad',
        pincode: '380001',
        isOperational: true,
      },
      {
        name: 'Vadodara Express Hub',
        city: 'Vadodara',
        pincode: '390001',
        isOperational: true,
      },
      {
        name: 'Surat Diamond Terminal',
        city: 'Surat',
        pincode: '395003',
        isOperational: true,
      },
      {
        name: 'Rajkot Saurashtra Depot (Maintenance)',
        city: 'Rajkot',
        pincode: '360001',
        isOperational: false,
      },
    ]);

    const customerPassword = await bcrypt.hash('Customer@123', 10);
    const agentPassword = await bcrypt.hash('Agent@123', 10);

    const customer = await Customer.create({
      name: 'Yashvi Patel',
      email: 'yashvi@swiftparcel.in',
      password: customerPassword,
      phone: '9876543210',
      role: 'customer',
    });

    // Agent account created directly in MongoDB with role: 'agent'
    const agent = await Customer.create({
      name: 'Rohan Mehta (Agent)',
      email: 'agent@swiftparcel.in',
      password: agentPassword,
      phone: '9825012345',
      role: 'agent',
    });

    await Parcel.insertMany([
      {
        trackingId: 'SP1002018841',
        customerId: customer._id,
        originHubId: hubs[0]._id,
        destinationCity: 'Mumbai',
        weightKg: 2,
        serviceType: 'express',
        charge: 135,
        status: 'booked',
      },
      {
        trackingId: 'SP1002019932',
        customerId: customer._id,
        originHubId: hubs[1]._id,
        destinationCity: 'Pune',
        weightKg: 4.5,
        serviceType: 'standard',
        charge: 140,
        status: 'in-transit',
      },
      {
        trackingId: 'SP1002021104',
        customerId: customer._id,
        originHubId: hubs[2]._id,
        destinationCity: 'Bengaluru',
        weightKg: 1.5,
        serviceType: 'express',
        charge: 120,
        status: 'delivered',
      },
    ]);

    console.log('[SEED] Seeded 4 hubs (1 non-operational), 1 customer, 1 agent, and 3 parcels.');
    console.log(`[SEED] Demo Customer: ${customer.email} / Customer@123`);
    console.log(`[SEED] Demo Agent   : ${agent.email} / Agent@123`);
  } catch (err) {
    console.error('[SEED] Error seeding database:', err);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

seedData();
