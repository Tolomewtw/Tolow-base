const movies = [
  {id:1,title:"The Golden Hour",year:2024,genre:"Drama",rating:"Featured",description:"A quiet, reflective story about second chances, unexpected friendship and the moments that change everything.",symbol:"G",colors:["#78613a","#20180f"]},
  {id:2,title:"Beyond the Horizon",year:2023,genre:"Adventure",rating:"Adventure",description:"A small crew sets out across an unfamiliar landscape, discovering that the greatest journey is the one within.",symbol:"B",colors:["#34505a","#101d27"]},
  {id:3,title:"A Funny Thing",year:2022,genre:"Comedy",rating:"Feel good",description:"One ordinary day turns into a wonderfully chaotic chain of misunderstandings and unlikely friendships.",symbol:"笑",colors:["#80633e","#39251b"]},
  {id:4,title:"Wild Earth",year:2021,genre:"Documentary",rating:"Nature",description:"A visual celebration of the natural world, its remarkable wildlife and the people working to protect it.",symbol:"W",colors:["#48634a","#17271d"]},
  {id:5,title:"Midnight Letters",year:2020,genre:"Drama",rating:"Romance",description:"Two strangers begin exchanging letters and slowly discover how much can be said without ever meeting.",symbol:"M",colors:["#4b3c60","#171326"]},
  {id:6,title:"The Last Expedition",year:2019,genre:"Adventure",rating:"Journey",description:"An expedition into the unknown tests courage, loyalty and the meaning of home.",symbol:"E",colors:["#6c5134","#21170f"]},
  {id:7,title:"Sunday Club",year:2023,genre:"Comedy",rating:"Comedy",description:"A neighbourhood club, a very ambitious plan and a cast of characters who refuse to give up.",symbol:"S",colors:["#70533c","#2c1c16"]},
  {id:8,title:"Ocean Keepers",year:2022,genre:"Documentary",rating:"Documentary",description:"Meet the communities protecting ocean habitats and the extraordinary life beneath the waves.",symbol:"O",colors:["#28536a","#0c1d2a"]}
];

const API_KEY = '87ec2ca396ecd82e8ad08123aa4f3a44';
const BASE_URL = 'https://themoviedb.org';

async function searchMovies(query) {
  const url = `${BASE_URL}/search/movie?api_key=${API_KEY}&query=${encodeURIComponent(query)}`;
  
  try {
    const response = await fetch(url);
    const data = await response.json();
    console.log(data.results); // Displays matching movies, posters, and overviews
    displayMovies(data.results);
  } catch (error) {
    console.error('Error fetching movies:', error);
  }
}


const grid = document.querySelector("#movie-grid");
const searchInput = document.querySelector("#search");
const emptyState = document.querySelector("#empty-state");
const dialog = document.querySelector("#movie-dialog");
const video = document.querySelector("#video-player");
let activeGenre = "All";
let currentMovie = null;
let currentView = "home";
let saved = JSON.parse(localStorage.getItem("tolows-base-list") || "[]");

function render() {
  const query = searchInput.value.trim().toLowerCase();
  let visible = movies.filter(movie => {
    const inGenre = activeGenre === "All" || movie.genre === activeGenre;
    const matches = movie.title.toLowerCase().includes(query) || movie.genre.toLowerCase().includes(query);
    const inList = currentView !== "my-list" || saved.includes(movie.id);
    return inGenre && matches && inList;
  });
  grid.innerHTML = "";
  visible.forEach(movie => {
    const card = document.createElement("article");
    card.className = "movie-card";
    card.tabIndex = 0;
    card.setAttribute("role","button");
    card.setAttribute("aria-label",`View ${movie.title}`);
    card.innerHTML = `<div class="poster" style="--poster1:${movie.colors[0]};--poster2:${movie.colors[1]}"><span class="poster-symbol">${movie.symbol}</span><span class="poster-title">${movie.title}</span></div><div class="card-meta"><span>${movie.year}</span><span>${movie.genre}</span></div><h3 class="card-title">${movie.title}</h3>`;
    card.addEventListener("click", () => openMovie(movie));
    card.addEventListener("keydown", e => { if(e.key === "Enter" || e.key === " "){e.preventDefault();openMovie(movie);} });
    grid.appendChild(card);
  });
  emptyState.classList.toggle("hidden", visible.length !== 0);
  document.querySelector("#list-count").textContent = saved.length;
  document.querySelector("#section-title").textContent = currentView === "my-list" ? "Your saved films" : currentView === "movies" ? "All movies" : "Discover films";
}
function openMovie(movie) {
  currentMovie = movie;
  document.querySelector("#dialog-title").textContent = movie.title;
  document.querySelector("#dialog-meta").textContent = `${movie.year}  ·  ${movie.genre}  ·  ${movie.rating}`;
  document.querySelector("#dialog-description").textContent = movie.description;
  document.querySelector("#dialog-art").style.background = `linear-gradient(120deg,${movie.colors[0]},${movie.colors[1]})`;
  document.querySelector("#save-btn").textContent = saved.includes(movie.id) ? "✓ Added to My List" : "＋ My List";
  video.pause(); video.classList.add("hidden"); video.currentTime = 0;
  dialog.showModal();
}
document.querySelector("#close-dialog").addEventListener("click", () => { video.pause(); dialog.close(); });
dialog.addEventListener("click", e => { if(e.target === dialog){video.pause();dialog.close();} });
document.querySelector("#watch-btn").addEventListener("click", () => { video.classList.remove("hidden"); video.play().catch(()=>{}); });
document.querySelector("#save-btn").addEventListener("click", () => {
  if(!currentMovie) return;
  saved = saved.includes(currentMovie.id) ? saved.filter(id => id !== currentMovie.id) : [...saved,currentMovie.id];
  localStorage.setItem("tolows-base-list",JSON.stringify(saved));
  document.querySelector("#save-btn").textContent = saved.includes(currentMovie.id) ? "✓ Added to My List" : "＋ My List";
  render();
});
searchInput.addEventListener("input", render);
document.querySelectorAll(".filter-chip").forEach(button => button.addEventListener("click", () => {
  activeGenre = button.dataset.genre;
  document.querySelectorAll(".filter-chip").forEach(b => b.classList.toggle("selected",b === button));
  render();
}));
document.querySelectorAll(".nav-link").forEach(button => button.addEventListener("click", () => {
  currentView = button.dataset.view;
  document.querySelectorAll(".nav-link").forEach(b => b.classList.toggle("active",b === button));
  activeGenre = "All";
  document.querySelectorAll(".filter-chip").forEach(b => b.classList.toggle("selected",b.dataset.genre === "All"));
  render();
  document.querySelector("#catalogue").scrollIntoView({behavior:"smooth"});
}));
document.querySelector("#explore-btn").addEventListener("click", () => document.querySelector("#catalogue").scrollIntoView({behavior:"smooth"}));
document.querySelector("#hero-info-btn").addEventListener("click", () => openMovie(movies[0]));
document.querySelector("#year").textContent = new Date().getFullYear();
render();

let installPrompt;
const installButton = document.querySelector("#install-btn");
window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault(); installPrompt = event; installButton.classList.remove("hidden");
});
installButton.addEventListener("click", async () => {
  if(!installPrompt) return;
  installPrompt.prompt(); await installPrompt.userChoice; installPrompt = null; installButton.classList.add("hidden");
});
if("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./service-worker.js").catch(err => console.log("Service worker registration failed:",err)));
}
