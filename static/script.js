// Film Recommendation System - Complete JavaScript
let allFilms = [];
let allFilmsForSelect = []; // All 6758 films for searchable dropdowns
let allUsers = [];
let allGenres = [];
let currentRating = 0;
let currentPage = 1;
let currentBrowseGenre = '';
let hasMoreFilms = true;
let currentUser = null;
let selectedGenres = [];
let selectedSignupFilms = []; // Films selected during signup
let openDropdown = null; // Track currently open dropdown

// Initialize on page load
document.addEventListener('DOMContentLoaded', function() {
    console.log('Initializing Film Recommendation System...');
    checkAuthStatus();
    setupGenreSelection();
    loadFilmsForSignup(); // Load films for signup selection
    
    // Close dropdowns when clicking outside
    document.addEventListener('click', function(e) {
        if (!e.target.closest('.film-select-container') && !e.target.closest('#signupFilmSearch')) {
            closeAllFilmDropdowns();
            const dropdown = document.getElementById('signupFilmDropdown');
            if (dropdown) dropdown.classList.add('hidden');
        }
    });
});

// ============================================================================
// AUTHENTICATION FUNCTIONS
// ============================================================================

// Check if user is logged in
async function checkAuthStatus() {
    try {
        const response = await fetch('/api/auth/current');
        const data = await response.json();
        
        if (data.success && data.logged_in) {
            currentUser = data.user;
            hideAuthModal();
            initializeApp();
        } else {
            showAuthModal();
        }
    } catch (error) {
        console.error('Error checking auth:', error);
        showAuthModal();
    }
}

// Show auth modal
function showAuthModal() {
    document.getElementById('authModal').classList.remove('hidden');
    // Reset signup form completely
    resetSignupForm();
}

// Reset signup form to initial state
function resetSignupForm() {
    selectedSignupFilms = [];
    selectedGenres = [];
    currentSignupStep = 1;
    
    // Reset input fields
    const nameInput = document.getElementById('signupName');
    const usernameInput = document.getElementById('signupUsername');
    const passwordInput = document.getElementById('signupPassword');
    const ratingInput = document.getElementById('signupMinRating');
    
    if (nameInput) nameInput.value = '';
    if (usernameInput) usernameInput.value = '';
    if (passwordInput) passwordInput.value = '';
    if (ratingInput) {
        ratingInput.value = 7;
        updateRatingDisplay(7);
    }
    
    // Reset genre selection visuals
    document.querySelectorAll('.genre-chip.selected').forEach(chip => {
        chip.classList.remove('selected');
    });
    updateGenreCount();
    
    // Reset film selection
    updateSelectedFilmsDisplay();
    
    // Go back to step 1
    goToSignupStep(1);
    
    // Hide all error messages
    ['step1Error', 'step2Error', 'step3Error', 'signupError'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.add('hidden');
    });
}

// Hide auth modal
function hideAuthModal() {
    document.getElementById('authModal').classList.add('hidden');
    updateUserDisplay();
}

// Update user info display
function updateUserDisplay() {
    if (currentUser) {
        document.getElementById('currentUserName').textContent = currentUser.name;
        const genres = Array.isArray(currentUser.genres) ? currentUser.genres.join(', ') : currentUser.genres;
        document.getElementById('currentUserGenres').textContent = `Favorite: ${genres}`;
    }
}

// Show auth tab (signin/signup)
function showAuthTab(tab) {
    if (tab === 'signin') {
        document.getElementById('signinForm').classList.remove('hidden');
        document.getElementById('signupForm').classList.add('hidden');
        document.getElementById('signinTabBtn').classList.add('text-primary', 'border-primary');
        document.getElementById('signinTabBtn').classList.remove('text-gray-500', 'border-transparent');
        document.getElementById('signupTabBtn').classList.remove('text-primary', 'border-primary');
        document.getElementById('signupTabBtn').classList.add('text-gray-500', 'border-transparent');
    } else {
        document.getElementById('signupForm').classList.remove('hidden');
        document.getElementById('signinForm').classList.add('hidden');
        document.getElementById('signupTabBtn').classList.add('text-primary', 'border-primary');
        document.getElementById('signupTabBtn').classList.remove('text-gray-500', 'border-transparent');
        document.getElementById('signinTabBtn').classList.remove('text-primary', 'border-primary');
        document.getElementById('signinTabBtn').classList.add('text-gray-500', 'border-transparent');
    }
}

// Current signup step
let currentSignupStep = 1;
let availableGenres = [];

// Setup genre selection for signup - now loads dynamically
async function setupGenreSelection() {
    await loadGenresForSignup();
}

// Load genres dynamically from API
async function loadGenresForSignup() {
    const container = document.getElementById('genreSelection');
    try {
        if (container) {
            container.innerHTML = '<span class="text-gray-400"><i class="fas fa-spinner fa-spin mr-1"></i> Loading genres...</span>';
        }
        
        const response = await fetch('/api/genres');
        const data = await response.json();
        if (data.success && data.genres) {
            availableGenres = data.genres;
            renderGenreChips();
        } else {
            // Fallback genres if API fails
            availableGenres = ['action', 'comedy', 'drama', 'horror', 'sci_fi', 'romance', 'thriller', 'animation', 'documentary', 'fantasy'];
            renderGenreChips();
        }
    } catch (error) {
        console.error('Error loading genres:', error);
        // Fallback genres
        availableGenres = ['action', 'comedy', 'drama', 'horror', 'sci_fi', 'romance', 'thriller', 'animation', 'documentary', 'fantasy'];
        renderGenreChips();
    }
}

// Render genre chips dynamically
function renderGenreChips() {
    const container = document.getElementById('genreSelection');
    if (!container) {
        console.log('Genre selection container not found');
        return;
    }
    
    if (availableGenres.length === 0) {
        container.innerHTML = '<span class="text-red-400">No genres available</span>';
        return;
    }
    
    // Get film count per genre (if films are loaded)
    const genreCounts = {};
    if (allFilmsForSelect && allFilmsForSelect.length > 0) {
        allFilmsForSelect.forEach(film => {
            const genre = film.genre;
            genreCounts[genre] = (genreCounts[genre] || 0) + 1;
        });
    }
    
    container.innerHTML = availableGenres.map(genre => {
        const count = genreCounts[genre] || 0;
        const displayName = genre.replace(/_/g, '-').replace(/\b\w/g, l => l.toUpperCase());
        const countStr = count > 0 ? `<span class="text-xs text-gray-500">(${count})</span>` : '';
        return `
            <span class="genre-chip px-3 py-2 bg-gray-200 rounded-full text-sm cursor-pointer transition-all hover:bg-gray-300" 
                  data-genre="${genre}" onclick="toggleGenre(this)">
                ${displayName} ${countStr}
            </span>
        `;
    }).join('');
    
    // Re-apply selected state if any
    selectedGenres.forEach(genre => {
        const chip = container.querySelector(`[data-genre="${genre}"]`);
        if (chip) chip.classList.add('selected');
    });
}

// Toggle genre selection
function toggleGenre(chip) {
    const genre = chip.dataset.genre;
    if (chip.classList.contains('selected')) {
        chip.classList.remove('selected');
        selectedGenres = selectedGenres.filter(g => g !== genre);
    } else {
        chip.classList.add('selected');
        selectedGenres.push(genre);
    }
    updateGenreCount();
    updateQuickSuggestions();
}

// Update genre count display
function updateGenreCount() {
    const countDisplay = document.getElementById('selectedGenresCount');
    if (countDisplay) {
        const count = selectedGenres.length;
        countDisplay.textContent = `${count} genre${count !== 1 ? 's' : ''} selected ${count === 0 ? '(select at least 1)' : '✓'}`;
        countDisplay.className = count >= 1 ? 'text-sm mt-2 text-green-500' : 'text-sm mt-2 text-orange-500';
    }
}

// Update rating display
function updateRatingDisplay(value) {
    const display = document.getElementById('minRatingValue');
    if (display) {
        display.textContent = value;
        // Change color based on rating
        if (value >= 8) {
            display.className = 'text-2xl font-bold text-green-500';
        } else if (value >= 6) {
            display.className = 'text-2xl font-bold text-primary';
        } else {
            display.className = 'text-2xl font-bold text-orange-500';
        }
    }
}

// Navigate between signup steps
function goToSignupStep(step) {
    const step1 = document.getElementById('signupStep1');
    const step2 = document.getElementById('signupStep2');
    const step3 = document.getElementById('signupStep3');
    
    // Validate current step before moving forward
    if (step > currentSignupStep) {
        if (currentSignupStep === 1 && !validateStep1()) return;
        if (currentSignupStep === 2 && !validateStep2()) return;
    }
    
    // Hide all steps
    step1.classList.add('hidden');
    step2.classList.add('hidden');
    step3.classList.add('hidden');
    
    // Show target step
    if (step === 1) step1.classList.remove('hidden');
    if (step === 2) step2.classList.remove('hidden');
    if (step === 3) {
        step3.classList.remove('hidden');
        updateQuickSuggestions();
        // Ensure films are loaded for step 3
        if (allFilmsForSelect.length === 0) {
            loadFilmsForSignup();
        }
    }
    
    currentSignupStep = step;
    updateStepIndicators(step);
}

