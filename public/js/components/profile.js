// Profile Component with CropperJS
window.ProfileComponent = {
    editMode: false,
    cropper: null,
    croppedImageBlob: null,

    async render(container, user) {
        this.currentUser = user;
        this.editMode = false;

        container.innerHTML = `
            <div class="card">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem;">
                    <h3>Il Mio Profilo</h3>
                    <button class="btn btn-primary" onclick="ProfileComponent.toggleEditMode()">
                        Modifica Profilo
                    </button>
                </div>

                <div id="profile-content"></div>
            </div>

            <!-- Cropper Modal -->
            <div id="cropper-modal" style="display: none; position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.8); z-index: 9999; align-items: center; justify-content: center;">
                <style>
                    /* Circular crop area styles */
                    #cropper-modal .cropper-view-box,
                    #cropper-modal .cropper-face {
                        border-radius: 50%;
                        outline: 0;
                    }
                    
                    #cropper-modal .cropper-view-box {
                        box-shadow: 0 0 0 1px #39f;
                        outline: 0;
                    }
                    
                    /* Remove dashed border from crop box to make circle more visible */
                    #cropper-modal .cropper-dashed {
                        border: 0 !important;
                    }
                    
                    /* Center line guides - made semi-transparent for better visibility */
                    #cropper-modal .cropper-line {
                        background-color: rgba(57, 153, 255, 0.3);
                    }
                    
                    /* Crop box points */
                    #cropper-modal .cropper-point {
                        background-color: #39f;
                        opacity: 0.8;
                    }
                </style>
                <div class="card" style="max-width: 600px; width: 90%; padding: 2rem;">
                    <h3 style="margin-bottom: 0.5rem;">Ritaglia Foto Profilo</h3>
                    <p style="color: var(--gray); margin-bottom: 1rem; font-size: 0.9rem;">
                        L'area circolare evidenziata sarà la porzione visibile sul tuo profilo
                    </p>
                    <div style="max-height: 400px; overflow: hidden;">
                        <img id="cropper-image" style="max-width: 100%;">
                    </div>
                    <div style="display: flex; gap: 1rem; margin-top: 1.5rem;">
                        <button class="btn btn-primary" onclick="ProfileComponent.saveCroppedImage()" style="flex: 1;">
                            Conferma
                        </button>
                        <button class="btn btn-outline" onclick="ProfileComponent.closeCropperModal()">
                            Annulla
                        </button>
                    </div>
                </div>
            </div>
        `;

        this.renderProfileView();
    },

    renderProfileView() {
        const container = document.getElementById('profile-content');
        if (!container) return;

        const user = this.currentUser;

        if (this.editMode) {
            this.renderEditMode(container, user);
        } else {
            this.renderViewMode(container, user);
        }
    },

    renderViewMode(container, user) {
        container.innerHTML = `
            <div style="text-align: center; margin-bottom: 2rem;">
                <img src="${user.profilePicture || '/assets/default-user.png'}" 
                     class="avatar" 
                     style="width: 120px; height: 120px; margin: 0 auto 1rem; border: 3px solid var(--primary);">
                ${user.isPremium ? '<div class="premium-badge" style="display: inline-block; margin-bottom: 1rem;">PREMIUM</div>' : ''}
                <h2 style="margin: 0.5rem 0;">${user.name}</h2>
                <p style="color: var(--gray); margin: 0;">
                    ${user.role === 'coach' ? 'Coach' : 'Atleta'}
                </p>
            </div>

            <div class="card" style="background: var(--light); margin-bottom: 1.5rem;">
                <h4>Informazioni Personali</h4>
                <div style="margin-top: 1rem;">
                    <div style="display: grid; grid-template-columns: 1fr 2fr; gap: 1rem; margin-bottom: 1rem;">
                        <strong>Email:</strong>
                        <span>${user.email}</span>
                    </div>
                    ${user.description ? `
                        <div style="display: grid; grid-template-columns: 1fr 2fr; gap: 1rem; margin-bottom: 1rem;">
                            <strong>Descrizione:</strong>
                            <span style="word-wrap: break-word; word-break: break-word; overflow-wrap: break-word;">${user.description}</span>
                        </div>
                    ` : ''}
                    ${user.role === 'coach' ? `
                        <div style="display: grid; grid-template-columns: 1fr 2fr; gap: 1rem; margin-bottom: 1rem;">
                            <strong>Rating:</strong>
                            <span>${user.rating.toFixed(1)}/5 (${user.totalReviews} recensioni)</span>
                        </div>
                        ${user.specializations && user.specializations.length > 0 ? `
                            <div style="display: grid; grid-template-columns: 1fr 2fr; gap: 1rem; margin-bottom: 1rem;">
                                <strong>Specializzazioni:</strong>
                                <span>${user.specializations.join(', ')}</span>
                            </div>
                        ` : ''}
                        ${user.socialLinks && Object.keys(user.socialLinks).length > 0 ? `
                            <div style="display: grid; grid-template-columns: 1fr 2fr; gap: 1rem;">
                                <strong>Social:</strong>
                                <div>
                                    ${user.socialLinks.instagram ? `<a href="${user.socialLinks.instagram}" target="_blank" style="color: var(--primary); display: inline-flex; align-items: center; gap: 0.25rem; margin-right: 0.5rem;">
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                                            <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                                        </svg>
                                        Instagram</a>` : ''}
                                    ${user.socialLinks.facebook ? `<a href="${user.socialLinks.facebook}" target="_blank" style="color: var(--primary); display: inline-flex; align-items: center; gap: 0.25rem; margin-right: 0.5rem;">
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                                            <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                                        </svg>
                                        Facebook</a>` : ''}
                                    ${user.socialLinks.website ? `<a href="${user.socialLinks.website}" target="_blank" style="color: var(--primary); display: inline-flex; align-items: center; gap: 0.25rem;">
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                                            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/>
                                        </svg>
                                        Website</a>` : ''}
                                </div>
                            </div>
                        ` : ''}
                    ` : ''}
                </div>
            </div>

            <div class="card" style="background: var(--light);">
                <h4>Statistiche</h4>
                <div id="profile-stats" style="margin-top: 1rem;">
                    <div class="spinner"></div>
                </div>
            </div>

            ${user.role === 'coach' ? `
                <div class="card" style="background: var(--light); margin-top: 1.5rem;">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
                        <h4>I Miei Pacchetti</h4>
                        <button class="btn btn-primary" onclick="ProfileComponent.showPackageForm()">
                            + Nuovo Pacchetto
                        </button>
                    </div>
                    <div id="packages-list">
                        <div class="spinner"></div>
                    </div>
                </div>

                <div class="card" style="background: var(--light); margin-top: 1.5rem;">
                    <h4>Recensioni Ricevute</h4>
                    <div id="reviews-list" style="margin-top: 1rem;">
                        <div class="spinner"></div>
                    </div>
                </div>
            ` : ''}
        `;

        this.loadStats();
        if (this.currentUser.role === 'coach') {
            this.loadPackages();
            this.loadReviews();
        }
    },

    renderEditMode(container, user) {
        container.innerHTML = `
            <form id="profile-edit-form">
                <div style="text-align: center; margin-bottom: 2rem;">
                    <img id="profile-preview" src="${user.profilePicture || '/assets/default-user.png'}" 
                         class="avatar" 
                         style="width: 120px; height: 120px; margin: 0 auto 1rem; border: 3px solid var(--primary); cursor: pointer;"
                         onclick="document.getElementById('profile-picture-input').click()">
                    <div>
                        <input type="file" id="profile-picture-input" accept="image/*" style="display: none;">
                        <button type="button" class="btn btn-primary" onclick="document.getElementById('profile-picture-input').click()">
                            Cambia Foto
                        </button>
                    </div>
                </div>

                <div class="form-group">
                    <label class="form-label">Nome Completo</label>
                    <input type="text" class="form-input" id="edit-name" value="${user.name}" required>
                </div>

                <div class="form-group">
                    <label class="form-label">Email</label>
                    <input type="email" class="form-input" id="edit-email" value="${user.email}" required>
                </div>

                <div class="form-group">
                    <label class="form-label">Descrizione / Bio</label>
                    <textarea class="form-input" id="edit-description" rows="3" style="resize: none;" placeholder="Raccontaci qualcosa di te...">${user.description || ''}</textarea>
                </div>

                ${user.role === 'coach' ? `
                    <div class="form-group">
                        <label class="form-label">Specializzazioni (separate da virgola)</label>
                        <input type="text" class="form-input" id="edit-specializations" 
                               value="${user.specializations ? user.specializations.join(', ') : ''}" 
                               placeholder="es: Forza, Bodybuilding, Funzionale">
                    </div>

                    <h4 style="margin-top: 1.5rem; margin-bottom: 1rem;">Social Links</h4>
                    
                    <div class="form-group">
                        <label class="form-label">Instagram</label>
                        <input type="url" class="form-input" id="edit-instagram" 
                               value="${user.socialLinks?.instagram || ''}" 
                               placeholder="https://instagram.com/username">
                    </div>

                    <div class="form-group">
                        <label class="form-label">Facebook</label>
                        <input type="url" class="form-input" id="edit-facebook" 
                               value="${user.socialLinks?.facebook || ''}" 
                               placeholder="https://facebook.com/username">
                    </div>

                    <div class="form-group">
                        <label class="form-label">Sito Web</label>
                        <input type="url" class="form-input" id="edit-website" 
                               value="${user.socialLinks?.website || ''}" 
                               placeholder="https://tuosito.com">
                    </div>
                ` : ''}

                <div style="display: flex; gap: 1rem; margin-top: 2rem;">
                    <button type="submit" class="btn btn-primary" style="flex: 1;">
                        Salva Modifiche
                    </button>
                    <button type="button" class="btn btn-outline" onclick="ProfileComponent.toggleEditMode()">
                        Annulla
                    </button>
                </div>
            </form>
        `;

        // Image selection with Cropper
        document.getElementById('profile-picture-input').addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                this.openCropperModal(file);
            }
        });

        // Form submission
        document.getElementById('profile-edit-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.saveProfile();
        });
    },

    openCropperModal(file) {
        const modal = document.getElementById('cropper-modal');
        const image = document.getElementById('cropper-image');

        // Read file and show modal
        const reader = new FileReader();
        reader.onload = (e) => {
            image.src = e.target.result;
            modal.style.display = 'flex';

            // Destroy previous cropper if exists
            if (this.cropper) {
                this.cropper.destroy();
            }

            // Initialize Cropper
            this.cropper = new Cropper(image, {
                aspectRatio: 1,
                viewMode: 2,
                dragMode: 'move',
                autoCropArea: 1,
                restore: false,
                guides: true,
                center: true,
                highlight: false,
                cropBoxMovable: true,
                cropBoxResizable: true,
                toggleDragModeOnDblclick: false,
            });
        };
        reader.readAsDataURL(file);
    },

    saveCroppedImage() {
        if (!this.cropper) return;

        // Get cropped canvas
        const canvas = this.cropper.getCroppedCanvas({
            width: 400,
            height: 400,
            imageSmoothingQuality: 'high'
        });

        // Convert to blob
        canvas.toBlob((blob) => {
            this.croppedImageBlob = blob;

            // Update preview
            const preview = document.getElementById('profile-preview');
            if (preview) {
                preview.src = canvas.toDataURL();
            }

            this.closeCropperModal();
            Utils.showAlert('Foto selezionata. Salva il profilo per confermare.', 'success');
        }, 'image/jpeg', 0.9);
    },

    closeCropperModal() {
        const modal = document.getElementById('cropper-modal');
        modal.style.display = 'none';

        if (this.cropper) {
            this.cropper.destroy();
            this.cropper = null;
        }
    },

    toggleEditMode() {
        this.editMode = !this.editMode;
        this.croppedImageBlob = null;
        this.renderProfileView();
    },

    // Package Management Methods
    async loadPackages() {
        const packagesDiv = document.getElementById('packages-list');
        if (!packagesDiv) return;

        try {
            const packages = await API.getMyPackages();

            if (packages.length === 0) {
                packagesDiv.innerHTML = '<p style="color: var(--gray); text-align: center; padding: 2rem;">Nessun pacchetto creato. Crea il tuo primo pacchetto!</p>';
                return;
            }

            packagesDiv.innerHTML = packages.map(pkg => `
                <div class="card" style="margin-bottom: 1rem; background: white;">
                    <div style="display: flex; justify-content: space-between; align-items: start;">
                        <div style="flex: 1;">
                            <h4 style="margin: 0 0 0.5rem 0;">${pkg.name}</h4>
                            <p style="color: var(--gray); margin: 0 0 1rem 0;">${pkg.description}</p>
                            
                            <div style="display: flex; gap: 1rem; margin-bottom: 1rem;">
                                <div>
                                    <strong style="color: var(--primary);">€${pkg.price}</strong>
                                    <span style="color: var(--gray); font-size: 0.9rem;"> / ${pkg.duration} giorni</span>
                                </div>
                            </div>

                            <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
                                ${pkg.services.chat ? '<span class="badge" style="background: var(--primary); color: white;">Chat</span>' : ''}
                                ${pkg.services.appointments ? '<span class="badge" style="background: var(--primary); color: white;">Appuntamenti</span>' : ''}
                                ${pkg.services.workoutPlans ? '<span class="badge" style="background: var(--primary); color: white;">Schede</span>' : ''}
                            </div>
                        </div>

                        <div style="display: flex; gap: 0.5rem;">
                            <button class="btn btn-outline" style="padding: 0.5rem 1rem;" onclick="ProfileComponent.showPackageForm('${pkg._id}')">
                                Modifica
                            </button>
                            <button class="btn btn-outline" style="padding: 0.5rem 1rem; color: var(--danger);" onclick="ProfileComponent.deletePackage('${pkg._id}', '${pkg.name}')">
                                Elimina
                            </button>
                        </div>
                    </div>
                </div>
            `).join('');
        } catch (error) {
            console.error('Error loading packages:', error);
            packagesDiv.innerHTML = '<p style="color: var(--danger);">Errore nel caricamento dei pacchetti.</p>';
        }
    },

    async loadReviews() {
        const reviewsDiv = document.getElementById('reviews-list');
        if (!reviewsDiv) return;

        try {
            const reviews = await API.getCoachReviews(this.currentUser._id);

            if (reviews.length === 0) {
                reviewsDiv.innerHTML = '<p style="color: var(--gray); text-align: center; padding: 2rem;">Nessuna recensione ricevuta ancora.</p>';
                return;
            }

            reviewsDiv.innerHTML = reviews.map(review => `
                <div class="card" style="margin-bottom: 1rem; background: white;">
                    <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 0.5rem;">
                        <div style="display: flex; align-items: center; gap: 0.75rem;">
                            <img src="${review.user.profilePicture || '/assets/default-user.png'}" class="avatar" style="width: 45px; height: 45px;">
                            <div>
                                <strong>${review.user.name}</strong>
                                <div style="color: var(--gray); font-size: 0.85rem;">${new Date(review.createdAt).toLocaleDateString('it-IT')}</div>
                            </div>
                        </div>
                        <span style="color: #FF8C00; font-weight: 600;">${review.rating}/5</span>
                    </div>
                    <p style="color: var(--gray); margin: 0; word-wrap: break-word; word-break: break-word; overflow-wrap: break-word;">${review.comment}</p>
                </div>
            `).join('');
        } catch (error) {
            console.error('Error loading reviews:', error);
            reviewsDiv.innerHTML = '<p style="color: var(--danger);">Errore nel caricamento delle recensioni.</p>';
        }
    },

    async loadActiveClients() {
        const clientsDiv = document.getElementById('active-clients-list');
        if (!clientsDiv) return;

        try {
            const subscriptions = await API.getCoachSubscribers();

            if (subscriptions.length === 0) {
                clientsDiv.innerHTML = '<p style="color: var(--gray); text-align: center; padding: 2rem;">Nessun cliente attivo al momento.</p>';
                return;
            }

            clientsDiv.innerHTML = subscriptions.map(sub => {
                const services = [];
                if (sub.package.services.chat) services.push('Chat');
                if (sub.package.services.appointments) services.push('Appuntamenti');
                if (sub.package.services.workoutPlans) services.push('Schede');

                return `
                    <div class="card" style="margin-bottom: 1rem; background: white;">
                        <div style="display: flex; gap: 1rem; align-items: start;">
                            <img src="${sub.user.profilePicture || '/assets/default-user.png'}" class="avatar" style="width: 50px; height: 50px;">
                            <div style="flex: 1;">
                                <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 0.5rem;">
                                    <div>
                                        <strong style="font-size: 1.1rem;">${sub.user.name}</strong>
                                        <div style="color: var(--gray); font-size: 0.9rem; margin-top: 0.25rem;">${sub.package.name}</div>
                                    </div>
                                </div>
                                
                                <div style="display: flex; gap: 0.5rem; flex-wrap: wrap; margin-bottom: 0.75rem;">
                                    ${services.map(s => `<span class="badge" style="background: var(--primary); color: white; font-size: 0.8rem;">${s}</span>`).join('')}
                                </div>
                                
                                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; font-size: 0.85rem; color: var(--gray); margin-bottom: 0.75rem;">
                                    <div>
                                        <strong>Inizio:</strong> ${new Date(sub.startDate).toLocaleDateString('it-IT')}
                                    </div>
                                    <div>
                                        <strong>Scadenza:</strong> ${new Date(sub.endDate).toLocaleDateString('it-IT')}
                                    </div>
                                </div>
                                
                                <button 
                                    class="btn btn-outline" 
                                    style="padding: 0.4rem 0.8rem; font-size: 0.85rem; color: var(--danger); border-color: var(--danger);"
                                    onclick="ProfileComponent.cancelClientSubscription('${sub._id}', '${sub.user.name}')">
                                    Annulla Abbonamento
                                </button>
                            </div>
                        </div>
                    </div>
                `;
            }).join('');
        } catch (error) {
            console.error('Error loading active clients:', error);
            clientsDiv.innerHTML = '<p style="color: var(--danger);">Errore nel caricamento dei clienti.</p>';
        }
    },

    async cancelClientSubscription(subscriptionId, clientName) {
        const confirmed = await Utils.showConfirm(`Sei sicuro di voler annullare l'abbonamento di ${clientName}?<br><br>Questa azione è irreversibile.`, 'Annulla Abbonamento');

        if (!confirmed) return;

        try {
            await API.cancelSubscription(subscriptionId);
            Utils.showAlert('Abbonamento annullato con successo', 'success');

            // Reload the clients list
            this.loadActiveClients();
        } catch (error) {
            console.error('Error cancelling subscription:', error);
            Utils.showAlert('Errore nell\'annullamento dell\'abbonamento', 'error');
        }
    },

    async showPackageForm(packageId = null) {
        const isEdit = Boolean(packageId);
        let pkg = { name: '', description: '', price: 0, duration: 30, services: { chat: false, appointments: false, workoutPlans: false } };

        if (isEdit) {
            const packages = await API.getMyPackages();
            pkg = packages.find(p => p._id === packageId) || pkg;
        }

        const modal = Utils.createElement(`
            <div class="modal-overlay">
                <div class="modal" style="max-width: 600px;">
                    <div class="modal-header">
                        <h2>${isEdit ? 'Modifica Pacchetto' : 'Nuovo Pacchetto'}</h2>
                        <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">&times;</button>
                    </div>
                    
                    <form id="package-form">
                        <div class="form-group">
                            <label class="form-label">Nome Pacchetto</label>
                            <input type="text" class="form-input" id="pkg-name" value="${pkg.name}" required placeholder="es: Starter, Pro, Premium">
                        </div>

                        <div class="form-group">
                            <label class="form-label">Descrizione</label>
                            <textarea style="resize: none;" class="form-input" id="pkg-description" rows="3" required placeholder="Descrivi cosa include questo pacchetto...">${pkg.description}</textarea>
                        </div>

                        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
                            <div class="form-group">
                                <label class="form-label">Prezzo (€)</label>
                                <input type="number" class="form-input" id="pkg-price" value="${pkg.price}" min="0" step="0.01" required>
                            </div>

                            <div class="form-group">
                                <label class="form-label">Durata (giorni)</label>
                                <input type="number" class="form-input" id="pkg-duration" value="${pkg.duration}" min="1" required>
                            </div>
                        </div>

                        <div class="form-group">
                            <label class="form-label">Servizi Inclusi</label>
                            <div style="display: flex; flex-direction: column; gap: 0.75rem; margin-top: 0.5rem;">
                                <label style="display: flex; align-items: center; gap: 0.5rem; cursor: pointer;">
                                    <input type="checkbox" id="pkg-chat" ${pkg.services.chat ? 'checked' : ''}>
                                    <span>Chat illimitata con il coach</span>
                                </label>
                                <label style="display: flex; align-items: center; gap: 0.5rem; cursor: pointer;">
                                    <input type="checkbox" id="pkg-appointments" ${pkg.services.appointments ? 'checked' : ''}>
                                    <span>Prenotazione appuntamenti in palestra</span>
                                </label>
                                <label style="display: flex; align-items: center; gap: 0.5rem; cursor: pointer;">
                                    <input type="checkbox" id="pkg-plans" ${pkg.services.workoutPlans ? 'checked' : ''}>
                                    <span>Schede allenamento personalizzate</span>
                                </label>
                            </div>
                        </div>

                        <div style="display: flex; gap: 1rem; margin-top: 1.5rem;">
                            <button type="submit" class="btn btn-primary" style="flex: 1;">
                                ${isEdit ? 'Salva Modifiche' : 'Crea Pacchetto'}
                            </button>
                            <button type="button" class="btn btn-outline" onclick="this.closest('.modal-overlay').remove()">
                                Annulla
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        `);

        document.body.appendChild(modal);

        document.getElementById('package-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.savePackage(packageId);
            modal.remove();
        });
    },

    async savePackage(packageId) {
        const data = {
            name: document.getElementById('pkg-name').value,
            description: document.getElementById('pkg-description').value,
            price: parseFloat(document.getElementById('pkg-price').value),
            duration: parseInt(document.getElementById('pkg-duration').value),
            services: {
                chat: document.getElementById('pkg-chat').checked,
                appointments: document.getElementById('pkg-appointments').checked,
                workoutPlans: document.getElementById('pkg-plans').checked
            }
        };

        try {
            if (packageId) {
                await API.updatePackage(packageId, data);
                Utils.showAlert('Pacchetto aggiornato!', 'success');
            } else {
                await API.createPackage(data);
                Utils.showAlert('Pacchetto creato!', 'success');
            }
            this.loadPackages();
        } catch (error) {
            console.error('Error saving package:', error);
            Utils.showAlert('Errore nel salvare il pacchetto', 'error');
        }
    },

    async deletePackage(packageId, packageName) {
        const confirmed = await Utils.showConfirm(`Sei sicuro di voler eliminare il pacchetto "${packageName}"?`, 'Elimina Pacchetto');
        if (!confirmed) return;

        try {
            await API.deletePackage(packageId);
            Utils.showAlert('Pacchetto eliminato', 'success');
            this.loadPackages();
        } catch (error) {
            console.error('Error deleting package:', error);
            Utils.showAlert('Errore nell\'eliminare il pacchetto', 'error');
        }
    },

    async saveProfile() {
        const name = document.getElementById('edit-name').value;
        const email = document.getElementById('edit-email').value;
        const description = document.getElementById('edit-description').value;

        const formData = new FormData();
        formData.append('name', name);
        formData.append('email', email);
        formData.append('description', description);

        if (this.currentUser.role === 'coach') {
            const specializations = document.getElementById('edit-specializations').value
                .split(',')
                .map(s => s.trim())
                .filter(s => s.length > 0);

            const socialLinks = {
                instagram: document.getElementById('edit-instagram').value,
                facebook: document.getElementById('edit-facebook').value,
                website: document.getElementById('edit-website').value
            };

            console.log('DEBUG - Social Links raccolti:', socialLinks);

            formData.append('specializations', JSON.stringify(specializations));
            formData.append('socialLinks', JSON.stringify(socialLinks));
        }

        // Add cropped image if available
        if (this.croppedImageBlob) {
            formData.append('profilePicture', this.croppedImageBlob, 'profile.jpg');
        }

        try {
            const response = await fetch('/api/users/profile', {
                method: 'PUT',
                body: formData
            });

            if (response.ok) {
                const updatedUser = await response.json();
                this.currentUser = updatedUser;
                window.currentUser = updatedUser;

                Utils.showAlert('Profilo aggiornato con successo!', 'success');
                this.editMode = false;
                this.croppedImageBlob = null;
                this.renderProfileView();

                // Update sidebar avatar and name
                const userNameEl = document.querySelector('.user-name');
                const userAvatarEl = document.getElementById('user-avatar');
                if (userNameEl) userNameEl.textContent = updatedUser.name;
                if (userAvatarEl) userAvatarEl.src = updatedUser.profilePicture || '/assets/default-user.png';
            } else {
                const data = await response.json();
                Utils.showAlert(data.error || 'Errore nell\'aggiornamento', 'error');
            }
        } catch (error) {
            console.error('Error saving profile:', error);
            Utils.showAlert('Errore nel salvare il profilo', 'error');
        }
    },

    async loadStats() {
        const statsDiv = document.getElementById('profile-stats');
        if (!statsDiv) return;

        try {
            if (this.currentUser.role === 'coach') {
                const [reviews, appointments] = await Promise.all([
                    API.getCoachReviews(this.currentUser._id),
                    API.getAppointments()
                ]);

                statsDiv.innerHTML = `
                <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem;">
                    <div style="text-align: center; padding: 1rem; background: white; border-radius: 8px;">
                        <div style="font-size: 2rem; font-weight: 700; color: #10A0D1;">${reviews.length}</div>
                        <div style="font-size: 0.9rem; color: var(--gray);">Recensioni</div>
                    </div>
                    <div style="text-align: center; padding: 1rem; background: white; border-radius: 8px;">
                        <div style="font-size: 2rem; font-weight: 700; color: #10A0D1;">${appointments.length}</div>
                        <div style="font-size: 0.9rem; color: var(--gray);">Appuntamenti</div>
                    </div>
                    <div style="text-align: center; padding: 1rem; background: white; border-radius: 8px;">
                        <div style="font-size: 2rem; font-weight: 700; color: #10A0D1;">${this.currentUser.rating.toFixed(1)}/5</div>
                        <div style="font-size: 0.9rem; color: var(--gray);">Valutazione Media</div>
                    </div>
                </div>
            `;
            } else {
                const [plans, logs] = await Promise.all([
                    API.getWorkoutPlans(),
                    API.getWorkoutHistory()
                ]);

                const thisMonth = new Date().getMonth();
                const thisMonthLogs = logs.filter(log => new Date(log.date).getMonth() === thisMonth);

                statsDiv.innerHTML = `
                <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem;">
                    <div style="text-align: center; padding: 1rem; background: white; border-radius: 8px;">
                        <div style="font-size: 2rem; font-weight: 700; color: #10A0D1;">${plans.length}</div>
                        <div style="font-size: 0.9rem; color: var(--gray);">Schede Attive</div>
                    </div>
                    <div style="text-align: center; padding: 1rem; background: white; border-radius: 8px;">
                        <div style="font-size: 2rem; font-weight: 700; color: #10A0D1;">${logs.length}</div>
                        <div style="font-size: 0.9rem; color: var(--gray);">Allenamenti Totali</div>
                    </div>
                    <div style="text-align: center; padding: 1rem; background: white; border-radius: 8px;">
                        <div style="font-size: 2rem; font-weight: 700; color: #10A0D1;">${thisMonthLogs.length}</div>
                        <div style="font-size: 0.9rem; color: var(--gray);">Questo Mese</div>
                    </div>
                </div>
            `;
            }
        } catch (error) {
            console.error('Error loading stats:', error);
            statsDiv.innerHTML = '<p style="color: var(--gray);">Errore nel caricamento delle statistiche.</p>';
        }
    }
};
