const express = require('express');
const router = express.Router();
const Patient = require('../models/patient');
const Detail = require('../models/detail');

// Route to add details for a patient
router.post('/:patientId', async (req, res) => {
  const { patientId } = req.params;
  const { type, name, brand, mrp, quantity, nextAppointmentDate, ownerName, patientName, species, age, sex, mobileNumber } = req.body;

  try {
    // Find the patient by ID
    const patient = await Patient.findById(patientId);
    if (!patient) {
      return res.status(404).json({ message: 'Patient not found' });
    }

    // Create a new detail
    const newDetail = new Detail({
      patient: patientId,
      type,
      name,
      brand,
      mrp,
      quantity,
      nextAppointmentDate,
      ownerName,
      patientName,
      species,
      age,
      sex,
      mobileNumber
    });

    // Save the detail
    await newDetail.save();

    // Add the detail to the patient's details array
    patient.details.push(newDetail._id);
    await patient.save();

    res.status(201).json({ message: 'Detail added successfully', detail: newDetail });
  } catch (error) {
    console.error('Error adding detail:', error);
    res.status(500).json({ message: 'Error adding detail' });
  }
});

// Bulk update paid status for a set of detail records (invoice billing)
// NOTE: must be registered before PUT /:id so 'mark-paid' isn't captured as an id
router.put('/mark-paid', async (req, res) => {
  const { ids, paid = true } = req.body;
  if (!Array.isArray(ids) || ids.length === 0) {
    return res.status(400).json({ message: 'ids must be a non-empty array' });
  }
  try {
    await Detail.updateMany({ _id: { $in: ids } }, { paid: Boolean(paid) });
    res.json({ message: `Marked ${ids.length} item(s) as ${paid ? 'paid' : 'unpaid'}` });
  } catch (error) {
    res.status(500).json({ message: 'Error updating payment status' });
  }
});

// Update a detail record (e.g. mark a follow-up appointment done or rescheduled)
router.put('/:id', async (req, res) => {
  try {
    const detail = await Detail.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!detail) {
      return res.status(404).json({ message: 'Detail not found' });
    }
    res.json(detail);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Delete a detail record
router.delete('/:id', async (req, res) => {
  try {
    const detail = await Detail.findByIdAndDelete(req.params.id);
    if (!detail) {
      return res.status(404).json({ message: 'Detail not found' });
    }
    await Patient.findByIdAndUpdate(detail.patient, { $pull: { details: detail._id } });
    res.json({ message: 'Detail deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting detail' });
  }
});

// Endpoint to fetch monthly revenue (mrp x quantity) for dashboard charts
router.get('/revenue/fetch', async (req, res) => {
  try {
    const rows = await Detail.aggregate([
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$dateAdded' } },
          revenue: { $sum: { $multiply: ['$mrp', { $ifNull: ['$quantity', 1] }] } },
        },
      },
      { $sort: { _id: 1 } },
    ]);
    res.json(rows.map((r) => ({ month: r._id, revenue: r.revenue })));
  } catch (error) {
    console.error('Error fetching revenue:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Endpoint to fetch upcoming (and overdue) follow-up appointments
router.get('/appointments', async (req, res) => {
  try {
    const days = parseInt(req.query.days, 10) || 60;
    const until = new Date(Date.now() + days * 86400000);

    const details = await Detail.find({
      nextAppointmentDate: { $ne: null, $lte: until },
    })
      .sort({ nextAppointmentDate: 1 })
      .populate('patient', 'patientName ownerName mobileNumber species');

    res.json(details);
  } catch (error) {
    console.error('Error fetching appointments:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Endpoint to fetch details data grouped by month (for the dashboard chart)
router.get('/dashdetails/fetch', async (req, res) => {
  try {
    const details = await Detail.find().select('dateAdded');

    const groupedByMonth = details.reduce((acc, detail) => {
      const dateAdded = detail.dateAdded;

      // Check if dateAdded is valid
      if (!dateAdded || isNaN(new Date(dateAdded).getTime())) {
        return acc;
      }

      const month = new Date(dateAdded).toISOString().slice(0, 7); // Format YYYY-MM
      acc[month] = (acc[month] || 0) + 1;
      return acc;
    }, {});

    // Convert grouped data to an array format suitable for charting
    const data = Object.keys(groupedByMonth).map(month => ({
      month,
      count: groupedByMonth[month]
    }));

    res.json(data);
  } catch (error) {
    console.error('Error fetching details:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

module.exports = router;
