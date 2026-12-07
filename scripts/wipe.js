// One-off script: delete all documents in every collection, then reseed an admin user.
// Usage: node scripts/wipe.js
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/user');

const ADMIN_USERNAME = process.env.ADMIN_USERNAME || 'admin';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'Admin@123';

const run = async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to MongoDB');

  const collections = await mongoose.connection.db.listCollections().toArray();
  for (const { name } of collections) {
    const result = await mongoose.connection.db.collection(name).deleteMany({});
    console.log(`${name}: deleted ${result.deletedCount} documents`);
  }

  const hashed = await bcrypt.hash(ADMIN_PASSWORD, 10);
  await User.create({ username: ADMIN_USERNAME, password: hashed });
  console.log(`Seeded admin user: ${ADMIN_USERNAME}`);

  await mongoose.disconnect();
  console.log('Done');
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
