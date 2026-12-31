// Values the server validates against and the screens offer.
export const CAUSES = [
  'Where it is needed most', 'Education', 'Health', 'Food and household support',
  'Small business support', 'Emergency relief', 'Clean water', 'Orphan welfare',
];

export const SCHEMES = [
  'Sustenance support (Guzara)', 'Education stipend', 'Medical treatment', 'Marriage assistance',
  'Widow and orphan support', 'Small business start-up', 'Debt relief', 'Emergency housing',
];

export const FOCUS_AREAS = ['Education', 'Health', 'Poverty relief', 'Disaster relief', 'Orphan welfare', 'Other'];

// A pledge is a promise. Only an administrator can say money was received.
export const PLEDGE_STAGES = [
  { key: 'pledged', label: 'Pledged', text: 'You recorded what you intend to give.' },
  { key: 'received', label: 'Received', text: 'An administrator confirmed the money arrived.' },
  { key: 'allocated', label: 'Allocated', text: 'Set aside for a cause or an approved request.' },
  { key: 'distributed', label: 'Distributed', text: 'Handed to the people it was for.' },
];
export const PLEDGE_LABEL = { ...Object.fromEntries(PLEDGE_STAGES.map((s) => [s.key, s.label])), cancelled: 'Cancelled' };
export const nextPledgeStage = (status) => {
  const i = PLEDGE_STAGES.findIndex((s) => s.key === status);
  return i < 0 ? null : PLEDGE_STAGES[i + 1] || null;
};

export const APPLICATION_STATUS = {
  pending: 'Submitted', in_review: 'In review', needs_info: 'More information needed',
  approved: 'Approved', rejected: 'Not approved', withdrawn: 'Withdrawn',
};
export const EDITABLE_APPLICATION = ['pending', 'in_review', 'needs_info'];
export const CLOSED_APPLICATION = ['approved', 'rejected', 'withdrawn'];
// How long documents are kept after a request is closed. 0 keeps them until someone removes them.
// The default applies until an administrator has saved a choice.
export const DEFAULT_RETENTION_DAYS = 180;
export const RETENTION_DAYS = [0, 30, 90, 180, 365];
// The applicant can remove their own files before review starts, and once a request is turned down or withdrawn.
export const DOCS_REMOVABLE = ['pending', 'needs_info', 'rejected', 'withdrawn'];

export const TICKET_CATEGORIES = ['general', 'donation', 'application', 'technical'];
export const TICKET_PRIORITIES = ['low', 'medium', 'high', 'urgent'];
export const TICKET_STATUS = { open: 'Open', in_progress: 'In progress', resolved: 'Resolved', closed: 'Closed' };

export const ROLES = { donor: 'Member', ngo: 'Organisation', reviewer: 'Reviewer', admin: 'Administrator' };
export const isStaff = (role) => role === 'admin' || role === 'reviewer';

export const DOC_KINDS = { cnic: 'CNIC copy', income: 'Proof of income', medical: 'Medical papers', bill: 'Bill or fee notice', other: 'Other' };
export const DOC_MIMES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
export const LIMITS = {
  docBytes: 2 * 1024 * 1024,
  docsPerApplication: 6,
  docBytesPerUser: 20 * 1024 * 1024,
  openApplications: 3,
  imageBytes: 1.5 * 1024 * 1024,
  pledgeMin: 100,
  pledgeMax: 100_000_000,
};

// The groups named in Surah At-Tawbah 9:60, used to record where Zakat was paid.
export const RECIPIENTS = {
  fuqara: 'The poor (al-fuqara)', masakin: 'The needy (al-masakin)', amilin: 'Zakat workers (al-amilin)',
  muallaf: 'Hearts to be reconciled (al-muallafa qulubuhum)', riqab: 'Freeing captives (ar-riqab)',
  gharimin: 'People in debt (al-gharimin)', sabilillah: 'In the way of Allah (fi sabilillah)', ibnsabil: 'Stranded travellers (ibn as-sabil)',
};
