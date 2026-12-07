// Seed script: populate the database with realistic dummy data for testing.
// Usage: node scripts/seed.js   (clears existing data first, keeps user accounts)
require('dotenv').config();
const mongoose = require('mongoose');

const Medicine = require('../models/medicine');
const MedicineStock = require('../models/medicinestock');
const Vaccine = require('../models/vaccine');
const VaccineStock = require('../models/vaccinestock');
const Patient = require('../models/patient');
const Detail = require('../models/detail');
const Notification = require('../models/notificationmodel');

const daysFromNow = (n) => new Date(Date.now() + n * 86400000);
const daysAgo = (n) => daysFromNow(-n);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

const MEDICINES = [
  { brandName: 'Zoetis', medicineName: 'Amoxicillin 250mg', mrp: 320 },
  { brandName: 'Cipla Vet', medicineName: 'Doxycycline 100mg', mrp: 180 },
  { brandName: 'Virbac', medicineName: 'Cephalexin 600mg', mrp: 540 },
  { brandName: 'Bayer', medicineName: 'Drontal Plus (Dewormer)', mrp: 210 },
  { brandName: 'Himalaya', medicineName: 'Liv.52 Drops 30ml', mrp: 145 },
  { brandName: 'Intas', medicineName: 'Meloxicam 1.5mg/ml', mrp: 260 },
  { brandName: 'Vetoquinol', medicineName: 'Marbofloxacin 50mg', mrp: 690 },
  { brandName: 'Zoetis', medicineName: 'Apoquel 16mg', mrp: 1250 },
];

const VACCINES = [
  { brandName: 'Zoetis', vaccineName: 'Rabies (Defensor 3)', mrp: 450 },
  { brandName: 'MSD', vaccineName: 'DHPPi + Lepto (Nobivac)', mrp: 850 },
  { brandName: 'Boehringer', vaccineName: 'Parvovirus Vaccine', mrp: 620 },
  { brandName: 'Indian Immunologicals', vaccineName: 'Raksharab', mrp: 180 },
  { brandName: 'Virbac', vaccineName: 'Feline 3-in-1', mrp: 1100 },
];

const OWNERS = [
  ['Aarav Sharma', '9876501234'], ['Priya Patel', '9822014567'], ['Rohan Mehta', '9811357246'],
  ['Sneha Iyer', '9890334821'], ['Vikram Singh', '9867441209'], ['Ananya Rao', '9845112763'],
  ['Karan Kapoor', '9810022455'], ['Divya Nair', '9895613078'], ['Arjun Desai', '9821339046'],
  ['Meera Joshi', '9867225511'], ['Nikhil Verma', '9811046732'], ['Pooja Kulkarni', '9890405567'],
];

const PETS = [
  ['Bruno', 'Dog', 4, 'Male'], ['Luna', 'Cat', 2, 'Female'], ['Max', 'Dog', 7, 'Male'],
  ['Bella', 'Dog', 1, 'Female'], ['Coco', 'Cat', 3, 'Female'], ['Rocky', 'Dog', 5, 'Male'],
  ['Milo', 'Rabbit', 1, 'Male'], ['Daisy', 'Dog', 6, 'Female'], ['Simba', 'Cat', 4, 'Male'],
  ['Kiwi', 'Bird', 2, 'Female'], ['Tiger', 'Dog', 8, 'Male'], ['Chloe', 'Cat', 5, 'Female'],
];

