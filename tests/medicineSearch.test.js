const assert = require('node:assert/strict');
const { normalizeSearchTerm, filterMedicineMatches } = require('../utils/medicineSearch');

const medicines = [
  { _id: 'm1', medName_ar: 'باراسيتامول', medName_en: 'Paracetamol', active_ingredient: 'Acetaminophen' },
  { _id: 'm2', medName_ar: 'أميكس', medName_en: 'Amix', active_ingredient: 'Ibuprofen' },
  { _id: 'm3', medName_ar: 'ديكساميتازون', medName_en: 'Dexamethasone', active_ingredient: 'Corticosteroid' }
];

assert.equal(normalizeSearchTerm('  PARACETAMOL  '), 'paracetamol');
assert.deepEqual(
  filterMedicineMatches('para', medicines).map(m => m._id),
  ['m1']
);
assert.deepEqual(
  filterMedicineMatches('أمي', medicines).map(m => m._id),
  ['m2']
);

console.log('medicine search tests passed');
