// Notification System
window.NotificationSystem = {
    notifications: [],
    currentUserId: null,
    pollingInterval: null,

    init(userId) {
        // Store the current user ID
        this.currentUserId = userId;
        // Load notifications from server
        this.loadNotifications();
        // Start polling for new notifications every 30 seconds
        this.startPolling();
    },

    async loadNotifications() {
        try {
            const response = await fetch('/api/notifications');
            if (response.ok) {
                this.notifications = await response.json();
                this.updateBadge();
            }
        } catch (error) {
            console.error('Error loading notifications:', error);
        }
    },

    startPolling() {
        // Poll for new notifications every 30 seconds
        this.pollingInterval = setInterval(() => {
            this.loadNotifications();
        }, 30000);
    },

    stopPolling() {
        if (this.pollingInterval) {
            clearInterval(this.pollingInterval);
            this.pollingInterval = null;
        }
    },

    clearNotifications() {
        // Stop polling and clear notifications on logout
        this.stopPolling();
        this.notifications = [];
        this.updateBadge();
    },

    toggleModal() {
        this.showNotifications();
    },

    updateBadge() {
        const unreadCount = this.notifications.filter(n => !n.read).length;
        const badge = document.getElementById('notification-badge');

        if (badge) {
            if (unreadCount > 0) {
                badge.textContent = unreadCount;
                badge.style.display = 'flex';
            } else {
                badge.style.display = 'none';
            }
        }
    },

    showNotifications() {
        const modal = Utils.createElement(`
            <div class="modal-overlay">
                <div class="modal" style="max-width: 500px;">
                    <div class="modal-header">
                        <h2>Notifiche</h2>
                        <button class="modal-close">&times;</button>
                    </div>
                    <div style="max-height: 400px; overflow-y: auto; overflow-x: hidden;">
                        ${this.notifications.length === 0 ?
                '<p style="text-align: center; color: var(--gray); padding: 2rem;">Nessuna notifica</p>' :
                this.notifications.map(notif => `
                            <div class="notification-item ${notif.read ? '' : 'unread'}" data-id="${notif._id}">
                                <div style="display: flex; justify-content: space-between; align-items: start;">
                                    <div style="flex: 1;">
                                        <strong>${notif.title}</strong>
                                        <p style="margin: 0.5rem 0; color: var(--dark);">${notif.message}</p>
                                        <small style="color: var(--gray);">${this.formatTime(notif.createdAt)}</small>
                                    </div>
                                    ${!notif.read ? '<div style="width: 8px; height: 8px; background: var(--accent); border-radius: 50%; margin-left: 0.5rem;"></div>' : ''}
                                </div>
                            </div>
                        `).join('')
            }
                    </div>
                    ${this.notifications.filter(n => !n.read).length > 0 ? `
                        <div style="padding-top: 1rem; border-top: 1px solid var(--gray-light);">
                            <button class="btn btn-outline" style="width: 100%;" onclick="NotificationSystem.markAllRead()">
                                Segna tutte come lette
                            </button>
                        </div>
                    ` : ''}
                </div>
            </div>
        `);

        document.body.appendChild(modal);

        // Close modal
        const closeBtn = modal.querySelector('.modal-close');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => modal.remove());
        }
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.remove();
        });

        // Mark as read on click
        modal.querySelectorAll('.notification-item').forEach(item => {
            item.addEventListener('click', () => {
                const id = item.getAttribute('data-id');
                this.markAsRead(id);
                item.classList.remove('unread');
                item.querySelector('div[style*="background: var(--accent)"]')?.remove();
            });
        });
    },

    async markAsRead(id) {
        try {
            const response = await fetch(`/api/notifications/${id}/read`, {
                method: 'PATCH'
            });

            if (response.ok) {
                const notif = this.notifications.find(n => n._id === id);
                if (notif) {
                    notif.read = true;
                    this.updateBadge();
                }
            }
        } catch (error) {
            console.error('Error marking as read:', error);
        }
    },

    async markAllRead() {
        try {
            const response = await fetch('/api/notifications/mark-all-read', {
                method: 'PATCH'
            });

            if (response.ok) {
                this.notifications.forEach(n => n.read = true);
                this.updateBadge();

                // Refresh modal
                document.querySelector('.modal-overlay')?.remove();
                this.showNotifications();
            }
        } catch (error) {
            console.error('Error marking all as read:', error);
        }
    },

    formatTime(date) {
        const now = new Date();
        const notifDate = new Date(date);
        const diffMs = now - notifDate;
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor(diffMs / 86400000);

        if (diffMins < 1) return 'Adesso';
        if (diffMins < 60) return `${diffMins} ${diffMins === 1 ? 'minuto' : 'minuti'} fa`;
        if (diffHours < 24) return `${diffHours} ${diffHours === 1 ? 'ora' : 'ore'} fa`;
        if (diffDays < 7) return `${diffDays} ${diffDays === 1 ? 'giorno' : 'giorni'} fa`;
        return notifDate.toLocaleDateString('it-IT');
    }
};
