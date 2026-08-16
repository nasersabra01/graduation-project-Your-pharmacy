const Pharmacy = require('../../models/pharmacy.model');
const Medisen = require('../../models/Medisenc.model');
const PhMedicen = require('../../models/PhMedicine.model');
const ExcelJS = require('exceljs');
const Notification = require('../../models/Notifications.model');
const Offer = require('../../models/Offers.model');

const getStatusNotifications = require('../../utils/getStatusNotifications');

const medicineHome = async (req, res) => {

    try {

        const pharmacy = await Pharmacy.findById(req.params.id);

        const searchQuery = req.query.q?.trim();

        // const allMedss = await PhMedicen.find({ pharmacy: pharmacy._id }).populate('medisenc');
        // let medss = allMedss;

        const allMedss = await PhMedicen.find({
            pharmacy: pharmacy._id
        }).populate('medisenc');

        const offers = await Offer.find({
            pharmacy: pharmacy._id,
            isActive: true
        }).lean({ virtuals: true });

        const offersMap = new Map();

        offers.forEach(offer => {
            offersMap.set(offer.medicine.toString(), offer);
        });

        allMedss.forEach(med => {

            const currentOffer = offersMap.get(med._id.toString());

            med.currentOffer = currentOffer || null;

        });

        let medss = allMedss;



        if (searchQuery) {
            const searchRegex = new RegExp(searchQuery, 'i');
            const matchedMedisenc = await Medisen.find({
                $or: [
                    { medName_ar: searchRegex },
                    { medName_en: searchRegex },
                    { active_ingredient: searchRegex },
                    { category: searchRegex },
                    { med_form: searchRegex },
                    { origin_country: searchRegex }
                ]
            }).select('_id');

            const matchedIds = matchedMedisenc.map(m => m._id);

            if (matchedIds.length > 0) {
                medss = await PhMedicen.find({
                    pharmacy: pharmacy._id,
                    medisenc: { $in: matchedIds }
                }).populate('medisenc');

                medss.forEach(med => {
                    med.currentOffer = offersMap.get(med._id.toString()) || null;
                });
            } else {
                medss = [];
            }
        }

        const today = new Date();

        let msg = '';
        if (req.query.msg === '1') msg = 'تم إضافة الدواء بنجاح.';
        if (req.query.msg === '2') msg = 'تم تحديث الدواء بنجاح.';
        if (req.query.msg === '3') msg = 'تم حذف الدواء بنجاح.';


        const low = medss.filter(m => m.quantity <= m.alert_limit && m.quantity > 0);
        const exp = medss.filter(m => m.exp_date && new Date(m.exp_date) < today);
        const avail = medss.filter(m => m.exp_date && new Date(m.exp_date) > today && m.quantity > 0);
        const unavailable = medss.filter(m => m.quantity === 0);
        const offer = medss.filter(m => m.currentOffer);

        medss.forEach(m => {
            if (m.exp_date && new Date(m.exp_date) < today) {
                m.status = 'منتهية الصلاحية';
            } else if (m.quantity <= m.alert_limit && m.quantity > 0) {
                m.status = 'منخفضة الكمية';
            } else if (m.quantity > 0 && m.quantity > m.alert_limit) {
                m.status = 'جيدة الحالة';
            } else if (m.quantity === 0) {
                m.status = 'غير متوفر';
            }
        });

        const key = req.query.key?.trim();

        let meds = medss;
        switch (key) {
            case 'low':
                meds = low;
                break;
            case 'unavailable':
                meds = unavailable;
                break;
            case 'exp':
                meds = exp;
                break;
            case 'avail':
                meds = avail;
                break;
            case 'offer':
                meds = offer;
                break;
            default:
                meds = medss;
        }

        const category = req.query.category;
        if (category) {
            meds = allMedss.filter(m =>
                m.medisenc?.category === category
            );
        }

        res.render('pharmacyDashbord/medisenc/medicine_home', {
            page: 'الأدوية والمنتجات',
            pharmacy,
            meds,
            msg,
            low,
            exp,
            avail, offer,
            medss: allMedss,
            unavailable,
            q: searchQuery || '',
            key
        });
    } catch (error) {

        console.log(error);

    }

};

