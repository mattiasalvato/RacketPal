// Function to add a location
function addLocation(locationData) {
  const locationsRef = db.collection('artifacts').doc('__app_id').collection('public').doc('data').collection('locations');
  return locationsRef.add(locationData);
}

// Function to search for locations
function searchLocations(query) {
  const locationsRef = db.collection('artifacts').doc('__app_id').collection('public').doc('data').collection('locations');
  return locationsRef.where('name', '>=', query).where('name', '<=', query + '\uf8ff').get();
}

// Seed initial locations data
function seedLocations() {
    const locations = [
        { name: 'Central Padel Club', coordinates: new firebase.firestore.GeoPoint(51.5074, -0.1278) },
        { name: 'Regent\'s Park Tennis Centre', coordinates: new firebase.firestore.GeoPoint(51.5306, -0.1539) },
        { name: 'Stratford Padel Club', coordinates: new firebase.firestore.GeoPoint(51.5473, -0.0084) },
    ];

    locations.forEach(location => {
        addLocation(location);
    })
}

// Handle location search in create_match.html
if (window.location.pathname.endsWith('create_match.html')) {
  const locationInput = document.querySelector('input[placeholder="Search for a club"]');
  const suggestionsContainer = document.createElement('div');
  suggestionsContainer.classList.add('absolute', 'z-10', 'w-full', 'bg-white', 'dark:bg-slate-800', 'rounded-xl', 'shadow-lg', 'mt-1');
  locationInput.parentElement.appendChild(suggestionsContainer);
  let selectedLocation = null;

  locationInput.addEventListener('keyup', () => {
    const query = locationInput.value;
    if (query.length > 2) {
      searchLocations(query).then(snapshot => {
        suggestionsContainer.innerHTML = '';
        snapshot.forEach(doc => {
          const location = doc.data();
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

  // Expose selectedLocation to other scripts
  window.getSelectedLocation = () => selectedLocation;
}
