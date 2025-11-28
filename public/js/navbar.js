const isSuperuser = localStorage.getItem('isSuperuser');
const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';

const superuserDashboardLink = document.getElementById('superuser-dashboard-link');
const loginButton = document.getElementById('login-button');
const signupButton = document.getElementById('signup-button');
const logoutButton = document.getElementById('logout-button');

if (isSuperuser === 'true') {
    if (superuserDashboardLink) superuserDashboardLink.style.display = 'list-item';
}
if (isLoggedIn) {
    if (loginButton) loginButton.style.display = 'none';
    if (logoutButton) logoutButton.style.display = 'block';
} else {
    if (loginButton) loginButton.style.display = 'block';
    if (logoutButton) logoutButton.style.display = 'none';
}

if (logoutButton) {
    logoutButton.addEventListener('click', () => {
        localStorage.removeItem('isSuperuser');
        localStorage.removeItem('isLoggedIn');
        localStorage.removeItem('user');
        window.location.href = '/index.html';
    });
}

const navbarToggler = document.querySelector('.navbar-toggler');
const navbarCollapse = document.querySelector('.navbar-collapse');
if (navbarToggler && navbarCollapse) {
    navbarToggler.addEventListener('click', () => {
        navbarCollapse.classList.toggle('show');
    });
}
