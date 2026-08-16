try { require('dotenv').config(); } catch (e) { }
const connDB = require('./config/db');

const Pharmacy = require('./models/pharmacy.model');
const Medisenc = require('./models/Medisenc.model');
const PhMedicine = require('./models/PhMedicine.model');
const Offer = require('./models/Offers.model');
const Tip = require('./models/Tips.model');

const sampleMedicines = [
    {
        medName_ar: 'بنادول إكسترا',
        medName_en: 'Panadol Extra 500mg',
        active_ingredient: 'Paracetamol + Caffeine',
        category: 'مسكنات وخافضات حرارة',
        med_form: 'أقراص',
        concentration: 500,
        mg: 'mg',
        units: 24,
        need_prescription: false,
        origin_country: 'بريطانيا',
        use_instructions: 'قرص إلى قرصين كل 6-8 ساعات بعد الأكل عند اللزوم.',
        side_effects: 'نادر الحدوث عند الالتزام بالجرعة، قد يسبب أرق خفيف بسبب الكافيين.'
    },
    {
        medName_ar: 'أوجمنتين 1 جم',
        medName_en: 'Augmentin 1g',
        active_ingredient: 'Amoxicillin + Clavulanic Acid',
        category: 'مضادات حيوية',
        med_form: 'أقراص',
        concentration: 1000,
        mg: 'mg',
        units: 14,
        need_prescription: true,
        origin_country: 'بريطانيا',
        use_instructions: 'قرص واحد كل 12 ساعة مع وجبة الطعام لمدة 7 أيام.',
        side_effects: 'اضطراب خفيف بالجهاز الهضمي، غثيان أو إسهال عابر.'
    },
    {
        medName_ar: 'فولتارين 50 مجم',
        medName_en: 'Voltaren 50mg',
        active_ingredient: 'Diclofenac Sodium',
        category: 'مسكنات ومضادات التهاب',
        med_form: 'أقراص',
        concentration: 50,
        mg: 'mg',
        units: 20,
        need_prescription: false,
        origin_country: 'سويسرا',
        use_instructions: 'قرص بعد الأكل مرتين إلى ثلاث مرات يومياً.',
        side_effects: 'ألم بالمعدة أو حموضة لدى بعض المرضى.'
    },
    {
        medName_ar: 'كونكور 5 مجم',
        medName_en: 'Concor 5mg',
        active_ingredient: 'Bisoprolol Fumarate',
        category: 'أدوية القلب والضغط',
        med_form: 'أقراص',
        concentration: 5,
        mg: 'mg',
        units: 30,
        need_prescription: true,
        origin_country: 'ألمانيا',
        use_instructions: 'قرص واحد صباحاً يومياً مع أو بدون طعام.',
        side_effects: 'بطء في ضربات القلب، تعب مؤقت في بداية العلاج.'
    },
    {
        medName_ar: 'جلوكوفاج 500 مجم',
        medName_en: 'Glucophage 500mg',
        active_ingredient: 'Metformin Hydrochloride',
        category: 'أدوية السكري',
        med_form: 'أقراص',
        concentration: 500,
        mg: 'mg',
        units: 50,
        need_prescription: true,
        origin_country: 'فرنسا',
        use_instructions: 'قرص مرتين يومياً مع وجبات الطعام الرئيسية.',
        side_effects: 'اضطرابات معوية خفيفة تزول مع الوقت.'
    },
    {
        medName_ar: 'نيكسيوم 40 مجم',
        medName_en: 'Nexium 40mg',
        active_ingredient: 'Esomeprazole',
        category: 'أدوية الجهاز الهضمي',
        med_form: 'كبسولات',
        concentration: 40,
        mg: 'mg',
        units: 28,
        need_prescription: false,
        origin_country: 'السويد',
        use_instructions: 'كبسولة واحدة صباحاً قبل الإفطار بنصف ساعة.',
        side_effects: 'صداع خفيف أو إمساك/إسهال نادر.'
    },
    {
        medName_ar: 'فيتامين د3 50000 وحدة',
        medName_en: 'Vitamin D3 50000 IU',
        active_ingredient: 'Cholecalciferol',
        category: 'فيتامينات ومكملات غذائية',
        med_form: 'كبسولات هلامية',
        concentration: 50000,
        mg: 'IU',
        units: 12,
        need_prescription: false,
        origin_country: 'أمريكا',
        use_instructions: 'كبسولة واحدة أسبوعياً بعد وجبة دهنية دسمة.',
        side_effects: 'آمن جداً بالجرعات الموصى بها.'
    },
    {
        medName_ar: 'زيرتك 10 مجم',
        medName_en: 'Zyrtec 10mg',
        active_ingredient: 'Cetirizine Dihydrochloride',
        category: 'أدوية الحساسية',
        med_form: 'أقراص',
        concentration: 10,
        mg: 'mg',
        units: 20,
        need_prescription: false,
        origin_country: 'بلجيكا',
        use_instructions: 'قرص واحد مساءً قبل النوم عند التعرض للحساسية.',
        side_effects: 'نعاس خفيف وجفاف بالفم لدى بعض الحالات.'
    },
    {
        medName_ar: 'كريم بيبانثين بلس',
        medName_en: 'Bepanthen Plus Cream 30g',
        active_ingredient: 'Dexpanthenol + Chlorhexidine',
        category: 'العناية بالبشرة والجروح',
        med_form: 'كريم موضعي',
        concentration: 30,
        mg: 'g',
        units: 1,
        need_prescription: false,
        origin_country: 'ألمانيا',
        use_instructions: 'يدهن طبقة رقيقة على المنطقة المصابة مرتين يومياً.',
        side_effects: 'آمن جداً ونادراً ما يسبب تحسساً موضعياً.'
    },
    {
        medName_ar: 'أوميجا 3 بلس',
        medName_en: 'Omega 3 Plus 1000mg',
        active_ingredient: 'Fish Oil + EPA + DHA',
        category: 'فيتامينات ومكملات غذائية',
        med_form: 'كبسولات هلامية',
        concentration: 1000,
        mg: 'mg',
        units: 60,
        need_prescription: false,
        origin_country: 'كندا',
        use_instructions: 'كبسولة يومياً بعد وجبة الغداء.',
        side_effects: 'طعم سمكي خفيف بالفم.'
    },
    {
        medName_ar: 'بروفين 400 مجم',
        medName_en: 'Brufen 400mg',
        active_ingredient: 'Ibuprofen',
        category: 'مسكنات وخافضات حرارة',
        med_form: 'أقراص',
        concentration: 400,
        mg: 'mg',
        units: 30,
        need_prescription: false,
        origin_country: 'أمريكا',
        use_instructions: 'قرص واحد بعد الأكل مرتين إلى ثلاث مرات عند الألم.',
        side_effects: 'ألم خفيف بالمعدة إذا أخذ على معدة فارغة.'
    },
    {
        medName_ar: 'ستروميجا زنك 50 مجم',
        medName_en: 'Zinc Gluconate 50mg',
        active_ingredient: 'Zinc Gluconate',
        category: 'فيتامينات ومكملات غذائية',
        med_form: 'أقراص',
        concentration: 50,
        mg: 'mg',
        units: 30,
        need_prescription: false,
        origin_country: 'أمريكا',
        use_instructions: 'قرص واحد يومياً بعد الطعام لتقوية المناعة.',
        side_effects: 'غثيان خفيف في حال أخذه بدون طعام.'
    },
    {
        medName_ar: 'قطرة ريفريش تيرز للعين',
        medName_en: 'Refresh Tears Eye Drops 15ml',
        active_ingredient: 'Carboxymethylcellulose Sodium',
        category: 'أدوية العيون',
        med_form: 'قطرة',
        concentration: 15,
        mg: 'ml',
        units: 1,
        need_prescription: false,
        origin_country: 'أمريكا',
        use_instructions: 'قطرة أو قطرتان في كل عين 3-4 مرات يومياً لترطيب العين.',
        side_effects: 'زغللة طفيفة مؤقتة لمدة دقيقة بعد التقطير.'
    },
    {
        medName_ar: 'شراب بروسبان للكحة',
        medName_en: 'Prospan Cough Syrup 100ml',
        active_ingredient: 'Dried Ivy Leaf Extract',
        category: 'أدوية الجهاز التنفسي',
        med_form: 'شراب',
        concentration: 100,
        mg: 'ml',
        units: 1,
        need_prescription: false,
        origin_country: 'ألمانيا',
        use_instructions: '5 مل ثلاث مرات يومياً للبالغين بعد الأكل.',
        side_effects: 'طبيعي وآمن لجميع الفئات.'
    }
];

