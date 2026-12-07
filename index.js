require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./db');
const { router: authRouter, authMiddleware } = require('./routes/auth');

const patientRoutes = require('./routes/patient');
const medicineRoutes = require('./routes/medicines');
const medicineStockRoutes = require('./routes/medicinestock');
const vaccineStockRoutes = require('./routes/vaccineStock');
const vaccineRoutes = require('./routes/vaccines');
const notificationRoutes = require('./routes/notification');
const detailsRouter = require('./routes/detail');

const app = express();
const port = process.env.PORT || 5000;

// Connect to MongoDB
connectDB();

// Middleware
app.use(cors());
app.use(express.json());

// Routes (everything except auth is protected by JWT)
app.use('/api/auth', authRouter);
app.use('/api/medicines', authMiddleware, medicineRoutes);
app.use('/api/medicine-stock', authMiddleware, medicineStockRoutes);
app.use('/api/vaccines', authMiddleware, vaccineRoutes);
app.use('/api/vaccine-stock', authMiddleware, vaccineStockRoutes);
app.use('/api/patients', authMiddleware, patientRoutes);
app.use('/api/details', authMiddleware, detailsRouter);
app.use('/api', authMiddleware, notificationRoutes);

// Health check
app.get('/', (req, res) => {
  res.json({ status: 'ok', service: 'vetcare-api' });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: 'Not found' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: 'Internal Server Error' });
});

app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});
