/**
 * CineStream - Core Logic
 * Powered by TMDB API
 */

// API Configuration
// IMPORTANT: Replace 'YOUR_TMDB_API_KEY' with your actual API key from https://www.themoviedb.org/settings/api
const API_KEY = 'YOUR_TMDB_API_KEY';
const BASE_URL = 'https://api.themoviedb.org/3';
const IMG_URL = 'https://image.tmdb.org/t/p/w500';
const BACKDROP_URL = 'https://image.tmdb.org/t/p/original';

// State Management
let currentPage = 1;
let currentSort = 'popularity.desc';
let currentGenre = '';
let currentSearch = '';
let isLoading = false;
let totalPages = 1;
let favorites = JSON.parse(localStorage.getItem('cineStream_favorites')) || [];

// DOM Elements
const movieGrid = document.getElementById('movie-grid');
const searchInput = document.getElementById('search-input');
const sortSelect = document.getElementById('sort-select');
const genreSelect = document.getElementById('genre-select');
const sectionTitle = document.getElementById('section-title');
const loadingMore = document.getElementById('loading-more');
const modal = document.getElementById('movie-modal');
const modalContent = document.getElementById('modal-content');
const modalClose = document.getElementById('modal-close');
const modalOverlay = document.getElementById('modal-overlay');
const favoritesBtn = document.getElementById('favorites-btn');
const favoritesCount = document.getElementById('favorites-count');
const toast = document.getElementById('toast');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    fetchGenres();
    fetchMovies();
    updateFavoritesCount();
    setupInfiniteScroll();
});

// --- API Functions ---

async function fetchMovies(page = 1, append = false) {
    if (isLoading) return;
    isLoading = true;
    
    if (!append) {
        movieGrid.innerHTML = ''; // Show skeletons (they are in HTML initially, but JS clears them)
        showSkeletons();
    }
    
    let url = '';
    if (currentSearch) {
        url = `${BASE_URL}/search/movie?api_key=${API_KEY}&query=${encodeURIComponent(currentSearch)}&page=${page}`;
        sectionTitle.textContent = `Search Results for "${currentSearch}"`;
    } else {
        url = `${BASE_URL}/discover/movie?api_key=${API_KEY}&sort_by=${currentSort}&with_genres=${currentGenre}&page=${page}`;
        sectionTitle.textContent = currentGenre ? `Movies by Genre` : `Popular Movies`;
    }

    try {
        const response = await fetch(url);
        if (!response.ok) throw new Error('API Error');
        const data = await response.json();
        
        if (data.results) {
            totalPages = data.total_pages;
            if (!append) movieGrid.innerHTML = '';
            
            if (data.results.length === 0) {
                movieGrid.innerHTML = `<div class="no-results">No movies found. Try a different search!</div>`;
            } else {
                renderMovies(data.results);
                if (page === 1 && !currentSearch) updateHero(data.results[0]);
            }
        }
    } catch (error) {
        console.error('Error fetching movies:', error);
        if (!append) {
            showToast('Using mock data. Please add your TMDB API key for live results.');
            renderMockData();
        } else {
            showToast('Failed to fetch more movies.');
        }
    } finally {
        isLoading = false;
        loadingMore.classList.remove('active');
        hideSkeletons();
    }
}

async function fetchGenres() {
    try {
        const response = await fetch(`${BASE_URL}/genre/movie/list?api_key=${API_KEY}`);
        const data = await response.json();
        if (data.genres) {
            data.genres.forEach(genre => {
                const option = document.createElement('option');
                option.value = genre.id;
                option.textContent = genre.name;
                genreSelect.appendChild(option);
            });
        }
    } catch (error) {
        console.error('Error fetching genres:', error);
    }
}