const addMedicinePage = async (req, res) => {
    const pharmacy = await Pharmacy.findById(req.params.id);
    res.render('pharmacyDashbord/medisenc/add_medicine', {
        page: 'إضافة دواء جديد', pharmacy
    });
}

const addMedicine = async (req, res) => {
    const {
        medName_ar, medName_en, active_ingredient,
        category, med_form, concentration,
        mg, units, need_prescription,
        selling_price, wholesale_price, quantity,
        alert_limit, exp_date, origin_country,
        use_instructions, side_effects
    } = req.body;

    try {
        const pharmacy = await Pharmacy.findById(req.params.id);
        if (!pharmacy) {
            return res.json({ success: false, msg: 'الصيدلية غير موجودة.' });
        }

        if (!medName_ar || !medName_en || !category || !concentration || !mg
            || !selling_price || !wholesale_price || !quantity || !alert_limit || !exp_date || !origin_country
            || !use_instructions || !side_effects) {
            return res.json({ success: false, msg: 'يرجى ملء جميع الحقول المطلوبة.' });
        }

        const numericSelling = Number(selling_price);
        const numericWholesale = Number(wholesale_price);
        const numericQuantity = Number(quantity);
        const numericAlert = Number(alert_limit);
        const numericConcentration = Number(concentration);

        if (isNaN(numericSelling) || isNaN(numericWholesale) || isNaN(numericQuantity)
            || isNaN(numericAlert) || isNaN(numericConcentration) || isNaN(Number(units || 0))) {
            return res.json({ success: false, msg: 'يرجى إدخال قيم رقمية صحيحة للأسعار والكمية وحد التنبيه.' });
        }

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const exp = new Date(exp_date);
        if (exp <= today) {
            return res.json({
                success: false,
                msg: 'تاريخ انتهاء الصلاحية يجب أن يكون في المستقبل.'
            });
        }

        let medisenc = await Medisen.findOne({ medName_en: medName_en.toLowerCase().trim() });

        if (!medisenc) {
            medisenc = new Medisen({
                medName_ar: medName_ar.trim(),
                medName_en: medName_en.toLowerCase().trim(),
                active_ingredient: active_ingredient?.toLowerCase().trim(),
                category,
                med_form,
                concentration: numericConcentration,
                mg,
                units: Number(units || 0),
                need_prescription: need_prescription === 'true' || need_prescription === true,
                origin_country: origin_country.trim(),
                use_instructions: use_instructions.trim(),
                side_effects: side_effects.trim(),
            });
            await medisenc.save();
        }

        const existingPhMed = await PhMedicen.findOne({ medisenc: medisenc._id, pharmacy: pharmacy._id });
        if (existingPhMed) {
            return res.json({ success: false, msg: 'هذا الدواء موجود بالفعل في الصيدلية.' });
        }

        const phMedicine = new PhMedicen({
            medisenc: medisenc._id,
            pharmacy: pharmacy._id,
            selling_price: numericSelling,
            wholesale_price: numericWholesale,
            quantity: numericQuantity,
            alert_limit: numericAlert,
            exp_date: new Date(exp_date),
        });

        await phMedicine.save();

        await Notification.create({

            pharmacy: phMedicine.pharmacy,
            medicine: phMedicine.medisenc._id,
            type: 'ADDED',
            message: `تم إضافة الدواء بنجاح`
        })

        return res.json({
            success: true,
            msg: 'تم إضافة الدواء بنجاح.',
            redirect: `/medicine_home/${pharmacy._id}?msg=1`
        });
    } catch (error) {
        console.log(error);
        return res.json({ success: false, msg: 'حدث خطأ أثناء إضافة الدواء.' });
    }
}