// Update step indicators visual
function updateStepIndicators(step) {
    const steps = [1, 2, 3];
    steps.forEach(s => {
        const circle = document.getElementById(`step${s}Circle`);
        const text = document.getElementById(`step${s}Text`);
        const line = document.getElementById(`stepLine${s-1}`);
        
        if (circle) {
            if (s <= step) {
                circle.className = 'w-8 h-8 bg-primary text-white rounded-full flex items-center justify-center font-bold';
            } else {
                circle.className = 'w-8 h-8 bg-gray-300 text-gray-500 rounded-full flex items-center justify-center font-bold';
            }
        }
        if (text) {
            text.className = s <= step ? 'ml-2 text-sm font-medium text-primary' : 'ml-2 text-sm font-medium text-gray-500';
        }
        if (line) {
            line.className = s <= step ? 'w-12 h-1 bg-primary mx-2' : 'w-12 h-1 bg-gray-300 mx-2';
        }
    });
}

// Validate step 1
function validateStep1() {
    const name = document.getElementById('signupName').value.trim();
    const username = document.getElementById('signupUsername').value.trim();
    const password = document.getElementById('signupPassword').value;
    const errorDiv = document.getElementById('step1Error');
    
    if (!name) {
        errorDiv.textContent = 'Please enter your name';
        errorDiv.classList.remove('hidden');
        return false;
    }
    if (username.length < 3) {
        errorDiv.textContent = 'Username must be at least 3 characters';
        errorDiv.classList.remove('hidden');
        return false;
    }
    if (password.length < 4) {
        errorDiv.textContent = 'Password must be at least 4 characters';
        errorDiv.classList.remove('hidden');
        return false;
    }
    
    errorDiv.classList.add('hidden');
    return true;
}

// Validate step 2
function validateStep2() {
    const errorDiv = document.getElementById('step2Error');
    
    if (selectedGenres.length === 0) {
        errorDiv.textContent = 'Please select at least one genre';
        errorDiv.classList.remove('hidden');
        return false;
    }
    
    errorDiv.classList.add('hidden');
    return true;
}

// Update quick suggestions based on selected genres
function updateQuickSuggestions() {
    const container = document.getElementById('quickSuggestionsContainer');
    const wrapper = document.getElementById('quickSuggestions');
    if (!container || !wrapper) return;
    
    if (selectedGenres.length === 0) {
        wrapper.classList.add('hidden');
        return;
    }
    
    // Get top-rated films from selected genres that aren't already selected
    const suggestions = allFilmsForSelect
        .filter(film => 
            selectedGenres.includes(film.genre) && 
            !selectedSignupFilms.some(sf => sf.title === film.title) &&
            film.rating >= 7.5
        )
        .sort((a, b) => b.rating - a.rating)
        .slice(0, 8);
    
    if (suggestions.length === 0) {
        wrapper.classList.add('hidden');
        return;
    }
    
    wrapper.classList.remove('hidden');
    container.innerHTML = suggestions.map(film => `
        <button onclick="addSignupFilm('${film.title.replace(/'/g, "\\'")}', '${film.genre}', ${film.year || 0}, ${film.rating || 0})"
                class="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm hover:bg-blue-200 transition">
            + ${film.title.length > 25 ? film.title.substring(0, 25) + '...' : film.title}
        </button>
    `).join('');
}

// Show film suggestions when focusing on search
function showFilmSuggestions() {
    if (document.getElementById('signupFilmSearch').value.length >= 2) {
        filterSignupFilms(document.getElementById('signupFilmSearch').value);
    }
}

// Load films for signup selection
async function loadFilmsForSignup() {
    const loadingIndicator = document.getElementById('filmsLoadingIndicator');
    const countDisplay = document.getElementById('filmsLoadedCount');
    const searchContainer = document.getElementById('filmSearchContainer');
    
    try {
        // Show loading state
        if (loadingIndicator) loadingIndicator.classList.remove('hidden');
        if (searchContainer) searchContainer.classList.add('opacity-50');
        if (countDisplay) countDisplay.textContent = 'Loading...';
        
        const response = await fetch('/api/all-films');
        const data = await response.json();
        if (data.films) {
            allFilmsForSelect = data.films;
            console.log(`Loaded ${allFilmsForSelect.length} films for signup selection`);
            
            // Update count display
            if (countDisplay) {
                countDisplay.textContent = `${allFilmsForSelect.length.toLocaleString()} films`;
                countDisplay.classList.remove('text-gray-400');
                countDisplay.classList.add('text-green-500');
            }
            
            // Re-render genre chips with counts
            if (availableGenres.length > 0) {
                renderGenreChips();
            }
            
            // Update quick suggestions if on step 3
            if (currentSignupStep === 3) {
                updateQuickSuggestions();
            }
        }
    } catch (error) {
        console.error('Error loading films for signup:', error);
        if (countDisplay) {
            countDisplay.textContent = 'Error loading';
            countDisplay.classList.add('text-red-500');
        }
    } finally {
        // Hide loading state
        if (loadingIndicator) loadingIndicator.classList.add('hidden');
        if (searchContainer) searchContainer.classList.remove('opacity-50');
    }
}

// Filter and show films in signup dropdown
function filterSignupFilms(searchTerm) {
    const dropdown = document.getElementById('signupFilmDropdown');
    
    if (searchTerm.length < 2) {
        dropdown.classList.add('hidden');
        return;
    }
    
    // Check if films are loaded
    if (allFilmsForSelect.length === 0) {
        dropdown.innerHTML = '<div class="p-3 text-gray-500"><i class="fas fa-spinner fa-spin mr-1"></i> Loading films... please wait</div>';
        dropdown.classList.remove('hidden');
        // Try loading again
        loadFilmsForSignup().then(() => {
            if (searchTerm.length >= 2) {
                filterSignupFilms(searchTerm);
            }
        });
        return;
    }
    
    const filtered = allFilmsForSelect
        .filter(film => 
            film.title.toLowerCase().includes(searchTerm.toLowerCase()) &&
            !selectedSignupFilms.some(sf => sf.title === film.title)
        )
        .slice(0, 50);
    
    if (filtered.length === 0) {
        dropdown.innerHTML = '<div class="p-3 text-gray-500">No films found matching "' + searchTerm + '"</div>';
    } else {
        dropdown.innerHTML = filtered.map(film => `
            <div class="p-2 hover:bg-blue-50 cursor-pointer flex justify-between items-center border-b" 
                 onclick="addSignupFilm('${film.title.replace(/'/g, "\\'")}', '${film.genre}', ${film.year || 0}, ${film.rating || 0})">
                <div>
                    <div class="font-medium">${film.title}</div>
                    <div class="text-xs text-gray-500">${film.genre} • ${film.year || 'N/A'} • <i class="fas fa-star text-yellow-500"></i> ${film.rating || 'N/A'}</div>
                </div>
                <span class="text-green-500 text-xl">+</span>
            </div>
        `).join('');
    }
    
    dropdown.classList.remove('hidden');
}

// Add a film to signup selection
function addSignupFilm(title, genre, year, rating) {
    if (selectedSignupFilms.some(f => f.title === title)) return;
    
    selectedSignupFilms.push({ title, genre, year, rating });
    updateSelectedFilmsDisplay();
    updateQuickSuggestions();
    
    // Clear search and hide dropdown
    document.getElementById('signupFilmSearch').value = '';
    document.getElementById('signupFilmDropdown').classList.add('hidden');
}

// Remove a film from signup selection
function removeSignupFilm(title) {
    selectedSignupFilms = selectedSignupFilms.filter(f => f.title !== title);
    updateSelectedFilmsDisplay();
    updateQuickSuggestions();
}

// Update the display of selected films
function updateSelectedFilmsDisplay() {
    const container = document.getElementById('selectedFilmsContainer');
    const countDisplay = document.getElementById('selectedFilmsCount');
    const createBtn = document.getElementById('createAccountBtn');
    
    if (!container) return;
    
    if (selectedSignupFilms.length === 0) {
        container.innerHTML = '<span class="text-gray-400 italic text-sm">No films selected yet - search above to add films</span>';
    } else {
        container.innerHTML = `
            <div class="flex flex-wrap gap-2">
                ${selectedSignupFilms.map(film => `
                    <span class="inline-flex items-center gap-1 px-3 py-2 bg-gradient-to-r from-primary to-secondary text-white rounded-lg text-sm shadow-sm">
                        <span class="truncate max-w-40" title="${film.title} (${film.genre}, ${film.year})">
                            <i class="fas fa-film mr-1"></i>${film.title}
                        </span>
                        <button onclick="removeSignupFilm('${film.title.replace(/'/g, "\\'")}')" class="ml-1 hover:text-red-200 text-lg leading-none">×</button>
                    </span>
                `).join('')}
            </div>
        `;
    }
    
    if (countDisplay) {
        const count = selectedSignupFilms.length;
        if (count === 0) {
            countDisplay.textContent = '0 films selected (need at least 3)';
            countDisplay.className = 'text-sm mt-2 text-orange-500';
        } else if (count < 3) {
            countDisplay.textContent = `${count} film${count !== 1 ? 's' : ''} selected (need ${3 - count} more)`;
            countDisplay.className = 'text-sm mt-2 text-orange-500';
        } else {
            countDisplay.textContent = `✓ ${count} films selected - Great choices!`;
            countDisplay.className = 'text-sm mt-2 text-green-500 font-semibold';
        }
    }
    
    // Enable/disable create account button
    if (createBtn) {
        createBtn.disabled = selectedSignupFilms.length < 3;
    }
}

