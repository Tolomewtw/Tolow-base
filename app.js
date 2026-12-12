
/* ==========================================
   TOLOW'S BASE — VERSION 2
   Powered by The Movie Database (TMDB)
========================================== */

// 1. ADD YOUR TMDB API KEY HERE
const TMDB_API_KEY = "87ec2ca396ecd82e8ad08123aa4f3a44";

const API_BASE = "https://api.themoviedb.org/3";
const IMAGE_BASE = "https://image.tmdb.org/t/p/";

const IMAGE_SIZE = "w500";
const BACKDROP_SIZE = "w1280";

// 2. APP STATE
let movies = [];
let genres = [];
let currentGenre = "All";
let currentView = "home";
let currentMovie = null;
let searchTimer = null;

let myList = [];

try {
  myList = JSON.parse(localStorage.getItem("tolows-my-list")) || [];
  if (!Array.isArray(myList)) myList = [];
} catch {
  myList = [];
}

// 3. HTML ELEMENTS
const movieGrid = document.getElementById("movie-grid");
const searchInput = document.getElementById("search");
const emptyState = document.getElementById("empty-state");
const sectionTitle = document.getElementById("section-title");
const filters = document.getElementById("filters");

const movieDialog = document.getElementById("movie-dialog");
const dialogArt = document.getElementById("dialog-art");
const dialogMeta = document.getElementById("dialog-meta");
const dialogTitle = document.getElementById("dialog-title");
const dialogDescription = document.getElementById("dialog-description");

const closeDialogBtn = document.getElementById("close-dialog");
const watchBtn = document.getElementById("watch-btn");
const saveBtn = document.getElementById("save-btn");
const videoPlayer = document.getElementById("video-player");
const movieFrame = document.getElementById("movie-frame");

let movieSources = [];
const rightsNote = document.getElementById("rights-note");

const listCount = document.getElementById("list-count");
const exploreBtn = document.getElementById("explore-btn");
const heroInfoBtn = document.getElementById("hero-info-btn");
const installBtn = document.getElementById("install-btn");
// LOAD AUTHORIZED MOVIE SOURCES
async function loadMovieSources() {
  try {
    const response = await fetch("./movie_sources.json");

    if (!response.ok) {
      throw new Error("Movie sources unavailable");
    }

    const data = await response.json();
    movieSources = Array.isArray(data.sources) ? data.sources : [];

  } catch (error) {
    console.error("Could not load movie sources:", error);
    movieSources = [];
  }
}

// OPEN AN AUTHORIZED MOVIE

function openMovieSource(movieId) {
  const source = movieSources.find(item =>
    String(item.tmdb_id) === String(movieId) &&
    item.rights_verified === true
  );

  if (!source || !videoPlayer) {
    if (rightsNote) {
      rightsNote.textContent =
        "No verified full-movie playback source is available yet.";
      rightsNote.classList.remove("hidden");
    }
    return;
  }

  // Stop any previous Commons video
  const oldVideo = document.getElementById("commons-video");

  if (oldVideo) {
    oldVideo.pause();
    oldVideo.remove();
  }

  // Wikimedia Commons direct video playback
  if (source.type === "commons" && source.video_url) {
    movieFrame.src = "";
    movieFrame.classList.add("hidden");

    const video = document.createElement("video");

    video.id = "commons-video";
    video.className = "video-player";
    video.controls = true;
    video.playsInline = true;
    video.preload = "metadata";

    const videoSource = document.createElement("source");
    videoSource.src = source.video_url;
    videoSource.type = "video/ogg";

    video.appendChild(videoSource);
    video.appendChild(
      document.createTextNode(
        "Your browser does not support this video format."
      )
    );

    videoPlayer.appendChild(video);
    videoPlayer.classList.remove("hidden");

    video.play().catch(() => {
      // User can press Play manually.
    });

    if (rightsNote) {
      rightsNote.textContent = source.attribution || "Public-domain film via Wikimedia Commons.";
      rightsNote.classList.remove("hidden");
    }

    return;
  }

  // Internet Archive or YouTube
  let embedUrl = "";

  if (source.type === "archive" && source.identifier) {
    embedUrl =
      `https://archive.org/embed/${encodeURIComponent(source.identifier)}`;
  }

  if (source.type === "youtube" && source.video_id) {
    embedUrl =
      `https://www.youtube-nocookie.com/embed/${encodeURIComponent(source.video_id)}`;
  }

  if (!embedUrl || !movieFrame) return;

  movieFrame.classList.remove("hidden");
  movieFrame.src = embedUrl;

  videoPlayer.classList.remove("hidden");

  if (rightsNote) {
    rightsNote.textContent =
      "Playback provided by the authorized content source.";
    rightsNote.classList.remove("hidden");
  }
}

