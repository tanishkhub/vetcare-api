// routes/patients.js
const express = require('express');
const router = express.Router();
const Patient = require('../models/patient');
const Detail = require('../models/detail');

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Create a new patient
router.post('/add', async (req, res) => {
  try {
    const patient = new Patient(req.body);
    await patient.save();
    res.status(201).json(patient);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get all patients, with optional filters
router.get('/', async (req, res) => {
  try {
    const filters = {};
    const { ownerName, patientName, species, mobileNumber, sex, age } = req.query;

    if (ownerName) filters.ownerName = new RegExp(escapeRegex(ownerName), 'i');
    if (patientName) filters.patientName = new RegExp(escapeRegex(patientName), 'i');
    if (species) filters.species = new RegExp(escapeRegex(species), 'i');
    if (mobileNumber) filters.mobileNumber = mobileNumber;
    if (sex) filters.sex = sex;
    if (age) filters.age = age;

    const patients = await Patient.find(filters).sort({ createdAt: -1 });
    res.status(200).json(patients);
  } catch (error) {
    console.error('Error fetching patients:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// GET route to fetch the latest 5 patients
router.get('/dashpatients/fetch', async (req, res) => {
  try {
    const patients = await Patient.find()
      .sort({ createdAt: -1 })
      .limit(5);

    res.status(200).json(patients);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get a patient together with its associated detail records
router.get('/get-details/:id', async (req, res) => {
  try {
    // Fetch the patient by ID
    const patient = await Patient.findById(req.params.id);
    if (!patient) return res.status(404).json({ msg: 'Patient not found' });

    // Fetch all details corresponding to the IDs in the `details` array
    const details = await Detail.find({ _id: { $in: patient.details } });

    // Return the patient data along with the fetched details
    res.json({
      patient: patient,
      details: details
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ msg: 'Server Error' });
  }
});

// Get a single patient by ID
router.get('/:id', async (req, res) => {
  try {
    const patient = await Patient.findById(req.params.id);
    if (!patient) {
      return res.status(404).json({ error: 'Patient not found' });
    }
    res.status(200).json(patient);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Update a patient by ID
router.put('/:id', async (req, res) => {
  try {
    const patient = await Patient.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!patient) {
      return res.status(404).json({ error: 'Patient not found' });
    }
    res.status(200).json(patient);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Delete a patient by ID (along with its detail records)
router.delete('/:id', async (req, res) => {
  try {
    const patient = await Patient.findByIdAndDelete(req.params.id);
    if (!patient) {
      return res.status(404).json({ error: 'Patient not found' });
    }
    await Detail.deleteMany({ _id: { $in: patient.details } });
    res.status(200).json({ message: 'Patient deleted' });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

module.exports = router;
