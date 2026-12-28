const mongoose = require('mongoose');

// Ordered journey of a donation, shown to the donor as a timeline.
const STAGES = ['received', 'allocated', 'distributed'];

const donationSchema = new mongoose.Schema({
  donor:          { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  donorName:      { type: String, default: '' },      // snapshot of name at time of donation
  isAnonymous:    { type: Boolean, default: false },  // user opted to donate anonymously
  amount:         { type: Number, required: true },
  cause:          { type: String, required: true },
  sourceOfIncome: { type: String, default: '' },
  status:         { type: String, enum: ['success', 'failed', 'completed'], default: 'success' },
  transactionId:  { type: String, unique: true, sparse: true },
  timeline:       [{
    _id: false,
    stage: { type: String, enum: STAGES, required: true },
    note:  { type: String, default: '', maxlength: 300 },
    at:    { type: Date, default: Date.now },
  }],
}, { timestamps: true });

donationSchema.pre('save', function () {
  if (this.isNew && this.timeline.length === 0) {
    this.timeline.push({ stage: 'received', at: this.createdAt || new Date() });
  }
});

module.exports = mongoose.model('Donation', donationSchema);
module.exports.STAGES = STAGES;