async function fetchMovieDetails(id) {
    try {
        const response = await fetch(`${BASE_URL}/movie/${id}?api_key=${API_KEY}&append_to_response=videos,credits`);
        if (!response.ok) throw new Error('API Error');
        const data = await response.json();
        renderMovieDetails(data);
    } catch (error) {
        console.error('Error fetching movie details:', error);
        // Fallback for mock data if API fails
        const mockMovies = [
            { id: 1, title: 'Interstellar', vote_average: 8.7, release_date: '2014-11-07', poster_path: 'https://image.tmdb.org/t/p/w500/gEU2QniE6E77NI6vCU67oYvO36m.jpg', backdrop_path: 'https://image.tmdb.org/t/p/original/rAiSYpX6uYzd9j1XqR7LoSr9oYm.jpg', overview: 'The adventures of a group of explorers who make use of a newly discovered wormhole to surpass the limitations on human space travel and conquer the vast distances involved in an interstellar voyage.', runtime: 169, genres: [{name: 'Sci-Fi'}, {name: 'Drama'}] },
            { id: 2, title: 'Inception', vote_average: 8.8, release_date: '2010-07-16', poster_path: 'https://image.tmdb.org/t/p/w500/9gk7Y98S06RSH2Ihp6cyzNZq6fs.jpg', backdrop_path: 'https://image.tmdb.org/t/p/original/s3TBrjBwsZ6G6DMsIBdnlv6iCqM.jpg', overview: 'Cobb, a skilled thief who commits corporate espionage by infiltrating the subconscious of his targets is offered a chance to regain his old life as payment for a task considered to be impossible: \"inception\", the implantation of another person\'s idea into a target\'s subconscious.', runtime: 148, genres: [{name: 'Action'}, {name: 'Sci-Fi'}] },
            { id: 3, title: 'The Dark Knight', vote_average: 9.0, release_date: '2008-07-18', poster_path: 'https://image.tmdb.org/t/p/w500/qJ2tW6WMUDp9EXm7IbmG94aWLDq.jpg', backdrop_path: 'https://image.tmdb.org/t/p/original/nMKdUUTNzUkvm9pCKSkSRpS09oZ.jpg', overview: 'Batman raises the stakes in his war on crime. With the help of Lt. Jim Gordon and District Attorney Harvey Dent, Batman sets out to dismantle the remaining criminal organizations that plague the streets. The partnership proves to be effective, but they soon find themselves prey to a reign of chaos unleashed by a rising criminal mastermind known to the terrified citizens of Gotham as the Joker.', runtime: 152, genres: [{name: 'Action'}, {name: 'Crime'}] },
            { id: 4, title: 'The Matrix', vote_average: 8.7, release_date: '1999-03-31', poster_path: 'https://image.tmdb.org/t/p/w500/f89U3Y9SJuCYFJj7v0qy1z9sYpw.jpg', backdrop_path: 'https://image.tmdb.org/t/p/original/dXNAPwY7Vrq7oTsnDE0zPYYp66R.jpg', overview: 'Set in the 22nd century, The Matrix tells the story of a computer hacker who joins a group of underground insurgents fighting the vast and powerful computers who now rule the earth.', runtime: 136, genres: [{name: 'Action'}, {name: 'Sci-Fi'}] },
            { id: 5, title: 'Pulp Fiction', vote_average: 8.9, release_date: '1994-10-14', poster_path: 'https://image.tmdb.org/t/p/w500/d5iIl9h9FvS6P9IqThHbrsSTIu7.jpg', backdrop_path: 'https://image.tmdb.org/t/p/original/suaYUdbvM7vO1dn9G360CDjgRre.jpg', overview: 'A burger-loving hit man, his philosophical partner, a drug-addled gangster\'s moll and a washed-up boxer converge in this sprawling, comedic crime caper. Their adventures unfurl in three stories that ingeniously trip back and forth in time.', runtime: 154, genres: [{name: 'Thriller'}, {name: 'Crime'}] },
            { id: 6, title: 'Fight Club', vote_average: 8.8, release_date: '1999-10-15', poster_path: 'https://image.tmdb.org/t/p/w500/pB8BjbPvSllmB6s0PWhq7uOUpvX.jpg', backdrop_path: 'https://image.tmdb.org/t/p/original/hZ9989Yp7O6I7m9v9yS9K7LwHlB.jpg', overview: 'A ticking-time-bomb insomniac and a slippery soap salesman channel primal male aggression into a shocking new form of therapy. Their concept catches on, with underground \"fight clubs\" forming in every town, until an eccentric gets in the way and ignites an out-of-control spiral toward oblivion.', runtime: 139, genres: [{name: 'Drama'}] }
        ];
        const mockMovie = mockMovies.find(m => m.id === id);
        if (mockMovie) {
            renderMovieDetails(mockMovie);
        } else {
            modalContent.innerHTML = '<div class="no-results">Failed to load details.</div>';
        }
    }
}

