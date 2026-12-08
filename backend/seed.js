require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const connectDB = require('./config/db');
const Hub = require('./models/Hub');
const Customer = require('./models/Customer');

const seedHubs = [
  {
    name: 'Ahmedabad Central Hub',
    city: 'Ahmedabad',
    pincode: '380001',
    isOperational: true,
  },
  {
    name: 'Surat Diamond Hub',
    city: 'Surat',
    pincode: '395003',
    isOperational: true,
  },
  {
    name: 'Anand University Hub',
    city: 'Anand',
    pincode: '388120',
    isOperational: true,
  },
  {
    name: 'Vadodara Maintenance Hub',
    city: 'Vadodara',
    pincode: '390001',
    isOperational: false,
  },
];

const seedDatabase = async () => {
  try {
    await connectDB();

    const existingHubs = await Hub.countDocuments();
    if (existingHubs === 0) {
      await Hub.insertMany(seedHubs);
      console.log(`[SEED] Inserted ${seedHubs.length} hubs (including 1 non-operational hub).`);
    } else {
      console.log(`[SEED] Hubs already present (${existingHubs}), skipping hub insert.`);
    }

    const agentEmail = 'agent@swiftparcel.in';
    const existingAgent = await Customer.findOne({ email: agentEmail });
    if (!existingAgent) {
      const hashedPassword = await bcrypt.hash('Agent@123', 10);
      await Customer.create({
        name: 'SwiftParcel Agent',
        email: agentEmail,
        password: hashedPassword,
        phone: '9876543210',
        role: 'agent',
      });
      console.log(`[SEED] Created demo agent: ${agentEmail} / Agent@123`);
    } else {
      console.log(`[SEED] Demo agent already exists: ${agentEmail}`);
    }

    const customerEmail = 'customer@swiftparcel.in';
    const existingCustomer = await Customer.findOne({ email: customerEmail });
    if (!existingCustomer) {
      const hashedPassword = await bcrypt.hash('Customer@123', 10);
      await Customer.create({
        name: 'Aarav Patel',
        email: customerEmail,
        password: hashedPassword,
        phone: '9825012345',
        role: 'customer',
      });
      console.log(`[SEED] Created demo customer: ${customerEmail} / Customer@123`);
    } else {
      console.log(`[SEED] Demo customer already exists: ${customerEmail}`);
    }
  } catch (err) {
    console.error('[SEED] Error:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

seedDatabase();
