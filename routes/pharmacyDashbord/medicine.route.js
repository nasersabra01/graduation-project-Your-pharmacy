const express = require('express');
const router = express.Router();

const medicineControler = require('../../controllers/pharmacyDashbord/medicine.controler');

const { isAuth } = require('../../middleware/auth');

router.get('/medicine_home/:id', isAuth, medicineControler.medicineHome);
router.get('/add_medicine/:id', isAuth, medicineControler.addMedicinePage)
router.post('/add_medicine/:id', isAuth, medicineControler.addMedicine);
router.get('/edit_medicine/:id', isAuth, medicineControler.editMedicinePage);
router.post('/edit_medicine/:id', isAuth, medicineControler.updateMedicine);
router.delete('/delete_medicine/:id', isAuth, medicineControler.deleteMedicine);
router.get('/med_details/:pharmacyId/:medicineId', isAuth, medicineControler.showMedicine);
router.get('/medicine_home/:id/export', isAuth, medicineControler.exportMedicines);



module.exports = router;