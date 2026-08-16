function calculateAverageRating(ratings = []) {
    if (!Array.isArray(ratings) || ratings.length === 0) {
        return {
            average: 0,
            count: 0,
            roundedAverage: 0
        };
    }

    const sum = ratings.reduce((total, item) => total + Number(item.rating || 0), 0);
    const average = sum / ratings.length;

    return {
        average: Number(average.toFixed(1)),
        count: ratings.length,
        roundedAverage: Number(average.toFixed(1))
    };
}

module.exports = {
    calculateAverageRating
};
