// ===== Copy Phone =====
const phones = document.querySelectorAll(".copyPhone");

phones.forEach(phone => {
    const originalText = phone.innerText;

    phone.addEventListener("click", () => {
        navigator.clipboard.writeText(originalText);

        phone.innerText = "✔ تم النسخ";

        setTimeout(() => {
            phone.innerText = originalText;
        }, 3000);
    });
});

// ===== Search & Filter =====
const searchInput = document.getElementById('searchInput');
const pharmacyFilter = document.getElementById('pharmacyFilter');
const offersGrid = document.getElementById('offersGrid');
const noResults = document.getElementById('noResults');
const visibleCount = document.getElementById('visibleCount');
const offersCount = document.getElementById('offersCount');

function filterOffers() {
    const searchTerm = searchInput.value.trim().toLowerCase();
    const selectedPharmacy = pharmacyFilter.value;
    const items = offersGrid.querySelectorAll('.offer-item');
    let count = 0;

    items.forEach(item => {
        const nameAr = item.dataset.nameAr || '';
        const nameEn = item.dataset.nameEn || '';
        const pharmacyId = item.dataset.pharmacy || '';

        // Search match
        const searchMatch = !searchTerm || 
            nameAr.includes(searchTerm) || 
            nameEn.includes(searchTerm);

        // Pharmacy filter match
        const filterMatch = selectedPharmacy === 'all' || pharmacyId === selectedPharmacy;

        if (searchMatch && filterMatch) {
            item.style.display = '';
            // Reset animation
            const card = item.querySelector('.offer-card');
            card.style.animation = 'none';
            card.offsetHeight; // trigger reflow
            card.style.animation = '';
            count++;
        } else {
            item.style.display = 'none';
        }
    });

    // Update counter
    visibleCount.textContent = count;

    // Show/hide no results
    if (count === 0 && items.length > 0) {
        noResults.style.display = 'block';
    } else {
        noResults.style.display = 'none';
    }
}

const searchBtn = document.getElementById('searchBtn');
const clearFilterBtn = document.getElementById('clearFilterBtn');

// Debounce for search input
let debounceTimer;
if (searchInput) {
    searchInput.addEventListener('input', () => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(filterOffers, 250);
    });

    searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            filterOffers();
        }
    });
}

if (pharmacyFilter) {
    pharmacyFilter.addEventListener('change', filterOffers);
}

if (searchBtn) {
    searchBtn.addEventListener('click', filterOffers);
}

if (clearFilterBtn) {
    clearFilterBtn.addEventListener('click', () => {
        if (searchInput) searchInput.value = '';
        if (pharmacyFilter) pharmacyFilter.value = 'all';
        filterOffers();
    });
}
