const scrollBtn = document.getElementById('scrollBtn');
const arrowIcon = scrollBtn.querySelector('i');

function updateScrollButtonIcon() {
    const scrollTop = window.scrollY;
    const windowHeight = window.innerHeight;
    const fullHeight = document.body.scrollHeight;

    if (scrollTop + windowHeight >= fullHeight - 50) {
        arrowIcon.classList.remove('fa-angle-down');
        arrowIcon.classList.add('fa-angle-up');
    } else {
        arrowIcon.classList.remove('fa-angle-up');
        arrowIcon.classList.add('fa-angle-down');
    }
}

scrollBtn.addEventListener('click', () => {
    const scrollTop = window.scrollY;
    const windowHeight = window.innerHeight;
    const fullHeight = document.body.scrollHeight;

    if (scrollTop + windowHeight >= fullHeight - 50) {
        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
    } else {
        window.scrollTo({
            top: fullHeight,
            behavior: 'smooth'
        });
    }
});

window.addEventListener('scroll', updateScrollButtonIcon);
window.addEventListener('load', updateScrollButtonIcon);
