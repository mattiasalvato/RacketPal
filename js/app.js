const API_URL = 'http://127.0.0.1:5000/api';
let currentUser = null;

// --- Auth ---
function login(name, email) {
    return fetch(`${API_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email })
    })
    .then(response => response.json())
    .then(user => {
        currentUser = user;
        localStorage.setItem('racketpal_user', JSON.stringify(user));
        return user;
    });
}

function logout() {
    currentUser = null;
    localStorage.removeItem('racketpal_user');
    window.location.href = 'login.html';
}

function checkAuthState() {
    const user = localStorage.getItem('racketpal_user');
    if (user) {
        currentUser = JSON.parse(user);
        if (window.location.pathname.endsWith('login.html')) {
            window.location.href = 'home_matchlist.html';
        }
    } else {
        if (!window.location.pathname.endsWith('login.html')) {
            window.location.href = 'login.html';
        }
    }
}

// --- Init ---
// --- API ---
function getProfile(userId) {
    return fetch(`${API_URL}/users/${userId}/profile`).then(res => res.json());
}

function updateProfile(userId, data) {
    return fetch(`${API_URL}/users/${userId}/profile`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    });
}

function getEvents(lat, lon, userId) {
    return fetch(`${API_URL}/events?lat=${lat}&lon=${lon}&user_id=${userId}`).then(res => res.json());
}

function seedLocations() {
    return fetch(`${API_URL}/locations/seed`, { method: 'POST' });
}

function createEvent(eventData) {
    return fetch(`${API_URL}/events`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(eventData)
    });
}

function searchLocations(query) {
    return fetch(`${API_URL}/locations?q=${query}`).then(res => res.json());
}

function getEvent(eventId) {
    return fetch(`${API_URL}/events/${eventId}`).then(res => res.json());
}

function joinEvent(eventId, userId) {
    return fetch(`${API_URL}/events/${eventId}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId })
    });
}

function leaveEvent(eventId, userId) {
    return fetch(`${API_URL}/events/${eventId}/leave`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId })
    });
}

function deleteEvent(eventId) {
    return fetch(`${API_URL}/events/${eventId}`, { method: 'DELETE' });
}

function getMessages(eventId) {
    return fetch(`${API_URL}/events/${eventId}/messages`).then(res => res.json());
}