// --- UI Functions ---

function renderMovies(movies) {
    movies.forEach(movie => {
        const movieCard = document.createElement('div');
        movieCard.className = 'movie-card';
        movieCard.innerHTML = `
            <div class="movie-card__img">
                <img src="${movie.poster_path ? (movie.poster_path.startsWith('http') ? movie.poster_path : IMG_URL + movie.poster_path) : 'https://placehold.co/500x750?text=No+Poster'}" alt="${movie.title}" loading="lazy">
                <div class="movie-card__rating">
                    <i class="fas fa-star"></i> ${movie.vote_average.toFixed(1)}
                </div>
            </div>
            <div class="movie-card__info">
                <h3 class="movie-card__title">${movie.title}</h3>
                <div class="movie-card__meta">
                    <span>${movie.release_date ? movie.release_date.split('-')[0] : 'N/A'}</span>
                    <button class="movie-card__fav ${favorites.includes(movie.id) ? 'active' : ''}" data-id="${movie.id}">
                        <i class="${favorites.includes(movie.id) ? 'fas' : 'far'} fa-heart"></i>
                    </button>
                </div>
            </div>
        `;
        
        movieCard.addEventListener('click', (e) => {
            if (e.target.closest('.movie-card__fav')) {
                toggleFavorite(movie.id, e.target.closest('.movie-card__fav'));
            } else {
                openModal(movie.id);
            }
        });
        
        movieGrid.appendChild(movieCard);
    });
}

function updateHero(movie) {
    const heroBackdrop = document.getElementById('hero-backdrop');
    const heroTitle = document.getElementById('hero-title');
    const heroOverview = document.getElementById('hero-overview');
    const heroDetailsBtn = document.getElementById('hero-details-btn');
    
    if (movie) {
        const backdrop = movie.backdrop_path ? (movie.backdrop_path.startsWith('http') ? movie.backdrop_path : BACKDROP_URL + movie.backdrop_path) : '';
        heroBackdrop.style.backgroundImage = backdrop ? `url(${backdrop})` : 'none';
        heroTitle.textContent = movie.title;
        heroOverview.textContent = movie.overview;
        heroDetailsBtn.onclick = () => openModal(movie.id);
    }
}

function renderMovieDetails(movie) {
    const isFavorite = favorites.includes(movie.id);
    const trailer = movie.videos ? movie.videos.results.find(v => v.type === 'Trailer') : null;
    
    modalContent.innerHTML = `
        <div class="modal__header">
            <img src="${movie.backdrop_path ? (movie.backdrop_path.startsWith('http') ? movie.backdrop_path : BACKDROP_URL + movie.backdrop_path) : 'https://placehold.co/1280x720?text=No+Backdrop'}" class="modal__backdrop" alt="${movie.title}">
        </div>
        <div class="modal__body">
            <img src="${movie.poster_path ? (movie.poster_path.startsWith('http') ? movie.poster_path : IMG_URL + movie.poster_path) : 'https://placehold.co/500x750?text=No+Poster'}" class="modal__poster" alt="${movie.title}">
            <div class="modal__details">
                <h2 class="modal__details-title">${movie.title}</h2>
                <div class="modal__details-meta">
                    <span><i class="fas fa-calendar-alt"></i> ${movie.release_date}</span>
                    <span><i class="fas fa-star"></i> ${movie.vote_average.toFixed(1)}</span>
                    <span><i class="fas fa-clock"></i> ${movie.runtime} min</span>
                </div>
                <div class="modal__details-genres">
                    ${movie.genres.map(g => `<span class="genre-tag">${g.name}</span>`).join('')}
                </div>
                <p class="modal__details-overview">${movie.overview}</p>
                <div class="modal__actions">
                    ${trailer ? `<a href="https://www.youtube.com/watch?v=${trailer.key}" target="_blank" class="btn btn--primary"><i class="fas fa-play"></i> Watch Trailer</a>` : ''}
                    <button class="btn btn--outline" id="modal-fav-btn">
                        <i class="${isFavorite ? 'fas' : 'far'} fa-heart"></i> ${isFavorite ? 'In Favorites' : 'Add to Favorites'}
                    </button>
                </div>
            </div>
        </div>
    `;
    
    const modalFavBtn = document.getElementById('modal-fav-btn');
    modalFavBtn.addEventListener('click', () => {
        toggleFavorite(movie.id);
        const newStatus = favorites.includes(movie.id);
        modalFavBtn.innerHTML = `<i class="${newStatus ? 'fas' : 'far'} fa-heart"></i> ${newStatus ? 'In Favorites' : 'Add to Favorites'}`;
        
        // Update the card in the background grid if it exists
        const cardFavBtn = movieGrid.querySelector(`.movie-card__fav[data-id="${movie.id}"]`);
        if (cardFavBtn) {
            cardFavBtn.classList.toggle('active', newStatus);
            cardFavBtn.querySelector('i').className = `${newStatus ? 'fas' : 'far'} fa-heart`;
        }
    });
}