// Handle sign in
async function handleSignIn() {
    const username = document.getElementById('signinUsername').value.trim();
    const password = document.getElementById('signinPassword').value;
    const errorDiv = document.getElementById('signinError');
    
    if (!username || !password) {
        errorDiv.textContent = 'Please fill in all fields';
        errorDiv.classList.remove('hidden');
        return;
    }
    
    try {
        const response = await fetch('/api/auth/signin', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user_id: username, password: password })
        });
        const data = await response.json();
        
        if (data.success) {
            currentUser = data.user;
            hideAuthModal();
            initializeApp();
        } else {
            errorDiv.textContent = data.error || 'Login failed';
            errorDiv.classList.remove('hidden');
        }
    } catch (error) {
        errorDiv.textContent = 'Connection error. Please try again.';
        errorDiv.classList.remove('hidden');
    }
}

// Handle sign up
async function handleSignUp() {
    const name = document.getElementById('signupName').value.trim();
    const username = document.getElementById('signupUsername').value.trim();
    const password = document.getElementById('signupPassword').value;
    const minRating = parseFloat(document.getElementById('signupMinRating').value);
    const errorDiv = document.getElementById('signupError');
    
    if (!name || !username || !password) {
        errorDiv.textContent = 'Please fill in all fields';
        errorDiv.classList.remove('hidden');
        return;
    }
    
    if (selectedGenres.length === 0) {
        errorDiv.textContent = 'Please select at least one genre';
        errorDiv.classList.remove('hidden');
        return;
    }
    
    if (selectedSignupFilms.length < 3) {
        errorDiv.textContent = 'Please select at least 3 films you love';
        errorDiv.classList.remove('hidden');
        return;
    }
    
    // Disable button and show loading state
    const createBtn = document.getElementById('createAccountBtn');
    const originalText = createBtn.innerHTML;
    createBtn.disabled = true;
    createBtn.innerHTML = '<i class="fas fa-spinner fa-spin mr-1"></i> Creating your account...';
    
    try {
        const response = await fetch('/api/auth/signup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                user_id: username,
                password: password,
                name: name,
                genres: selectedGenres,
                min_rating: minRating,
                liked_films: selectedSignupFilms.map(f => f.title)
            })
        });
        const data = await response.json();
        
        if (data.success) {
            // Show success message briefly
            createBtn.innerHTML = '<i class="fas fa-check-circle mr-1"></i> Account created! Signing you in...';
            
            // Auto sign in after signup
            document.getElementById('signinUsername').value = username;
            document.getElementById('signinPassword').value = password;
            
            setTimeout(async () => {
                await handleSignIn();
            }, 500);
        } else {
            errorDiv.textContent = data.error || 'Signup failed';
            errorDiv.classList.remove('hidden');
            createBtn.disabled = false;
            createBtn.innerHTML = originalText;
        }
    } catch (error) {
        errorDiv.textContent = 'Connection error. Please try again.';
        errorDiv.classList.remove('hidden');
        createBtn.disabled = false;
        createBtn.innerHTML = originalText;
    }
}

// Handle sign out
async function handleSignOut() {
    try {
        await fetch('/api/auth/signout', { method: 'POST' });
        currentUser = null;
        showAuthModal();
    } catch (error) {
        console.error('Error signing out:', error);
    }
}

// Initialize the app after login
async function initializeApp() {
    // Initialize likes for the user if they don't have any
    await initializeUserLikes();
    
    loadUsers();
    loadFilms();
    loadGenres();
    setupStarRating();
    showTab('recommendations');
}

// Initialize likes for new users based on their genre preferences
async function initializeUserLikes() {
    if (!currentUser) return;
    
    try {
        const response = await fetch(`/api/init-likes/${currentUser.id}`, { method: 'POST' });
        const data = await response.json();
        if (data.success) {
            console.log(`User likes initialized: ${data.likes_count} films`);
        }
    } catch (error) {
        console.error('Error initializing likes:', error);
    }
}

// Tab switching
function showTab(tabName) {
    // Hide all tab contents
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    
    // Remove active from all buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('border-primary', 'text-primary', 'bg-white');
    });
    
    // Show selected tab
    const selectedTab = document.getElementById(tabName);
    if (selectedTab) {
        selectedTab.classList.add('active');
    }
    
    // Highlight active button
    const activeBtn = document.querySelector(`[data-tab="${tabName}"]`);
    if (activeBtn) {
        activeBtn.classList.add('border-primary', 'text-primary', 'bg-white');
    }
}

// Setup star rating system
function setupStarRating() {
    const stars = document.querySelectorAll('#starRating .star');
    stars.forEach(star => {
        star.addEventListener('click', function() {
            currentRating = parseInt(this.dataset.rating);
            updateStars(currentRating);
        });
        star.addEventListener('mouseover', function() {
            updateStars(parseInt(this.dataset.rating));
        });
    });
    
    const starContainer = document.getElementById('starRating');
    if (starContainer) {
        starContainer.addEventListener('mouseout', function() {
            updateStars(currentRating);
        });
    }
}

function updateStars(rating) {
    const stars = document.querySelectorAll('#starRating .star');
    stars.forEach((star, index) => {
        if (index < rating) {
            star.classList.remove('text-gray-300');
            star.classList.add('text-amber-400');
        } else {
            star.classList.remove('text-amber-400');
            star.classList.add('text-gray-300');
        }
    });
    document.getElementById('ratingValue').textContent = rating;
}

// ============================================================================
// SEARCHABLE FILM DROPDOWN FUNCTIONS
// ============================================================================

// Toggle film dropdown visibility
function toggleFilmDropdown(selectId) {
    const dropdown = document.getElementById(`${selectId}Dropdown`);
    const isOpen = dropdown.classList.contains('open');
    
    // Close all dropdowns first
    closeAllFilmDropdowns();
    
    if (!isOpen) {
        dropdown.classList.add('open');
        openDropdown = selectId;
        const searchInput = document.getElementById(`${selectId}Search`);
        if (searchInput) {
            setTimeout(() => searchInput.focus(), 100);
        }
    }
}

// Close all film dropdowns
function closeAllFilmDropdowns() {
    const dropdowns = document.querySelectorAll('.film-select-dropdown');
    dropdowns.forEach(d => d.classList.remove('open'));
    openDropdown = null;
}

// Filter film options based on search
function filterFilmOptions(selectId) {
    const searchInput = document.getElementById(`${selectId}Search`);
    const optionsContainer = document.getElementById(`${selectId}Options`);
    const countEl = document.getElementById(`${selectId}Count`);
    const searchTerm = searchInput.value.toLowerCase().trim();
    
    let filteredFilms = allFilmsForSelect;
    
    if (searchTerm) {
        filteredFilms = allFilmsForSelect.filter(film => 
            film.title.toLowerCase().includes(searchTerm) ||
            film.genre.toLowerCase().includes(searchTerm) ||
            film.director.toLowerCase().includes(searchTerm) ||
            film.year.toString().includes(searchTerm)
        );
    }
    
    // Limit display to 100 for performance
    const displayFilms = filteredFilms.slice(0, 100);
    
    countEl.textContent = searchTerm 
        ? `Found ${filteredFilms.length} films (showing ${displayFilms.length})`
        : `Showing ${displayFilms.length} of ${allFilmsForSelect.length} films`;
    
    renderFilmOptions(selectId, displayFilms);
}

// Render film options in dropdown
function renderFilmOptions(selectId, films) {
    const optionsContainer = document.getElementById(`${selectId}Options`);
    const currentValue = document.getElementById(`${selectId}Value`)?.value || '';
    
    if (films.length === 0) {
        optionsContainer.innerHTML = '<div class="film-select-option text-gray-500">No films found</div>';
        return;
    }
    
    optionsContainer.innerHTML = films.map(film => `
        <div class="film-select-option ${film.title === currentValue ? 'selected' : ''}" 
             onclick="selectFilm('${selectId}', '${film.title.replace(/'/g, "\\'")}')">
            <div class="font-semibold">${film.title}</div>
            <div class="text-xs text-gray-500"><i class="fas fa-calendar-alt"></i> ${film.year} • <i class="fas fa-theater-masks"></i> ${film.genre} • <i class="fas fa-star text-yellow-500"></i> ${film.rating}/10</div>
        </div>
    `).join('');
}

