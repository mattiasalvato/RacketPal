// Function to send a message
function sendMessage(eventId, messageData) {
  const messagesRef = db.collection('artifacts').doc('__app_id').collection('public').doc('data').collection('events').doc(eventId).collection('messages');
  return messagesRef.add(messageData);
}

// Function to listen for new messages
function listenForMessages(eventId, callback) {
  const messagesRef = db.collection('artifacts').doc('__app_id').collection('public').doc('data').collection('events').doc(eventId).collection('messages').orderBy('timestamp');
  return messagesRef.onSnapshot(snapshot => {
    const messages = [];
    snapshot.forEach(doc => {
      messages.push(doc.data());
    });
    callback(messages);
  });
}

// Load chat messages on match_detail.html
if (window.location.pathname.endsWith('match_detail.html')) {
  const urlParams = new URLSearchParams(window.location.search);
  const eventId = urlParams.get('id');

  auth.onAuthStateChanged(user => {
    if (user) {
      const chatContainer = document.querySelector('.space-y-4');
      const messageInput = document.querySelector('input[placeholder="Type a message..."]');
      const sendButton = document.querySelector('button.bg-primary.text-white');

      // Listen for messages
      listenForMessages(eventId, messages => {
        chatContainer.innerHTML = '';
        messages.forEach(message => {
          const isCurrentUser = message.userId === user.uid;
          const messageElement = `
            <div class="flex items-start gap-3 ${isCurrentUser ? 'flex-row-reverse' : ''}">
              <img class="mt-1 size-8 shrink-0 rounded-full object-cover" src="${message.userPhotoURL}" />
              <div class="flex flex-col items-${isCurrentUser ? 'end' : 'start'}">
                <div class="rounded-xl ${isCurrentUser ? 'rounded-tr-none bg-primary text-white' : 'rounded-tl-none bg-card-light dark:bg-card-dark'} px-4 py-3">
                  <p class="text-sm">${message.text}</p>
                </div>
                <p class="mt-1 text-xs text-text-secondary-light dark:text-text-secondary-dark">${message.userName}, ${new Date(message.timestamp.seconds * 1000).toLocaleTimeString()}</p>
              </div>
            </div>`;
          chatContainer.innerHTML += messageElement;
        });
      });

      // Send message
      sendButton.addEventListener('click', () => {
        const text = messageInput.value;
        if (text) {
          getUserProfile(user.uid).then(profile => {
            const messageData = {
              text,
              userId: user.uid,
              userName: profile.name,
              userPhotoURL: user.photoURL,
              timestamp: new Date()
            };
            sendMessage(eventId, messageData).then(() => {
              messageInput.value = '';
            });
          })
        }
      });
    }
  });
}
