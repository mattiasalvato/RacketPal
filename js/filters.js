// Haversine formula to calculate distance between two points
function haversineDistance(coords1, coords2) {
    function toRad(x) {
        return x * Math.PI / 180;
    }

    const R = 6371; // km
    const dLat = toRad(coords2.latitude - coords1.latitude);
    const dLon = toRad(coords2.longitude - coords1.longitude);
    const lat1 = toRad(coords1.latitude);
    const lat2 = toRad(coords2.latitude);

    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.sin(dLon / 2) * Math.sin(dLon / 2) * Math.cos(lat1) * Math.cos(lat2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const d = R * c;
    return d;
}


// Apply filters on home_matchlist.html
if (window.location.pathname.endsWith('home_matchlist.html')) {
    auth.onAuthStateChanged(user => {
        if (user) {
            const distanceSlider = document.getElementById('distance-slider');
            const distanceValue = document.getElementById('distance-value');
            const favoriteSportFilter = document.getElementById('favorite-sport-filter');
            const levelFilter = document.getElementById('level-filter');
            const eventsContainer = document.querySelector('main');
            let allEvents = [];
            let userProfile = null;

            function renderEvents(events) {
                eventsContainer.innerHTML = '<h3 class="text-slate-900 dark:text-slate-50 text-lg font-bold leading-tight tracking-[-0.015em]">Matches Near You</h3>';
                if(events.length === 0){
                    eventsContainer.innerHTML += '<p class="text-center text-slate-500 dark:text-slate-400">No matches found. Try adjusting your filters.</p>';
                    return;
                }
                events.forEach(event => {
                    const eventCard = `
                    <div class="flex flex-col items-stretch justify-start rounded-xl bg-white dark:bg-slate-900/50 shadow-sm transition-shadow hover:shadow-lg" onclick="window.location.href='match_detail.html?id=${event.id}'">
                      <div class="w-full bg-center bg-no-repeat aspect-video bg-cover rounded-t-xl" style='background-image: url("${event.imageUrl}");'></div>
                      <div class="flex w-full min-w-72 grow flex-col items-stretch justify-center gap-2 p-4">
                        <p class="text-slate-500 dark:text-slate-400 text-sm font-normal leading-normal">${event.distance}</p>
                        <p class="text-slate-900 dark:text-slate-50 text-lg font-bold leading-tight tracking-[-0.015em]">${event.name}</p>
                        <div class="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                          <span class="material-symbols-outlined text-lg">calendar_today</span>
                          <p class="text-base font-normal leading-normal">${new Date(event.dateTime.seconds * 1000).toLocaleString()}</p>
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
                    eventsContainer.innerHTML += eventCard;
                });
            }

            function applyFilters() {
                let filteredEvents = [...allEvents];
                const distance = parseInt(distanceSlider.value);

                // Distance filter
                filteredEvents = filteredEvents.filter(event => parseFloat(event.distance) <= distance);

                // Relevance filters
                if(userProfile){
                    if(favoriteSportFilter.checked) {
                        if(userProfile.favoriteSport !== 'Both'){
                            filteredEvents = filteredEvents.filter(event => event.sport === userProfile.favoriteSport);
                        }
                    }
                    if(levelFilter.checked) {
                        const levelMap = { 'Beginner': 0, 'Intermediate': 1, 'Advanced': 2 };
                        const userLevel = levelMap[userProfile.levels[event.sport.toLowerCase()]];
                        filteredEvents = filteredEvents.filter(event => {
                            const eventLevel = levelMap[event.level];
                            return Math.abs(userLevel - eventLevel) <= 1;
                        });
                    }
                }

                // Sort by distance
                filteredEvents.sort((a, b) => parseFloat(a.distance) - parseFloat(b.distance));

                renderEvents(filteredEvents);
            }

            // Get user's location, all events, and user profile
            navigator.geolocation.getCurrentPosition(position => {
                const userLocation = {
                    latitude: position.coords.latitude,
                    longitude: position.coords.longitude
                };

                Promise.all([getAllEvents(), getUserProfile(user.uid)]).then(([eventsSnapshot, profile]) => {
                    userProfile = profile;
                    eventsSnapshot.forEach(doc => {
                        const event = doc.data();
                        event.id = doc.id;
                        const eventLocation = {
                            latitude: event.location.coordinates.latitude,
                            longitude: event.location.coordinates.longitude
                        };
                        event.distance = haversineDistance(userLocation, eventLocation).toFixed(1) + ' km away';
                        allEvents.push(event);
                    });
                    applyFilters();
                });
            });

            distanceSlider.addEventListener('input', () => {
                distanceValue.textContent = `${distanceSlider.value} km`;
                applyFilters();
            });
            favoriteSportFilter.addEventListener('change', applyFilters);
            levelFilter.addEventListener('change', applyFilters);
        }
    });
}
