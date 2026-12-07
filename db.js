const mongoose = require('mongoose');
require('dotenv').config();

// Cached connection promise - reused across warm serverless invocations.
let cached = null;

const connectDB = () => {
  if (cached) return cached;

  if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI is not set. Add it to your environment variables.');
    return Promise.resolve(null);
  }

  cached = mongoose
    .connect(process.env.MONGODB_URI)
    .then(() => {
      console.log('MongoDB connected');
      return mongoose.connection;
    })
    .catch((err) => {
      console.error('Error connecting to MongoDB', err);
      cached = null; // retry on next invocation
      return null;
    });

  return cached;
};

module.exports = connectDB;
