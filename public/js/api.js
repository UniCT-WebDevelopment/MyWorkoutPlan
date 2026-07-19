// API Module - Centralized API calls
const API = {
    // Auth
    async getCurrentUser() {
        const res = await fetch('/api/auth/me');
        if (!res.ok) throw new Error('Not authenticated');
        return await res.json();
    },

    async logout() {
        const res = await fetch('/api/auth/logout', { method: 'POST' });
        return await res.json();
    },

    // Posts
    async getPosts() {
        const res = await fetch('/api/posts');
        return await res.json();
    },

    async createPost(content, imageFile) {
        const formData = new FormData();
        formData.append('content', content);
        if (imageFile) {
            formData.append('image', imageFile);
        }

        const response = await fetch('/api/posts', {
            method: 'POST',
            body: formData 
        });

        if (!response.ok) throw new Error('Failed to create post');
        return await response.json();
    },

    async likePost(postId) {
        const response = await fetch(`/api/posts/${postId}/like`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
        });

        if (!response.ok) throw new Error('Failed to like post');
        return await response.json();
    },

    async commentPost(postId, text) {
        const response = await fetch(`/api/posts/${postId}/comment`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text })
        });

        if (!response.ok) throw new Error('Failed to comment');
        return await response.json();
    },

    // Workouts
    async getWorkoutPlans() {
        const res = await fetch('/api/workouts/plans');
        return await res.json();
    },

    async logWorkout(planId, exercises) {
        const res = await fetch('/api/workouts/logs', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ planId, exercises })
        });
        return await res.json();
    },

    
    async exportPlanToPDF(plan) {
        const coachPic = plan.coach.profilePicture || '/assets/coach-icon.png';
        
        const toAbsolute = (src) => src.startsWith('http') ? src : `${window.location.origin}${src}`;
        const coachPicAbs = toAbsolute(coachPic);
        const logoAbs = `${window.location.origin}/assets/logo.png`;

        let clientName = '';
        try {
            const me = await this.getCurrentUser();
            clientName = me.name || '';
        } catch (_) { /* silent fallback */ }

        const tempDiv = document.createElement('div');
        tempDiv.style.position = 'absolute';
        tempDiv.style.left = '-9999px';
        tempDiv.style.width = '800px';
        tempDiv.style.background = '#f5f7fa';
        tempDiv.style.fontFamily = 'Poppins, Segoe UI, sans-serif';
        tempDiv.style.color = '#111';

        tempDiv.innerHTML = `
            <!-- ── HEADER BAND ── -->
            <div style="background: #1a1a2e; padding: 28px 32px 22px; display: flex; align-items: center; justify-content: space-between;">
                <!-- Brand -->
                <div style="display: flex; align-items: center; gap: 14px;">
                    <img src="${logoAbs}" alt="Logo"
                         style="width: 48px; height: 48px; border-radius: 10px; object-fit: contain; padding: 4px;"
                         crossorigin="anonymous" />
                    <div>
                        <div style="color: #10A0D1; font-size: 11px; font-weight: 700; letter-spacing: 2px; text-transform: uppercase;">MyWorkoutPlan</div>
                        <div style="color: #ffffff; font-size: 20px; font-weight: 700; line-height: 1.2; margin-top: 2px;">${plan.name}</div>
                        <div style="color: rgba(255,255,255,0.45); font-size: 11px; margin-top: 2px;">Scheda di Allenamento Personalizzata</div>
                    </div>
                </div>
                <!-- Coach pill -->
                <div style="display: flex; align-items: center; gap: 12px; background: rgba(16,160,209,0.12); border: 1px solid rgba(16,160,209,0.3); border-radius: 50px; padding: 8px 16px 8px 8px;">
                    <img src="${coachPicAbs}" alt="Coach"
                         style="width: 40px; height: 40px; border-radius: 50%; object-fit: cover; border: 2px solid #10A0D1;"
                         crossorigin="anonymous" />
                    <div>
                        <div style="color: #10A0D1; font-size: 9px; font-weight: 700; letter-spacing: 1.5px;">COACH</div>
                        <div style="color: #ffffff; font-size: 13px; font-weight: 600;">${plan.coach.name}</div>
                    </div>
                </div>
            </div>

            <!-- ── ACCENT BAR ── -->
            <div style="height: 3px; background: #10A0D1;"></div>

            <!-- ── META ROW ── -->
            <div style="background: white; padding: 14px 32px; display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid #e8ecf0;">
                <!-- Left: client name -->
                <div style="display: flex; align-items: center; gap: 10px;">
                    <div style="width: 7px; height: 7px; border-radius: 50%; background: #10A0D1; flex-shrink: 0;"></div>
                    <span style="font-size: 11px; color: #888; font-weight: 500;">Cliente</span>
                    <span style="font-size: 13px; font-weight: 700; color: #1a1a2e;">${clientName}</span>
                </div>
                <!-- Right: meta chips -->
                <div style="display: flex; align-items: center; gap: 24px;">
                    <div style="display: flex; align-items: center; gap: 8px;">
                        <div style="width: 7px; height: 7px; border-radius: 50%; background: #10A0D1;"></div>
                        <span style="font-size: 11px; color: #888; font-weight: 500;">Data creazione</span>
                        <span style="font-size: 12px; font-weight: 700; color: #1a1a2e;">${new Date(plan.createdAt).toLocaleDateString('it-IT', { day: '2-digit', month: 'long', year: 'numeric' })}</span>
                    </div>
                    <div style="display: flex; align-items: center; gap: 8px;">
                        <div style="width: 7px; height: 7px; border-radius: 50%; background: #10A0D1;"></div>
                        <span style="font-size: 11px; color: #888; font-weight: 500;">Esercizi</span>
                        <span style="font-size: 12px; font-weight: 700; color: #1a1a2e;">${plan.exercises.length}</span>
                    </div>
                </div>
            </div>


            <!-- ── DESCRIPTION ── -->
            ${plan.description ? `
            <div style="margin: 20px 28px 0; background: white; border-left: 3px solid #10A0D1; border-radius: 0 8px 8px 0; padding: 14px 18px;">
                <div style="font-size: 10px; font-weight: 700; color: #10A0D1; letter-spacing: 1.5px; margin-bottom: 6px;">DESCRIZIONE</div>
                <div style="font-size: 13px; color: #444; line-height: 1.6;">${plan.description}</div>
            </div>
            ` : ''}

            <!-- ── SECTION HEADER ── -->
            <div style="margin: 24px 28px 12px; display: flex; align-items: center; gap: 12px;">
                <div style="font-size: 15px; font-weight: 700; color: #1a1a2e; letter-spacing: 0.5px;">Programma di Allenamento</div>
                <div style="flex: 1; height: 1px; background: #dde2ea;"></div>
            </div>

            <!-- ── EXERCISE LIST ── -->
            <div style="padding: 0 28px 28px; display: flex; flex-direction: column; gap: 10px;">
                ${plan.exercises.map((ex, index) => `
                <div style="background: white; border-radius: 10px; overflow: hidden; box-shadow: 0 1px 4px rgba(0,0,0,0.07);">
                    <!-- exercise header -->
                    <div style="display: flex; align-items: center; padding: 14px 18px; gap: 14px;">
                        <!-- index badge -->
                     
                        <!-- name -->
                        <div style="flex: 1; font-size: 15px; font-weight: 700; color: #1a1a2e; text-align: center">${ex.name}</div>
                    </div>
                    <!-- stats row -->
                    <div style="display: grid; grid-template-columns: repeat(${ex.restTime ? 4 : 3}, 1fr); background: #f5f7fa; border-top: 1px solid #edf0f5; padding: 12px 18px; gap: 0;">
                        <div style="text-align: center; padding: 0 8px; ${ex.restTime ? 'border-right: 1px solid #e2e6ed;' : ''}">
                            <div style="font-size: 10px; font-weight: 600; color: #aab; letter-spacing: 1px; margin-bottom: 4px;">SERIE</div>
                            <div style="font-size: 20px; font-weight: 800; color: #1a1a2e;">${ex.sets}</div>
                        </div>
                        <div style="text-align: center; padding: 0 8px; border-left: 1px solid #e2e6ed; ${ex.restTime ? 'border-right: 1px solid #e2e6ed;' : ''}">
                            <div style="font-size: 10px; font-weight: 600; color: #aab; letter-spacing: 1px; margin-bottom: 4px;">RIPETIZIONI</div>
                            <div style="font-size: 20px; font-weight: 800; color: #1a1a2e;">${ex.reps}</div>
                        </div>
                        <div style="text-align: center; padding: 0 8px; border-left: 1px solid #e2e6ed; ${ex.restTime ? 'border-right: 1px solid #e2e6ed;' : ''}">
                            <div style="font-size: 10px; font-weight: 600; color: #aab; letter-spacing: 1px; margin-bottom: 4px;">PESO SUGGERITO</div>
                            <div style="font-size: 20px; font-weight: 800; color: #10A0D1;">${ex.weight} <span style="font-size: 11px; font-weight: 600; color: #888;">kg</span></div>
                        </div>
                        ${ex.restTime ? `
                        <div style="text-align: center; padding: 0 8px; border-left: 1px solid #e2e6ed;">
                            <div style="font-size: 10px; font-weight: 600; color: #aab; letter-spacing: 1px; margin-bottom: 4px;">RIPOSO</div>
                            <div style="font-size: 20px; font-weight: 800; color: #1a1a2e;">${ex.restTime} <span style="font-size: 11px; font-weight: 600; color: #888;">s</span></div>
                        </div>
                        ` : ''}
                    </div>
                    <!-- notes -->
                    ${ex.notes ? `
                    <div style="padding: 10px 18px 12px; background: #fffbf0; border-top: 1px solid #fde9a2;">
                        <div style="text-align: center; font-size: 10px; font-weight: 700; color: #c8960c; letter-spacing: 1px; margin-bottom: 3px;">NOTE</div>
                        <div style="text-align: center; font-size: 12px; color: #555; line-height: 1.5;">${ex.notes}</div>
                    </div>
                    ` : ''}
                </div>
                `).join('')}
            </div>

            <!-- ── FOOTER ── -->
            <div style="background: #1a1a2e; padding: 14px 32px; display: flex; align-items: center; justify-content: space-between;">
                <div style="display: flex; align-items: center; gap: 8px;">
                    <span style="color: rgba(255,255,255,0.4); font-size: 10px;">MyWorkoutPlan © ${new Date().getFullYear()}</span>
                </div>
                <span style="color: rgba(255,255,255,0.4); font-size: 10px;">Documento riservato</span>
            </div>
        `;

        document.body.appendChild(tempDiv);

        try {
            const canvas = await html2canvas(tempDiv, {
                scale: 3,          
                backgroundColor: '#f5f7fa',
                logging: false,
                useCORS: true,
                allowTaint: false
            });

            
            const { jsPDF } = window.jspdf;
            const imgData = canvas.toDataURL('image/png');

            
            const DPI = 96 * 3;
            const pxToMm = (px) => px * 25.4 / DPI;

            const pageWidth  = pxToMm(canvas.width);
            const pageHeight = pxToMm(canvas.height);

            const pdf = new jsPDF({
                orientation: pageWidth > pageHeight ? 'l' : 'p',
                unit: 'mm',
                format: [pageWidth, pageHeight]
            });
            
            pdf.addImage(imgData, 'PNG', 0, 0, pageWidth, pageHeight);

            
            pdf.save(`${plan.name.replace(/\s+/g, '_')}.pdf`);

            Utils.showAlert('PDF scaricato con successo! 📄', 'success');
        } catch (error) {
            console.error('Error generating PDF:', error);
            Utils.showAlert('Errore nella generazione del PDF', 'error');
        } finally {
            // Remove temporary element
            document.body.removeChild(tempDiv);
        }
    },

    async getWorkoutHistory() {
        const res = await fetch('/api/workouts/logs/history');
        return await res.json();
    },

    async getCoachPlans() {
        const res = await fetch('/api/workouts/coach/me');
        return await res.json();
    },

    async getExerciseProgress(exerciseName) {
        const res = await fetch(`/api/workouts/progress/${encodeURIComponent(exerciseName)}`);
        return await res.json();
    },

    // Users & Coaches
    async getCoaches(search = '') {
        const res = await fetch(`/api/users/coaches?search=${encodeURIComponent(search)}`);
        return await res.json();
    },

    async getUserById(userId) {
        const res = await fetch(`/api/users/${userId}`);
        return await res.json();
    },

    // Reviews
    async getCoachReviews(coachId) {
        const res = await fetch(`/api/reviews/coach/${coachId}`);
        return await res.json();
    },

    async getCoachRatingHistory(coachId) {
        const res = await fetch(`/api/reviews/coach/${coachId}/history`);
        return await res.json();
    },

    async createReview(coachId, rating, comment) {
        const res = await fetch('/api/reviews', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ coachId, rating, comment })
        });
        return await res.json();
    },

    // Appointments
    async getAppointments() {
        const res = await fetch('/api/appointments');
        return await res.json();
    },

    async createAppointment(coachId, date, location, notes) {
        const res = await fetch('/api/appointments', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ coachId, date, location, notes })
        });
        return await res.json();
    },

    // Gyms
    async getGyms() {
        const res = await fetch('/api/gyms');
        return await res.json();
    },

    // Follow System
    async followUser(userId) {
        const res = await fetch(`/api/users/${userId}/follow`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
        });
        return await res.json();
    },

    async getFollowers(userId) {
        const res = await fetch(`/api/users/${userId}/followers`);
        return await res.json();
    },

    async getFollowing(userId) {
        const res = await fetch(`/api/users/${userId}/following`);
        return await res.json();
    },

    // Messages
    async getConversations() {
        const res = await fetch('/api/messages/conversations');
        return await res.json();
    },

    async getConversation(userId) {
        const res = await fetch(`/api/messages/${userId}`);
        return await res.json();
    },

    async sendMessage(receiverId, content) {
        const res = await fetch('/api/messages', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ receiverId, content })
        });
        return await res.json();
    },

    async markMessageAsRead(messageId) {
        const res = await fetch(`/api/messages/${messageId}/read`, {
            method: 'PUT'
        });
        return await res.json();
    },

    // Packages
    async getCoachPackages(coachId) {
        const res = await fetch(`/api/packages/coach/${coachId}`);
        return await res.json();
    },

    async getMyPackages() {
        const res = await fetch('/api/packages/my');
        return await res.json();
    },

    async createPackage(data) {
        const res = await fetch('/api/packages', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        return await res.json();
    },

    async updatePackage(id, data) {
        const res = await fetch(`/api/packages/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        return await res.json();
    },

    async deletePackage(id) {
        const res = await fetch(`/api/packages/${id}`, {
            method: 'DELETE'
        });
        return await res.json();
    },

    // Subscriptions
    async getMySubscriptions() {
        const res = await fetch('/api/subscriptions/my');
        return await res.json();
    },

    async subscribeToPackage(packageId) {
        const res = await fetch('/api/subscriptions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ packageId })
        });
        return await res.json();
    },

    async checkSubscription(coachId) {
        const res = await fetch(`/api/subscriptions/check/${coachId}`);
        return await res.json();
    },

    async cancelSubscription(id) {
        const res = await fetch(`/api/subscriptions/${id}`, {
            method: 'DELETE'
        });
        return await res.json();
    },

    async getCoachSubscribers() {
        const res = await fetch('/api/subscriptions/coach/subscribers');
        return await res.json();
    }
};
