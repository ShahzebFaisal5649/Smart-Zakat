const PDFDocument = require('pdfkit');

const GREEN = '#062B1B';
const GOLD = '#B8901F';
const GREY = '#6B7280';
const STAGE_LABELS = { received: 'Received', allocated: 'Allocated', distributed: 'Distributed' };

const formatDate = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

// Streams a one page A4 receipt for a donation into `output`.
function writeReceipt(donation, donorName, output) {
  const doc = new PDFDocument({ size: 'A4', margin: 56, info: { Title: 'Smart Zakat donation receipt' } });
  doc.pipe(output);
  const width = doc.page.width - 112;

  doc.rect(0, 0, doc.page.width, 110).fill(GREEN);
  doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(22).text('Smart Zakat', 56, 38);
  doc.fillColor('#E2BC4A').font('Helvetica').fontSize(11).text('Donation receipt', 56, 68);

  doc.fillColor(GREY).fontSize(10).text('AMOUNT RECEIVED', 56, 146);
  doc.fillColor(GREEN).font('Helvetica-Bold').fontSize(30)
    .text(`PKR ${Number(donation.amount).toLocaleString('en-US')}`, 56, 162);

  const rows = [
    ['Donor', donation.isAnonymous ? 'Anonymous' : donorName || 'Guest donor'],
    ['Cause', donation.cause],
    ['Date', formatDate(donation.createdAt)],
    ['Reference', donation.transactionId || String(donation._id)],
  ];
  let y = 222;
  for (const [label, value] of rows) {
    doc.moveTo(56, y - 9).lineTo(56 + width, y - 9).lineWidth(0.5).stroke('#E2E8F0');
    doc.fillColor(GREY).font('Helvetica').fontSize(10).text(label, 56, y);
    doc.fillColor('#1F2937').fontSize(11).text(String(value), 180, y, { width: width - 124 });
    y = doc.y + 18;
  }

  y += 16;
  doc.fillColor(GREEN).font('Helvetica-Bold').fontSize(13).text('Timeline', 56, y);
  y = doc.y + 12;
  for (const entry of donation.timeline || []) {
    doc.circle(61, y + 6, 4).fill(GOLD);
    doc.fillColor('#1F2937').font('Helvetica-Bold').fontSize(11).text(STAGE_LABELS[entry.stage] || entry.stage, 76, y);
    doc.fillColor(GREY).font('Helvetica').fontSize(10)
      .text([formatDate(entry.at), entry.note].filter(Boolean).join(' - '), 76, doc.y + 2, { width: width - 20 });
    y = doc.y + 14;
  }

  const demo = String(donation.transactionId || '').startsWith('DEMO-');
  doc.fillColor(demo ? '#B91C1C' : GREY).font(demo ? 'Helvetica-Bold' : 'Helvetica').fontSize(9)
    .text(demo
      ? 'DEMO RECEIPT - created in demo mode. No money was charged.'
      : 'This receipt records a donation made through Smart Zakat. It is not a tax certificate.',
    56, doc.page.height - 90, { width, align: 'center' });
  doc.end();
}

module.exports = { writeReceipt };
