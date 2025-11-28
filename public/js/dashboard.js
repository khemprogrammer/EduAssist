document.addEventListener('DOMContentLoaded', () => {
  const nav = document.querySelector('.sidebar-nav');
  const buttons = Array.from(document.querySelectorAll('.sidebar-item'));
  const indicator = document.querySelector('.active-indicator');
  const sections = Array.from(document.querySelectorAll('.section-block'));

  const setIndicator = (btn) => {
    const rect = btn.getBoundingClientRect();
    const navRect = nav.getBoundingClientRect();
    const top = rect.top - navRect.top + nav.scrollTop;
    indicator.style.top = `${top}px`;
    indicator.style.height = `${rect.height}px`;
  };

  const showSection = (selector) => {
    sections.forEach(s => s.classList.remove('active'));
    const target = document.querySelector(selector);
    if (target) target.classList.add('active');
  };

  const activate = (btn) => {
    buttons.forEach(b => b.classList.toggle('active', b === btn));
    setIndicator(btn);
    const selector = btn.getAttribute('data-target');
    showSection(selector);
  };

  if (buttons.length) activate(buttons[0]);

  buttons.forEach(btn => {
    btn.addEventListener('click', () => {
      activate(btn);
    });
  });
});
