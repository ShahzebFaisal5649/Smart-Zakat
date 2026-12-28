const mongoose = require('mongoose');

const applicationSchema = new mongoose.Schema({
  applicant: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  name:      { type: String, required: true },
  cnic:      { type: String, required: true },
  email:     { type: String, required: true },
  address:   { type: String, required: true },
  district:  { type: String, required: true },
  phone:     { type: String, required: true },
  scheme:    { type: String, required: true },
  description: { type: String, default: '' },
  amountNeeded: { type: Number, default: 0 },
  // Geo coordinates — auto-filled from district lookup or user-provided
  lat: { type: Number, default: null },
  lng: { type: Number, default: null },
  cnicProof:    { type: String },
  supportingDocs: [{ type: String }],
  adminComment: { type: String, default: '' },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending'
  }
}, { timestamps: true });

module.exports = mongoose.model('Application', applicationSchema);