const editMedicinePage = async (req, res) => {
    try {
        const phMedicine = await PhMedicen.findById(req.params.id).populate('medisenc');
        if (!phMedicine) {
            return res.redirect('/medicine_home/' + req.user?.pharmacyId + '?msg=1');
        }

        const pharmacy = await Pharmacy.findById(phMedicine.pharmacy);
        const medicine = {
            ...phMedicine.medisenc.toObject(),
            selling_price: phMedicine.selling_price,
            wholesale_price: phMedicine.wholesale_price,
            quantity: phMedicine.quantity,
            alert_limit: phMedicine.alert_limit,
            exp_date: phMedicine.exp_date,
            phMedicineId: phMedicine._id,
        };

        res.render('pharmacyDashbord/medisenc/edit_medicine', {
            page: 'تعديل دواء',
            medicine,
            pharmacy,
            phMedicine
        });
    } catch (error) {
        console.log(error);
        return res.redirect('/medicine_home/' + req.user?.pharmacyId + '?msg=1');
    }
}

const updateMedicine = async (req, res) => {
    const {
        medName_ar, medName_en, active_ingredient,
        category, med_form, concentration,
        mg, units, take_method, need_prescription,
        selling_price, wholesale_price, quantity,
        alert_limit, exp_date, origin_country,
        use_instructions, side_effects
    } = req.body;

    try {
        const phMedicine = await PhMedicen.findById(req.params.id);
        if (!phMedicine) {
            return res.redirect('/medicine_home/' + req.user?.pharmacyId + '?msg=1');
        }

        const medisenc = await Medisen.findById(phMedicine.medisenc);
        if (!medisenc) {
            return res.redirect('/medicine_home/' + req.user?.pharmacyId + '?msg=1');
        }

        medisenc.medName_ar = medName_ar.trim();
        medisenc.medName_en = medName_en.trim();
        medisenc.active_ingredient = active_ingredient?.trim();
        medisenc.category = category;
        medisenc.med_form = med_form;
        medisenc.concentration = Number(concentration);
        medisenc.mg = mg;
        medisenc.units = Number(units || 0);
        medisenc.need_prescription = need_prescription === 'true' || need_prescription === true;
        medisenc.origin_country = origin_country.trim();
        medisenc.use_instructions = use_instructions.trim();
        medisenc.side_effects = side_effects.trim();

        await medisenc.save();

        phMedicine.selling_price = Number(selling_price);
        phMedicine.wholesale_price = Number(wholesale_price || 0);
        phMedicine.quantity = Number(quantity);
        phMedicine.alert_limit = Number(alert_limit);
        phMedicine.exp_date = new Date(exp_date);
        await phMedicine.save();

        await Notification.create({
            pharmacy: phMedicine.pharmacy,
            medicine: phMedicine.medisenc._id,
            type: 'UPDATED',
            message: `تم تحديث الدواء بنجاح`
        })

        return res.redirect(`/medicine_home/${phMedicine.pharmacy}?msg=2`);
    } catch (error) {
        console.log(error);
        return res.redirect(`/medicine_home/${req.user?.pharmacyId || ''}?msg=1`);
    }
}

const deleteMedicine = async (req, res) => {
    try {
        const phMedicine = await PhMedicen.findById(req.params.id).populate('medisenc');
        if (!phMedicine) {
            return res.json({ success: false, msg: 'الدواء غير موجود.' });
        }

        await Pharmacy.findByIdAndUpdate(phMedicine.pharmacy, {
            $pull: { meds: phMedicine.medisenc }
        });
        await PhMedicen.findByIdAndDelete(req.params.id);

        await Notification.create({
            pharmacy: phMedicine.pharmacy,
            medicine: phMedicine.medisenc._id,
            type: 'DELETED',
            message: `تم حذف الدواء بنجاح`
        })

        return res.json({ success: true, msg: 'تم حذف الدواء بنجاح.' });
    } catch (error) {
        console.log(error);
        return res.json({ success: false, msg: 'هناك خلل أعد المحاولة.' });
    }
}

