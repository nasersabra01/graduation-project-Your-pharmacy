const PhMedicen = require('../models/PhMedicine.model');

const getStatusNotifications = async (pharmacyId) => {

    const meds = await PhMedicen.find({ pharmacy: pharmacyId }).populate('medisenc');
    
    const statusNotifications = [];

    for (const med of meds) {
        if (med.quantity === 0) {
            statusNotifications.push({
                type: 'UNAVAILABLE',
                message: 'الدواء غير متوفر',
                medicine: med,
                createdAt: med.updatedAt || med.createdAt,
                source: 'STATUS'
            });
        }
        else if (med.quantity <= med.alert_limit) {
            statusNotifications.push({
                type: 'LOW_STOCK',
                message: 'الكمية منخفضة، يجب إعادة الطلب',
                medicine: med,
                createdAt: med.updatedAt || med.createdAt,
                source: 'STATUS'
            });
        }
        if (med.exp_date && med.exp_date < new Date()) {
            statusNotifications.push({
                type: 'EXPIRED',
                message: 'يجب سحب الدواء من الرفوف لانتهاء صلاحيته',
                medicine: med,
                createdAt: med.exp_date,
                source: 'STATUS'
            });
        }
    }

    return statusNotifications;
};

module.exports = getStatusNotifications;