// Select a film from dropdown
function selectFilm(selectId, filmTitle) {
    const input = document.getElementById(selectId);
    const hiddenInput = document.getElementById(`${selectId}Value`);
    
    // Find film details
    const film = allFilmsForSelect.find(f => f.title === filmTitle);
    
    if (film) {
        input.value = `${film.title} (${film.year})`;
        if (hiddenInput) hiddenInput.value = film.title;
    } else {
        input.value = filmTitle;
        if (hiddenInput) hiddenInput.value = filmTitle;
    }
    
    closeAllFilmDropdowns();
}

// Populate all searchable film dropdowns
function populateFilmDropdowns() {
    const selectIds = ['filmSelect', 'alsoLikedFilmSelect', 'ratingFilmSelect', 'watchlistFilmSelect'];
    
    selectIds.forEach(id => {
        const countEl = document.getElementById(`${id}Count`);
        if (countEl) {
            countEl.textContent = `${allFilmsForSelect.length} films available`;
        }
        // Render initial options (first 100)
        renderFilmOptions(id, allFilmsForSelect.slice(0, 100));
    });
}

// Load all films for searchable dropdowns
async function loadAllFilmsForSelect() {
    try {
        const countEl = document.getElementById('filmSelectCount');
        if (countEl) countEl.textContent = 'Loading all films...';
        
        // Load all films from API (get total count first)
        const response = await fetch('/api/films?page=1&per_page=10000');
        const data = await response.json();
        
        if (data.success && data.films) {
            allFilmsForSelect = data.films;
            console.log(`Loaded ${allFilmsForSelect.length} films for searchable dropdowns`);
            populateFilmDropdowns();
        }
    } catch (error) {
        console.error('Error loading all films for select:', error);
    }
}

// Load users into all select elements (kept for admin purposes but not used in UI)
async function loadUsers() {
    try {
        const response = await fetch('/api/users');
        const data = await response.json();
        
        if (data.success && data.users) {
            allUsers = data.users;
        }
    } catch (error) {
        console.error('Error loading users:', error);
    }
}

// Load films into all select elements
async function loadFilms() {
    currentPage = 1;
    currentBrowseGenre = '';
    await loadFilmsPage(1, '', false);
    // Also load all films for searchable dropdowns
    await loadAllFilmsForSelect();
}

// Load genres
async function loadGenres() {
    try {
        const response = await fetch('/api/genres');
        const data = await response.json();
        
        if (data.success && data.genres && data.genres.length > 0) {
            allGenres = data.genres;
            // Populate both search and browse genre selects
            const selectIds = ['genreSelect', 'browseGenreSelect'];
            selectIds.forEach(id => {
                const select = document.getElementById(id);
                if (select) {
                    select.innerHTML = '<option value="">All genres</option>';
                    data.genres.forEach(genre => {
                        const option = document.createElement('option');
                        option.value = genre;
                        option.textContent = formatGenre(genre);
                        select.appendChild(option);
                    });
                }
            });
        } else {
            // Fallback genres if API fails
            const fallbackGenres = ['action', 'adventure', 'animation', 'comedy', 'crime', 'documentary', 
                                    'drama', 'family', 'fantasy', 'horror', 'mystery', 'romance', 
                                    'sci_fi', 'thriller', 'war', 'western'];
            allGenres = fallbackGenres;
            const selectIds = ['genreSelect', 'browseGenreSelect'];
            selectIds.forEach(id => {
                const select = document.getElementById(id);
                if (select) {
                    select.innerHTML = '<option value="">All genres</option>';
                    fallbackGenres.forEach(genre => {
                        const option = document.createElement('option');
                        option.value = genre;
                        option.textContent = formatGenre(genre);
                        select.appendChild(option);
                    });
                }
            });
        }
    } catch (error) {
        console.error('Error loading genres:', error);
        // Fallback genres on error
        const fallbackGenres = ['action', 'adventure', 'animation', 'comedy', 'crime', 'documentary', 
                                'drama', 'family', 'fantasy', 'horror', 'mystery', 'romance', 
                                'sci_fi', 'thriller', 'war', 'western'];
        allGenres = fallbackGenres;
        const selectIds = ['genreSelect', 'browseGenreSelect'];
        selectIds.forEach(id => {
            const select = document.getElementById(id);
            if (select) {
                select.innerHTML = '<option value="">All genres</option>';
                fallbackGenres.forEach(genre => {
                    const option = document.createElement('option');
                    option.value = genre;
                    option.textContent = formatGenre(genre);
                    select.appendChild(option);
                });
            }
        });
    }
}

// Display films grid with posters
function displayFilmsGrid(films, append = false) {
    const container = document.getElementById('filmsGrid');
    if (!container) return;
    
    if (!films || films.length === 0) {
        if (!append) {
            container.innerHTML = '<p class="text-gray-500 text-center py-8 col-span-full">No films found</p>';
        }
        return;
    }
    
    const filmsHtml = films.map(film => `
        <div class="bg-white rounded-xl shadow-md overflow-hidden hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
            <div class="relative aspect-[2/3] bg-gradient-to-br from-gray-700 to-gray-900">
                ${film.poster ? `
                    <img src="${film.poster}" alt="${film.title}" class="w-full h-full object-cover"
                         onerror="this.onerror=null; this.src=''; this.parentElement.innerHTML='<div class=\\'flex items-center justify-center h-full text-gray-400\\'><div class=\\'text-center p-2\\'><i class=\\'fas fa-film text-4xl\\'></i></div></div>';">
                ` : `
                    <div class="flex items-center justify-center h-full text-gray-400">
                        <div class="text-center p-2"><i class="fas fa-film text-4xl"></i></div>
                    </div>
                `}
                <div class="absolute top-2 right-2 bg-yellow-400 text-gray-900 font-bold px-2 py-0.5 rounded text-xs shadow">
                    <i class="fas fa-star"></i> ${film.rating}
                </div>
                <div class="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-3">
                    <span class="text-xs text-white/90 bg-white/20 px-2 py-0.5 rounded">${formatGenre(film.genre)}</span>
                </div>
            </div>
            <div class="p-3">
                <h3 class="font-bold text-sm text-gray-800 line-clamp-2" title="${film.title}">${film.title}</h3>
                <p class="text-xs text-gray-500 mt-1"><i class="fas fa-calendar-alt"></i> ${film.year}</p>
            </div>
        </div>
    `).join('');
    
    if (append) {
        container.innerHTML += filmsHtml;
    } else {
        container.innerHTML = filmsHtml;
    }
}

// Load films with pagination
async function loadFilmsPage(page = 1, genre = '', append = false) {
    try {
        let url = `/api/films?page=${page}&per_page=24`;
        if (genre) {
            url += `&genre=${encodeURIComponent(genre)}`;
        }
        
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.success && data.films) {
            if (!append) {
                allFilms = data.films;
            } else {
                allFilms = [...allFilms, ...data.films];
            }
            
            displayFilmsGrid(data.films, append);
            hasMoreFilms = data.has_more;
            
            // Update count display
            const countEl = document.getElementById('browseCount');
            if (countEl) {
                countEl.textContent = `Showing ${allFilms.length} of ${data.total} films`;
            }
            
            // Show/hide load more button
            const loadMoreContainer = document.getElementById('loadMoreContainer');
            if (loadMoreContainer) {
                loadMoreContainer.classList.toggle('hidden', !hasMoreFilms);
            }
        }
    } catch (error) {
        console.error('Error loading films:', error);
    }
}

// Load more films (pagination)
async function loadMoreFilms() {
    currentPage++;
    await loadFilmsPage(currentPage, currentBrowseGenre, true);
}

// Filter browse by genre
async function filterBrowseByGenre() {
    const genre = document.getElementById('browseGenreSelect').value;
    currentBrowseGenre = genre;
    currentPage = 1;
    allFilms = [];
    await loadFilmsPage(1, genre, false);
}

