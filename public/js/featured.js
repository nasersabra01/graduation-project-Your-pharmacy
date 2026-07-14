const slider = document.getElementById("pharmacySlider");
const nextBtn = document.getElementById("nextBtn");
const prevBtn = document.getElementById("prevBtn");

function getScrollAmount() {
    const card = slider.querySelector(".pharmacy-card");
    if (!card) return 0;

    const style = getComputedStyle(card);
    const gap = parseInt(style.marginRight) || 16;

    return card.offsetWidth + gap;
}

nextBtn.addEventListener("click", () => {
    slider.scrollBy({
        left: getScrollAmount(),
        behavior: "smooth"
    });
});

prevBtn.addEventListener("click", () => {
    slider.scrollBy({
        left: -getScrollAmount(),
        behavior: "smooth"
    });
});
