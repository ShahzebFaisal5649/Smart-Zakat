const mongoose = require('mongoose');

const donationSchema = new mongoose.Schema({
  donor:          { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  donorName:      { type: String, default: '' },      // snapshot of name at time of donation
  isAnonymous:    { type: Boolean, default: false },  // user opted to donate anonymously
  amount:         { type: Number, required: true },
  cause:          { type: String, required: true },
  sourceOfIncome: { type: String, default: '' },
  status:         { type: String, enum: ['success', 'failed', 'completed'], default: 'success' },
  transactionId:  { type: String }
}, { timestamps: true });

module.exports = mongoose.model('Donation', donationSchema);
