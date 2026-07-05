// DOM Elements
const audioPlayer = document.getElementById('audioPlayer');
const playPauseBtn = document.getElementById('playPauseBtn');
const playIcon = document.getElementById('playIcon');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const trackTitle = document.getElementById('trackTitle');
const trackArtist = document.getElementById('trackArtist');
const currentTimeEl = document.getElementById('currentTime');
const totalTimeEl = document.getElementById('totalTime');
const progressBarContainer = document.getElementById('progressBarContainer');
const progressBarFill = document.getElementById('progressBarFill');
const volumeSlider = document.getElementById('volumeSlider');
const vinyl = document.getElementById('vinyl');
const playlistEl = document.getElementById('playlist');

// Modal Elements
const addSongBtn = document.getElementById('addSongBtn');
const refreshBtn = document.getElementById('refreshBtn');
const loadingSpinner = document.getElementById('loadingSpinner');
const addModal = document.getElementById('addModal');
const cancelAddBtn = document.getElementById('cancelAddBtn');
const confirmAddBtn = document.getElementById('confirmAddBtn');
const titleInput = document.getElementById('songTitleInput');
const artistInput = document.getElementById('songArtistInput');
const linkInput = document.getElementById('driveLinkInput');

// Configuration (To be filled by the user)
const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbxHcEji6DSr78eQq8Ky7hUjFt37aq9inYA9UVt0N5BuiYuWLydF69N_5avtjPjxP6LKCg/exec";
const DRIVE_FOLDER_ID = "14vYsec880eJDMKSnkPYmzn5dmL6cvBPK";

// State
let playlist = [];
let currentTrackIndex = -1;
let isPlaying = false;

// ---- HELPER: Parse Google Drive Link ----
function extractDriveId(url) {
    const regex = /(?:https?:\/\/)?(?:drive\.google\.com\/(?:file\/d\/|open\?id=)|docs\.google\.com\/uc\?id=)([a-zA-Z0-9_-]+)/;
    const match = url.match(regex);
    return match ? match[1] : null;
}

// ---- PLAYLIST MANAGEMENT ----
function renderPlaylist() {
    playlistEl.innerHTML = '';
    playlist.forEach((track, index) => {
        const li = document.createElement('li');
        li.className = `playlist-item ${index === currentTrackIndex ? 'active' : ''}`;
        li.innerHTML = `
            <div class="pl-title">${track.title}</div>
            <div class="pl-artist">${track.artist}</div>
        `;
        li.addEventListener('click', () => {
            loadTrack(index);
            playTrack();
        });
        playlistEl.appendChild(li);
    });
}

function loadTrack(index) {
    if (index < 0 || index >= playlist.length) return;
    
    currentTrackIndex = index;
    const track = playlist[currentTrackIndex];
    
    trackTitle.innerText = track.title;
    trackArtist.innerText = track.artist;
    
    // Construct the streaming URL for GitHub Pages (using docs.google.com) with cache buster
    audioPlayer.src = `https://docs.google.com/uc?export=download&id=${track.driveId}&t=${Date.now()}`;
    audioPlayer.load();
    
    renderPlaylist(); // Update active class
}

// ---- BULK LOAD FROM APPS SCRIPT ----
async function fetchPlaylistFromDrive() {
    if (!APPS_SCRIPT_URL || !DRIVE_FOLDER_ID) {
        alert("Please paste the Apps Script URL and Folder ID into script.js first!");
        return;
    }
    
    loadingSpinner.style.display = 'inline';
    try {
        const response = await fetch(`${APPS_SCRIPT_URL}?folderId=${DRIVE_FOLDER_ID}`);
        const data = await response.json();
        
        if (data.error) {
            console.error(data.error);
            alert("Error fetching songs: " + data.error);
        } else if (data.songs && data.songs.length > 0) {
            playlist = data.songs;
            renderPlaylist();
            loadTrack(0); // Load first track
            console.log(`Successfully loaded ${playlist.length} songs!`);
        }
    } catch (err) {
        console.error(err);
        alert("Failed to connect to Apps Script. Did you deploy it correctly?");
    } finally {
        loadingSpinner.style.display = 'none';
    }
}

// ---- PLAYBACK CONTROLS ----
function togglePlayPause() {
    if (currentTrackIndex === -1 && playlist.length > 0) {
        loadTrack(0);
    }
    
    if (audioPlayer.src) {
        if (isPlaying) {
            pauseTrack();
        } else {
            playTrack();
        }
    }
}

function playTrack() {
    audioPlayer.play().then(() => {
        isPlaying = true;
        playIcon.innerText = 'pause';
        vinyl.classList.add('playing');
        startDiscoEffect();
    }).catch(e => {
        console.error("Error playing audio:", e);
        alert("Failed to play audio. Ensure the Google Drive file is publicly shared.");
    });
}

function pauseTrack() {
    audioPlayer.pause();
    isPlaying = false;
    playIcon.innerText = 'play_arrow';
    vinyl.classList.remove('playing');
}

function nextTrack() {
    if (playlist.length === 0) return;
    let newIndex = currentTrackIndex + 1;
    if (newIndex >= playlist.length) newIndex = 0; // Loop back
    loadTrack(newIndex);
    playTrack();
}

function prevTrack() {
    if (playlist.length === 0) return;
    let newIndex = currentTrackIndex - 1;
    if (newIndex < 0) newIndex = playlist.length - 1;
    loadTrack(newIndex);
    playTrack();
}

// ---- EVENTS ----
playPauseBtn.addEventListener('click', togglePlayPause);
nextBtn.addEventListener('click', nextTrack);
prevBtn.addEventListener('click', prevTrack);