// Get personalized recommendations
async function getRecommendations() {
    const topN = document.getElementById('topN').value || 10;
    const resultDiv = document.getElementById('recommendationResult');
    
    if (!currentUser) {
        resultDiv.innerHTML = '<p class="text-red-500 p-4 bg-red-50 rounded-lg"><i class="fas fa-exclamation-triangle mr-1"></i> Please sign in first</p>';
        return;
    }
    
    resultDiv.innerHTML = '<p class="text-blue-500 p-4 bg-blue-50 rounded-lg animate-pulse"><i class="fas fa-spinner fa-spin mr-1"></i> Loading your personalized recommendations...</p>';
    
    try {
        const response = await fetch(`/api/recommend/top/${currentUser.id}/${topN}`);
        const data = await response.json();
        
        if (data.success && data.recommendations && data.recommendations.length > 0) {
            resultDiv.innerHTML = `
                <h3 class="font-bold text-xl mb-6 text-green-700"><i class="fas fa-film mr-2"></i>${data.recommendations.length} Personalized Recommendations for You</h3>
                <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    ${data.recommendations.map((film, index) => `
                        <div class="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1 border border-gray-100">
                            <!-- Movie Poster -->
                            <div class="relative aspect-[2/3] bg-gradient-to-br from-gray-800 to-gray-900">
                                ${film.poster ? `
                                    <img src="${film.poster}" 
                                         alt="${film.title}" 
                                         class="w-full h-full object-cover"
                                         onerror="this.onerror=null; this.parentElement.innerHTML='<div class=\\'flex items-center justify-center h-full text-gray-400\\'><div class=\\'text-center p-4\\'><i class=\\'fas fa-film text-6xl mb-2\\'></i><div class=\\'text-sm\\'>${film.title}</div></div></div>';">
                                ` : `
                                    <div class="flex items-center justify-center h-full text-gray-400">
                                        <div class="text-center p-4">
                                            <i class="fas fa-film text-6xl mb-2"></i>
                                            <div class="text-sm">${film.title}</div>
                                        </div>
                                    </div>
                                `}
                                <!-- Ranking Badge -->
                                <div class="absolute top-3 left-3 bg-green-500 text-white font-bold rounded-full w-8 h-8 flex items-center justify-center text-sm shadow-lg">
                                    ${index + 1}
                                </div>
                                <!-- Rating Badge -->
                                <div class="absolute top-3 right-3 bg-yellow-400 text-gray-900 font-bold px-2 py-1 rounded-lg text-sm shadow-lg flex items-center gap-1">
                                    <i class="fas fa-star"></i> ${film.rating}
                                </div>
                            </div>
                            
                            <!-- Movie Info -->
                            <div class="p-4">
                                <h4 class="font-bold text-lg text-gray-800 mb-2 line-clamp-2" title="${film.title}">${film.title || film}</h4>
                                
                                ${film.genre ? `
                                    <div class="flex flex-wrap gap-2 mb-3 text-xs">
                                        <span class="bg-green-100 text-green-700 px-2 py-1 rounded-full font-medium">${formatGenre(film.genre)}</span>
                                        <span class="bg-blue-100 text-blue-700 px-2 py-1 rounded-full font-medium">${film.year}</span>
                                    </div>
                                ` : ''}
                                
                                ${film.explanation ? `
                                    <div class="mt-3 p-3 bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg border-l-4 border-green-500">
                                        <p class="text-xs text-gray-600 leading-relaxed">
                                            ${film.explanation.replace(/\*\*(.*?)\*\*/g, '<strong class="text-green-700">$1</strong>').replace(/🎯|💖|🆕|⭐|👍|🎬|📅/g, '')}
                                        </p>
                                    </div>
                                ` : ''}
                            </div>
                        </div>
                    `).join('')}
                </div>
            `;
        } else {
            resultDiv.innerHTML = '<p class="text-yellow-600 p-4 bg-yellow-50 rounded-lg"><i class="fas fa-exclamation-triangle mr-1"></i> No recommendations found. Try watching more films!</p>';
        }
    } catch (error) {
        console.error('Error:', error);
        resultDiv.innerHTML = '<p class="text-red-500 p-4 bg-red-50 rounded-lg"><i class="fas fa-times-circle mr-1"></i> Error getting recommendations</p>';
    }
}

// Helper function to format genre names
function formatGenre(genre) {
    if (!genre) return 'Unknown';
    return genre.replace(/_/g, '-').replace(/\b\w/g, l => l.toUpperCase());
}

// Get similar films
async function getSimilarFilms() {
    const filmTitle = document.getElementById('filmSelectValue').value;
    const resultDiv = document.getElementById('similarResult');
    
    if (!filmTitle) {
        resultDiv.innerHTML = '<p class="text-red-500 p-4 bg-red-50 rounded-lg"><i class="fas fa-exclamation-triangle mr-1"></i> Please select a film</p>';
        return;
    }
    
    resultDiv.innerHTML = '<p class="text-blue-500 p-4 bg-blue-50 rounded-lg animate-pulse"><i class="fas fa-spinner fa-spin mr-1"></i> Finding similar films...</p>';
    
    try {
        const response = await fetch(`/api/similar/${encodeURIComponent(filmTitle)}/12`);
        const data = await response.json();
        
        if (data.success && data.similar && data.similar.length > 0) {
            resultDiv.innerHTML = `
                <h3 class="font-bold text-xl mb-6 text-blue-700"><i class="fas fa-link mr-2"></i>Films similar to "${filmTitle}":</h3>
                <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
                    ${data.similar.map(film => `
                        <div class="bg-white rounded-xl shadow-md overflow-hidden hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
                            <div class="relative aspect-[2/3] bg-gradient-to-br from-blue-800 to-blue-900">
                                ${film.poster ? `
                                    <img src="${film.poster}" alt="${film.title}" class="w-full h-full object-cover"
                                         onerror="this.onerror=null; this.src=''; this.parentElement.innerHTML='<div class=\\'flex items-center justify-center h-full text-blue-300\\'><div class=\\'text-center p-2\\'><i class=\\'fas fa-film text-4xl\\'></i></div></div>';">
                                ` : `
                                    <div class="flex items-center justify-center h-full text-blue-300">
                                        <div class="text-center p-2"><i class="fas fa-film text-4xl"></i></div>
                                    </div>
                                `}
                                ${film.rating ? `
                                    <div class="absolute top-2 right-2 bg-yellow-400 text-gray-900 font-bold px-2 py-0.5 rounded text-xs shadow">
                                        <i class="fas fa-star"></i> ${film.rating}
                                    </div>
                                ` : ''}
                            </div>
                            <div class="p-3">
                                <h4 class="font-bold text-sm text-gray-800 line-clamp-2" title="${film.title}">${film.title}</h4>
                                ${film.genre ? `<p class="text-xs text-blue-600 mt-1">${formatGenre(film.genre)} • ${film.year}</p>` : ''}
                            </div>
                        </div>
                    `).join('')}
                </div>
            `;
        } else {
            resultDiv.innerHTML = '<p class="text-yellow-600 p-4 bg-yellow-50 rounded-lg"><i class="fas fa-exclamation-triangle mr-1"></i> No similar films found</p>';
        }
    } catch (error) {
        console.error('Error:', error);
        resultDiv.innerHTML = '<p class="text-red-500 p-4 bg-red-50 rounded-lg"><i class="fas fa-times-circle mr-1"></i> Error finding similar films</p>';
    }
}

// Get collaborative recommendations
async function getCollaborativeRecommendations() {
    const resultDiv = document.getElementById('collabResult');
    
    if (!currentUser) {
        resultDiv.innerHTML = '<p class="text-red-500 p-4 bg-red-50 rounded-lg"><i class="fas fa-exclamation-triangle mr-1"></i> Please sign in first</p>';
        return;
    }
    
    resultDiv.innerHTML = '<p class="text-blue-500 p-4 bg-blue-50 rounded-lg animate-pulse"><i class="fas fa-spinner fa-spin mr-1"></i> Finding collaborative recommendations...</p>';
    
    try {
        const response = await fetch(`/api/collaborative/${currentUser.id}?n=12`);
        const data = await response.json();
        
        if (data.success && data.recommendations && data.recommendations.length > 0) {
            resultDiv.innerHTML = `
                <h3 class="font-bold text-xl mb-2 text-cyan-700"><i class="fas fa-users mr-2"></i>Collaborative Recommendations</h3>
                <p class="text-gray-600 mb-6">Based on Jaccard similarity with other users who share your taste</p>
                <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    ${data.recommendations.map(film => `
                        <div class="bg-white rounded-xl shadow-md overflow-hidden hover:shadow-xl transition-all duration-300">
                            <div class="flex">
                                <div class="relative w-32 flex-shrink-0 bg-gradient-to-br from-cyan-800 to-teal-900">
                                    ${film.poster ? `
                                        <img src="${film.poster}" alt="${film.title}" class="w-full h-full object-cover"
                                             onerror="this.onerror=null; this.src=''; this.parentElement.innerHTML='<div class=\\'flex items-center justify-center h-full text-cyan-300\\'><i class=\\'fas fa-users text-4xl\\'></i></div>';">
                                    ` : `
                                        <div class="flex items-center justify-center h-full text-cyan-300">
                                            <i class="fas fa-users text-4xl"></i>
                                        </div>
                                    `}
                                    ${film.rating ? `
                                        <div class="absolute top-2 right-2 bg-yellow-400 text-gray-900 font-bold px-2 py-0.5 rounded text-xs shadow">
                                            <i class="fas fa-star"></i> ${film.rating}
                                        </div>
                                    ` : ''}
                                </div>
                                <div class="p-4 flex-1">
                                    <h4 class="font-bold text-base text-gray-800 mb-1" title="${film.title}">${film.title}</h4>
                                    ${film.genre ? `<p class="text-xs text-cyan-600 mb-2">${formatGenre(film.genre)} • ${film.year}</p>` : ''}
                                    ${film.explanation ? `
                                        <p class="text-xs text-gray-600 leading-relaxed">${film.explanation}</p>
                                    ` : ''}
                                </div>
                            </div>
                        </div>
                    `).join('')}
                </div>
            `;
        } else {
            resultDiv.innerHTML = `
                <div class="text-center py-8">
                    <i class="fas fa-users text-6xl text-cyan-300 mb-4"></i>
                    <p class="text-yellow-600 text-lg mb-2">No collaborative recommendations yet</p>
                    <p class="text-gray-500 text-sm">Rate more films to help us find users with similar taste!</p>
                </div>
            `;
        }
    } catch (error) {
        console.error('Error:', error);
        resultDiv.innerHTML = '<p class="text-red-500 p-4 bg-red-50 rounded-lg"><i class="fas fa-times-circle mr-1"></i> Error getting collaborative recommendations</p>';
    }
}

