function isInValid(input){
    if(!input.value.trim()){
        input.classList.add('is-invalid');
        return true;
    } else {
        input.classList.remove('is-invalid');
        return false;
    }
}

document.getElementById('add_med_form').addEventListener('submit', async (e) => {
    e.preventDefault();

    const inputs= e.target.querySelectorAll('input,select');
    let hasError= false;
    inputs.forEach(input => {
        if(isInValid(input)) hasError= true;
    });
    if(hasError) return;

    const formData= new FormData(e.target);

    const data= {
        medName_ar: formData.get('medName_ar'),
        medName_en: formData.get('medName_en'),
        active_ingredient: formData.get('active_ingredient'),
        category: formData.get('category'),
        med_form: formData.get('med_form'),
        concentration: formData.get('concentration'),
        mg: formData.get('mg'),
        units: formData.get('units'),
        take_method: formData.get('take_method'),
        need_prescription: formData.get('need_prescription') === 'on',
        selling_price: formData.get('selling_price'),
        wholesale_price: formData.get('wholesale_price'),
        quantity: formData.get('quantity'),
        alert_limit: formData.get('alert_limit'),
        exp_date: formData.get('exp_date'),
        origin_country: formData.get('origin_country'),
        use_instructions: formData.get('use_instructions'),
        side_effects: formData.get('side_effects'),
    };

    const res= await fetch('/add_medicine', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
    });

    const result= await res.json();
        if (!result.success) {
        document.getElementById('errorMsg').textContent = result.msg;
    } else {
        window.location.href = result.redirect;
    }

});