// Volume
volumeSlider.addEventListener('input', (e) => {
    audioPlayer.volume = e.target.value;
});

// Progress Bar Updates
audioPlayer.addEventListener('timeupdate', () => {
    const currentTime = audioPlayer.currentTime;
    const duration = audioPlayer.duration;
    
    if (duration) {
        const progressPercent = (currentTime / duration) * 100;
        progressBarFill.style.width = `${progressPercent}%`;
        
        currentTimeEl.innerText = formatTime(currentTime);
        totalTimeEl.innerText = formatTime(duration);
    }
});

audioPlayer.addEventListener('loadedmetadata', () => {
    totalTimeEl.innerText = formatTime(audioPlayer.duration);
});

audioPlayer.addEventListener('ended', nextTrack);

// Click on progress bar to seek
progressBarContainer.addEventListener('click', (e) => {
    const width = progressBarContainer.clientWidth;
    const clickX = e.offsetX;
    const duration = audioPlayer.duration;
    
    if (duration) {
        audioPlayer.currentTime = (clickX / width) * duration;
    }
});

function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

// ---- BULK REFRESH ----
refreshBtn.addEventListener('click', fetchPlaylistFromDrive);

// ---- MODAL CONTROLS ----
addSongBtn.addEventListener('click', () => {
    addModal.classList.add('active');
});

cancelAddBtn.addEventListener('click', () => {
    addModal.classList.remove('active');
    clearModal();
});

confirmAddBtn.addEventListener('click', () => {
    const title = titleInput.value.trim() || 'Unknown Title';
    const artist = artistInput.value.trim() || 'Unknown Artist';
    const link = linkInput.value.trim();
    
    if (!link) {
        alert("Please paste a Google Drive link.");
        return;
    }
    
    const driveId = extractDriveId(link);
    if (!driveId) {
        alert("Invalid Google Drive link format. Make sure it's a share link.");
        return;
    }
    
    playlist.push({ title, artist, driveId });
    renderPlaylist();
    
    if (playlist.length === 1) {
        loadTrack(0); // Load first track if it was empty
    }
    
    addModal.classList.remove('active');
    clearModal();
});

function clearModal() {
    titleInput.value = '';
    artistInput.value = '';
    linkInput.value = '';
}

// ---- 3D PARALLAX EFFECT ----
const scene = document.getElementById('scene');
document.addEventListener('mousemove', (e) => {
    // Normalize mouse position from -1 to 1
    const xAxis = (window.innerWidth / 2 - e.pageX) / 50;
    const yAxis = (window.innerHeight / 2 - e.pageY) / 50;
    
    // Apply slight rotation to the entire scene based on mouse position
    scene.style.transform = `rotateY(${xAxis}deg) rotateX(${yAxis}deg)`;
});

// ---- DISCO EFFECT ----
const blob1 = document.getElementById('blob1');
const blob2 = document.getElementById('blob2');
const blob3 = document.getElementById('blob3');
const discoFlash = document.getElementById('discoFlash');
const particles = document.querySelector('.particles');

let animationFrameId = null;

function startDiscoEffect() {
    if (animationFrameId) return;
    
    function animate() {
        if (!isPlaying) {
            // Reset transforms when paused
            blob1.style.transform = '';
            blob1.style.filter = '';
            blob2.style.transform = '';
            blob2.style.filter = '';
            blob3.style.transform = '';
            blob3.style.filter = '';
            discoFlash.style.opacity = '0';
            particles.style.transform = '';
            animationFrameId = null;
            return;
        }

        // Generate synthetic "beat" based on current time
        // We use Math.abs to create sharp peaks for beats
        const time = audioPlayer.currentTime;
        
        // Complex wave combination to simulate audio frequencies bumping
        const bass = Math.pow(Math.sin(time * Math.PI * 2.5), 4);
        const mid = Math.pow(Math.sin(time * Math.PI * 4), 2);
        const treble = Math.pow(Math.sin(time * Math.PI * 7), 2);

        // Apply to blobs (scale and brightness/blur)
        blob1.style.transform = `scale(${1 + bass * 0.4})`;
        blob1.style.filter = `blur(${140 - bass * 40}px) brightness(${1 + bass * 0.5})`;
        
        blob2.style.transform = `scale(${1 + mid * 0.3})`;
        blob2.style.filter = `blur(${140 - mid * 40}px) brightness(${1 + mid * 0.5})`;
        
        blob3.style.transform = `scale(${1 + treble * 0.5})`;
        blob3.style.filter = `blur(${140 - treble * 40}px) brightness(${1 + treble * 0.5})`;

        // Color shifting over time
        const hueShift = (time * 15) % 360;
        blob1.style.backgroundColor = `hsl(${260 + hueShift}, 100%, 65%)`;
        blob2.style.backgroundColor = `hsl(${190 + hueShift}, 100%, 50%)`;
        blob3.style.backgroundColor = `hsl(${340 + hueShift}, 100%, 50%)`;

        // Disco flash on strong bass beats
        if (bass > 0.8) {
            discoFlash.style.opacity = (bass - 0.8) * 3;
            particles.style.transform = `scale(${1 + (bass - 0.8) * 0.5})`;
        } else {
            discoFlash.style.opacity = '0';
            particles.style.transform = 'scale(1)';
        }

        animationFrameId = requestAnimationFrame(animate);
    }
    
    animate();
}

// ---- INITIALIZATION ----
// Automatically fetch songs on startup
window.addEventListener('DOMContentLoaded', fetchPlaylistFromDrive);
