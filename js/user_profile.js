// Function to get user profile data
function getUserProfile(userId) {
  const userProfileRef = db.collection('artifacts').doc('__app_id').collection('users').doc(userId).collection('profile');
  return userProfileRef.get().then((doc) => {
    if (doc.exists) {
      return doc.data();
    } else {
      console.log("No such document!");
      return null;
    }
  }).catch((error) => {
    console.log("Error getting document:", error);
    return null;
  });
}

// Function to update user profile data
function updateUserProfile(userId, data) {
  const userProfileRef = db.collection('artifacts').doc('__app_id').collection('users').doc(userId).collection('profile');
  return userProfileRef.update(data);
}

// Load profile data on user_profile.html
if (window.location.pathname.endsWith('user_profile.html')) {
  auth.onAuthStateChanged(user => {
    if (user) {
        const favoriteSportContainer = document.getElementById('favorite-sport');
        const tennisLevelContainer = document.getElementById('tennis-level');
        const padelLevelContainer = document.getElementById('padel-level');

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

        getUserProfile(user.uid).then(profile => {
            if (profile) {
                document.querySelector('input[placeholder="Enter your full name"]').value = profile.name;
                document.querySelector('textarea').value = profile.availability;
                setActiveButton(favoriteSportContainer, profile.favoriteSport, true);
                setActiveButton(tennisLevelContainer, profile.levels.tennis);
                setActiveButton(padelLevelContainer, profile.levels.padel);
            }
        });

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

      // Handle form submission
      const saveButton = document.querySelector('button.bg-primary');
      saveButton.addEventListener('click', () => {
        const name = document.querySelector('input[placeholder="Enter your full name"]').value;
        const availability = document.querySelector('textarea').value;
        const favoriteSport = favoriteSportContainer.querySelector('button.bg-primary').dataset.sport;
        const tennisLevel = tennisLevelContainer.querySelector('button.bg-primary').dataset.level;
        const padelLevel = padelLevelContainer.querySelector('button.bg-primary').dataset.level;

        if (name) {
          updateUserProfile(user.uid, {
            name,
            availability,
            favoriteSport,
            levels: {
              tennis: tennisLevel,
              padel: padelLevel
            }
          }).then(() => {
            alert('Profile updated successfully!');
            window.location.href = 'home_matchlist.html';
          }).catch(error => {
            console.error("Error updating profile: ", error);
          });
        } else {
            alert('Please fill in all required fields.');
        }

      });
    }
  });
}