// Find similar users
async function findSimilarUsers() {
    const resultDiv = document.getElementById('similarUsersResult');
    
    if (!currentUser) {
        resultDiv.innerHTML = '<p class="text-red-500 p-4 bg-red-50 rounded-lg"><i class="fas fa-exclamation-triangle mr-1"></i> Please sign in first</p>';
        return;
    }
    
    resultDiv.innerHTML = '<p class="text-blue-500 p-4 bg-blue-50 rounded-lg animate-pulse"><i class="fas fa-spinner fa-spin mr-1"></i> Finding users with similar taste...</p>';
    
    try {
        const response = await fetch(`/api/similar-users/${currentUser.id}`);
        const data = await response.json();
        
        if (data.success && data.similar_users && data.similar_users.length > 0) {
            resultDiv.innerHTML = `
                <h3 class="font-bold text-xl mb-4 text-green-700"><i class="fas fa-user-friends mr-2"></i>Users With Similar Taste</h3>
                <div class="space-y-4">
                    ${data.similar_users.map(u => `
                        <div class="bg-gradient-to-r from-green-50 to-teal-50 p-5 rounded-xl border border-green-200 hover:shadow-lg transition">
                            <div class="flex items-center justify-between mb-3">
                                <div class="flex items-center gap-3">
                                    <div class="bg-gradient-to-r from-green-500 to-teal-500 text-white font-bold rounded-full w-12 h-12 flex items-center justify-center text-lg">
                                        ${(u.name || u.user_id || u).charAt(0).toUpperCase()}
                                    </div>
                                    <div>
                                        <h4 class="font-bold text-lg text-green-800">${u.name || u.user_id || u}</h4>
                                        <p class="text-sm text-gray-500">@${u.user_id || u}</p>
                                    </div>
                                </div>
                                <div class="text-right">
                                    <div class="bg-green-500 text-white px-3 py-1 rounded-full text-sm font-bold">
                                        ${u.similarity || 0}% Match
                                    </div>
                                </div>
                            </div>
                            
                            ${u.genres && u.genres.length > 0 ? `
                                <div class="mb-3">
                                    <span class="text-sm font-semibold text-gray-600">Their favorite genres:</span>
                                    <div class="flex flex-wrap gap-1 mt-1">
                                        ${u.genres.map(g => `<span class="bg-purple-100 text-purple-700 px-2 py-0.5 rounded text-xs">${g}</span>`).join('')}
                                    </div>
                                </div>
                            ` : ''}
                            
                            ${u.common_films && u.common_films.length > 0 ? `
                                <div class="bg-white p-3 rounded-lg border-l-4 border-green-500">
                                    <p class="text-sm font-semibold text-green-700 mb-2"><i class="fas fa-film mr-1"></i> Why you're similar:</p>
                                    <p class="text-sm text-gray-700">
                                        You both loved <strong>${u.common_films.length}</strong> same films:
                                    </p>
                                    <div class="flex flex-wrap gap-2 mt-2">
                                        ${u.common_films.slice(0, 5).map(film => `
                                            <span class="bg-green-100 text-green-800 px-2 py-1 rounded text-xs"><i class="fas fa-heart text-green-500 mr-1"></i>${film}</span>
                                        `).join('')}
                                        ${u.common_films.length > 5 ? `<span class="text-xs text-gray-500">+${u.common_films.length - 5} more</span>` : ''}
                                    </div>
                                </div>
                            ` : `
                                <div class="bg-white p-3 rounded-lg border-l-4 border-yellow-500">
                                    <p class="text-sm text-gray-600">
                                        <i class="fas fa-lightbulb text-yellow-500 mr-1"></i> Similar taste based on genre preferences and rating patterns
                                    </p>
                                </div>
                            `}
                        </div>
                    `).join('')}
                </div>
            `;
        } else {
            resultDiv.innerHTML = '<p class="text-yellow-600 p-4 bg-yellow-50 rounded-lg"><i class="fas fa-exclamation-triangle mr-1"></i> No similar users found. Rate more films to find your taste twins!</p>';
        }
    } catch (error) {
        console.error('Error:', error);
        resultDiv.innerHTML = '<p class="text-red-500 p-4 bg-red-50 rounded-lg"><i class="fas fa-times-circle mr-1"></i> Error finding similar users</p>';
    }
}

// Get "also liked" films
async function getAlsoLiked() {
    const filmTitle = document.getElementById('alsoLikedFilmSelectValue').value;
    const resultDiv = document.getElementById('alsoLikedResult');
    
    if (!filmTitle) {
        resultDiv.innerHTML = '<p class="text-red-500 p-4 bg-red-50 rounded-lg"><i class="fas fa-exclamation-triangle mr-1"></i> Please select a film</p>';
        return;
    }
    
    resultDiv.innerHTML = '<p class="text-blue-500 p-4 bg-blue-50 rounded-lg animate-pulse"><i class="fas fa-spinner fa-spin mr-1"></i> Finding related films...</p>';
    
    try {
        const response = await fetch(`/api/also-liked/${encodeURIComponent(filmTitle)}?n=12`);
        const data = await response.json();
        
        if (data.success && data.also_liked && data.also_liked.length > 0) {
            resultDiv.innerHTML = `
                <h3 class="font-bold text-xl mb-6 text-violet-700"><i class="fas fa-lightbulb mr-2"></i>Users who liked "${filmTitle}" also liked:</h3>
                <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
                    ${data.also_liked.map(film => `
                        <div class="bg-white rounded-xl shadow-md overflow-hidden hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
                            <div class="relative aspect-[2/3] bg-gradient-to-br from-violet-800 to-purple-900">
                                ${film.poster ? `
                                    <img src="${film.poster}" alt="${film.title}" class="w-full h-full object-cover"
                                         onerror="this.onerror=null; this.src=''; this.parentElement.innerHTML='<div class=\\'flex items-center justify-center h-full text-violet-300\\'><div class=\\'text-center p-2\\'><i class=\\'fas fa-lightbulb text-4xl\\'></i></div></div>';">
                                ` : `
                                    <div class="flex items-center justify-center h-full text-violet-300">
                                        <div class="text-center p-2"><i class="fas fa-lightbulb text-4xl"></i></div>
                                    </div>
                                `}
                                ${film.rating ? `
                                    <div class="absolute top-2 right-2 bg-yellow-400 text-gray-900 font-bold px-2 py-0.5 rounded text-xs shadow">
                                        <i class="fas fa-star"></i> ${film.rating}
                                    </div>
                                ` : ''}
                            </div>
                            <div class="p-3">
                                <h4 class="font-bold text-sm text-gray-800 line-clamp-2" title="${film.title}">${film.title}</h4>
                                ${film.genre ? `<p class="text-xs text-violet-600 mt-1">${formatGenre(film.genre)} • ${film.year}</p>` : ''}
                            </div>
                        </div>
                    `).join('')}
                </div>
            `;
        } else {
            resultDiv.innerHTML = `
                <div class="text-center py-8">
                    <i class="fas fa-lightbulb text-6xl text-violet-300 mb-4"></i>
                    <p class="text-yellow-600 text-lg mb-2">No related films found</p>
                    <p class="text-gray-500 text-sm">Not enough users have liked this film yet.</p>
                </div>
            `;
        }
    } catch (error) {
        console.error('Error:', error);
        resultDiv.innerHTML = '<p class="text-red-500 p-4 bg-red-50 rounded-lg"><i class="fas fa-times-circle mr-1"></i> Error finding related films</p>';
    }
}