function sendMessage(eventId, messageData) {
    return fetch(`${API_URL}/events/${eventId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(messageData)
    });
}

// --- Rendering ---
function renderEvents(events) {
    const container = document.querySelector('main');
    container.innerHTML = '<h3 class="text-slate-900 dark:text-slate-50 text-lg font-bold leading-tight tracking-[-0.015em]">Matches Near You</h3>';
    events.forEach(event => {
        const eventCard = `
            <div class="flex flex-col items-stretch justify-start rounded-xl bg-white dark:bg-slate-900/50 shadow-sm transition-shadow hover:shadow-lg" onclick="window.location.href='match_detail.html?id=${event.id}'">
              <div class="w-full bg-center bg-no-repeat aspect-video bg-cover rounded-t-xl" style='background-image: url("${event.imageUrl}");'></div>
              <div class="flex w-full min-w-72 grow flex-col items-stretch justify-center gap-2 p-4">
                <p class="text-slate-900 dark:text-slate-50 text-lg font-bold leading-tight tracking-[-0.015em]">${event.name}</p>
                <div class="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                  <span class="material-symbols-outlined text-lg">calendar_today</span>
                  <p class="text-base font-normal leading-normal">${new Date(event.dateTime).toLocaleString()}</p>
                </div>
                <div class="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                  <span class="material-symbols-outlined text-lg">location_on</span>
                  <p class="text-base font-normal leading-normal">${event.location.name}</p>
                </div>
                <div class="mt-2 flex items-center justify-between">
                  <div class="flex items-center gap-2">
                    <span class="material-symbols-outlined text-lg text-orange-500">group</span>
                    <p class="text-sm font-medium text-slate-800 dark:text-slate-200">${event.level}</p>
                  </div>
                  <button class="flex min-w-[84px] max-w-[480px] cursor-pointer items-center justify-center overflow-hidden rounded-lg h-9 px-4 ${event.participants.length >= event.maxPlayers ? 'bg-primary/20 dark:bg-primary/30 text-primary dark:text-white' : 'bg-primary text-white'} text-sm font-medium leading-normal">
                    <span class="truncate">${event.participants.length}/${event.maxPlayers} Spots</span>
                  </button>
                </div>
              </div>
            </div>`;
        container.innerHTML += eventCard;
    });
}

document.addEventListener('DOMContentLoaded', () => {
    checkAuthState();

    if (window.location.pathname.endsWith('login.html')) {
        const loginButton = document.querySelector('button');
        loginButton.addEventListener('click', () => {
            const name = "Alex Doe"; // Using fixed credentials for simplicity
            const email = "alex.doe@example.com";
            login(name, email).then(() => {
                // Seed locations on first login
                if(!localStorage.getItem('locations_seeded')) {
                    seedLocations().then(() => {
                        localStorage.setItem('locations_seeded', true);
                        window.location.href = 'home_matchlist.html';
                    });
                } else {
                    window.location.href = 'home_matchlist.html';
                }
            });
        });
    }

    if (window.location.pathname.endsWith('home_matchlist.html')) {
        const logoutButton = document.getElementById('logout-button');
        logoutButton.addEventListener('click', logout);
        const userAvatar = document.getElementById('user-avatar');
        if(currentUser && currentUser.photo_url) {
            userAvatar.src = currentUser.photo_url;
        }

        navigator.geolocation.getCurrentPosition(position => {
            const { latitude, longitude } = position.coords;
            getEvents(latitude, longitude, currentUser.id).then(renderEvents);
        });
    }

    if (window.location.pathname.endsWith('user_profile.html')) {
        const favoriteSportContainer = document.getElementById('favorite-sport');
        const tennisLevelContainer = document.getElementById('tennis-level');
        const padelLevelContainer = document.getElementById('padel-level');
        const saveButton = document.querySelector('button.bg-primary');

        function setActiveButton(container, value, isSport = false) {
            const buttons = container.querySelectorAll('button');
            buttons.forEach(button => {
                const buttonValue = isSport ? button.dataset.sport : button.dataset.level;
                if (buttonValue.toLowerCase() === value.toLowerCase()) {
                    button.classList.add('bg-primary', 'text-white', 'ring-2', 'ring-primary');
                    button.classList.remove('bg-white', 'dark:bg-background-dark/50', 'text-secondary', 'dark:text-white', 'border', 'border-border-light', 'dark:border-border-dark');
                } else {
                    button.classList.remove('bg-primary', 'text-white', 'ring-2', 'ring-primary');
                    button.classList.add('bg-white', 'dark:bg-background-dark/50', 'text-secondary', 'dark:text-white', 'border', 'border-border-light', 'dark:border-border-dark');
                }
            });
        }

        if (currentUser) {
            getProfile(currentUser.id).then(profile => {
                document.querySelector('input[placeholder="Enter your full name"]').value = profile.name;
                document.querySelector('textarea').value = profile.availability;
                setActiveButton(favoriteSportContainer, profile.favoriteSport, true);
                setActiveButton(tennisLevelContainer, profile.levels.tennis);
                setActiveButton(padelLevelContainer, profile.levels.padel);
            });
        }

        favoriteSportContainer.addEventListener('click', e => {
            if(e.target.closest('button')) {
                setActiveButton(favoriteSportContainer, e.target.closest('button').dataset.sport, true);
            }
        });
        tennisLevelContainer.addEventListener('click', e => {
            if(e.target.closest('button')) {
                setActiveButton(tennisLevelContainer, e.target.closest('button').dataset.level);
            }
        });
        padelLevelContainer.addEventListener('click', e => {
            if(e.target.closest('button')) {
                setActiveButton(padelLevelContainer, e.target.closest('button').dataset.level);
            }
        });

        saveButton.addEventListener('click', () => {
            const name = document.querySelector('input[placeholder="Enter your full name"]').value;
            const availability = document.querySelector('textarea').value;
            const favoriteSport = favoriteSportContainer.querySelector('button.bg-primary').dataset.sport;
            const tennisLevel = tennisLevelContainer.querySelector('button.bg-primary').dataset.level;
            const padelLevel = padelLevelContainer.querySelector('button.bg-primary').dataset.level;

            updateProfile(currentUser.id, {
                name, availability, favoriteSport,
                levels: { tennis: tennisLevel, padel: padelLevel }
            }).then(() => {
                alert('Profile updated!');
                window.location.href = 'home_matchlist.html';
            });
        });
    }

    if (window.location.pathname.endsWith('create_match.html')) {
        const createButton = document.querySelector('button.bg-secondary');
        const locationInput = document.querySelector('input[placeholder="Search for a club"]');
        const suggestionsContainer = document.createElement('div');
        suggestionsContainer.classList.add('absolute', 'z-10', 'w-full', 'bg-white', 'dark:bg-slate-800', 'rounded-xl', 'shadow-lg', 'mt-1');
        locationInput.parentElement.appendChild(suggestionsContainer);
        let selectedLocation = null;

        locationInput.addEventListener('keyup', () => {
            const query = locationInput.value;
            if (query.length > 2) {
                searchLocations(query).then(locations => {
                    suggestionsContainer.innerHTML = '';
                    locations.forEach(location => {
                        const suggestion = document.createElement('div');
                        suggestion.classList.add('p-4', 'hover:bg-slate-100', 'dark:hover:bg-slate-700', 'cursor-pointer');
                        suggestion.textContent = location.name;
                        suggestion.addEventListener('click', () => {
                            locationInput.value = location.name;
                            selectedLocation = location;
                            suggestionsContainer.innerHTML = '';
                        });
                        suggestionsContainer.appendChild(suggestion);
                    });
                });
            } else {
                suggestionsContainer.innerHTML = '';
            }
        });

        createButton.addEventListener('click', () => {
            const sport = document.querySelector('input[name="sport_selector"]:checked').value;
            const date = document.querySelector('input[placeholder="Select Date"]').value;
            const time = document.querySelector('input[placeholder="Select Time"]').value;
            const cost = document.querySelector('input[placeholder="0.00"]').value;
            const level = document.querySelector('input[name="level_selector"]:checked').value;

            if (sport && date && time && selectedLocation && cost && level) {
                createEvent({
                    name: `${level} ${sport} at ${selectedLocation.name}`,
                    sport,
                    dateTime: new Date(`${date} ${time}`).toISOString(),
                    cost: parseFloat(cost),
                    creatorId: currentUser.id,
                    maxPlayers: sport === 'Tennis' ? 2 : 4,
                    level,
                    imageUrl: sport === 'Padel' ? 'https://lh3.googleusercontent.com/aida-public/AB6AXuCFSnC-neGcHcDnfISuDyw53UQffTTDK2alB7hdSYQ-bVPZM6fiQwA8K4G0JL9WUGUX4_0nlKKXDu6oMd1vEODd6ivwC2l6C2ofKKXTpbFFiciIwkU4zhl8b9KJGf5boA6eh43FADRlwZrOnwEpuuaiVeRE7zDQmXc0oAcBTIE2NjLbBH_LRuw8g8nX_NZ4n6_g7NNqw-4WlVyb_6o2N5LzCMlil0IM-3b57wGTNHAesMjmpPBz4iYC4J2m13Ah3psG_WEbul_1UByW' : 'https://lh3.googleusercontent.com/aida-public/AB6AXuAPyjWnptyHEWL1ozdmq2EFSmfQDqjRD6BbE9x23oFjZQsYXoTh5iwPSkwZcXVhSSYYwQeD9CxKtysI1ZselYxV3KV-1Zk35qEdkzSf1PNgbLNd_e-FHaxu3MmR5sv4SOo5S0KdrmGEvITGlfKCOiBs4r1ukCz0j4G-LR8Mr0k7dhd7SWcL6LVm4fcjNZTC2m0Gc-oqZfqCyWfHxhcicYifsNm5srdNeMXMeu64bfc7klUkYvunpactqFxYj8na4qbcVw3_e8BVuK84'
                }).then(() => {
                    window.location.href = 'home_matchlist.html';
                });
            } else {
                alert('Please fill all fields and select a location from the suggestions.');
            }
        });
    }

    if (window.location.pathname.endsWith('match_detail.html')) {
        const urlParams = new URLSearchParams(window.location.search);
        const eventId = urlParams.get('id');
        const joinButton = document.querySelector('button.bg-primary');
        const cancelButton = document.querySelector('button.border-primary');
        const deleteButton = document.getElementById('delete-event');
        const chatContainer = document.querySelector('.space-y-4');
        const messageInput = document.querySelector('input[placeholder="Type a message..."]');
        const sendButton = document.querySelector('button.bg-primary.text-white');

        function renderMessages(messages) {
            chatContainer.innerHTML = '';
            messages.forEach(message => {
                const isCurrentUser = message.userId === currentUser.id;
                const messageElement = `
                <div class="flex items-start gap-3 ${isCurrentUser ? 'flex-row-reverse' : ''}">
                  <img class="mt-1 size-8 shrink-0 rounded-full object-cover" src="${message.userPhotoURL}" />
                  <div class="flex flex-col items-${isCurrentUser ? 'end' : 'start'}">
                    <div class="rounded-xl ${isCurrentUser ? 'rounded-tr-none bg-primary text-white' : 'rounded-tl-none bg-card-light dark:bg-card-dark'} px-4 py-3">
                      <p class="text-sm">${message.text}</p>
                    </div>
                    <p class="mt-1 text-xs text-text-secondary-light dark:text-text-secondary-dark">${message.userName}, ${new Date(message.timestamp).toLocaleTimeString()}</p>
                  </div>
                </div>`;
                chatContainer.innerHTML += messageElement;
            });
        }

        function refreshChat() {
            getMessages(eventId).then(renderMessages);
        }

        function renderEventDetails(event) {
            document.querySelector('h1').textContent = event.name;
            // ... (populate other fields) ...

            if(event.creatorId === currentUser.id) {
                deleteButton.style.display = 'block';
            }

            if(event.participants.includes(currentUser.id)){
                joinButton.style.display = 'none';
                cancelButton.style.display = 'block';
            } else if (event.participants.length >= event.maxPlayers) {
                joinButton.style.display = 'block';
                joinButton.disabled = true;
                joinButton.textContent = 'Full';
                cancelButton.style.display = 'none';
            } else {
                joinButton.style.display = 'block';
                cancelButton.style.display = 'none';
            }
        }

        if (currentUser) {
            getEvent(eventId).then(event => {
                renderEventDetails(event);
                refreshChat();
            });

            joinButton.addEventListener('click', () => joinEvent(eventId, currentUser.id).then(() => getEvent(eventId)).then(renderEventDetails));
            cancelButton.addEventListener('click', () => leaveEvent(eventId, currentUser.id).then(() => getEvent(eventId)).then(renderEventDetails));
            deleteButton.addEventListener('click', () => {
                if(confirm('Are you sure?')) deleteEvent(eventId).then(() => window.location.href = 'home_matchlist.html');
            });
            sendButton.addEventListener('click', () => {
                const text = messageInput.value;
                if(text) sendMessage(eventId, {text, userId: currentUser.id}).then(() => {
                    messageInput.value = '';
                    refreshChat();
                });
            });

            setInterval(refreshChat, 3000);
        }
    }
});
