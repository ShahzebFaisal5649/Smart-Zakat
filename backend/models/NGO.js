const mongoose = require('mongoose');

const ngoSchema = new mongoose.Schema({
  name: { type: String, required: true },
  registrationNumber: { type: String, required: true, unique: true },
  email: { type: String, required: true },
  phone: { type: String, required: true },
  address: { type: String, required: true },
  focusArea: { type: String, required: true, enum: ['Education', 'Health', 'Poverty Relief', 'Disaster Relief', 'Orphan Welfare', 'Other'] },
  description: { type: String, required: true },
  requiredAmount: { type: Number, required: true, min: 0 },
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  adminComment: { type: String, default: '' },
}, { timestamps: true });

module.exports = mongoose.model('NGO', ngoSchema);