const run = async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected, seeding...');

  // Clear operational data (keep users)
  await Promise.all([
    Medicine.deleteMany({}),
    MedicineStock.deleteMany({}),
    Vaccine.deleteMany({}),
    VaccineStock.deleteMany({}),
    Patient.deleteMany({}),
    Detail.deleteMany({}),
    Notification.deleteMany({}),
  ]);

  const medicines = await Medicine.insertMany(MEDICINES);
  const vaccines = await Vaccine.insertMany(VACCINES);
  console.log(`${medicines.length} medicines, ${vaccines.length} vaccines`);

  // Stock batches: varied expiry so dashboard alerts show up
  const expiryTiers = [7, 18, 40, 55, 120, 300];
  const medStock = [];
  medicines.forEach((m, i) => {
    const batches = rand(1, 3);
    for (let b = 0; b < batches; b++) {
      medStock.push({
        medicineId: m._id,
        brandName: m.brandName,
        medicineName: m.medicineName,
        mrp: m.mrp,
        quantity: pick([3, 4, 8, 15, 25, 40, 60]),
        expiryDate: daysFromNow(expiryTiers[(i + b) % expiryTiers.length]),
      });
    }
  });
  const vacStock = [];
  vaccines.forEach((v, i) => {
    const batches = rand(1, 2);
    for (let b = 0; b < batches; b++) {
      vacStock.push({
        vaccineId: v._id,
        brandName: v.brandName,
        vaccineName: v.vaccineName,
        mrp: v.mrp,
        quantity: pick([2, 5, 12, 20, 30]),
        expiryDate: daysFromNow(expiryTiers[(i + b * 2) % expiryTiers.length]),
      });
    }
  });
  await MedicineStock.insertMany(medStock);
  await VaccineStock.insertMany(vacStock);
  console.log(`${medStock.length} medicine batches, ${vacStock.length} vaccine batches`);

  const patients = await Patient.insertMany(
    PETS.map(([patientName, species, age, sex], i) => {
      const [ownerName, mobileNumber] = OWNERS[i];
      return {
        ownerName, patientName, species, age, sex, mobileNumber,
        createdAt: daysAgo(rand(0, 160)),
      };
    })
  );
  console.log(`${patients.length} patients`);

  // Visit details spread over ~6 months; some with upcoming follow-ups
  const allStock = [
    ...medStock.map((s) => ({ ...s, type: 'medicine', name: s.medicineName })),
    ...vacStock.map((s) => ({ ...s, type: 'vaccine', name: s.vaccineName })),
  ];
  const details = [];
  for (let i = 0; i < 32; i++) {
    const patient = pick(patients);
    const stock = pick(allStock);
    const detail = {
      patient: patient._id,
      type: stock.type,
      name: stock.name,
      brand: stock.brandName,
      mrp: stock.mrp,
      quantity: rand(1, 3),
      ownerName: patient.ownerName,
      patientName: patient.patientName,
      species: patient.species,
      age: patient.age,
      sex: patient.sex,
      mobileNumber: patient.mobileNumber,
      dateAdded: daysAgo(rand(0, 170)),
    };
    if (i % 3 === 0) {
      detail.nextAppointmentDate = daysFromNow(pick([-8, -3, -1, 0, 1, 2, 5, 9, 14, 21]));
    }
    details.push(detail);
  }
  const savedDetails = await Detail.insertMany(details);
  // Link details back to their patients
  for (const d of savedDetails) {
    await Patient.findByIdAndUpdate(d.patient, { $push: { details: d._id } });
  }
  console.log(`${savedDetails.length} visit details`);

  await Notification.insertMany([
    { comment: 'New patient added: Bruno (Aarav Sharma)', createdAt: daysAgo(1) },
    { comment: 'Apoquel 16mg stock updated by +25 units', createdAt: daysAgo(2) },
    { comment: 'Visit recorded for Luna: 1x Feline 3-in-1', createdAt: daysAgo(3) },
    { comment: 'New Vaccine added: Feline 3-in-1', createdAt: daysAgo(5) },
    { comment: 'Rabies (Defensor 3) stock updated by +30 units', createdAt: daysAgo(7) },
    { comment: 'Visit recorded for Rocky: 2x Drontal Plus (Dewormer)', createdAt: daysAgo(9) },
  ]);

  await mongoose.disconnect();
  console.log('Seed complete');
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