// 4. TMDB API REQUEST
async function tmdb(endpoint, params = {}) {
  if (
    !TMDB_API_KEY ||
    TMDB_API_KEY === "PASTE_YOUR_TMDB_V3_API_KEY_HERE"
  ) {
    throw new Error("Please add your TMDB API key in app.js.");
  }

  const url = new URL(`${API_BASE}${endpoint}`);

  url.search = new URLSearchParams({
    api_key: TMDB_API_KEY,
    language: "en-US",
    ...params
  }).toString();

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`TMDB error: ${response.status}`);
  }

  return response.json();
}

// 5. LOAD GENRES
async function loadGenres() {
  const data = await tmdb("/genre/movie/list");

  genres = data.genres || [];
  renderGenreButtons();
}

function renderGenreButtons() {
  if (!filters) return;

  filters.innerHTML = "";

  const allButton = createGenreButton("All");
  filters.appendChild(allButton);

  genres.forEach(genre => {
    filters.appendChild(createGenreButton(genre.name));
  });
}

function createGenreButton(name) {
  const button = document.createElement("button");

  button.className =
    "filter-chip" + (currentGenre === name ? " selected" : "");

  button.dataset.genre = name;
  button.textContent = name;

  button.addEventListener("click", () => {
    currentGenre = name;

    renderGenreButtons();
    applyFilters();
  });

  return button;
}

// 6. LOAD MOVIES
async function loadPopularMovies() {
  showLoading();

  try {
    const data = await tmdb("/movie/popular", {
      page: "1"
    });

    movies = data.results || [];
    currentGenre = "All";

    renderGenreButtons();
    renderMovies(movies);

    if (sectionTitle) {
      sectionTitle.textContent = "Discover films";
    }
  } catch (error) {
    showError(error.message);
  }
}

async function loadTrendingMovies() {
  showLoading();

  try {
    const data = await tmdb("/trending/movie/week");

    movies = data.results || [];
    currentGenre = "All";

    renderGenreButtons();
    renderMovies(movies);

    if (sectionTitle) {
      sectionTitle.textContent = "Trending this week";
    }
  } catch (error) {
    showError(error.message);
  }
}

// 7. MOVIE POSTERS AND CARDS
function renderMovies(movieList) {
  if (!movieGrid) return;

  movieGrid.innerHTML = "";

  if (!movieList || movieList.length === 0) {
    if (emptyState) emptyState.classList.remove("hidden");
    return;
  }

  if (emptyState) emptyState.classList.add("hidden");

  movieList.forEach(movie => {
    const card = document.createElement("article");

    card.className = "movie-card";
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.setAttribute(
      "aria-label",
      `View details for ${movie.title || movie.name}`
    );

    const poster = movie.poster_path
      ? `${IMAGE_BASE}${IMAGE_SIZE}${movie.poster_path}`
      : "";

    const title = movie.title || movie.name || "Untitled";
    const year = movie.release_date
      ? movie.release_date.slice(0, 4)
      : "N/A";

    const rating = Number(movie.vote_average || 0).toFixed(1);

    card.innerHTML = `
      <div class="poster-wrap">
        ${
          poster
            ? `<img class="movie-poster" src="${poster}" alt="${escapeHTML(title)} poster" loading="lazy">`
            : `<div class="poster-placeholder">NO POSTER</div>`
        }
        <span class="movie-rating">★ ${rating}</span>
      </div>
      <div class="movie-card-info">
        <h3>${escapeHTML(title)}</h3>
        <p>${year}</p>
      </div>
    `;

    card.addEventListener("click", () => openMovie(movie));

    card.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openMovie(movie);
      }
    });

    movieGrid.appendChild(card);
  });
}

