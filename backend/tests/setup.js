process.env.NODE_ENV = 'test';
require('dotenv').config();

const mongoose = require('mongoose');
const connectDB = require('../src/config/db');

/**
 * Connects Mongoose to the isolated test database (performiq_test)
 * and aborts immediately if any other database is targeted.
 */
const connectTestDB = async () => {
  if (mongoose.connection.readyState === 0) {
    await connectDB();
  }

  if (mongoose.connection.name !== 'performiq_test') {
    const actualName = mongoose.connection.name;
    await mongoose.disconnect();
    throw new Error(
      `Refusing to run tests against database "${actualName}". Only "performiq_test" is allowed.`
    );
  }
};

const disconnectTestDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
};

module.exports = { connectTestDB, disconnectTestDB };
