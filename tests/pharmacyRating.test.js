const assert = require('assert');
const { calculateAverageRating } = require('../utils/pharmacyRating');

const ratings = [
  { rating: 5 },
  { rating: 4 },
  { rating: 3 },
  { rating: 2 },
  { rating: 5 }
];

const result = calculateAverageRating(ratings);
assert.strictEqual(result.average, 3.8, 'Average calculation should round to 3.8');
assert.strictEqual(result.count, 5, 'Count should include all submitted ratings');

console.log('pharmacy rating tests passed');
