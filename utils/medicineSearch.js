function normalizeSearchTerm(value = '') {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function parseMedicineSearchQuery(value = '') {
  const normalized = normalizeSearchTerm(value);
  if (!normalized) {
    return { name: '', dosage: '' };
  }

  const parts = normalized.split(/\s+/);
  const lastPart = parts[parts.length - 1];
  const dosage = /^\d{1,4}$/.test(lastPart) ? lastPart : '';

  const name = dosage ? parts.slice(0, -1).join(' ') : normalized;

  return { name, dosage };
}

function filterMedicineMatches(searchTerm, medicines = []) {
  const term = normalizeSearchTerm(searchTerm);
  if (!term) return medicines;

  const { name, dosage } = parseMedicineSearchQuery(term);
  const baseSearch = name || term;

  return medicines.filter(medicine => {
    const fields = [
      medicine.medName_ar,
      medicine.medName_en,
      medicine.active_ingredient,
      medicine.category,
    ].filter(Boolean).map(value => normalizeSearchTerm(value));

    const matchesName = fields.some(field => field.includes(baseSearch));
    if (!dosage) return matchesName;

    const concentrationMatches = String(medicine.concentration || '').includes(dosage);
    const mgMatches = String(medicine.mg || '').includes(dosage);
    return matchesName && (concentrationMatches || mgMatches);
  });
}

module.exports = {
  normalizeSearchTerm,
  parseMedicineSearchQuery,
  filterMedicineMatches,
};