const sampleTips = [
    {
        title: 'الاستخدام الآمن والفعال للمضادات الحيوية',
        content: 'يجب إكمال كورس المضاد الحيوي كاملاً حتى لو شعرت بالتحسن بعد يومين، لتجنب حدوث مقاومة بكتيرية مستقبلاً، وتجنب استخدام المضادات لنزلات البرد الفيروسية.'
    },
    {
        title: 'طريقة حفظ الأدوية وقطرات العيون المنزلية',
        content: 'احفظ الأدوية في مكان جاف وبارد بعيداً عن الرطوبة وحرارة الحمام والمطبخ. قطرات العيون تفقد صلاحيتها بعد شهر واحد من فتح العبوة حتى لو كان تاريخ الانتهاء سارياً.'
    },
    {
        title: 'إرشادات هامة لمرضى السكري والضغط',
        content: 'احرص على فحص السكر والضغط بشكل دوري، وتناول الأدوية في مواعيدها الثابتة يومياً، ولا تقم بتغيير الجرعات دون استشارة الصيدلي أو الطبيب المعالج.'
    },
    {
        title: 'أفضل الأوقات لتناول الفيتامينات والمعادن',
        content: 'تناول فيتامين د وأوميجا 3 مع وجبة رئيسية دسمة لتحسين الامتصاص، بينما يفضل تناول الحديد على معدة فارغة أو مع فيتامين سي لزيادة فاعليته.'
    },
    {
        title: 'تجنب تناول المسكنات على معدة فارغة',
        content: 'المسكنات غير الستيرويدية (مثل البروفين والفولتارين) تفرز أحماضاً قد تسبب تهيج جدار المعدة، لذا احرص دائماً على تناولها بعد وجبة طعام كافية مع كوب ماء كامل.'
    }
];