const showMedicine = async (req, res) => {
    try {
        const pharmacy = await Pharmacy.findById(req.params.pharmacyId);
        const med = await PhMedicen.findById(req.params.medicineId).populate('medisenc');
        if (!med) {
            return res.redirect(`/medicine_home/${req.session.pharmId}?msg=1`);
        }

        const notifications = await Notification.find({ medicine: med.medisenc._id, pharmacy: pharmacy._id })
            .populate('medicine')
            .sort({ createdAt: -1 });
        const statusNotifications = await getStatusNotifications(pharmacy._id);
        const systemNotifications = notifications.map(n => ({ ...n.toObject(), source: 'SYSTEM' }));

        let allNotifications = [...systemNotifications, ...statusNotifications];



        const med_note = allNotifications.filter(n => {
            if (!n.medicine) return false;

            if (n.source === 'SYSTEM' || !n.source) {
                return n.medicine._id && n.medicine._id.toString() === med.medisenc._id.toString();
            }

            if (n.source === 'STATUS') {
                return n.medicine.medisenc && n.medicine.medisenc._id.toString() === med.medisenc._id.toString();
            }

            return false;
        }).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));





        const today = new Date();
        if (med.exp_date && new Date(med.exp_date) < today) {
            med.status = 'منتهية الصلاحية';
        } else if (med.quantity === 0) {
            med.status = 'غير متوفر';
        } else if (med.quantity <= med.alert_limit) {
            med.status = 'منخفضة الكمية';
        } else {
            med.status = 'جيدة الحالة';
        }

        res.render('pharmacyDashbord/medisenc/med_details', {
            page: med.medisenc.medName_en,
            pharmacy,
            med, med_note
        });
    } catch (error) {
        console.error(error);
        return res.redirect(`/medicine_home/${req.session.pharmId}?msg=1`);
    }
}

const exportMedicines = async (req, res) => {
    try {
        const pharmacy = await Pharmacy.findById(req.params.id);
        const meds = await PhMedicen.find({ pharmacy: pharmacy._id }).populate('medisenc');

        const workbook = new ExcelJS.Workbook();
        const sheet = workbook.addWorksheet('الأدوية والمنتجات');

        sheet.views = [{ rightToLeft: true }];

        sheet.columns = [
            { header: '#', key: 'index', width: 6 },
            { header: 'اسم الدواء (عربي)', key: 'medName_ar', width: 25 },
            { header: 'اسم الدواء (إنجليزي)', key: 'medName_en', width: 25 },
            { header: 'التصنيف', key: 'category', width: 20 },
            { header: 'الكمية', key: 'quantity', width: 10 },
            { header: 'سعر البيع', key: 'selling_price', width: 12 },
            { header: 'سعر الجملة', key: 'wholesale_price', width: 12 },
            { header: 'حد التنبيه', key: 'alert_limit', width: 12 },
            { header: 'تاريخ الانتهاء', key: 'exp_date', width: 14 },
            { header: 'الحالة', key: 'status', width: 16 },
        ];

        sheet.getRow(1).font = { bold: true };
        sheet.getRow(1).alignment = { horizontal: 'center' };

        const today = new Date();

        meds.forEach((m, i) => {
            let status;
            if (m.exp_date && new Date(m.exp_date) < today) {
                status = 'منتهية الصلاحية';
            } else if (m.quantity === 0) {
                status = 'غير متوفر';
            } else if (m.quantity <= m.alert_limit) {
                status = 'منخفضة الكمية';
            } else {
                status = 'جيدة الحالة';
            }

            sheet.addRow({
                index: i + 1,
                medName_ar: m.medisenc?.medName_ar || '',
                medName_en: m.medisenc?.medName_en || '',
                category: m.medisenc?.category || '',
                quantity: m.quantity,
                selling_price: m.selling_price,
                wholesale_price: m.wholesale_price,
                alert_limit: m.alert_limit,
                exp_date: m.exp_date ? new Date(m.exp_date).toLocaleDateString('en-GB') : '',
                status,
            });
        });

        sheet.columns.forEach(col => {
            col.alignment = { horizontal: 'center' };
        });

        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', `attachment; filename=medicines_${pharmacy._id}.xlsx`);

        await workbook.xlsx.write(res);
        res.end();
    } catch (error) {
        console.log(error);
        res.redirect(`/medicine_home/${req.params.id}?msg=1`);
    }
}

module.exports = { medicineHome, addMedicinePage, addMedicine, editMedicinePage, updateMedicine, deleteMedicine, showMedicine, exportMedicines };