// --- Interaction Functions ---

function openModal(id) {
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
    modalContent.innerHTML = '<div class="spinner"></div>';
    fetchMovieDetails(id);
}

function closeModal() {
    modal.classList.remove('active');
    document.body.style.overflow = '';
}

function toggleFavorite(id, btnElement = null) {
    const index = favorites.indexOf(id);
    if (index > -1) {
        favorites.splice(index, 1);
        showToast('Removed from favorites');
    } else {
        favorites.push(id);
        showToast('Added to favorites!');
    }
    
    localStorage.setItem('cineStream_favorites', JSON.stringify(favorites));
    updateFavoritesCount();
    
    if (btnElement) {
        const isFav = favorites.includes(id);
        btnElement.classList.toggle('active', isFav);
        btnElement.querySelector('i').className = `${isFav ? 'fas' : 'far'} fa-heart`;
    }
}

function updateFavoritesCount() {
    favoritesCount.textContent = favorites.length;
}

function showToast(message) {
    toast.textContent = message;
    toast.classList.add('active');
    setTimeout(() => toast.classList.remove('active'), 3000);
}

function showSkeletons() {
    // Skeletons are static in HTML for initial load, 
    // but if we reload we might need to add them back
    for (let i = 0; i < 8; i++) {
        const skel = document.createElement('div');
        skel.className = 'skeleton-card';
        movieGrid.appendChild(skel);
    }
}

function hideSkeletons() {
    const skeletons = movieGrid.querySelectorAll('.skeleton-card');
    skeletons.forEach(s => s.remove());
}

// --- Event Listeners ---

sortSelect.addEventListener('change', (e) => {
    currentSort = e.target.value;
    currentPage = 1;
    fetchMovies();
});

genreSelect.addEventListener('change', (e) => {
    currentGenre = e.target.value;
    currentPage = 1;
    fetchMovies();
});

// Debounced Search
let debounceTimer;
searchInput.addEventListener('input', (e) => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
        currentSearch = e.target.value;
        currentPage = 1;
        fetchMovies();
    }, 500);
});

modalClose.addEventListener('click', closeModal);
modalOverlay.addEventListener('click', closeModal);

favoritesBtn.addEventListener('click', () => {
    if (favorites.length === 0) {
        showToast('Your favorites list is empty!');
        return;
    }
    
    // Toggle view between favorites and discovery
    if (sectionTitle.textContent === 'Your Favorites') {
        currentSearch = '';
        currentPage = 1;
        fetchMovies();
    } else {
        displayFavorites();
    }
});

async function displayFavorites() {
    sectionTitle.textContent = 'Your Favorites';
    movieGrid.innerHTML = '';
    showSkeletons();
    
    const favMovies = [];
    for (const id of favorites) {
        try {
            const res = await fetch(`${BASE_URL}/movie/${id}?api_key=${API_KEY}`);
            const data = await res.json();
            favMovies.push(data);
        } catch (e) { console.error(e); }
    }
    
    hideSkeletons();
    renderMovies(favMovies);
}

// Infinite Scroll
function setupInfiniteScroll() {
    const observer = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting && !isLoading && currentPage < totalPages && !currentSearch && sectionTitle.textContent !== 'Your Favorites') {
            currentPage++;
            loadingMore.classList.add('active');
            fetchMovies(currentPage, true);
        }
    }, { threshold: 1.0 });
    
    observer.observe(loadingMore);
}