// 8. SEARCH MOVIES
async function searchMovies(query) {
  if (!query.trim()) {
    await loadPopularMovies();
    return;
  }

  showLoading();

  try {
    const data = await tmdb("/search/movie", {
      query: query,
      include_adult: "false",
      page: "1"
    });

    movies = data.results || [];
    currentGenre = "All";

    renderGenreButtons();

    if (sectionTitle) {
      sectionTitle.textContent = `Search results for "${query}"`;
    }

    renderMovies(movies);
  } catch (error) {
    showError(error.message);
  }
}

// 9. GENRE FILTERING
function applyFilters() {
  if (currentView === "my-list") {
    const savedMovies = myList.filter(movie => {
      if (currentGenre === "All") return true;

      const genre = genres.find(g => g.name === currentGenre);

      return genre && movie.genre_ids?.includes(genre.id);
    });

    renderMovies(savedMovies);
    return;
  }

  const genre = genres.find(g => g.name === currentGenre);

  const filteredMovies = currentGenre === "All"
    ? movies
    : movies.filter(movie =>
        movie.genre_ids?.includes(genre?.id)
      );

  renderMovies(filteredMovies);
}

// 10. MOVIE DETAILS


async function openMovie(movie) {
  currentMovie = movie;

  const title = movie.title || movie.name || "Untitled";
  const year = movie.release_date
    ? movie.release_date.slice(0, 4)
    : "Unknown year";

  const rating = Number(movie.vote_average || 0).toFixed(1);

  dialogTitle.textContent = title;
  dialogMeta.textContent = `${year}  ·  ★ ${rating}/10`;

  dialogDescription.textContent =
    movie.overview || "No description available.";

  dialogArt.innerHTML = "";

  if (movie.backdrop_path) {
    const image = document.createElement("img");
    image.src = `${IMAGE_BASE}${BACKDROP_SIZE}${movie.backdrop_path}`;
    image.alt = `${title} backdrop`;
    dialogArt.appendChild(image);
  } else if (movie.poster_path) {
    const image = document.createElement("img");
    image.src = `${IMAGE_BASE}${IMAGE_SIZE}${movie.poster_path}`;
    image.alt = `${title} poster`;
    dialogArt.appendChild(image);
  }

  updateSaveButton();

  // Stop any previously opened movie
  if (videoPlayer) {
    videoPlayer.classList.add("hidden");
  }

  if (movieFrame) {
    movieFrame.src = "";
  }
const oldVideo = document.getElementById("commons-video");

if (oldVideo) {
  oldVideo.pause();
  oldVideo.remove();
}

if (movieFrame) {
  movieFrame.classList.remove("hidden");
}
  if (watchBtn) {
    watchBtn.classList.remove("hidden");
    watchBtn.textContent = "▶ Play Movie";
  }

  if (rightsNote) {
    rightsNote.textContent =
      "Full movie playback is available when a verified source is connected.";
    rightsNote.classList.remove("hidden");
  }

  if (movieDialog && !movieDialog.open) {
    movieDialog.showModal();
  }
}


// 11. MY LIST
function saveMyList() {
  try {
    localStorage.setItem(
      "tolows-my-list",
      JSON.stringify(myList)
    );
  } catch (error) {
    console.error("Could not save My List:", error);
  }

  updateListCount();
}

function isSaved(movieId) {
  return myList.some(movie => movie.id === movieId);
}

function toggleMyList() {
  if (!currentMovie) return;

  if (isSaved(currentMovie.id)) {
    myList = myList.filter(
      movie => movie.id !== currentMovie.id
    );
  } else {
    myList.push(currentMovie);
  }

  saveMyList();
  updateSaveButton();

  if (currentView === "my-list") {
    applyFilters();
  }
}