// Submit rating
async function submitRating() {
    const filmTitle = document.getElementById('ratingFilmSelectValue').value;
    const resultDiv = document.getElementById('ratingResult');
    
    if (!currentUser || !filmTitle || currentRating === 0) {
        resultDiv.innerHTML = '<p class="text-red-500 p-4 bg-red-50 rounded-lg"><i class="fas fa-exclamation-triangle mr-1"></i> Please select a film and rating</p>';
        return;
    }
    
    resultDiv.innerHTML = '<p class="text-blue-500 p-4 bg-blue-50 rounded-lg animate-pulse"><i class="fas fa-spinner fa-spin mr-1"></i> Submitting rating...</p>';
    
    try {
        const response = await fetch('/api/rate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user_id: currentUser.id, film_title: filmTitle, rating: currentRating })
        });
        const data = await response.json();
        
        if (data.success) {
            resultDiv.innerHTML = `<p class="text-green-600 p-4 bg-green-50 rounded-lg"><i class="fas fa-check-circle mr-1"></i> Successfully rated "${filmTitle}" with ${currentRating}/10 stars!</p>`;
            currentRating = 0;
            updateStars(0);
        } else {
            resultDiv.innerHTML = `<p class="text-red-500 p-4 bg-red-50 rounded-lg"><i class="fas fa-times-circle mr-1"></i> ${data.error || 'Failed to submit rating'}</p>`;
        }
    } catch (error) {
        console.error('Error:', error);
        resultDiv.innerHTML = '<p class="text-red-500 p-4 bg-red-50 rounded-lg"><i class="fas fa-times-circle mr-1"></i> Error submitting rating</p>';
    }
}

// View user ratings
async function viewUserRatings() {
    const resultDiv = document.getElementById('userRatingsResult');
    
    if (!currentUser) {
        resultDiv.innerHTML = '<p class="text-red-500 p-4 bg-red-50 rounded-lg"><i class="fas fa-exclamation-triangle mr-1"></i> Please sign in first</p>';
        return;
    }
    
    resultDiv.innerHTML = '<p class="text-blue-500 p-4 bg-blue-50 rounded-lg animate-pulse"><i class="fas fa-spinner fa-spin mr-1"></i> Loading your ratings...</p>';
    
    try {
        const response = await fetch(`/api/ratings/${currentUser.id}`);
        const data = await response.json();
        
        if (data.success && data.ratings && data.ratings.length > 0) {
            resultDiv.innerHTML = `
                <h3 class="font-bold text-xl mb-4 text-orange-700"><i class="fas fa-clipboard-list mr-2"></i>Your Ratings:</h3>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    ${data.ratings.map(r => `
                        <div class="bg-orange-50 p-4 rounded-lg border border-orange-200 hover:shadow-md transition flex justify-between items-center">
                            <span class="font-semibold text-orange-800">${r.film || r}</span>
                            <span class="text-amber-500 font-bold"><i class="fas fa-star"></i> ${r.rating || '?'}/10</span>
                        </div>
                    `).join('')}
                </div>
            `;
        } else {
            resultDiv.innerHTML = '<p class="text-yellow-600 p-4 bg-yellow-50 rounded-lg"><i class="fas fa-exclamation-triangle mr-1"></i> You haven\'t rated any films yet</p>';
        }
    } catch (error) {
        console.error('Error:', error);
        resultDiv.innerHTML = '<p class="text-red-500 p-4 bg-red-50 rounded-lg"><i class="fas fa-times-circle mr-1"></i> Error loading ratings</p>';
    }
}

// Add to watchlist
async function addToWatchlist() {
    const filmTitle = document.getElementById('watchlistFilmSelectValue').value;
    const resultDiv = document.getElementById('watchlistResult');
    
    if (!currentUser || !filmTitle) {
        resultDiv.innerHTML = '<p class="text-red-500 p-4 bg-red-50 rounded-lg"><i class="fas fa-exclamation-triangle mr-1"></i> Please select a film</p>';
        return;
    }
    
    resultDiv.innerHTML = '<p class="text-blue-500 p-4 bg-blue-50 rounded-lg animate-pulse"><i class="fas fa-spinner fa-spin mr-1"></i> Adding to watchlist...</p>';
    
    try {
        const response = await fetch('/api/watchlist/add', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user_id: currentUser.id, film_title: filmTitle })
        });
        const data = await response.json();
        
        if (data.success) {
            resultDiv.innerHTML = `<p class="text-green-600 p-4 bg-green-50 rounded-lg"><i class="fas fa-check-circle mr-1"></i> "${filmTitle}" added to your watchlist!</p>`;
            // Auto-refresh watchlist
            setTimeout(() => viewWatchlist(), 1000);
        } else {
            resultDiv.innerHTML = `<p class="text-red-500 p-4 bg-red-50 rounded-lg"><i class="fas fa-times-circle mr-1"></i> ${data.error || 'Failed to add to watchlist'}</p>`;
        }
    } catch (error) {
        console.error('Error:', error);
        resultDiv.innerHTML = '<p class="text-red-500 p-4 bg-red-50 rounded-lg"><i class="fas fa-times-circle mr-1"></i> Error adding to watchlist</p>';
    }
}

// View watchlist
async function viewWatchlist() {
    const resultDiv = document.getElementById('watchlistResult');
    
    if (!currentUser) {
        resultDiv.innerHTML = '<p class="text-red-500 p-4 bg-red-50 rounded-lg"><i class="fas fa-exclamation-triangle mr-1"></i> Please sign in first</p>';
        return;
    }
    
    resultDiv.innerHTML = '<p class="text-blue-500 p-4 bg-blue-50 rounded-lg animate-pulse"><i class="fas fa-spinner fa-spin mr-1"></i> Loading your watchlist...</p>';
    
    try {
        const response = await fetch(`/api/watchlist/${currentUser.id}`);
        const data = await response.json();
        
        if (data.success && data.watchlist && data.watchlist.length > 0) {
            resultDiv.innerHTML = `
                <h3 class="font-bold text-xl mb-4 text-amber-700">📝 Your Watchlist (${data.watchlist.length} films):</h3>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    ${data.watchlist.map(film => `
                        <div class="bg-amber-50 p-4 rounded-lg border border-amber-200 hover:shadow-md transition flex justify-between items-center">
                            <span class="font-semibold text-amber-800">${film}</span>
                            <button onclick="removeFromWatchlist('${film.replace(/'/g, "\\'")}')" class="text-red-500 hover:text-red-700 font-bold">✕ Remove</button>
                        </div>
                    `).join('')}
                </div>
            `;
        } else {
            resultDiv.innerHTML = '<p class="text-yellow-600 p-4 bg-yellow-50 rounded-lg"><i class="fas fa-exclamation-triangle mr-1"></i> Your watchlist is empty. Add some films to watch later!</p>';
        }
    } catch (error) {
        console.error('Error:', error);
        resultDiv.innerHTML = '<p class="text-red-500 p-4 bg-red-50 rounded-lg"><i class="fas fa-times-circle mr-1"></i> Error loading watchlist</p>';
    }
}

// Remove from watchlist
async function removeFromWatchlist(filmTitle) {
    if (!currentUser) return;
    
    try {
        const response = await fetch('/api/watchlist/remove', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user_id: currentUser.id, film_title: filmTitle })
        });
        const data = await response.json();
        
        if (data.success) {
            viewWatchlist(); // Refresh the list
        }
    } catch (error) {
        console.error('Error:', error);
    }
}

// Search by genre
async function searchByGenre() {
    const genre = document.getElementById('genreSelect').value;
    const minRating = document.getElementById('minRating').value || 0;
    const resultDiv = document.getElementById('searchResult');
    
    if (!genre) {
        resultDiv.innerHTML = '<p class="text-yellow-600 p-4 bg-yellow-50 rounded-lg"><i class="fas fa-exclamation-triangle mr-1"></i> Please select a genre</p>';
        return;
    }
    
    resultDiv.innerHTML = '<p class="text-blue-500 p-4 bg-blue-50 rounded-lg animate-pulse"><i class="fas fa-spinner fa-spin mr-1"></i> Searching...</p>';
    
    try {
        const response = await fetch(`/api/search/genre/${genre}?min_rating=${minRating}`);
        const data = await response.json();
        
        if (data.success && data.films && data.films.length > 0) {
            resultDiv.innerHTML = `
                <h3 class="font-bold text-xl mb-6 text-purple-700"><i class="fas fa-search mr-2"></i>Found ${data.films.length} ${formatGenre(genre)} films:</h3>
                <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
                    ${data.films.map(film => `
                        <div class="bg-white rounded-xl shadow-md overflow-hidden hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
                            <div class="relative aspect-[2/3] bg-gradient-to-br from-purple-800 to-indigo-900">
                                ${film.poster ? `
                                    <img src="${film.poster}" alt="${film.title}" class="w-full h-full object-cover"
                                         onerror="this.onerror=null; this.src=''; this.parentElement.innerHTML='<div class=\\'flex items-center justify-center h-full text-purple-300\\'><div class=\\'text-center p-2\\'><i class=\\'fas fa-search text-4xl\\'></i></div></div>';">
                                ` : `
                                    <div class="flex items-center justify-center h-full text-purple-300">
                                        <div class="text-center p-2"><i class="fas fa-search text-4xl"></i></div>
                                    </div>
                                `}
                                <div class="absolute top-2 right-2 bg-yellow-400 text-gray-900 font-bold px-2 py-0.5 rounded text-xs shadow">
                                    <i class="fas fa-star"></i> ${film.rating}
                                </div>
                            </div>
                            <div class="p-3">
                                <h4 class="font-bold text-sm text-gray-800 line-clamp-2" title="${film.title}">${film.title}</h4>
                                <p class="text-xs text-purple-600 mt-1"><i class="fas fa-calendar-alt"></i> ${film.year}</p>
                            </div>
                        </div>
                    `).join('')}
                </div>
            `;
        } else {
            resultDiv.innerHTML = '<p class="text-yellow-600 p-4 bg-yellow-50 rounded-lg"><i class="fas fa-exclamation-triangle mr-1"></i> No films found for this genre</p>';
        }
    } catch (error) {
        console.error('Error:', error);
        resultDiv.innerHTML = '<p class="text-red-500 p-4 bg-red-50 rounded-lg"><i class="fas fa-times-circle mr-1"></i> Error searching films</p>';
    }
}