// --- Mock Data for Demo ---
function renderMockData() {
    const mockMovies = [
        { 
            id: 1, 
            title: 'Interstellar', 
            vote_average: 8.7, 
            release_date: '2014-11-07', 
            poster_path: 'https://image.tmdb.org/t/p/w500/gEU2QniE6E77NI6vCU67oYvO36m.jpg', 
            backdrop_path: 'https://image.tmdb.org/t/p/original/rAiSYpX6uYzd9j1XqR7LoSr9oYm.jpg', 
            overview: 'The adventures of a group of explorers who make use of a newly discovered wormhole to surpass the limitations on human space travel and conquer the vast distances involved in an interstellar voyage.' 
        },
        { 
            id: 2, 
            title: 'Inception', 
            vote_average: 8.8, 
            release_date: '2010-07-16', 
            poster_path: 'https://image.tmdb.org/t/p/w500/9gk7Y98S06RSH2Ihp6cyzNZq6fs.jpg', 
            backdrop_path: 'https://image.tmdb.org/t/p/original/s3TBrjBwsZ6G6DMsIBdnlv6iCqM.jpg', 
            overview: 'Cobb, a skilled thief who commits corporate espionage by infiltrating the subconscious of his targets is offered a chance to regain his old life as payment for a task considered to be impossible: \"inception\", the implantation of another person\'s idea into a target\'s subconscious.' 
        },
        { 
            id: 3, 
            title: 'The Dark Knight', 
            vote_average: 9.0, 
            release_date: '2008-07-18', 
            poster_path: 'https://image.tmdb.org/t/p/w500/qJ2tW6WMUDp9EXm7IbmG94aWLDq.jpg', 
            backdrop_path: 'https://image.tmdb.org/t/p/original/nMKdUUTNzUkvm9pCKSkSRpS09oZ.jpg', 
            overview: 'Batman raises the stakes in his war on crime. With the help of Lt. Jim Gordon and District Attorney Harvey Dent, Batman sets out to dismantle the remaining criminal organizations that plague the streets. The partnership proves to be effective, but they soon find themselves prey to a reign of chaos unleashed by a rising criminal mastermind known to the terrified citizens of Gotham as the Joker.' 
        },
        { 
            id: 4, 
            title: 'The Matrix', 
            vote_average: 8.7, 
            release_date: '1999-03-31', 
            poster_path: 'https://image.tmdb.org/t/p/w500/f89U3Y9SJuCYFJj7v0qy1z9sYpw.jpg', 
            backdrop_path: 'https://image.tmdb.org/t/p/original/dXNAPwY7Vrq7oTsnDE0zPYYp66R.jpg', 
            overview: 'Set in the 22nd century, The Matrix tells the story of a computer hacker who joins a group of underground insurgents fighting the vast and powerful computers who now rule the earth.' 
        },
        { 
            id: 5, 
            title: 'Pulp Fiction', 
            vote_average: 8.9, 
            release_date: '1994-10-14', 
            poster_path: 'https://image.tmdb.org/t/p/w500/d5iIl9h9FvS6P9IqThHbrsSTIu7.jpg', 
            backdrop_path: 'https://image.tmdb.org/t/p/original/suaYUdbvM7vO1dn9G360CDjgRre.jpg', 
            overview: 'A burger-loving hit man, his philosophical partner, a drug-addled gangster\'s moll and a washed-up boxer converge in this sprawling, comedic crime caper. Their adventures unfurl in three stories that ingeniously trip back and forth in time.' 
        },
        { 
            id: 6, 
            title: 'Fight Club', 
            vote_average: 8.8, 
            release_date: '1999-10-15', 
            poster_path: 'https://image.tmdb.org/t/p/w500/pB8BjbPvSllmB6s0PWhq7uOUpvX.jpg', 
            backdrop_path: 'https://image.tmdb.org/t/p/original/hZ9989Yp7O6I7m9v9yS9K7LwHlB.jpg', 
            overview: 'A ticking-time-bomb insomniac and a slippery soap salesman channel primal male aggression into a shocking new form of therapy. Their concept catches on, with underground \"fight clubs\" forming in every town, until an eccentric gets in the way and ignites an out-of-control spiral toward oblivion.' 
        }
    ];
    
    movieGrid.innerHTML = '';
    renderMovies(mockMovies);
    updateHero(mockMovies[0]);
}
