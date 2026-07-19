// Chat Component con altezza fissa
window.ChatComponent = {
    socket: null,
    currentChatUser: null,
    contacts: [],

    async render(container, user) {
        this.currentUser = user;

        // Initialize Socket.io
        if (!this.socket) {
            this.socket = io();
            this.socket.emit('join', user._id);
            this.setupSocketListeners();
        }

        container.innerHTML = `
            <div class="chat-container" style="display: flex; justify-content: center; align-items: center; height: 100%; width: 100%;">
                <div class="chat-wrapper" style="width: 80vw; height: 80vh; display: grid; grid-template-columns: 250px 1fr; gap: 1rem; overflow: hidden;">
                    <!-- Contacts List -->
                    <div id="contacts-panel" class="card" style="display: flex; flex-direction: column; height: 80vh; overflow: hidden;">
                        <h3 style="flex-shrink: 0;">Contatti</h3>
                        <input type="text" class="form-input" id="chat-search" placeholder="Cerca contatti..." style="margin: 1rem 0; flex-shrink: 0;" oninput="ChatComponent.searchContacts(this.value)">
                        <div id="contacts-list" style="flex: 1; overflow-y: auto; overflow-x: hidden;"></div>
                    </div>

                    <!-- Chat Window -->
                    <div id="chat-panel" class="card" style="display: flex; flex-direction: column; height: 80vh; width: 100%; overflow: hidden;">
                        <div id="chat-header" style="padding-bottom: 1rem; border-bottom: 1px solid var(--gray-light); flex-shrink: 0;">
                            <p style="color: var(--gray); margin: 0;">Seleziona una conversazione</p>
                        </div>
                        <div id="messages-container" style="flex: 1; overflow-y: auto; overflow-x: hidden; padding: 1rem 0; display: none;">
                            <!-- Messages will appear here -->
                        </div>
                        <div id="chat-input-container" style="display: none; border-top: 1px solid var(--gray-light); padding-top: 1rem; flex-shrink: 0;">
                            <div style="display: flex; gap: 0.5rem;">
                                <input type="text" id="message-input" class="form-input" placeholder="Scrivi un messaggio..." style="flex: 1;" onkeypress="if(event.key === 'Enter') ChatComponent.sendMessage()">
                                <button class="btn btn-primary" onclick="ChatComponent.sendMessage()">Invia</button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        await this.loadContacts(user);
    },

    async loadContacts(user) {
        const contactsList = document.getElementById('contacts-list');

        try {
            // Coaches see subscribed clients, Users see subscribed/contacted coaches
            const endpoint = user.role === 'coach' ? '/api/users/chat-clients' : '/api/users/chat-coaches';
            console.log('🔍 Loading contacts for', user.role, 'from:', endpoint);

            const response = await fetch(endpoint, {
                credentials: 'include'
            });
            let contacts = await response.json();

            console.log('✅ Loaded', contacts.length, 'contacts');

            // Filter out yourself from contacts
            this.contacts = contacts.filter(c => c._id !== user._id);

            if (this.contacts.length === 0) {
                contactsList.innerHTML = '<p style="color: var(--gray); text-align: center; padding: 2rem 0;">Nessun contatto disponibile</p>';
                return;
            }

            this.renderContacts(this.contacts);

        } catch (error) {
            console.error('Error loading contacts:', error);
        }
    },

    renderContacts(contactsToShow) {
        const contactsList = document.getElementById('contacts-list');
        contactsList.innerHTML = contactsToShow.map(contact => `
            <div class="card" style="margin-bottom: 0.5rem; cursor: pointer; padding: 0.75rem; transition: background 0.2s;" 
                 onclick="ChatComponent.openChat('${contact._id}', '${contact.name}', '${contact.profilePicture || '/assets/default-user.png'}')">
                <div style="display: flex; align-items: center; gap: 0.75rem;">
                    <img src="${contact.profilePicture || '/assets/default-user.png'}" 
                         class="avatar" 
                         style="border-radius: 50%; object-fit: cover; width: 40px; height: 40px;">
                    <div style="flex: 1;">
                        <strong style="font-size: 0.95rem;">${contact.name}</strong>
                        ${contact.role === 'coach' ? '<div style="font-size: 0.8rem; color: var(--primary);">Coach</div>' : ''}
                    </div>
                </div>
            </div>
        `).join('');
    },

    searchContacts(query) {
        if (!query || query.trim() === '') {
            // Show all contacts if search is empty
            this.renderContacts(this.contacts);
            return;
        }

        // Filter contacts by name (case-insensitive)
        const filtered = this.contacts.filter(contact =>
            contact.name.toLowerCase().includes(query.toLowerCase())
        );

        this.renderContacts(filtered);
    },

    openChat(userId, userName, userPhoto) {
        this.currentChatUser = { id: userId, name: userName, photo: userPhoto };

        // Update header with back button for mobile
        document.getElementById('chat-header').innerHTML = `
            <div style="display: flex; align-items: center; gap: 0.75rem;">
                <button class="btn-back-mobile" onclick="ChatComponent.backToContacts()" style="display: none; background: none; border: none; font-size: 1.5rem; cursor: pointer; padding: 0; color: var(--primary);" title="Torna alla rubrica">
                    ←
                </button>
                <img src="${userPhoto}" class="avatar">
                <div>
                    <strong>${userName}</strong>
                    <div style="font-size: 0.85rem; color: var(--gray);">Online</div>
                </div>
            </div>
        `;

        // Show chat interface
        document.getElementById('messages-container').style.display = 'block';
        document.getElementById('chat-input-container').style.display = 'block';

        // On mobile, hide contacts and show chat
        if (window.innerWidth <= 768) {
            document.getElementById('contacts-panel').classList.add('mobile-hidden');
            document.getElementById('chat-panel').classList.add('mobile-active');

            // Handle keyboard resize on mobile
            this.setupMobileKeyboardHandler();
        }

        // Load message history
        this.loadMessages(userId);

        // Focus input
        document.getElementById('message-input').focus();
    },

    setupMobileKeyboardHandler() {
        // Use visualViewport API to handle keyboard appearing/disappearing
        if (window.visualViewport && window.innerWidth <= 768) {
            const chatPanel = document.getElementById('chat-panel');

            const resizeHandler = () => {
                const viewportHeight = window.visualViewport.height;
                chatPanel.style.height = `${viewportHeight}px`;
            };

            window.visualViewport.addEventListener('resize', resizeHandler);
            window.visualViewport.addEventListener('scroll', resizeHandler);

            // Initial setup
            resizeHandler();

            // Clean up on back to contacts
            this.keyboardCleanup = () => {
                window.visualViewport.removeEventListener('resize', resizeHandler);
                window.visualViewport.removeEventListener('scroll', resizeHandler);
            };
        }
    },

    async sendMessage() {
        const input = document.getElementById('message-input');
        const message = input.value.trim();

        if (!message || !this.currentChatUser) return;

        console.log('📤 Sending message:', message, 'to:', this.currentChatUser.name);

        try {
            // Save to database
            const response = await fetch('/api/messages', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({
                    receiverId: this.currentChatUser.id,
                    content: message
                })
            });

            if (!response.ok) {
                throw new Error('Failed to send message');
            }

            const savedMessage = await response.json();
            console.log('✅ Message saved to database:', savedMessage);

            // Add message to UI
            this.addMessageToUI(message, true);

            // Send via Socket.io for real-time delivery
            this.socket.emit('sendMessage', {
                toUserId: this.currentChatUser.id,
                fromUserId: this.currentUser._id,
                message: message
            });

            // Clear input
            input.value = '';
        } catch (error) {
            console.error('❌ Error sending message:', error);
            Utils.showAlert('Errore nell\'invio del messaggio', 'error');
        }
    },

    addMessageToUI(message, isSent, timestamp = new Date()) {
        const messagesContainer = document.getElementById('messages-container');
        const messageEl = Utils.createElement(`
            <div style="display: flex; justify-content: ${isSent ? 'flex-end' : 'flex-start'}; margin-bottom: 1rem;">
                <div style="max-width: 70%; padding: 0.75rem 1rem; border-radius: 12px; background: ${isSent ? 'var(--primary)' : 'var(--light)'}; color: ${isSent ? 'white' : 'var(--dark)'}; word-wrap: break-word; overflow-wrap: break-word; white-space: normal;">                    ${message}
                    <div style="font-size: 0.75rem; margin-top: 0.25rem; opacity: 0.7;">
                        ${new Date(timestamp).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}
                    </div>
                </div>
            </div>
        `);

        messagesContainer.appendChild(messageEl);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    },

    async loadMessages(userId) {
        const messagesContainer = document.getElementById('messages-container');
        messagesContainer.innerHTML = '<div class="spinner"></div>';

        console.log('📥 Loading messages for user:', userId);

        try {
            const response = await fetch(`/api/messages/${userId}`, {
                credentials: 'include'
            });

            if (!response.ok) {
                throw new Error('Failed to load messages');
            }

            const messages = await response.json();
            console.log('✅ Loaded', messages.length, 'messages from database');

            messagesContainer.innerHTML = '';

            if (messages.length === 0) {
                messagesContainer.innerHTML = '<p style="color: var(--gray); text-align: center; padding: 2rem;">Nessun messaggio. Inizia la conversazione!</p>';
                return;
            }

            messages.forEach(msg => {
                const isSent = msg.sender._id.toString() === this.currentUser._id.toString();
                console.log('Message:', msg.content, '| isSent:', isSent, '| sender:', msg.sender._id, '| currentUser:', this.currentUser._id);
                this.addMessageToUI(msg.content, isSent, new Date(msg.createdAt));
            });

            messagesContainer.scrollTop = messagesContainer.scrollHeight;
        } catch (error) {
            console.error('❌ Error loading messages:', error);
            messagesContainer.innerHTML = '<p style="color: var(--danger); text-align: center; padding: 2rem;">Errore nel caricamento messaggi</p>';
        }
    },

    setupSocketListeners() {
        this.socket.on('receiveMessage', (data) => {
            // Only show if chat is open with this user
            if (this.currentChatUser && this.currentChatUser.id === data.from) {
                this.addMessageToUI(data.message, false);
            }

            // Show notification
            Utils.showAlert('Nuovo messaggio ricevuto!', 'info');
        });
    },

    backToContacts() {
        // On mobile, hide chat and show contacts
        if (window.innerWidth <= 768) {
            document.getElementById('contacts-panel').classList.remove('mobile-hidden');
            document.getElementById('chat-panel').classList.remove('mobile-active');

            // Reset chat panel height
            document.getElementById('chat-panel').style.height = '';

            // Clean up keyboard handler
            if (this.keyboardCleanup) {
                this.keyboardCleanup();
                this.keyboardCleanup = null;
            }
        }

        // Optional: clear current chat (uncomment if you want to reset)
        // this.currentChatUser = null;
    }
};