// Get system statistics
async function getStatistics() {
    const resultDiv = document.getElementById('statsResult');
    resultDiv.innerHTML = '<p class="text-blue-500 p-4 bg-blue-50 rounded-lg animate-pulse"><i class="fas fa-spinner fa-spin mr-1"></i> Loading statistics...</p>';
    
    try {
        const response = await fetch('/api/statistics');
        const data = await response.json();
        
        if (data.success) {
            // Build genre distribution HTML
            let genreHtml = '';
            if (data.genre_distribution) {
                const genres = Object.entries(data.genre_distribution).sort((a, b) => b[1] - a[1]);
                genreHtml = `
                    <div class="mt-6">
                        <h3 class="font-bold text-xl mb-4 text-gray-700"><i class="fas fa-chart-bar mr-2"></i>Genre Distribution:</h3>
                        <div class="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-2">
                            ${genres.map(([genre, count]) => `
                                <div class="bg-gray-100 p-2 rounded text-center">
                                    <p class="font-bold text-gray-700">${count}</p>
                                    <p class="text-xs text-gray-500">${genre}</p>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                `;
            }
            
            resultDiv.innerHTML = `
                <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div class="bg-indigo-100 p-6 rounded-xl text-center">
                        <p class="text-4xl font-bold text-indigo-600">${data.total_films || 0}</p>
                        <p class="text-gray-600 font-semibold"><i class="fas fa-film mr-1"></i> Total Films</p>
                    </div>
                    <div class="bg-purple-100 p-6 rounded-xl text-center">
                        <p class="text-4xl font-bold text-purple-600">${data.total_genres || 0}</p>
                        <p class="text-gray-600 font-semibold"><i class="fas fa-theater-masks mr-1"></i> Genres</p>
                    </div>
                    <div class="bg-pink-100 p-6 rounded-xl text-center">
                        <p class="text-4xl font-bold text-pink-600">${data.total_users || 0}</p>
                        <p class="text-gray-600 font-semibold"><i class="fas fa-users mr-1"></i> Users</p>
                    </div>
                    <div class="bg-green-100 p-6 rounded-xl text-center">
                        <p class="text-4xl font-bold text-green-600">${data.avg_rating ? data.avg_rating.toFixed(1) : '7.0'}</p>
                        <p class="text-gray-600 font-semibold"><i class="fas fa-star mr-1"></i> Avg Rating</p>
                    </div>
                </div>
                ${genreHtml}
            `;
        } else {
            resultDiv.innerHTML = '<p class="text-red-500 p-4 bg-red-50 rounded-lg"><i class="fas fa-times-circle mr-1"></i> ' + (data.error || 'Failed to load statistics') + '</p>';
        }
    } catch (error) {
        console.error('Error:', error);
        resultDiv.innerHTML = '<p class="text-red-500 p-4 bg-red-50 rounded-lg"><i class="fas fa-times-circle mr-1"></i> Error loading statistics</p>';
    }
}

// Get user statistics
async function getUserStats() {
    const resultDiv = document.getElementById('userStatsResult');
    
    if (!currentUser) {
        resultDiv.innerHTML = '<p class="text-red-500 p-4 bg-red-50 rounded-lg"><i class="fas fa-exclamation-triangle mr-1"></i> Please sign in first</p>';
        return;
    }
    
    resultDiv.innerHTML = '<p class="text-blue-500 p-4 bg-blue-50 rounded-lg animate-pulse"><i class="fas fa-spinner fa-spin mr-1"></i> Loading your stats...</p>';
    
    try {
        const response = await fetch(`/api/user-stats/${currentUser.id}`);
        const data = await response.json();
        
        if (data.success) {
            // Format preferred genres
            const preferredGenres = Array.isArray(data.preferred_genres) 
                ? data.preferred_genres.map(g => g.replace(/_/g, '-')).join(', ')
                : data.preferred_genres || 'None';
            
            // Format liked films list
            const likedFilmsList = data.liked_films && data.liked_films.length > 0
                ? data.liked_films.map(f => `<span class="inline-block bg-pink-200 px-2 py-1 rounded text-sm mr-1 mb-1">${f}</span>`).join('')
                : '<span class="text-gray-500 italic">No films liked yet</span>';
            
            resultDiv.innerHTML = `
                <h3 class="font-bold text-xl mb-4 text-pink-700">👤 Your Profile Statistics</h3>
                
                <!-- Main Stats Grid -->
                <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                    <div class="bg-gradient-to-br from-pink-100 to-pink-200 p-4 rounded-xl text-center shadow">
                        <p class="text-3xl font-bold text-pink-600">${data.watched_count || 0}</p>
                        <p class="text-gray-600 text-sm">Films Watched</p>
                    </div>
                    <div class="bg-gradient-to-br from-rose-100 to-rose-200 p-4 rounded-xl text-center shadow">
                        <p class="text-3xl font-bold text-rose-600">${data.liked_count || 0}</p>
                        <p class="text-gray-600 text-sm">Films Liked</p>
                    </div>
                    <div class="bg-gradient-to-br from-red-100 to-red-200 p-4 rounded-xl text-center shadow">
                        <p class="text-3xl font-bold text-red-600">${data.watchlist_count || 0}</p>
                        <p class="text-gray-600 text-sm">In Watchlist</p>
                    </div>
                    <div class="bg-gradient-to-br from-amber-100 to-amber-200 p-4 rounded-xl text-center shadow">
                        <p class="text-3xl font-bold text-amber-600">${data.avg_rating ? data.avg_rating.toFixed(1) : 'N/A'}</p>
                        <p class="text-gray-600 text-sm">Avg Rating Given</p>
                    </div>
                </div>
                
                <!-- Preferences Section -->
                <div class="bg-gradient-to-r from-purple-50 to-indigo-50 p-4 rounded-xl mb-4 border border-purple-200">
                    <h4 class="font-bold text-purple-700 mb-2"><i class="fas fa-theater-masks mr-1"></i> Your Preferred Genres</h4>
                    <div class="flex flex-wrap gap-2">
                        ${Array.isArray(data.preferred_genres) ? data.preferred_genres.map(g => 
                            `<span class="px-3 py-1 bg-gradient-to-r from-purple-500 to-indigo-500 text-white rounded-full text-sm">${g.replace(/_/g, '-')}</span>`
                        ).join('') : `<span class="text-gray-500">${preferredGenres}</span>`}
                    </div>
                </div>
                
                <!-- Most Active Genre -->
                <div class="bg-gradient-to-r from-orange-50 to-yellow-50 p-4 rounded-xl mb-4 border border-orange-200">
                    <h4 class="font-bold text-orange-700 mb-2"><i class="fas fa-star mr-1"></i> Most Watched Genre</h4>
                    <p class="text-2xl font-bold text-orange-600">${data.favorite_genre ? data.favorite_genre.replace(/_/g, '-') : 'N/A'}</p>
                    <p class="text-sm text-gray-500">Based on your liked films</p>
                </div>
                
                <!-- Liked Films Section -->
                <div class="bg-gradient-to-r from-pink-50 to-rose-50 p-4 rounded-xl border border-pink-200">
                    <h4 class="font-bold text-pink-700 mb-2"><i class="fas fa-heart mr-1"></i> Films You Love (${data.liked_count || 0})</h4>
                    <div class="flex flex-wrap">
                        ${likedFilmsList}
                    </div>
                    ${data.liked_count > 10 ? `<p class="text-sm text-gray-500 mt-2">Showing first 10 of ${data.liked_count} films</p>` : ''}
                </div>
            `;
        } else {
            resultDiv.innerHTML = '<p class="text-yellow-600 p-4 bg-yellow-50 rounded-lg"><i class="fas fa-exclamation-triangle mr-1"></i> No statistics available</p>';
        }
    } catch (error) {
        console.error('Error:', error);
        resultDiv.innerHTML = '<p class="text-red-500 p-4 bg-red-50 rounded-lg"><i class="fas fa-times-circle mr-1"></i> Error loading stats</p>';
    }
}
