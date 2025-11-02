// Function to create an event
function createEvent(eventData) {
  const eventsRef = db.collection('artifacts').doc('__app_id').collection('public').doc('data').collection('events');
  return eventsRef.add(eventData);
}

// Function to get all events
function getAllEvents() {
  const eventsRef = db.collection('artifacts').doc('__app_id').collection('public').doc('data').collection('events');
  return eventsRef.get();
}

// Function to get a single event
function getEvent(eventId) {
  const eventRef = db.collection('artifacts').doc('__app_id').collection('public').doc('data').collection('events').doc(eventId);
  return eventRef.get();
}

// Function to update an event
function updateEvent(eventId, eventData) {
  const eventRef = db.collection('artifacts').doc('__app_id').collection('public').doc('data').collection('events').doc(eventId);
  return eventRef.update(eventData);
}

// Function to delete an event
function deleteEvent(eventId) {
  const eventRef = db.collection('artifacts').doc('__app_id').collection('public').doc('data').collection('events').doc(eventId);
  return eventRef.delete();
}

// Function to join an event
function joinEvent(eventId, userId) {
    const eventRef = db.collection('artifacts').doc('__app_id').collection('public').doc('data').collection('events').doc(eventId);
    return eventRef.update({
        participants: firebase.firestore.FieldValue.arrayUnion(userId)
    });
}

// Function to leave an event
function leaveEvent(eventId, userId) {
    const eventRef = db.collection('artifacts').doc('__app_id').collection('public').doc('data').collection('events').doc(eventId);
    return eventRef.update({
        participants: firebase.firestore.FieldValue.arrayRemove(userId)
    });
}


// Events are now loaded by filters.js

// Load event details on match_detail.html
if(window.location.pathname.endsWith('match_detail.html')) {
    const urlParams = new URLSearchParams(window.location.search);
    const eventId = urlParams.get('id');

    auth.onAuthStateChanged(user => {
        if(user) {
            const joinButton = document.querySelector('button.bg-primary');
            const cancelButton = document.querySelector('button.border-primary');
            const deleteButton = document.getElementById('delete-event');

            function renderEventDetails() {
                getEvent(eventId).then(doc => {
                    if (doc.exists) {
                        const event = doc.data();
                        document.querySelector('h1').textContent = event.name;
                        document.querySelector('.text-sm.font-semibold').textContent = event.sport + " Match";
                        // ... populate other fields ...

                        if(event.creatorId === user.uid) {
                            deleteButton.style.display = 'block';
                        }

                        if(event.participants.includes(user.uid)){
                            joinButton.style.display = 'none';
                            cancelButton.style.display = 'block';
                        } else if (event.participants.length >= event.maxPlayers) {
                            joinButton.style.display = 'block';
                            joinButton.disabled = true;
                            joinButton.textContent = 'Full';
                            cancelButton.style.display = 'none';
                        }
                        else {
                            joinButton.style.display = 'block';
                            cancelButton.style.display = 'none';
                        }
                    } else {
                        console.log("No such document!");
                    }
                }).catch(error => {
                    console.log("Error getting document:", error);
                });
            }

            joinButton.addEventListener('click', () => {
                joinEvent(eventId, user.uid).then(() => {
                    renderEventDetails();
                })
            });

            cancelButton.addEventListener('click', () => {
                leaveEvent(eventId, user.uid).then(() => {
                    renderEventDetails();
                })
            });

            deleteButton.addEventListener('click', () => {
                if(confirm("Are you sure you want to delete this event?")){
                    deleteEvent(eventId).then(() => {
                        window.location.href = 'home_matchlist.html';
                    })
                }
            });

            renderEventDetails();
        }
    });
}


// Handle event creation in create_match.html
if (window.location.pathname.endsWith('create_match.html')) {
    auth.onAuthStateChanged(user => {
        if (user) {
            const createButton = document.querySelector('button.bg-secondary');
            createButton.addEventListener('click', () => {
                const sport = document.querySelector('input[name="sport_selector"]:checked').value;
                const date = document.querySelector('input[placeholder="Select Date"]').value;
                const time = document.querySelector('input[placeholder="Select Time"]').value;
                const location = window.getSelectedLocation();
                const cost = document.querySelector('input[placeholder="0.00"]').value;
                const level = document.querySelector('input[name="level_selector"]:checked').value;

                if (sport && date && time && location && cost && level) {
                    const eventData = {
                        sport,
                        dateTime: new Date(`${date} ${time}`),
                        location: {
                            name: location.name,
                            coordinates: location.coordinates
                        },
                        cost: parseFloat(cost),
                        creatorId: user.uid,
                        participants: [user.uid],
                        maxPlayers: sport === 'Tennis' ? 2 : 4,
                        level: level,
                        name: `${level} ${sport} at ${location.name}`,
                        imageUrl: sport === 'Padel' ? 'https://lh3.googleusercontent.com/aida-public/AB6AXuCFSnC-neGcHcDnfISuDyw53UQffTTDK2alB7hdSYQ-bVPZM6fiQwA8K4G0JL9WUGUX4_0nlKKXDu6oMd1vEODd6ivwC2l6C2ofKKXTpbFFiciIwkU4zhl8b9KJGf5boA6eh43FADRlwZrOnwEpuuaiVeRE7zDQmXc0oAcBTIE2NjLbBH_LRuw8g8nX_NZ4n6_g7NNqw-4WlVyb_6o2N5LzCMlil0IM-3b57wGTNHAesMjmpPBz4iYC4J2m13Ah3psG_WEbul_1UByW' : 'https://lh3.googleusercontent.com/aida-public/AB6AXuAPyjWnptyHEWL1ozdmq2EFSmfQDqjRD6BbE9x23oFjZQsYXoTh5iwPSkwZcXVhSSYYwQeD9CxKtysI1ZselYxV3KV-1Zk35qEdkzSf1PNgbLNd_e-FHaxu3MmR5sv4SOo5S0KdrmGEvITGlfKCOiBs4r1ukCz0j4G-LR8Mr0k7dhd7SWcL6LVm4fcjNZTC2m0Gc-oqZfqCyWfHxhcicYifsNm5srdNeMXMeu64bfc7klUkYvunpactqFxYj8na4qbcVw3_e8BVuK84'
                    };

                    createEvent(eventData).then(() => {
                        window.location.href = 'home_matchlist.html';
                    }).catch(error => {
                        console.error("Error creating event: ", error);
                    });
                } else {
                    alert('Please fill in all fields and select a location from the suggestions.');
                }
            });
        }
    });
}