function updateSaveButton() {
  if (!saveBtn || !currentMovie) return;

  saveBtn.textContent = isSaved(currentMovie.id)
    ? "✓ In My List"
    : "＋ My List";
}

function updateListCount() {
  if (listCount) {
    listCount.textContent = myList.length;
  }
}

// 12. NAVIGATION
function switchView(view) {
  currentView = view;

  document.querySelectorAll(".nav-link").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.view === view
    );
  });

  if (searchInput) searchInput.value = "";

  currentGenre = "All";
  renderGenreButtons();

  if (view === "my-list") {
    if (sectionTitle) sectionTitle.textContent = "My List";
    renderMovies(myList);
  } else if (view === "movies") {
    if (sectionTitle) sectionTitle.textContent = "All movies";
    loadPopularMovies();
  } else {
    if (sectionTitle) sectionTitle.textContent = "Discover films";
    loadTrendingMovies();
  }

  document.getElementById("catalogue")?.scrollIntoView({
    behavior: "smooth"
  });
}

// 13. LOADING AND ERROR MESSAGES
function showLoading() {
  if (!movieGrid) return;

  movieGrid.innerHTML = `
    <p class="loading-message">Loading your cinema...</p>
  `;

  if (emptyState) emptyState.classList.add("hidden");
}

function showError(message) {
  if (!movieGrid) return;

  movieGrid.innerHTML = `
    <p class="error-message">
      Unable to load movies. ${escapeHTML(message)}
      Please check your API key and internet connection.
    </p>
  `;

  if (emptyState) emptyState.classList.add("hidden");
}

// 14. HTML ESCAPING
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[character]);
}

// 15. EVENT LISTENERS

// Search with a short delay
if (searchInput) {
  searchInput.addEventListener("input", () => {
    clearTimeout(searchTimer);

    const query = searchInput.value.trim();

    searchTimer = setTimeout(() => {
      currentView = "movies";
      currentGenre = "All";
      renderGenreButtons();
      searchMovies(query);
    }, 450);
  });
}

// Navigation buttons
document.querySelectorAll(".nav-link").forEach(button => {
  button.addEventListener("click", () => {
    switchView(button.dataset.view);
  });
});

// Close movie popup
if (closeDialogBtn) {
  closeDialogBtn.addEventListener("click", () => {
    movieDialog.close();
  });
}

if (movieDialog) {
  movieDialog.addEventListener("click", event => {
    if (event.target === movieDialog) {
      movieDialog.close();
    }
  });
}

// Save movie
if (saveBtn) {
  saveBtn.addEventListener("click", toggleMyList);
}

// Authorized movie playback will be connected here.
if (watchBtn) {
  watchBtn.addEventListener("click", () => {
    if (!currentMovie) return;

    openMovieSource(currentMovie.id);
  });
}

// Hero buttons
if (exploreBtn) {
  exploreBtn.addEventListener("click", () => {
    document.getElementById("catalogue")?.scrollIntoView({
      behavior: "smooth"
    });
  });
}

if (heroInfoBtn) {
  heroInfoBtn.addEventListener("click", () => {
    if (movies.length > 0) {
      openMovie(movies[0]);
    } else {
      loadTrendingMovies();
    }
  });
}

// Footer year
const yearElement = document.getElementById("year");

if (yearElement) {
  yearElement.textContent = new Date().getFullYear();
}

// 16. PWA INSTALL BUTTON
let deferredInstallPrompt = null;

window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  deferredInstallPrompt = event;

  installBtn?.classList.remove("hidden");
});

if (installBtn) {
  installBtn.addEventListener("click", async () => {
    if (!deferredInstallPrompt) return;

    deferredInstallPrompt.prompt();

    await deferredInstallPrompt.userChoice;

    deferredInstallPrompt = null;
    installBtn.classList.add("hidden");
  });
}

// 17. START THE APP
async function initializeApp() {
  updateListCount();

  await loadMovieSources();

  try {
    await loadGenres();
    await loadTrendingMovies();
  } catch (error) {
    showError(error.message);
  }
}

initializeApp();
