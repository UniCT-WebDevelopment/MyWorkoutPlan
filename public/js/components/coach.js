// Coach Finder Component
window.CoachComponent = {
    async render(container) {
        container.innerHTML = `
            <div style="margin-bottom: 1.5rem;">
                <input type="text" id="coach-search" class="form-input" placeholder="Cerca coach per nome..." style="max-width: 400px;">
            </div>
            <div id="coaches-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 1.5rem;">
                <div class="spinner"></div>
            </div>
        `;

        // Search handler
        const searchInput = document.getElementById('coach-search');
        searchInput.addEventListener('input', Utils.debounce(() => {
            this.loadCoaches(searchInput.value);
        }, 300));

        await this.loadCoaches();
    },

    async loadCoaches(search = '') {
        const grid = document.getElementById('coaches-grid');
        if (!grid) return;

        try {
            const coaches = await API.getCoaches(search);

            if (coaches.length === 0) {
                grid.innerHTML = '<p style="color: var(--gray); grid-column: 1 / -1;">Nessun coach trovato.</p>';
                return;
            }

            grid.innerHTML = coaches.map(coach => `
                <div class="card" style="text-align: center; display: flex; flex-direction: column; height: 100%;">
                    <img src="${coach.profilePicture || '/assets/default-user.png'}" class="avatar avatar-lg" style="margin: 0 auto 1rem; object-fit: cover;">
                    <h4>${coach.name}</h4>
                    <div style="color: #FF8C00; margin: 0.5rem 0; font-weight: 600;">
                        ${coach.rating || 0}/5 <span style="color: var(--gray); font-size: 0.9rem;">(${coach.totalReviews || 0} recensioni)</span>
                    </div>
                    ${coach.specializations && coach.specializations.length > 0 ? `
                        <div style="margin: 0.75rem 0; display: flex; gap: 0.5rem; flex-wrap: wrap; justify-content: center;">
                            ${coach.specializations.map(spec => `<span class="badge badge-primary">${spec}</span>`).join('')}
                        </div>
                    ` : '<div style="height: 2.5rem;"></div>'}
                    <div style="flex: 1; display: flex; flex-direction: column; justify-content: flex-end;">
                        <p style="color: var(--gray); font-size: 0.9rem; margin: 1rem 0; overflow: hidden; text-overflow: ellipsis; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; word-break: break-word;">
                            ${coach.description || 'Nessuna descrizione'}
                        </p>
                        <button class="btn btn-primary" style="width: 100%;" onclick="CoachComponent.showCoachDetails('${coach._id}')">
                            Vedi Profilo
                        </button>
                    </div>
                </div>
            `).join('');
        } catch (error) {
            console.error('Error loading coaches:', error);
            grid.innerHTML = '<p class="alert alert-error" style="grid-column: 1 / -1;">Errore nel caricamento dei coach.</p>';
        }
    },

    async showCoachDetails(coachId) {
        try {
            const coach = await API.getUserById(coachId);
            const reviews = await API.getCoachReviews(coachId);

            // Debug: log currentUser status
            console.log('Current user:', window.currentUser);
            console.log('User role:', window.currentUser?.role);
            console.log('Should show review form:', window.currentUser && window.currentUser.role !== 'coach');

            const modal = Utils.createElement(`
                <div class="modal-overlay">
                    <div class="modal" style="max-width: 700px;">
                        <div class="modal-header">
                            <h2>${coach.name}</h2>
                            <button class="modal-close">&times;</button>
                        </div>
                        <div style="text-align: center; padding: 1rem 0; border-bottom: 1px solid var(--gray-light);">
                            <img src="${coach.profilePicture || '/assets/default-user.png'}" class="avatar avatar-lg" style="object-fit: cover;">
                            ${coach.rating > 0 ? `<div style="color: #FF8C00; margin-top: 0.5rem; font-weight: 600;">${coach.rating}/5</div>` : ''}
                        </div>
                        <div style="padding: 1.5rem 0;">
                            <h4>Descrizione</h4>
                            <p style="color: var(--gray); margin-top: 0.5rem; word-wrap: break-word; word-break: break-word; overflow-wrap: break-word;">${coach.description || 'Nessuna descrizione disponibile'}</p>
                            
                            ${coach.specializations && coach.specializations.length > 0 ? `
                                <h4 style="margin-top: 1.5rem;">Specializzazioni</h4>
                                <div style="display: flex; gap: 0.5rem; flex-wrap: wrap; margin-top: 0.5rem;">
                                    ${coach.specializations.map(spec => `<span class="badge badge-primary">${spec}</span>`).join('')}
                                </div>
                            ` : ''}

                            ${coach.socialLinks && (coach.socialLinks.instagram || coach.socialLinks.facebook || coach.socialLinks.website) ? `
                                <h4 style="margin-top: 1.5rem;">Social</h4>
                                <div style="display: flex; gap: 1rem; margin-top: 0.5rem;">
                                    ${coach.socialLinks.instagram ? `<a href="${coach.socialLinks.instagram}" target="_blank" class="btn btn-outline" style="padding: 0.5rem; border-radius: 50%; width: 40px; height: 40px; display: flex; align-items: center; justify-content: center;">
                                        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                                            <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                                        </svg>
                                    </a>` : ''}
                                    ${coach.socialLinks.facebook ? `<a href="${coach.socialLinks.facebook}" target="_blank" class="btn btn-outline" style="padding: 0.5rem; border-radius: 50%; width: 40px; height: 40px; display: flex; align-items: center; justify-content: center;">
                                        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                                            <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                                        </svg>
                                    </a>` : ''}
                                    ${coach.socialLinks.website ? `<a href="${coach.socialLinks.website}" target="_blank" class="btn btn-outline" style="padding: 0.5rem; border-radius: 50%; width: 40px; height: 40px; display: flex; align-items: center; justify-content: center;">
                                        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                                            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/>
                                        </svg>
                                    </a>` : ''}
                                </div>
                            ` : ''}
                        </div>
                        
                        <div style="padding: 1.5rem 0; border-top: 1px solid var(--gray-light);">
                            <h4>Pacchetti Disponibili</h4>
                            <div id="coach-packages-modal" style="margin-top: 1rem;">
                                <div class="spinner"></div>
                            </div>
                        </div>

                        ${window.currentUser && window.currentUser.role !== 'coach' ? `
                            <div style="padding: 1.5rem 0; border-top: 1px solid var(--gray-light);">
                                <h4>Lascia una Recensione</h4>
                                <div style="margin-top: 1rem;">
                                    <label class="form-label">Rating</label>
                                    <select id="review-rating" class="form-input">
                                        <option value="5">5 - Eccellente</option>
                                        <option value="4">4 - Molto buono</option>
                                        <option value="3">3 - Buono</option>
                                        <option value="2">2 - Sufficiente</option>
                                        <option value="1">1 - Insufficiente</option>
                                    </select>
                                </div>
                                <div style="margin-top: 1rem;">
                                    <label class="form-label">Commento</label>
                                    <textarea id="review-comment" class="form-input" rows="3" placeholder="Condividi la tua esperienza..." style="resize: none;"></textarea>
                                </div>
                                <button class="btn btn-secondary" style="width: 100%; margin-top: 1rem;" onclick="CoachComponent.submitReview('${coachId}')">
                                    Invia Recensione
                                </button>
                            </div>
                        ` : ''}
                            
                        ${reviews.length > 0 ? `
                            <div style="padding: 1.5rem 0; border-top: 1px solid var(--gray-light);">
                                <h4>Recensioni Recenti</h4>
                                <div style="margin-top: 0.5rem; max-height: 350px; overflow-y: auto;">
                                    ${reviews.slice(0, 3).map((review, index) => {
                const maxLength = 150;
                const isLong = review.comment.length > maxLength;
                const shortComment = isLong ? review.comment.substring(0, maxLength) + '...' : review.comment;
                return `
                                        <div style="padding: 0.75rem; background: var(--light); border-radius: 8px; margin-bottom: 0.5rem;">
                                            <div style="display: flex; justify-content: space-between; margin-bottom: 0.25rem;">
                                                <strong>${review.user.name}</strong>
                                                <span style="color: #FF8C00; font-weight: 600;">${review.rating}/5</span>
                                            </div>
                                            <p id="review-text-${index}" class="review-text" style="font-size: 0.9rem; color: var(--gray); word-wrap: break-word; word-break: break-word; overflow-wrap: break-word;" data-full="${review.comment.replace(/"/g, '&quot;')}" data-short="${shortComment.replace(/"/g, '&quot;')}" data-expanded="false">${shortComment}</p>
                                            ${isLong ? `<button class="btn btn-outline toggle-review-btn" data-target="review-text-${index}" style="margin-top: 0.5rem; padding: 0.25rem 0.75rem; font-size: 0.85rem;">Leggi di più</button>` : ''}
                                        </div>
                                    `}).join('')}
                                </div>
                            </div>
                        ` : ''}

                        <button class="btn btn-primary" id="contact-coach-btn" style="width: 100%; margin-top: 1rem;">Contatta il Coach</button>
                    </div>
                </div>
            `);

            document.body.appendChild(modal);

            // Load packages
            this.loadCoachPackagesInModal(coachId);

            // Contact coach button
            const contactBtn = modal.querySelector('#contact-coach-btn');
            if (contactBtn) {
                contactBtn.addEventListener('click', () => {
                    modal.remove();
                    this.contactCoach(coach);
                });
            }

            // Close modal handlers
            const closeBtn = modal.querySelector('.modal-close');
            if (closeBtn) {
                closeBtn.addEventListener('click', () => modal.remove());
            }
            modal.addEventListener('click', (e) => {
                if (e.target === modal) modal.remove();
            });

            // Toggle review button handler with event delegation
            modal.addEventListener('click', (e) => {
                if (e.target.classList.contains('toggle-review-btn')) {
                    const targetId = e.target.dataset.target;
                    const reviewText = document.getElementById(targetId);
                    if (!reviewText) return;

                    const isExpanded = reviewText.dataset.expanded === 'true';
                    if (isExpanded) {
                        reviewText.textContent = reviewText.dataset.short;
                        reviewText.dataset.expanded = 'false';
                        e.target.textContent = 'Leggi di più';
                    } else {
                        reviewText.textContent = reviewText.dataset.full;
                        reviewText.dataset.expanded = 'true';
                        e.target.textContent = 'Mostra meno';
                    }
                }
            });
        } catch (error) {
            console.error('Error loading coach details:', error);
            Utils.showAlert('Errore nel caricamento del profilo', 'error');
        }
    },

    async submitReview(coachId) {
        const rating = document.getElementById('review-rating').value;
        const comment = document.getElementById('review-comment').value.trim();

        if (!comment) {
            Utils.showAlert('Scrivi un commento per la recensione', 'error');
            return;
        }

        try {
            await API.createReview(coachId, parseInt(rating), comment);
            Utils.showAlert('Recensione inviata con successo!', 'success');

            // Close modal and reload coaches
            document.querySelector('.modal-overlay').remove();
            this.loadCoaches();
        } catch (error) {
            console.error('Error submitting review:', error);
            Utils.showAlert('Errore nell\'invio della recensione', 'error');
        }
    },

    contactCoach(coach) {
        // Navigate to chat and open conversation
        const chatTab = document.querySelector('a[data-tab="chat"]');
        if (chatTab) {
            chatTab.click();
            setTimeout(() => {
                if (window.ChatComponent && window.ChatComponent.openChat) {
                    window.ChatComponent.openChat(coach._id, coach.name, coach.profilePicture || '/assets/default-user.png');
                }
            }, 100);
        }
    },

    async loadCoachPackagesInModal(coachId) {
        const packagesDiv = document.getElementById('coach-packages-modal');
        if (!packagesDiv) return;

        try {
            const packages = await API.getCoachPackages(coachId);

            if (packages.length === 0) {
                packagesDiv.innerHTML = '<p style="color: var(--gray); text-align: center; padding: 1rem;">Nessun pacchetto disponibile.</p>';
                return;
            }

            packagesDiv.innerHTML = packages.map(pkg => `
                <div style="padding: 1rem; background: var(--light); border-radius: 8px; margin-bottom: 0.75rem;">
                    <div style="display: flex; justify-content: space-between; align-items: start; gap: 1rem;">
                        <div style="flex: 1;">
                            <h5 style="margin: 0 0 0.5rem 0; color: var(--primary);">${pkg.name}</h5>
                            <p style="margin: 0 0 0.75rem 0; font-size: 0.9rem; color: var(--gray);">${pkg.description}</p>
                            <div style="display: flex; gap: 0.25rem; flex-wrap: wrap;">
                                ${pkg.services.chat ? '<span class="badge" style="background: var(--primary); color: white; font-size: 0.75rem;">Chat</span>' : ''}
                                ${pkg.services.appointments ? '<span class="badge" style="background: var(--primary); color: white; font-size: 0.75rem;">Appuntamenti</span>' : ''}
                                ${pkg.services.workoutPlans ? '<span class="badge" style="background: var(--primary); color: white; font-size: 0.75rem;">Schede</span>' : ''}
                            </div>
                        </div>
                        <div style="text-align: right; min-width: 100px;">
                            <div style="font-size: 1.25rem; font-weight: 700; color: var(--primary);">€${pkg.price}</div>
                            <div style="font-size: 0.75rem; color: var(--gray); margin-bottom: 0.5rem;">${pkg.duration} giorni</div>
                            ${window.currentUser && window.currentUser.role !== 'coach' ? `
                                <button class="btn btn-primary" onclick="CoachComponent.subscribe('${pkg._id}', '${pkg.name}')" style="font-size: 0.85rem; padding: 0.4rem 0.8rem;">
                                    Abbonati
                                </button>
                            ` : ''}
                        </div>
                    </div>
                </div>
            `).join('');
        } catch (error) {
            console.error('Error loading packages:', error);
            packagesDiv.innerHTML = '<p style="color: var(--danger);">Errore nel caricamento.</p>';
        }
    },

    async subscribe(packageId, packageName) {
        const confirmed = await Utils.showConfirm(
            `Confermi l'abbonamento a "${packageName}"?`,
            'Conferma Abbonamento'
        );

        if (!confirmed) return;

        try {
            await API.subscribeToPackage(packageId);
            Utils.showAlert('Abbonamento attivato!', 'success');
            // Close modal
            const modalOverlay = document.querySelector('.modal-overlay');
            if (modalOverlay) {
                modalOverlay.remove();
            }
        } catch (error) {
            console.error('Error subscribing:', error);
            Utils.showAlert('Errore nell\'attivare l\'abbonamento', 'error');
        }
    }
};
