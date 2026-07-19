// Utility Functions
const Utils = {
    // Format date
    formatDate(date) {
        return new Date(date).toLocaleDateString('it-IT', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    },

    // Format time
    formatTime(date) {
        return new Date(date).toLocaleTimeString('it-IT', {
            hour: '2-digit',
            minute: '2-digit'
        });
    },

    // Show alert
    showAlert(message, type = 'info') {
        const alert = document.createElement('div');
        alert.className = `alert alert-${type} fade-in-up`;
        alert.textContent = message;
        alert.style.position = 'fixed';
        alert.style.top = '20px';
        alert.style.right = '20px';
        alert.style.zIndex = '9999';
        alert.style.minWidth = '300px';

        document.body.appendChild(alert);

        setTimeout(() => {
            alert.remove();
        }, 4000);
    },

    // Debounce function
    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    },

    // Create element from HTML string
    createElement(htmlString) {
        const template = document.createElement('template');
        template.innerHTML = htmlString.trim();
        return template.content.firstElementChild;
    },

    // Check if user is coach
    isCoach(user) {
        return user && user.role === 'coach';
    },

    // Show custom confirm dialog
    showConfirm(message, title = 'Conferma') {
        return new Promise((resolve) => {
            const overlay = document.createElement('div');
            overlay.className = 'modal-overlay';
            overlay.style.cssText = `
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(0, 0, 0, 0.6);
                display: flex;
                align-items: center;
                justify-content: center;
                z-index: 10000;
                animation: fadeIn 0.2s ease-out;
            `;

            const modal = document.createElement('div');
            modal.style.cssText = `
                background: white;
                border-radius: 12px;
                padding: 0;
                max-width: 450px;
                width: 90%;
                box-shadow: 0 10px 40px rgba(0, 0, 0, 0.3);
                animation: slideUp 0.3s ease-out;
            `;

            modal.innerHTML = `
                <div style="background: linear-gradient(135deg, var(--primary) 0%, var(--secondary) 100%); color: white; padding: 1.5rem; border-radius: 12px 12px 0 0;">
                    <h3 style="margin: 0; font-size: 1.3rem;">${title}</h3>
                </div>
                <div style="padding: 2rem 1.5rem;">
                    <p style="margin: 0; font-size: 1.05rem; color: var(--dark); line-height: 1.5;">${message}</p>
                </div>
                <div style="display: flex; gap: 0.75rem; padding: 0 1.5rem 1.5rem 1.5rem;">
                    <button class="confirm-cancel-btn" style="flex: 1; padding: 0.75rem 1.5rem; border: 2px solid var(--gray-light); background: white; color: var(--dark); border-radius: 8px; font-size: 1rem; font-weight: 600; cursor: pointer; transition: all 0.2s;">
                        Annulla
                    </button>
                    <button class="confirm-ok-btn" style="flex: 1; padding: 0.75rem 1.5rem; border: none; background: linear-gradient(135deg, var(--primary) 0%, var(--secondary) 100%); color: white; border-radius: 8px; font-size: 1rem; font-weight: 600; cursor: pointer; transition: all 0.2s; box-shadow: 0 4px 12px rgba(0, 102, 255, 0.3);">
                        OK
                    </button>
                </div>
            `;

            overlay.appendChild(modal);
            document.body.appendChild(overlay);

            // Add hover effects
            const cancelBtn = modal.querySelector('.confirm-cancel-btn');
            const okBtn = modal.querySelector('.confirm-ok-btn');

            cancelBtn.addEventListener('mouseenter', () => {
                cancelBtn.style.background = 'var(--light)';
                cancelBtn.style.borderColor = 'var(--gray)';
            });
            cancelBtn.addEventListener('mouseleave', () => {
                cancelBtn.style.background = 'white';
                cancelBtn.style.borderColor = 'var(--gray-light)';
            });

            okBtn.addEventListener('mouseenter', () => {
                okBtn.style.transform = 'translateY(-2px)';
                okBtn.style.boxShadow = '0 6px 16px rgba(0, 102, 255, 0.4)';
            });
            okBtn.addEventListener('mouseleave', () => {
                okBtn.style.transform = 'translateY(0)';
                okBtn.style.boxShadow = '0 4px 12px rgba(0, 102, 255, 0.3)';
            });

            // Event handlers
            cancelBtn.onclick = () => {
                overlay.remove();
                resolve(false);
            };

            okBtn.onclick = () => {
                overlay.remove();
                resolve(true);
            };

            // Close on overlay click
            overlay.onclick = (e) => {
                if (e.target === overlay) {
                    overlay.remove();
                    resolve(false);
                }
            };

            // Add animations via style tag if not exists
            if (!document.getElementById('confirm-modal-styles')) {
                const style = document.createElement('style');
                style.id = 'confirm-modal-styles';
                style.textContent = `
                    @keyframes fadeIn {
                        from { opacity: 0; }
                        to { opacity: 1; }
                    }
                    @keyframes slideUp {
                        from {
                            opacity: 0;
                            transform: translateY(20px);
                        }
                        to {
                            opacity: 1;
                            transform: translateY(0);
                        }
                    }
                `;
                document.head.appendChild(style);
            }
        });
    }
};