async function seedData() {
    try {
        console.log('Connecting to database...');
        await connDB();

        const pharmacies = await Pharmacy.find();
        if (pharmacies.length === 0) {
            console.log('No pharmacies found in database. Please register or approve a pharmacy first.');
            process.exit(0);
        }

        console.log(`Found ${pharmacies.length} pharmacies. Seeding medicines, offers, and tips...`);

        // 1. Create or retrieve Base Medisenc
        const createdMedisencList = [];
        for (const medData of sampleMedicines) {
            let med = await Medisenc.findOne({ medName_en: medData.medName_en });
            if (!med) {
                med = await Medisenc.create(medData);
                console.log(`Created new Medisenc: ${med.medName_ar}`);
            }
            createdMedisencList.push(med);
        }

        // 2. For each pharmacy, seed PhMedicine, Offers, and Tips
        for (const pharmacy of pharmacies) {
            console.log(`\n========================================`);
            console.log(`Processing Pharmacy: ${pharmacy.pharmName} (ID: ${pharmacy._id})`);

            // Seed PhMedicines
            const phMedsCreated = [];
            for (let i = 0; i < createdMedisencList.length; i++) {
                const medisenc = createdMedisencList[i];
                let phMed = await PhMedicine.findOne({ pharmacy: pharmacy._id, medisenc: medisenc._id });

                const prices = [15, 20, 25, 30, 35, 40, 50, 65, 80, 110, 15, 22, 18, 28];
                const sellingPrice = prices[i % prices.length];
                const wholesalePrice = Math.round(sellingPrice * 0.75);
                const quantity = 15 + Math.floor(Math.random() * 40); // 15 to 55 units
                const alertLimit = 5 + Math.floor(Math.random() * 5); // 5 to 9 units
                const expDate = new Date();
                expDate.setFullYear(expDate.getFullYear() + 2); // 2 years in future

                if (!phMed) {
                    phMed = await PhMedicine.create({
                        pharmacy: pharmacy._id,
                        medisenc: medisenc._id,
                        selling_price: sellingPrice,
                        wholesale_price: wholesalePrice,
                        quantity: quantity,
                        alert_limit: alertLimit,
                        exp_date: expDate,
                        offer: false
                    });
                    console.log(`  + Added medicine stock: ${medisenc.medName_ar} (${quantity} units, ${sellingPrice} شيكل)`);
                } else {
                    // Update quantity if 0 so POS has stock
                    if (phMed.quantity <= 0) {
                        phMed.quantity = 30;
                        await phMed.save();
                    }
                    console.log(`  - Medicine already in stock: ${medisenc.medName_ar}`);
                }
                phMedsCreated.push(phMed);
            }

            // Seed Offers (apply offers to 3-4 random medicines)
            const offerCandidateMeds = phMedsCreated.slice(0, 4);
            for (const phMed of offerCandidateMeds) {
                let offer = await Offer.findOne({ pharmacy: pharmacy._id, medicine: phMed._id });
                if (!offer) {
                    const discountPercentage = 15 + Math.floor(Math.random() * 15); // 15% to 30%
                    const offerPrice = Number((phMed.selling_price * (1 - discountPercentage / 100)).toFixed(2));
                    const startDate = new Date();
                    const endDate = new Date();
                    endDate.setMonth(endDate.getMonth() + 2); // Valid for 2 months

                    offer = await Offer.create({
                        pharmacy: pharmacy._id,
                        medicine: phMed._id,
                        offerPrice: offerPrice,
                        discountPercentage: discountPercentage,
                        startDate: startDate,
                        endDate: endDate,
                        isActive: true
                    });

                    phMed.offer = true;
                    await phMed.save();

                    console.log(`  🔥 Added active offer on medicine ID ${phMed._id} (Price: ${phMed.selling_price} -> ${offerPrice} شيكل - خصم ${discountPercentage}%)`);
                }
            }

            // Seed Tips
            for (const tipData of sampleTips) {
                let tip = await Tip.findOne({ pharmacy: pharmacy._id, title: tipData.title });
                if (!tip) {
                    tip = await Tip.create({
                        pharmacy: pharmacy._id,
                        title: tipData.title,
                        content: tipData.content,
                        isActive: true
                    });
                    console.log(`  💡 Added Tip: ${tip.title}`);
                }
            }
        }

        console.log(`\n🎉 Data seeding completed successfully for all pharmacies!`);
        process.exit(0);

    } catch (err) {
        console.error('Error seeding data:', err);
        process.exit(1);
    }
}

seedData();
