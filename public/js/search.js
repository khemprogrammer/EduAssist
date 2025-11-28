document.addEventListener('DOMContentLoaded', () => {
  const searchInput = document.getElementById('expert-search-input');
  const findExpertsButton = document.getElementById('find-experts-button');
  const searchResultsContainer = document.getElementById('expert-search-results');

  let allExperts = [];

  const fetchExperts = async () => {
    try {
      const response = await fetch('/experts.html');
      const text = await response.text();
      const parser = new DOMParser();
      const doc = parser.parseFromString(text, 'text/html');
      const expertCards = doc.querySelectorAll('.expert-card');

      allExperts = Array.from(expertCards).map(card => {
        const name = card.querySelector('h3').textContent;
        const qualification = card.querySelector('.expert-qualification').textContent;
        const bio = card.querySelector('.expert-bio').textContent;
        return { name, qualification, bio, html: card.outerHTML };
      });

      if (window.location.pathname.includes('search-results.html')) {
        const urlParams = new URLSearchParams(window.location.search);
        const query = urlParams.get('query');
        if (query) {
          searchInput.value = query;
          filterExperts(query);
        } else {
          displayExperts(allExperts);
        }
      }
    } catch (error) {
      console.error('Error fetching experts:', error);
    }
  };

  const displayExperts = (experts) => {
    if (searchResultsContainer) {
      searchResultsContainer.innerHTML = '';
      if (!experts.length) {
        searchResultsContainer.innerHTML = '<p>No experts found matching your search.</p>';
        return;
      }
      experts.forEach(expert => {
        searchResultsContainer.insertAdjacentHTML('beforeend', expert.html);
      });
    }
  };

  const filterExperts = (query) => {
    const lowerCaseQuery = query.toLowerCase();
    const filtered = allExperts.filter(expert =>
      expert.qualification.toLowerCase().includes(lowerCaseQuery) ||
      expert.name.toLowerCase().includes(lowerCaseQuery)
    );
    displayExperts(filtered);
  };

  if (findExpertsButton) {
    findExpertsButton.addEventListener('click', () => {
      const query = searchInput.value;
      if (window.location.pathname.includes('search-results.html')) {
        filterExperts(query);
      } else {
        window.location.href = `/search-results.html?query=${encodeURIComponent(query)}`;
      }
    });
  }

  if (searchInput && window.location.pathname.includes('search-results.html')) {
    searchInput.addEventListener('input', () => filterExperts(searchInput.value));
  }

  fetchExperts();
});
