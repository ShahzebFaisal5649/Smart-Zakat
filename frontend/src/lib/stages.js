export const STAGES = [
  { key: 'received', label: 'Received', pending: 'Waiting' },
  { key: 'allocated', label: 'Allocated', pending: 'Not yet allocated' },
  { key: 'distributed', label: 'Distributed', pending: 'Not yet distributed' },
];

export const nextStage = (entries = []) => {
  const current = entries.length ? entries[entries.length - 1].stage : 'received';
  return STAGES[STAGES.findIndex((s) => s.key === current) + 1] || null;
};
