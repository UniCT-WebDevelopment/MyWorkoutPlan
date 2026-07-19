// Dashboard Component
window.DashboardComponent = {
    async render(container, user) {
        if (user.role === 'coach') {
            await this.renderCoachDashboard(container);
        } else {
            await this.renderUserDashboard(container);
        }
    },

    async renderUserDashboard(container) {
        container.innerHTML = `
            <!-- Row 1: Map + Appointments -->
            <div style="display: grid; grid-template-columns: 2fr 1fr; gap: 1.5rem; margin-bottom: 1.5rem;">
                <div class="card">
                    <h3>Mappa Appuntamenti</h3>
                    <div id="client-map" style="height: 400px; margin-top: 1rem; border-radius: 8px;"></div>
                </div>
                <div class="card" style="position: relative; overflow: hidden;">
                    <h3>Prossimi Allenamenti</h3>
                    <div id="client-appointments-list" style="max-height: 400px; overflow-y: auto; overflow-x: hidden; margin-top: 1rem; position: relative;">
                        <div class="spinner"></div>
                    </div>
                    <!-- Custom scrollbar track -->
                    <div class="custom-scrollbar-track" style="position: absolute; right: 12px; top: 60px; bottom: 12px; width: 6px; border-radius: 3px;">
                        <div class="custom-scrollbar-thumb" style="position: absolute; width: 100%; background: #10A0D1; border-radius: 3px; cursor: pointer;"></div>
                    </div>
                </div>
            </div>

            <!-- Row 2: Weekly Stats Chart (Full Width) -->
            <div class="card" style="margin-bottom: 1.5rem;">
                <h3>Statistiche Settimanali</h3>
                <div id="weekly-chart" style="height: 300px; margin-top: 1rem; opacity: 0; transition: opacity 0.3s ease-in;"></div>
            </div>

            <!-- Row 3: Stats Cards -->
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; margin-bottom: 1.5rem;">
                <div class="card">
                    <h3>Schede Attive</h3>
                    <p id="active-plans-count" style="font-size: 2rem; font-weight: 700; color: #10A0D1; margin-top: 0.5rem;">-</p>
                </div>
                <div class="card">
                    <h3>Allenamenti Questo Mese</h3>
                    <p id="workouts-count" style="font-size: 2rem; font-weight: 700; color: #10A0D1; margin-top: 0.5rem;">-</p>
                </div>
            </div>

            <!-- Row 4: Subscriptions (Full Width) -->
            <div class="card">
                <h3>I Miei Abbonamenti</h3>
                <div id="user-subscriptions-list" style="margin-top: 1rem;">
                    <div class="spinner"></div>
                </div>
            </div>
        `;

        // Load stats
        try {
            const [plans, logs, appointments] = await Promise.all([
                API.getWorkoutPlans(),
                API.getWorkoutHistory(),
                API.getAppointments()
            ]);

            document.getElementById('active-plans-count').textContent = plans.length || '0';

            // Count this month's completed workouts/appointments
            const thisMonth = new Date().getMonth();
            const thisYear = new Date().getFullYear();

            // Count completed workout logs
            const thisMonthLogs = logs.filter(log => {
                const logDate = new Date(log.date);
                return logDate.getMonth() === thisMonth && logDate.getFullYear() === thisYear;
            });

            // Count completed appointments
            const completedAppointments = appointments.filter(apt => {
                const aptDate = new Date(apt.date);
                return aptDate.getMonth() === thisMonth &&
                    aptDate.getFullYear() === thisYear &&
                    apt.status === 'completed';
            });

            // Total workouts this month = logs + completed appointments
            const totalWorkouts = thisMonthLogs.length + completedAppointments.length;
            document.getElementById('workouts-count').textContent = totalWorkouts || '0';

            // Render client appointments (non-chart elements first)
            this.renderClientAppointmentsMap(appointments);
            this.renderClientAppointmentsList(appointments);

            // Render chart after a delay to ensure DOM is fully rendered
            setTimeout(() => {
                this.createWeeklyChart(logs, appointments);
            }, 100);

            // Load user subscriptions
            this.loadUserSubscriptions();
        } catch (error) {
            console.error('Error loading dashboard data:', error);
            // Show zeros on error
            document.getElementById('active-plans-count').textContent = '0';
            document.getElementById('workouts-count').textContent = '0';
        }
    },

    async renderCoachDashboard(container) {
        container.innerHTML = `
            <div class="dashboard-main-grid">
                <div class="card dashboard-map">
                    <h3>Mappa Appuntamenti</h3>
                    <div id="coach-map" style="height: 400px; margin-top: 1rem; border-radius: 8px;"></div>
                </div>
                <div class="card dashboard-appointments">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
                        <h3 style="margin: 0;">Prossimi Appuntamenti</h3>
                        <button class="btn btn-primary" style="padding: 0.4rem 0.8rem; font-size: 0.9rem;" onclick="DashboardComponent.showAppointmentCreator()">
                            + Crea
                        </button>
                    </div>
                    <div style="position: relative;">
                        <div id="appointments-list" class="custom-scrollbar" style="max-height: 400px; overflow-y: auto;">
                            <div class="spinner"></div>
                        </div>
                        <div class="scrollbar-track">
                            <div class="scrollbar-thumb"></div>
                        </div>
                    </div>
                </div>
                <div class="card dashboard-stats">
                    <h3>Statistiche</h3>
                    <div id="coach-stats" style="margin-top: 1rem;">
                        <div class="spinner"></div>
                    </div>
                </div>
                <div class="card dashboard-rating">
                    <h3>Valutazione nel Tempo</h3>
                    <div id="rating-chart" style="max-height: 250px; margin-top: 1rem;"></div>
                </div>
                <div class="card dashboard-time">
                    <h3>Ore Settimanali</h3>
                    <div id="time-chart" style="max-height: 250px; margin-top: 1rem;"></div>
                </div>
            </div>

            <!-- My Workout Plans Section -->
            <div class="card" style="margin-bottom: 1.5rem;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem;">
                    <h3>Le Mie Schede Allenamento</h3>
                    <button class="btn btn-primary" onclick="DashboardComponent.showPlanCreator()">
                        + Nuova Scheda
                    </button>
                </div>
                <div id="coach-plans-list">
                    <div class="spinner"></div>
                </div>
            </div>

            <!-- Active Clients Section -->
            <div class="card">
                <h3>I Miei Clienti</h3>
                <div id="coach-active-clients-list" style="margin-top: 1rem;">
                    <div class="spinner"></div>
                </div>
            </div>
        `;

        // Load appointments, plans, and rating history
        try {
            const user = window.currentUser || currentUser;
            if (!user || !user._id) {
                console.error('User ID not available for rating history');
                return;
            }

            const [appointments, plans, ratingHistory] = await Promise.all([
                API.getAppointments(),
                API.getCoachPlans(),
                API.getCoachRatingHistory(user._id)
            ]);

            this.renderAppointmentsMap(appointments);
            this.renderAppointmentsList(appointments);
            this.renderCoachPlans(plans);
            this.renderCoachStats(appointments, plans);

            // Render charts after a delay to ensure DOM is fully rendered
            // This is critical for animations to work on all screen sizes
            setTimeout(() => {
                this.renderTimeChart(appointments);
                this.renderRatingChart(ratingHistory);
            }, 100);

            // Load active clients
            this.loadCoachActiveClients();
        } catch (error) {
            console.error('Error loading coach dashboard:', error);
        }
    },

    renderCoachStats(appointments, plans) {
        const statsDiv = document.getElementById('coach-stats');
        if (!statsDiv) return;

        const totalClients = new Set(appointments.map(a => a.client._id)).size;
        const totalAppointments = appointments.length;
        const totalPlans = plans.length;

        statsDiv.innerHTML = `
            <div style="display: grid; gap: 1rem;">
                <div class="animate-fade-in animate-delay-1" style="border-left: 4px solid #10A0D1; padding-left: 1rem;">
                    <div style="font-size: 0.9rem; color: var(--gray);">Clienti Attivi</div>
                    <div style="font-size: 2rem; font-weight: 700; color: #10A0D1;">${totalClients}</div>
                </div>
                <div class="animate-fade-in animate-delay-2" style="border-left: 4px solid #10A0D1; padding-left: 1rem;">
                    <div style="font-size: 0.9rem; color: var(--gray);">Appuntamenti Totali</div>
                    <div id="coach-total-appointments" style="font-size: 2rem; font-weight: 700; color: #10A0D1;">${totalAppointments}</div>
                </div>
                <div class="animate-fade-in animate-delay-3" style="border-left: 4px solid #10A0D1; padding-left: 1rem;">
                    <div style="font-size: 0.9rem; color: var(--gray);">Schede Create</div>
                    <div style="font-size: 2rem; font-weight: 700; color: #10A0D1;">${totalPlans}</div>
                </div>
            </div>
        `;
    },

    renderRatingChart(history) {
        const ctx = document.getElementById('rating-chart');
        if (!ctx) return;

        if (history.length === 0) {
            ctx.parentElement.innerHTML = '<p style="color: var(--gray); text-align: center; padding: 2rem;">Nessuna recensione ancora</p>';
            return;
        }

        // Prepare data for Chart.js
        const labels = history.map(h => {
            const [year, month] = h.month.split('-');
            const date = new Date(year, month - 1);
            return date.toLocaleDateString('it-IT', { month: 'short', year: 'numeric' });
        });

        const data = history.map(h => h.averageRating);

        // Destroy existing chart instance if it exists
        if (this.ratingChart) {
            this.ratingChart.destroy();
        }


        const options = {
            series: [{
                name: 'Valutazione Media',
                data: data
            }],
            chart: {
                type: 'area',
                height: 250,
                toolbar: { show: false },
                zoom: { enabled: false },
                animations: {
                    enabled: true,
                    easing: 'easeinout',
                    speed: 1500,
                    animateGradually: {
                        enabled: true,
                        delay: 150
                    },
                    dynamicAnimation: {
                        enabled: true,
                        speed: 1000
                    }
                }
            },
            stroke: {
                curve: 'smooth',
                width: 3,
                colors: ['#10A0D1']
            },
            fill: {
                type: 'gradient',
                gradient: {
                    shade: 'light',
                    type: 'vertical',
                    shadeIntensity: 0.5,
                    gradientToColors: undefined,
                    inverseColors: false,
                    opacityFrom: 0.4,
                    opacityTo: 0.05,
                    stops: [0, 100]
                }
            },
            markers: {
                size: 6,
                colors: ['#10A0D1'],
                strokeColors: '#fff',
                strokeWidth: 2,
                hover: {
                    size: 8
                }
            },
            colors: ['#10A0D1'],
            dataLabels: {
                enabled: false
            },
            xaxis: {
                categories: labels,
                labels: {
                    style: {
                        fontSize: '11px'
                    },
                    rotate: -45,
                    rotateAlways: false
                }
            },
            yaxis: {
                min: 0,
                max: 5.5,
                tickAmount: 5,
                labels: {
                    formatter: function (val) {
                        return Number.isInteger(val) ? val : '';
                    }
                }
            },
            grid: {
                borderColor: '#f1f1f1',
                strokeDashArray: 4
            },
            tooltip: {
                y: {
                    formatter: function (val) {
                        return val.toFixed(2) + '/5';
                    }
                }
            },
            legend: {
                show: false
            }
        };

        this.ratingChart = new ApexCharts(ctx, options);
        this.ratingChart.render();
    },

    renderCoachPlans(plans) {
        const listDiv = document.getElementById('coach-plans-list');
        if (!listDiv) return;

        if (plans.length === 0) {
            listDiv.innerHTML = '<p style="color: var(--gray); text-align: center; padding: 2rem;">Nessuna scheda creata. Inizia creando la tua prima scheda!</p>';
            return;
        }

        const showAll = listDiv.dataset.showAll === 'true';
        const displayPlans = showAll ? plans : plans.slice(0, 5);

        listDiv.innerHTML = `
            <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 1rem;">
                ${displayPlans.map(plan => `
                    <div class="card" style="background: var(--light); border-left: 4px solid #10A0D1; display: flex; flex-direction: column; height: 100%;">
                        <div style="margin-bottom: 0.75rem;">
                            <h4 style="margin: 0 0 0.5rem 0; word-wrap: break-word; overflow-wrap: break-word; word-break: break-word;">${plan.name}</h4>
                            <p style="color: var(--gray); font-size: 0.9rem; margin: 0; word-wrap: break-word; overflow-wrap: break-word;">
                                ${plan.description || 'Nessuna descrizione'}
                            </p>
                        </div>

                        <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.75rem;">
                            ${plan.client && plan.client.profilePicture ?
                `<img src="${plan.client.profilePicture}" class="avatar avatar-sm">` :
                '<div class="avatar avatar-sm" style="background: var(--gray-light);"></div>'
            }
                            <div>
                                <div style="font-size: 0.9rem; font-weight: 500;">
                                    ${plan.client ? plan.client.name : 'Nessun cliente assegnato'}
                                </div>
                                <div style="font-size: 0.8rem; color: var(--gray);">
                                    ${plan.exercises ? plan.exercises.length : 0} esercizi
                                </div>
                            </div>
                        </div>

                        <div style="font-size: 0.85rem; color: var(--gray); margin-bottom: 1rem;">
                            Creata il ${new Date(plan.createdAt || plan.assignedDate).toLocaleDateString('it-IT')}
                        </div>

                        <div style="display: flex; gap: 0.5rem; margin-top: auto;">
                            <button class="btn btn-outline" style="flex: 1; padding: 0.5rem; color: #10A0D1; border-color: #10A0D1;" onclick="DashboardComponent.editPlan('${plan._id}')">
                                Modifica
                            </button>
                            <button class="btn btn-outline" style="padding: 0.5rem; background: #10A0D1; color: white; border-color: #10A0D1;" onclick="DashboardComponent.deletePlan('${plan._id}')">
                                Elimina
                            </button>
                        </div>
                    </div>
                `).join('')}
            </div>
            
            ${plans.length > 5 ? `
                <div style="text-align: center; margin-top: 1.5rem;">
                    <button class="btn btn-outline" onclick="DashboardComponent.toggleShowAllPlans()">
                        ${showAll ? 'Mostra Meno' : 'Mostra Tutto (' + (plans.length - 5) + ' altre)'}
                    </button>
                </div>
            ` : ''}
        `;
    },

    async toggleShowAllPlans() {
        const listDiv = document.getElementById('coach-plans-list');
        if (!listDiv) return;

        listDiv.dataset.showAll = listDiv.dataset.showAll === 'true' ? 'false' : 'true';

        // Reload plans
        const plans = await API.getCoachPlans();
        this.renderCoachPlans(plans);
    },

    async editPlan(planId) {
        try {
            // Fetch the plan details
            const response = await fetch(`/api/workouts/plans/${planId}`);
            if (!response.ok) {
                Utils.showAlert('Errore nel caricamento della scheda', 'error');
                return;
            }

            const plan = await response.json();

            // Show plan creator with existing data
            this.showPlanCreator(plan);
        } catch (error) {
            console.error('Error loading plan:', error);
            Utils.showAlert('Errore nel caricamento della scheda', 'error');
        }
    },

    async deletePlan(planId) {
        const confirmed = await Utils.showConfirm(
            'Sei sicuro di voler eliminare questa scheda?\n\nQuesta azione è irreversibile.',
            'Elimina Scheda'
        );

        if (!confirmed) return;

        try {
            const response = await fetch(`/api/workouts/plans/${planId}`, {
                method: 'DELETE'
            });

            if (response.ok) {
                Utils.showAlert('Scheda eliminata con successo', 'success');
                // Reload plans
                const plans = await API.getCoachPlans();
                this.renderCoachPlans(plans);
            } else {
                Utils.showAlert('Errore nell\'eliminazione della scheda', 'error');
            }
        } catch (error) {
            console.error('Error deleting plan:', error);
            Utils.showAlert('Errore nell\'eliminazione della scheda', 'error');
        }
    },

    createWeeklyChart(logs, appointments = []) {
        const ctx = document.getElementById('weekly-chart');
        if (!ctx) return;

        // Get current week (Monday to today)
        const today = new Date();
        const dayOfWeek = today.getDay(); // 0 = Sunday, 1 = Monday, etc.
        const mondayOffset = dayOfWeek === 0 ? -6 : (1 - dayOfWeek); // Calculate days to Monday

        const monday = new Date(today);
        monday.setDate(today.getDate() + mondayOffset);
        monday.setHours(0, 0, 0, 0);

        // Get last 7 days starting from Monday
        const last7Days = Array.from({ length: 7 }, (_, i) => {
            const d = new Date(monday);
            d.setDate(monday.getDate() + i);
            return d;
        });

        const labels = last7Days.map(d =>
            d.toLocaleDateString('it-IT', { weekday: 'short' })
        );

        // Count workouts per day
        const workoutCounts = last7Days.map(targetDate => {
            const dateStr = targetDate.toDateString();

            // Count workout logs
            const logsCount = logs.filter(log => {
                const logDate = new Date(log.date);
                return logDate.toDateString() === dateStr;
            }).length;

            // Count completed appointments
            const appointmentsCount = appointments.filter(apt => {
                const aptDate = new Date(apt.date);
                return aptDate.toDateString() === dateStr && apt.status === 'completed';
            }).length;

            return logsCount + appointmentsCount;
        });

        // Check if there are no workouts this week
        const totalWorkouts = workoutCounts.reduce((sum, count) => sum + count, 0);

        if (totalWorkouts === 0) {
            // Show message when no workouts completed
            ctx.style.opacity = '1';
            ctx.innerHTML = `
                <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; color: var(--gray); padding: 2rem;">
                    <p style="font-size: 1.1rem; font-weight: 500; margin: 0; text-align: center;">Non hai ancora completato allenamenti questa settimana</p>
                    <p style="font-size: 0.9rem; margin-top: 0.5rem; opacity: 0.7; text-align: center;">Inizia ad allenarti per vedere le tue statistiche!</p>
                </div>
            `;
            return;
        }

        // Destroy existing chart instance if it exists
        if (this.weeklyChart) {
            this.weeklyChart.destroy();
        }

        // Create smooth sine wave effect
        const maxValue = Math.max(...workoutCounts, 1);
        const amplitude = maxValue * 2.5; // Wave amplitude

        // ApexCharts configuration
        const options = {
            series: [{
                name: 'Allenamenti',
                data: workoutCounts // Start with final values
            }],
            chart: {
                type: 'bar',
                height: 300,
                toolbar: { show: false },
                animations: {
                    enabled: true,
                    easing: 'easeinout',
                    speed: 1000, // 1 second (reduced from 1.5s)
                    animateGradually: {
                        enabled: true,
                        delay: 100
                    }
                }
            },
            plotOptions: {
                bar: {
                    borderRadius: 8,
                    columnWidth: '50%'
                }
            },
            dataLabels: {
                enabled: false
            },
            colors: ['#10A0D1'],
            xaxis: {
                categories: labels,
                labels: {
                    style: {
                        fontSize: '12px',
                        fontFamily: 'inherit'
                    }
                }
            },
            yaxis: {
                labels: {
                    style: {
                        fontSize: '12px',
                        fontFamily: 'inherit'
                    },
                    formatter: (val) => Math.floor(val)
                },
                min: 0
            },
            grid: {
                strokeDashArray: 4,
                borderColor: '#f0f0f0'
            },
            tooltip: {
                y: {
                    formatter: (val) => `${val} allenamenti`
                }
            }
        };

        this.weeklyChart = new ApexCharts(ctx, options);
        this.weeklyChart.render();

        // Fade in chart after render to prevent layout jump
        setTimeout(() => {
            ctx.style.opacity = '1';
        }, 100);
    },

    renderAppointmentsMap(appointments) {
        const mapDiv = document.getElementById('coach-map');
        if (!mapDiv) return;

        // Check if map instance exists but the div was recreated (no _leaflet_id)
        if (this.coachMap && !mapDiv._leaflet_id) {
            // Div was recreated, destroy old map instance
            this.coachMap.remove();
            this.coachMap = null;
            this.mapMarkers = {};
        }

        // Only initialize map if it doesn't exist
        if (!this.coachMap) {
            setTimeout(() => {
                // Double-check the div still exists
                const div = document.getElementById('coach-map');
                if (!div) return;

                // Determine initial view based on next appointment
                const now = new Date();
                let nextAppointment = appointments
                    .filter(apt => new Date(apt.date) >= now && apt.status !== 'completed' && apt.location && apt.location.lat && apt.location.lng)
                    .sort((a, b) => new Date(a.date) - new Date(b.date))[0];

                // If no upcoming appointments, use the most recent completed one
                if (!nextAppointment) {
                    nextAppointment = appointments
                        .filter(apt => apt.status === 'completed' && apt.location && apt.location.lat && apt.location.lng)
                        .sort((a, b) => new Date(b.date) - new Date(a.date))[0]; // Sort descending for most recent
                }

                let initialView = [37.5079, 15.0830]; // Default Catania
                let initialZoom = 12;

                if (nextAppointment) {
                    initialView = [nextAppointment.location.lat, nextAppointment.location.lng];
                    initialZoom = 15;
                }

                this.coachMap = L.map('coach-map').setView(initialView, initialZoom);
                L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                    attribution: '© OpenStreetMap'
                }).addTo(this.coachMap);

                this.mapMarkers = {};

                // Add initial markers
                this.updateMapMarkers(appointments);

                // Open popup for next appointment if it exists
                if (nextAppointment) {
                    const marker = this.mapMarkers[nextAppointment._id];
                    if (marker) {
                        marker.openPopup();
                    }
                }

                // Trigger map fade-in animation on desktop only (synchronized with scrollbar)
                setTimeout(() => {
                    const mapElement = document.getElementById('coach-map');
                    if (mapElement && window.innerWidth >= 769) {
                        mapElement.classList.add('map-visible');
                    }
                }, 2000); // Reduced from 2.5s to 2s
            }, 100);
        } else {
            // Map already exists and div is the same, just update markers
            this.updateMapMarkers(appointments);
        }
    },

    updateMapMarkers(appointments) {
        if (!this.coachMap) return;

        // Clear existing markers
        if (this.mapMarkers) {
            Object.values(this.mapMarkers).forEach(marker => {
                this.coachMap.removeLayer(marker);
            });
        }
        this.mapMarkers = {};

        // Add markers for appointments with locations
        appointments.forEach(apt => {
            if (apt.location && apt.location.lat && apt.location.lng) {
                const isCompleted = apt.status === 'completed';
                const markerColor = isCompleted ? '#4CAF50' : '#10A0D1';

                // Create custom icon with SVG - Google Maps style with separate shadow
                const customIcon = L.divIcon({
                    html: `
                        <div class="custom-appointment-marker" id="marker-${apt._id}">
                            <!-- Separate shadow element -->
                            <svg class="marker-shadow" width="20" height="4" viewBox="0 0 20 4" style="position: absolute; bottom: 0; left: 50%; transform: translateX(-50%);">
                                <ellipse cx="10" cy="2" rx="10" ry="2" fill="rgba(0,0,0,0.3)"/>
                            </svg>
                            <!-- Marker icon element -->
                            <svg class="marker-icon" width="27" height="40" viewBox="0 0 27 40" style="display: block;">
                                <path d="M13.5,0 C6.044,0 0,6.044 0,13.5 C0,23.686 13.5,40 13.5,40 C13.5,40 27,23.686 27,13.5 C27,6.044 20.956,0 13.5,0 Z" fill="${markerColor}" stroke="white" stroke-width="1.5"/>
                                <circle cx="13.5" cy="13.5" r="6" fill="white"/>
                            </svg>
                        </div>
                    `,
                    className: 'custom-marker-wrapper',
                    iconSize: [27, 43],
                    iconAnchor: [13.5, 43],
                    popupAnchor: [0, -43]
                });

                const marker = L.marker([apt.location.lat, apt.location.lng], { icon: customIcon }).addTo(this.coachMap);
                marker.bindPopup(`<strong>${apt.client.name}</strong><br>${Utils.formatDate(apt.date)}`, { autoPan: false });
                this.mapMarkers[apt._id] = marker;
            }
        });
    },

    focusMapOnAppointment(appointmentId) {
        // Remove animation from all markers
        document.querySelectorAll('.marker-selected').forEach(el => {
            el.classList.remove('marker-selected');
        });

        const marker = this.mapMarkers[appointmentId];
        if (marker && this.coachMap) {
            this.coachMap.setView(marker.getLatLng(), 15);
            marker.openPopup();

            // Add animation to selected marker
            const markerElement = document.getElementById(`marker-${appointmentId}`);
            if (markerElement) {
                markerElement.classList.add('marker-selected');

                // Remove animation after 5 seconds
                setTimeout(() => {
                    markerElement.classList.remove('marker-selected');
                }, 5000);
            }
        }
    },

    focusClientMapOnAppointment(appointmentId) {
        // Remove animation from all markers
        document.querySelectorAll('.marker-selected').forEach(el => {
            el.classList.remove('marker-selected');
        });

        const marker = this.clientMapMarkers[appointmentId];
        if (marker && this.clientMap) {
            this.clientMap.setView(marker.getLatLng(), 15);
            marker.openPopup();

            // Add animation to selected marker
            const markerElement = document.getElementById(`client-marker-${appointmentId}`);
            if (markerElement) {
                markerElement.classList.add('marker-selected');

                // Remove animation after 5 seconds
                setTimeout(() => {
                    markerElement.classList.remove('marker-selected');
                }, 5000);
            }
        }
    },

    renderAppointmentsList(appointments) {
        const listDiv = document.getElementById('appointments-list');
        if (!listDiv) return;

        // Show all appointments (including past ones)
        const upcoming = appointments
            // .filter(apt => new Date(apt.date) >= new Date())  // Commented: show past appointments too
            .sort((a, b) => new Date(b.date) - new Date(a.date));

        if (upcoming.length === 0) {
            listDiv.innerHTML = '<p style="color: var(--gray);">Nessun appuntamento programmato</p>';
            return;
        }

        // NO automatic animation - only on click
        listDiv.innerHTML = upcoming.map((apt, index) => {
            const isCompleted = apt.status === 'completed';
            const borderColor = isCompleted ? '#4CAF50' : '#10A0D1';
            const animationDelay = `animate-delay-${index + 1}`;
            const marginBottom = index === upcoming.length - 1 ? '0' : '0.5rem';

            return `
            <div id="apt-${apt._id}" class="animate-fade-in ${animationDelay}" style="padding: 0.75rem; margin-bottom: ${marginBottom}; background: var(--light); border-radius: 8px; border-left: 3px solid ${borderColor}; transition: all 0.2s; position: relative;">
                <div style="display: flex; justify-content: space-between; align-items: start; gap: 0.5rem;">
                    <div style="flex: 1; min-width: 0; cursor: pointer;" onclick="DashboardComponent.focusMapOnAppointment('${apt._id}')">
                        <strong style="display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${apt.client.name}</strong>
                        <div style="font-size: 0.85rem; color: var(--gray); margin-top: 0.25rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                            ${Utils.formatDate(apt.date)} ${Utils.formatTime ? Utils.formatTime(apt.date) : ''}
                        </div>
                        <div style="font-size: 0.85rem; color: var(--gray); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                            ${apt.location?.address || apt.location?.name || 'Posizione non specificata'}
                        </div>
                    </div>
                    <div style="display: flex; gap: 0.25rem; flex-shrink: 0;">
                        ${apt.location?.lat && apt.location?.lng ? `
                            <button class="btn btn-outline" style="padding: 0.4rem 0.6rem; font-size: 0.75rem; background: #10A0D1; color: white; border-color: #10A0D1; border: none; border-radius: 6px;" onclick="event.stopPropagation(); DashboardComponent.openGoogleMaps(${apt.location.lat}, ${apt.location.lng})" title="Naviga con Google Maps">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 0 0 1 18 0z"></path>
                                    <circle cx="12" cy="10" r="3"></circle>
                                </svg>
                            </button>
                        ` : ''}
                        ${!isCompleted ? `
                            <button class="btn btn-outline" style="padding: 0.4rem 0.6rem; font-size: 0.75rem; background: #10A0D1; color: white; border-color: #10A0D1; border: none; border-radius: 6px;" onclick="event.stopPropagation(); DashboardComponent.completeAppointment('${apt._id}')" title="Segna come completato">✓</button>
                        ` : ''}
                        <button class="btn btn-outline" style="padding: 0.4rem 0.6rem; font-size: 0.75rem; background: #10A0D1; color: white; border-color: #10A0D1; border: none; border-radius: 6px;" onclick="event.stopPropagation(); DashboardComponent.deleteAppointment('${apt._id}')" title="Elimina">✕</button>
                    </div>
                </div>
            </div>
        `}).join('');

        // Initialize Custom Scrollbar Logic
        const track = listDiv.parentElement.querySelector('.scrollbar-track');
        const thumb = listDiv.parentElement.querySelector('.scrollbar-thumb');

        if (track && thumb) {
            // Reset visibility
            track.classList.remove('scrollbar-visible');

            const updateScrollbar = () => {
                const scrollRatio = listDiv.clientHeight / listDiv.scrollHeight;
                const thumbHeight = Math.max(scrollRatio * listDiv.clientHeight, 30); // Min height 30px
                const scrollPercent = listDiv.scrollTop / (listDiv.scrollHeight - listDiv.clientHeight);
                const thumbTop = scrollPercent * (listDiv.clientHeight - thumbHeight);

                thumb.style.height = `${thumbHeight}px`;
                thumb.style.transform = `translateY(${thumbTop}px)`;

                // Hide scrollbar if content is not scrollable
                track.style.display = scrollRatio >= 1 ? 'none' : 'block';
            };

            // Initial calculation
            // Wait for images/content to layout properly
            setTimeout(updateScrollbar, 100);

            if (!listDiv._scrollbarInitialized) {
                listDiv._scrollbarInitialized = true;

                // Sync on scroll
                listDiv.addEventListener('scroll', () => {
                    window.requestAnimationFrame(updateScrollbar);
                });

                // Update on window resize
                window.addEventListener('resize', updateScrollbar);

                // Drag logic
                const onMouseMove = (e) => {
                    const scrollRatio = listDiv.clientHeight / listDiv.scrollHeight;
                    const thumbHeight = Math.max(scrollRatio * listDiv.clientHeight, 30);
                    const scrollableDistance = listDiv.scrollHeight - listDiv.clientHeight;
                    const trackScrollableDistance = listDiv.clientHeight - thumbHeight;

                    if (trackScrollableDistance <= 0) return;

                    const multiplier = scrollableDistance / trackScrollableDistance;
                    const deltaY = e.clientY - thumb._startY;
                    listDiv.scrollTop = thumb._startScrollTop + (deltaY * multiplier);
                };

                const onMouseUp = () => {
                    document.body.style.userSelect = '';
                    thumb.style.opacity = '1';
                    document.removeEventListener('mousemove', onMouseMove);
                    document.removeEventListener('mouseup', onMouseUp);
                };

                thumb.addEventListener('mousedown', (e) => {
                    thumb._startY = e.clientY;
                    thumb._startScrollTop = listDiv.scrollTop;
                    document.body.style.userSelect = 'none';
                    thumb.style.opacity = '0.8';

                    document.addEventListener('mousemove', onMouseMove);
                    document.addEventListener('mouseup', onMouseUp);
                });
            }

            // Show scrollbar after animation completes (2.5s delay)
            setTimeout(() => {
                track.classList.add('scrollbar-visible');
                updateScrollbar(); // Ensure position is correct when showing
            }, 2000); // Reduced from 2.5s to 2s
        }
    },

    renderTimeChart(appointments) {
        const ctx = document.getElementById('time-chart');
        if (!ctx) return;

        console.log('[renderTimeChart] Rendering chart with appointments:', appointments.length);

        // Get current week (Sunday to Saturday)
        const today = new Date();
        const startOfWeek = new Date(today);
        startOfWeek.setDate(today.getDate() - today.getDay()); // Go back to Sunday
        startOfWeek.setHours(0, 0, 0, 0);

        const endOfWeek = new Date(startOfWeek);
        endOfWeek.setDate(startOfWeek.getDate() + 7);
        endOfWeek.setHours(23, 59, 59, 999);

        console.log('[renderTimeChart] Week range:', startOfWeek.toISOString(), 'to', endOfWeek.toISOString());

        // Filter ONLY COMPLETED appointments for this week
        // (Quando marchi un appuntamento come completato, viene contato)
        const weekCompletedAppointments = appointments.filter(apt => {
            const aptDate = new Date(apt.date);
            const isThisWeek = aptDate >= startOfWeek && aptDate < endOfWeek;
            const isCompleted = apt.status === 'completed';
            return isThisWeek && isCompleted;
        });

        console.log('[renderTimeChart] Completed appointments this week:', weekCompletedAppointments.length);

        const weekApptsEl = document.getElementById('week-appointments');
        if (weekApptsEl) {
            weekApptsEl.textContent = weekCompletedAppointments.length;
        }

        // Ogni appuntamento completato = 1.5 ore
        const hoursOccupied = weekCompletedAppointments.length * 1.5;
        const hoursFree = Math.max(0, 40 - hoursOccupied);

        console.log('[renderTimeChart] Hours - Occupied:', hoursOccupied, 'Free:', hoursFree);

        // Destroy existing chart instance if it exists
        if (this.timeChart) {
            console.log('[renderTimeChart] Destroying existing chart');
            this.timeChart.destroy();
        }

        const options = {
            series: [hoursOccupied, hoursFree],
            chart: {
                type: 'donut',
                height: 250,
                animations: {
                    enabled: true,
                    easing: 'easeinout',
                    speed: 1500,
                    animateGradually: {
                        enabled: true,
                        delay: 150
                    },
                    dynamicAnimation: {
                        enabled: true,
                        speed: 1000
                    }
                }
            },
            labels: ['Ore Lavorate', 'Ore Disponibili'],
            colors: ['#10A0D1', '#E9ECEF'],
            plotOptions: {
                pie: {
                    donut: {
                        size: '70%',
                        labels: {
                            show: false
                        }
                    }
                }
            },
            states: {
                hover: {
                    filter: {
                        type: 'none'
                    }
                },
                active: {
                    filter: {
                        type: 'none'
                    }
                }
            },
            dataLabels: {
                enabled: false
            },
            legend: {
                position: 'bottom',
                fontSize: '12px',
                fontFamily: 'inherit',
                markers: {
                    width: 12,
                    height: 12,
                    radius: 2
                },
                itemMargin: {
                    horizontal: 10,
                    vertical: 5
                }
            },
            tooltip: {
                theme: 'dark',
                style: {
                    fontSize: '12px',
                    fontFamily: 'inherit'
                },
                y: {
                    formatter: function (val) {
                        return val.toFixed(1) + 'h';
                    }
                }
            },
            stroke: {
                width: 0
            }
        };

        this.timeChart = new ApexCharts(ctx, options);
        this.timeChart.render();

        console.log('[renderTimeChart] Chart created successfully');

        // Force animation to trigger on all resolutions
        // Use IntersectionObserver to trigger animation when visible
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting && this.timeChart) {
                    this.timeChart.update('active');
                    observer.disconnect();
                }
            });
        }, { threshold: 0.1 });
        observer.observe(ctx);
    },

    showPlanCreator(existingPlan = null) {
        const contentArea = document.getElementById('content-area');
        if (contentArea) {
            this.renderPlanCreator(contentArea, existingPlan);
        }
    },

    async renderPlanCreator(container, existingPlan = null) {
        const isEditing = !!existingPlan;
        container.innerHTML = `
            <div class="card">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem;">
                    <h3>${isEditing ? 'Modifica' : 'Crea Nuova'} Scheda Allenamento</h3>
                    <button class="btn btn-outline" onclick="loadTab('dashboard')">← Torna alla Dashboard</button>
                </div>
                <form id="plan-creator-form">
                    <input type="hidden" id="plan-id" value="${existingPlan?._id || ''}">
                    <div class="form-group">
                        <label class="form-label">Nome Scheda</label>
                        <input type="text" class="form-input" id="plan-name" placeholder="es: Programma Forza 3x Settimana" value="${existingPlan?.name || ''}" required>
                    </div>
                    <div class="form-group">
                        <label class="form-label">Descrizione</label>
                        <textarea class="form-input" style="resize: none;"id="plan-description" rows="2" placeholder="Breve descrizione del programma">${existingPlan?.description || ''}</textarea>
                    </div>
                    <div class="form-group">
                        <label class="form-label">Assegna a Cliente</label>
                        <select class="form-input" id="plan-client" required>
                            <option value="">Caricamento...</option>
                        </select>
                    </div>
                    
                    <h4 style="margin: 1.5rem 0 1rem;">Esercizi</h4>
                    <div id="exercises-container"></div>
                    
                    <button type="button" class="btn btn-outline" onclick="DashboardComponent.addExerciseField()" style="margin: 1rem 0;">
                        + Aggiungi Esercizio
                    </button>
                    
                    <div style="display: flex; gap: 1rem; margin-top: 1.5rem;">
                        <button type="submit" class="btn btn-primary">${isEditing ? 'Salva Modifiche' : 'Crea e Invia Scheda'}</button>
                        <button type="button" class="btn btn-outline" onclick="loadTab('dashboard')">Annulla</button>
                    </div>
                </form>
            </div>
        `;

        // Load clients
        await this.loadClientsForPlan();

        // Set selected client if editing
        if (existingPlan && existingPlan.client) {
            const clientSelect = document.getElementById('plan-client');
            clientSelect.value = existingPlan.client._id || existingPlan.client;
        }

        // Add exercise fields
        if (existingPlan && existingPlan.exercises && existingPlan.exercises.length > 0) {
            // Add existing exercises
            existingPlan.exercises.forEach(exercise => {
                this.addExerciseField(exercise);
            });
        } else {
            // Add first empty exercise field
            this.addExerciseField();
        }

        // Form submission
        document.getElementById('plan-creator-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.savePlan();
        });
    },

    async loadClientsForPlan() {
        try {
            const subscriptions = await API.getCoachSubscribers();

            // Filter only clients with workoutPlans service
            const clientsWithWorkoutPlans = subscriptions.filter(sub =>
                sub.package.services.workoutPlans === true
            );

            const select = document.getElementById('plan-client');
            if (clientsWithWorkoutPlans.length === 0) {
                select.innerHTML = '<option value="">Nessun cliente abbonato con servizio schede</option>';
                return;
            }

            select.innerHTML = `
                <option value="">Seleziona un cliente...</option>
                ${clientsWithWorkoutPlans.map(sub => `
                    <option value="${sub.user._id}">${sub.user.name}</option>
                `).join('')}
            `;
        } catch (error) {
            console.error('Error loading clients:', error);
            const select = document.getElementById('plan-client');
            select.innerHTML = '<option value="">Errore nel caricamento</option>';
        }
    },

    addExerciseField(exerciseData = null) {
        const container = document.getElementById('exercises-container');
        const index = container.children.length;

        const exerciseDiv = Utils.createElement(`
            <div class="card" style="margin-bottom: 1rem; background: var(--light);" data-exercise-index="${index}">
                <div style="display: grid; grid-template-columns: 2fr 1fr 1fr 1fr 1fr auto; gap: 0.5rem; align-items: end;">
                    <div>
                        <label class="form-label" style="font-size: 0.9rem;">Nome Esercizio</label>
                        <input type="text" class="form-input" value="${exerciseData?.name || ''}" placeholder="es: Squat" required style="padding: 8px;">
                    </div>
                    <div>
                        <label class="form-label" style="font-size: 0.9rem;">Serie</label>
                        <input type="number" class="form-input" value="${exerciseData?.sets || ''}" placeholder="3" min="1" required style="padding: 8px;">
                    </div>
                    <div>
                        <label class="form-label" style="font-size: 0.9rem;">Ripetizioni</label>
                        <input type="text" class="form-input" value="${exerciseData?.reps || ''}" placeholder="8-12" required style="padding: 8px;">
                    </div>
                    <div>
                        <label class="form-label" style="font-size: 0.9rem;">Peso (kg)</label>
                        <input type="number" class="form-input" value="${exerciseData?.weight || ''}" placeholder="20" min="0" step="0.5" style="padding: 8px;">
                    </div>
                    <div>
                        <label class="form-label" style="font-size: 0.9rem;">Riposo (sec)</label>
                        <input type="number" class="form-input" value="${exerciseData?.restTime || ''}" placeholder="60" min="0" step="5" style="padding: 8px;">
                    </div>
                    <button type="button" class="btn btn-outline" style="padding: 8px; background: var(--accent); color: white; border-color: var(--accent);" onclick="this.parentElement.parentElement.remove()">Rimuovi</button>
                </div>
                <div style="margin-top: 0.5rem;">
                    <label class="form-label" style="font-size: 0.9rem;">Note</label>
                    <input type="text" class="form-input" value="${exerciseData?.notes || ''}" placeholder="Note aggiuntive..." style="padding: 8px;">
                </div>
            </div>
        `);

        container.appendChild(exerciseDiv);
    },

    async savePlan() {
        const planId = document.getElementById('plan-id').value;
        const name = document.getElementById('plan-name').value;
        const description = document.getElementById('plan-description').value;
        const clientId = document.getElementById('plan-client').value;

        if (!clientId) {
            Utils.showAlert('Seleziona un cliente', 'error');
            return;
        }

        // Collect exercises
        const exerciseElements = document.querySelectorAll('[data-exercise-index]');
        const exercises = Array.from(exerciseElements).map(elem => {
            const inputs = elem.querySelectorAll('input');
            console.log('DEBUG - Inputs trovati:', inputs.length);
            console.log('DEBUG - Input values:', {
                name: inputs[0]?.value,
                sets: inputs[1]?.value,
                reps: inputs[2]?.value,
                weight: inputs[3]?.value,
                restTime: inputs[4]?.value,
                notes: inputs[5]?.value
            });
            return {
                name: inputs[0].value,
                sets: parseInt(inputs[1].value),
                reps: inputs[2].value,
                weight: parseFloat(inputs[3].value) || 0,
                restTime: parseInt(inputs[4].value) || 0,
                notes: inputs[5].value
            };
        });

        console.log('DEBUG - Exercises da salvare:', JSON.stringify(exercises, null, 2));

        if (exercises.length === 0) {
            Utils.showAlert('Aggiungi almeno un esercizio', 'error');
            return;
        }

        const isEditing = !!planId;
        const method = isEditing ? 'PUT' : 'POST';
        const url = isEditing ? `/api/workouts/plans/${planId}` : '/api/workouts/plans';

        try {
            const response = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    clientId,
                    name,
                    description,
                    exercises
                })
            });

            if (response.ok) {
                Utils.showAlert(isEditing ? 'Scheda aggiornata con successo!' : 'Scheda creata e inviata con successo!', 'success');
                loadTab('dashboard');
            } else {
                const data = await response.json();
                Utils.showAlert(data.error || 'Errore nel salvare la scheda', 'error');
            }
        } catch (error) {
            console.error('Error saving plan:', error);
            Utils.showAlert('Errore nel salvare la scheda', 'error');
        }
    },

    async loadCoachActiveClients() {
        const clientsDiv = document.getElementById('coach-active-clients-list');
        if (!clientsDiv) return;

        try {
            const subscriptions = await API.getCoachSubscribers();

            if (subscriptions.length === 0) {
                clientsDiv.innerHTML = '<p style="color: var(--gray); text-align: center; padding: 2rem;">Nessun cliente attivo al momento.</p>';
                return;
            }

            // Add search input
            const searchHTML = `
                <div style="margin-bottom: 1rem;">
                    <input 
                        type="text" 
                        class="form-input" 
                        id="client-search" 
                        placeholder="Cerca cliente per nome..."
                        style="width: 100%; padding: 0.75rem;"
                    >
                </div>
                <div id="clients-container"></div>
            `;

            clientsDiv.innerHTML = searchHTML;

            const renderClients = (filteredSubs = subscriptions) => {
                const container = document.getElementById('clients-container');
                if (filteredSubs.length === 0) {
                    container.innerHTML = '<p style="color: var(--gray); text-align: center; padding: 2rem;">Nessun cliente trovato.</p>';
                    return;
                }

                container.innerHTML = filteredSubs.map(sub => {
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
                                        onclick="DashboardComponent.cancelClientSubscription('${sub._id}', '${sub.user.name}')">
                                        Annulla Abbonamento
                                    </button>
                                </div>
                            </div>
                        </div>
                    `;
                }).join('');
            };

            // Initial render
            renderClients();

            // Add search listener
            const searchInput = document.getElementById('client-search');
            searchInput.addEventListener('input', (e) => {
                const query = e.target.value.toLowerCase();
                const filtered = subscriptions.filter(sub =>
                    sub.user.name.toLowerCase().includes(query)
                );
                renderClients(filtered);
            });
        } catch (error) {
            console.error('Error loading active clients:', error);
            clientsDiv.innerHTML = '<p style="color: var(--danger);">Errore nel caricamento dei clienti.</p>';
        }
    },

    async cancelClientSubscription(subscriptionId, clientName) {
        const confirmed = await Utils.showConfirm(
            `Sei sicuro di voler annullare l'abbonamento di ${clientName}?\n\nQuesta azione è irreversibile.`,
            'Annulla Abbonamento'
        );

        if (!confirmed) return;

        try {
            await API.cancelSubscription(subscriptionId);
            Utils.showAlert('Abbonamento annullato con successo', 'success');

            // Reload the clients list
            this.loadCoachActiveClients();
        } catch (error) {
            console.error('Error cancelling subscription:', error);
            Utils.showAlert('Errore nell\'annullamento dell\'abbonamento', 'error');
        }
    },

    async loadUserSubscriptions() {
        const subsDiv = document.getElementById('user-subscriptions-list');
        if (!subsDiv) return;

        try {
            const subscriptions = await API.getMySubscriptions();

            if (subscriptions.length === 0) {
                subsDiv.innerHTML = '<p style="color: var(--gray); text-align: center; padding: 2rem;">Nessun abbonamento attivo.</p>';
                return;
            }

            subsDiv.innerHTML = subscriptions.map(sub => {
                const services = [];
                if (sub.package.services.chat) services.push('Chat');
                if (sub.package.services.appointments) services.push('Appuntamenti');
                if (sub.package.services.workoutPlans) services.push('Schede');

                return `
                    <div class="card" style="margin-bottom: 1rem; background: white;">
                        <div style="display: flex; gap: 1rem; align-items: start;">
                            <img src="${sub.coach.profilePicture || '/assets/default-user.png'}" class="avatar" style="width: 50px; height: 50px;">
                            <div style="flex: 1;">
                                <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 0.5rem;">
                                    <div>
                                        <strong style="font-size: 1.1rem;">${sub.coach.name}</strong>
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
                                    onclick="DashboardComponent.cancelUserSubscription('${sub._id}', '${sub.coach.name}')">
                                    Annulla Abbonamento
                                </button>
                            </div>
                        </div>
                    </div>
                `;
            }).join('');
        } catch (error) {
            console.error('Error loading subscriptions:', error);
            subsDiv.innerHTML = '<p style="color: var(--danger);">Errore nel caricamento.</p>';
        }
    },

    async cancelUserSubscription(subscriptionId, coachName) {
        const confirmed = await Utils.showConfirm(
            `Sei sicuro di voler annullare l'abbonamento con ${coachName}?\n\nQuesta azione è irreversibile.`,
            'Annulla Abbonamento'
        );

        if (!confirmed) return;

        try {
            await API.cancelSubscription(subscriptionId);
            Utils.showAlert('Abbonamento annullato con successo', 'success');

            // Reload the subscriptions list
            this.loadUserSubscriptions();
        } catch (error) {
            console.error('Error cancelling subscription:', error);
            Utils.showAlert('Errore nell\'annullamento dell\'abbonamento', 'error');
        }
    },

    async completeAppointment(appointmentId) {
        try {
            const response = await fetch(`/api/appointments/${appointmentId}/status`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: 'completed' })
            });

            if (response.ok) {
                Utils.showAlert('Appuntamento completato', 'success');

                // Animazione immediata sul card — bordo verde + scomparsa pulsante ✓
                const aptElement = document.getElementById(`apt-${appointmentId}`);
                if (aptElement) {
                    aptElement.style.transition = 'all 0.5s cubic-bezier(0.4, 0.0, 0.2, 1)';
                    aptElement.style.borderLeft = '3px solid #4CAF50';

                    const completeBtn = aptElement.querySelector('button[onclick*="completeAppointment"]');
                    if (completeBtn) {
                        completeBtn.style.transition = 'opacity 0.3s ease-out, transform 0.3s ease-out';
                        completeBtn.style.opacity = '0';
                        completeBtn.style.transform = 'scale(0.8)';
                        setTimeout(() => completeBtn.remove(), 300);
                    }
                }

                // Aggiornamento dati in background (mappa + grafico ore)
                const appointments = await API.getAppointments();
                this.renderAppointmentsMap(appointments);
                this.renderTimeChart(appointments);
            } else {
                Utils.showAlert('Errore nel completare l\'appuntamento', 'error');
            }
        } catch (error) {
            console.error('Error completing appointment:', error);
            Utils.showAlert('Errore nel completare l\'appuntamento', 'error');
        }
    },

    async deleteAppointment(appointmentId) {
        const confirmed = await Utils.showConfirm(
            'Sei sicuro di voler eliminare questo appuntamento?',
            'Elimina Appuntamento'
        );

        if (!confirmed) return;

        try {
            const response = await fetch(`/api/appointments/${appointmentId}`, {
                method: 'DELETE'
            });

            if (response.ok) {
                Utils.showAlert('Appuntamento eliminato', 'success');

                // Animazione di rimozione: scivola a sinistra e collassa
                const aptElement = document.getElementById(`apt-${appointmentId}`);
                if (aptElement) {
                    aptElement.style.transition = 'all 0.4s ease-out';
                    aptElement.style.opacity = '0';
                    aptElement.style.transform = 'translateX(-20px)';
                    aptElement.style.marginBottom = '0';
                    aptElement.style.maxHeight = aptElement.offsetHeight + 'px';

                    // Force reflow per attivare la transizione maxHeight
                    aptElement.offsetHeight;

                    aptElement.style.maxHeight = '0';
                    aptElement.style.padding = '0';

                    setTimeout(() => {
                        aptElement.remove();

                        // Se la lista è vuota mostra il messaggio
                        const listDiv = document.getElementById('appointments-list');
                        if (listDiv && listDiv.children.length === 0) {
                            listDiv.innerHTML = '<p style="color: var(--gray);">Nessun appuntamento programmato</p>';
                        }
                    }, 400);
                }

                // Aggiornamento mappa, grafico e statistiche in background
                const appointments = await API.getAppointments();
                this.renderAppointmentsMap(appointments);
                this.renderTimeChart(appointments);

                // Aggiorna il contatore "Appuntamenti Totali" senza re-renderizzare tutto
                const totalEl = document.getElementById('coach-total-appointments');
                if (totalEl) totalEl.textContent = appointments.length;
            } else {
                Utils.showAlert('Errore nell\'eliminazione', 'error');
            }
        } catch (error) {
            console.error('Error deleting appointment:', error);
            Utils.showAlert('Errore nell\'eliminazione', 'error');
        }
    },

    showAppointmentCreator() {
        const contentArea = document.getElementById('content-area');
        if (contentArea) {
            this.renderAppointmentCreator(contentArea);
        }
    },

    async renderAppointmentCreator(container) {
        // Get current date/time for minimum values
        const now = new Date();
        const minDateTime = now.toISOString().slice(0, 16);

        // Set max date to 5 years from now (max year 2030)
        const maxDate = new Date();
        maxDate.setFullYear(maxDate.getFullYear() + 5);
        const maxDateTime = maxDate.toISOString().slice(0, 16);

        container.innerHTML = `
            <div class="card">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem;">
                    <h3>Crea Nuovo Appuntamento</h3>
                    <button class="btn btn-outline" onclick="loadTab('dashboard')">← Torna alla Dashboard</button>
                </div>
                <form id="appointment-creator-form">
                    <div class="form-group">
                        <label class="form-label">Cliente</label>
                        <select class="form-input" id="appointment-client" required>
                            <option value="">Caricamento...</option>
                        </select>
                    </div>
                    
                    <div class="form-group">
                        <label class="form-label">Data e Ora</label>
                        <input type="datetime-local" class="form-input" id="appointment-datetime" min="${minDateTime}" max="${maxDateTime}" required>
                    </div>
                    
                    <div class="form-group">
                        <label class="form-label">Luogo</label>
                        <input type="text" class="form-input" id="appointment-location" placeholder="es: Palestra Fit Zone, Via Roma 123" required>
                    </div>
                    
                    <div class="form-group">
                        <label class="form-label">Note (opzionale)</label>
                        <textarea class="form-input" id="appointment-notes" rows="3" placeholder="Note aggiuntive sull'appuntamento..."></textarea>
                    </div>
                    
                    <div style="display: flex; gap: 1rem; margin-top: 1.5rem;">
                        <button type="submit" class="btn btn-primary">Crea Appuntamento</button>
                        <button type="button" class="btn btn-outline" onclick="loadTab('dashboard')">Annulla</button>
                    </div>
                </form>
            </div>
        `;

        // Load clients
        await this.loadClientsForAppointment();

        // Add validation to datetime input to restrict year to 202x
        const datetimeInput = document.getElementById('appointment-datetime');
        if (datetimeInput) {
            datetimeInput.addEventListener('input', (e) => {
                const value = e.target.value;
                if (value) {
                    // Extract year from datetime-local value (format: YYYY-MM-DDTHH:MM)
                    const year = value.substring(0, 4);

                    // Check if year doesn't start with "202"
                    if (year.length === 4 && !year.startsWith('202')) {
                        // Reset to current date
                        const now = new Date();
                        e.target.value = now.toISOString().slice(0, 16);
                        Utils.showAlert('Anno non valido. Usa un anno tra 2020 e 2029.', 'error');
                    }
                }
            });

            // Also validate on blur (when user leaves the field)
            datetimeInput.addEventListener('blur', (e) => {
                const value = e.target.value;
                if (value) {
                    const year = value.substring(0, 4);
                    if (year.length === 4 && !year.startsWith('202')) {
                        const now = new Date();
                        e.target.value = now.toISOString().slice(0, 16);
                    }
                }
            });
        }

        // Form submission
        document.getElementById('appointment-creator-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.saveAppointment();
        });
    },

    async loadClientsForAppointment() {
        try {
            const subscriptions = await API.getCoachSubscribers();

            const select = document.getElementById('appointment-client');
            if (subscriptions.length === 0) {
                select.innerHTML = '<option value="">Nessun cliente abbonato</option>';
                return;
            }

            select.innerHTML = `
                <option value="">Seleziona un cliente...</option>
                ${subscriptions.map(sub => `
                    <option value="${sub.user._id}">${sub.user.name}</option>
                `).join('')}
            `;
        } catch (error) {
            console.error('Error loading clients:', error);
            const select = document.getElementById('appointment-client');
            select.innerHTML = '<option value="">Errore nel caricamento</option>';
        }
    },

    async saveAppointment() {
        const clientId = document.getElementById('appointment-client').value;
        const datetime = document.getElementById('appointment-datetime').value;
        const locationInput = document.getElementById('appointment-location').value;
        const notes = document.getElementById('appointment-notes').value;

        if (!clientId) {
            Utils.showAlert('Seleziona un cliente', 'error');
            return;
        }

        if (!datetime) {
            Utils.showAlert('Inserisci data e ora', 'error');
            return;
        }

        // Validate year is in 202x range (2020-2029)
        const year = datetime.substring(0, 4);
        if (!year.startsWith('202')) {
            Utils.showAlert('Anno non valido. Usa un anno tra 2020 e 2029.', 'error');
            return;
        }

        if (!locationInput) {
            Utils.showAlert('Inserisci l\'indirizzo', 'error');
            return;
        }

        try {
            const currentUser = window.currentUser || currentUser;

            // Geocode the address to get real coordinates
            Utils.showAlert('Ricerca indirizzo in corso...', 'info');

            const geocodeResponse = await fetch(
                `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(locationInput)}&limit=1`,
                {
                    headers: {
                        'User-Agent': 'MyWorkoutPlan/1.0'
                    }
                }
            );

            const geocodeData = await geocodeResponse.json();

            if (!geocodeData || geocodeData.length === 0) {
                Utils.showAlert('Indirizzo non trovato. Inserisci un indirizzo valido (es: "Via Etnea 10, Catania")', 'error');
                return;
            }

            const lat = parseFloat(geocodeData[0].lat);
            const lng = parseFloat(geocodeData[0].lon);

            const response = await fetch('/api/appointments', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    clientId,
                    coachId: currentUser._id,
                    date: datetime,
                    location: {
                        address: locationInput,
                        lat: lat,
                        lng: lng
                    },
                    notes: notes || '',
                    status: 'confirmed'
                })
            });

            if (response.ok) {
                Utils.showAlert('Appuntamento creato con successo!', 'success');
                loadTab('dashboard');
            } else {
                const data = await response.json();
                Utils.showAlert(data.error || 'Errore nella creazione dell\'appuntamento', 'error');
            }
        } catch (error) {
            console.error('Error saving appointment:', error);
            Utils.showAlert('Errore nel salvare l\'appuntamento', 'error');
        }
    },

    // Client Appointments Methods
    renderClientAppointmentsMap(appointments) {
        const mapDiv = document.getElementById('client-map');
        if (!mapDiv) return;

        // Check if map instance exists but the div was recreated
        if (this.clientMap && !mapDiv._leaflet_id) {
            this.clientMap.remove();
            this.clientMap = null;
            this.clientMapMarkers = {};
        }

        // Only initialize map if it doesn't exist
        if (!this.clientMap) {
            setTimeout(() => {
                const div = document.getElementById('client-map');
                if (!div) return;

                // Determine initial view based on appointments
                const now = new Date();
                let focusAppointment = appointments
                    .filter(apt => new Date(apt.date) >= now && apt.status !== 'completed' && apt.location && apt.location.lat && apt.location.lng)
                    .sort((a, b) => new Date(a.date) - new Date(b.date))[0];

                // If no upcoming appointments, use the most recent completed one
                if (!focusAppointment) {
                    focusAppointment = appointments
                        .filter(apt => apt.status === 'completed' && apt.location && apt.location.lat && apt.location.lng)
                        .sort((a, b) => new Date(b.date) - new Date(a.date))[0];
                }

                let initialView = [37.5079, 15.0830]; // Default Catania
                let initialZoom = 12;

                if (focusAppointment) {
                    initialView = [focusAppointment.location.lat, focusAppointment.location.lng];
                    initialZoom = 15;
                }

                this.clientMap = L.map('client-map').setView(initialView, initialZoom);
                L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                    attribution: '© OpenStreetMap'
                }).addTo(this.clientMap);

                this.clientMapMarkers = {};

                // Add initial markers
                this.updateClientMapMarkers(appointments);

                // Open popup for focus appointment if it exists
                if (focusAppointment) {
                    setTimeout(() => {
                        const marker = this.clientMapMarkers[focusAppointment._id];
                        if (marker) {
                            marker.openPopup();
                        }
                    }, 300);
                }

                // Trigger map fade-in animation on desktop only
                setTimeout(() => {
                    if (window.innerWidth >= 769) {
                        div.classList.add('map-visible');
                    }
                }, 2000); // Reduced from 2.5s to 2s
            }, 100);
        } else {
            this.updateClientMapMarkers(appointments);
        }
    },

    updateClientMapMarkers(appointments) {
        if (!this.clientMap) return;

        // Clear existing markers
        if (this.clientMapMarkers) {
            Object.values(this.clientMapMarkers).forEach(marker => {
                this.clientMap.removeLayer(marker);
            });
        }
        this.clientMapMarkers = {};

        // Add new markers
        appointments.forEach(apt => {
            if (apt.location && apt.location.lat && apt.location.lng) {
                const isCompleted = apt.status === 'completed';
                const markerColor = isCompleted ? '#4CAF50' : '#2196F3';

                // Create custom icon with SVG - Google Maps style with separate shadow
                const customIcon = L.divIcon({
                    html: `
                        <div class="custom-appointment-marker" id="client-marker-${apt._id}">
                            <!-- Separate shadow element -->
                            <svg class="marker-shadow" width="20" height="4" viewBox="0 0 20 4" style="position: absolute; bottom: 0; left: 50%; transform: translateX(-50%);">
                                <ellipse cx="10" cy="2" rx="10" ry="2" fill="rgba(0,0,0,0.3)"/>
                            </svg>
                            <!-- Marker icon element -->
                            <svg class="marker-icon" width="27" height="40" viewBox="0 0 27 40" style="display: block;">
                                <path d="M13.5,0 C6.044,0 0,6.044 0,13.5 C0,23.686 13.5,40 13.5,40 C13.5,40 27,23.686 27,13.5 C27,6.044 20.956,0 13.5,0 Z" fill="${markerColor}" stroke="white" stroke-width="1.5"/>
                                <circle cx="13.5" cy="13.5" r="6" fill="white"/>
                            </svg>
                        </div>
                    `,
                    className: 'custom-marker-wrapper',
                    iconSize: [27, 43],
                    iconAnchor: [13.5, 43],
                    popupAnchor: [0, -43]
                });

                const marker = L.marker([apt.location.lat, apt.location.lng], { icon: customIcon }).addTo(this.clientMap);
                marker.bindPopup(`<strong>${apt.coach.name}</strong><br>${Utils.formatDate(apt.date)}`, { autoPan: false });
                this.clientMapMarkers[apt._id] = marker;
            }
        });
    },

    renderClientAppointmentsList(appointments) {
        const listDiv = document.getElementById('client-appointments-list');
        if (!listDiv) return;

        // NO automatic animation - only on click
        const upcoming = appointments
            // .filter(apt => new Date(apt.date) >= new Date())  // Commented: show past appointments too
            .sort((a, b) => new Date(b.date) - new Date(a.date));

        if (upcoming.length === 0) {
            listDiv.innerHTML = '<p style="color: var(--gray);">Nessun allenamento programmato</p>';
            return;
        }

        // Don't lock scroll - keep it always scrollable
        listDiv.innerHTML = upcoming.map((apt, index) => {
            const isCompleted = apt.status === 'completed';
            const borderColor = isCompleted ? '#4CAF50' : '#10A0D1';
            const animationDelay = `animate-delay-${index + 1}`;
            const marginBottom = index === upcoming.length - 1 ? '0' : '0.5rem';

            return `
                <div id="client-apt-${apt._id}" class="animate-fade-in ${animationDelay}" style="padding: 0.75rem; margin-bottom: ${marginBottom}; background: var(--light); border-radius: 8px; border-left: 3px solid ${borderColor}; transition: all 0.2s; position: relative;" 
                     onclick="DashboardComponent.focusClientMapOnAppointment('${apt._id}')">
                    <div style="display: flex; justify-content: space-between; align-items: start; gap: 0.5rem;">
                        <div style="flex: 1; min-width: 0; cursor: pointer;">
                            <strong style="display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${apt.coach.name}</strong>
                            <div style="font-size: 0.85rem; color: var(--gray); margin-top: 0.25rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                                ${new Date(apt.date).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' })} ${new Date(apt.date).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}
                            </div>
                            <div style="font-size: 0.85rem; color: var(--gray); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                                ${apt.location?.address || apt.location?.name || 'Posizione non specificata'}
                            </div>
                        </div>
                        <div style="display: flex; gap: 0.25rem; flex-shrink: 0;">
                            ${apt.location?.lat && apt.location?.lng ? `
                                <button class="btn btn-outline" style="padding: 0.4rem 0.6rem; font-size: 0.75rem; background: #10A0D1; color: white; border-color: #10A0D1; border: none; border-radius: 6px;" onclick="event.stopPropagation(); DashboardComponent.openGoogleMaps(${apt.location.lat}, ${apt.location.lng})" title="Naviga con Google Maps">
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 0 0 1 18 0z"></path>
                                        <circle cx="12" cy="10" r="3"></circle>
                                    </svg>
                                </button>
                            ` : ''}
                            ${!isCompleted ? `
                                <button class="btn btn-outline" style="padding: 0.4rem 0.6rem; font-size: 0.75rem; background: #10A0D1; color: white; border-color: #10A0D1; border: none; border-radius: 6px;" onclick="event.stopPropagation(); DashboardComponent.completeClientAppointment('${apt._id}')" title="Segna come completato">✓</button>
                            ` : ''}
                            <button class="btn btn-outline" style="padding: 0.4rem 0.6rem; font-size: 0.75rem; background: #10A0D1; color: white; border-color: #10A0D1; border: none; border-radius: 6px;" onclick="event.stopPropagation(); DashboardComponent.deleteClientAppointment('${apt._id}')" title="Elimina">✕</button>
                        </div>
                    </div>
                </div>
            `;
        }).join('');

        // Setup custom scrollbar
        const track = listDiv.parentElement.querySelector('.custom-scrollbar-track');
        const thumb = track?.querySelector('.custom-scrollbar-thumb');

        if (track && thumb) {
            const updateScrollbar = () => {
                const scrollRatio = listDiv.clientHeight / listDiv.scrollHeight;
                const thumbHeight = Math.max(scrollRatio * listDiv.clientHeight, 30); // Min height 30px
                const scrollPercent = listDiv.scrollTop / (listDiv.scrollHeight - listDiv.clientHeight);
                const thumbTop = scrollPercent * (listDiv.clientHeight - thumbHeight);

                thumb.style.height = `${thumbHeight}px`;
                thumb.style.transform = `translateY(${thumbTop}px)`;

                // Hide scrollbar completely if content is not scrollable (use visibility instead of display)
                if (scrollRatio >= 1) {
                    track.style.visibility = 'hidden';
                } else {
                    track.style.visibility = 'visible';
                }
            };

            // Initial calculation
            setTimeout(updateScrollbar, 100);

            if (!listDiv._scrollbarInitialized) {
                listDiv._scrollbarInitialized = true;

                // Sync on scroll
                listDiv.addEventListener('scroll', () => {
                    window.requestAnimationFrame(updateScrollbar);
                });

                // Update on window resize
                window.addEventListener('resize', updateScrollbar);

                // Drag logic
                const onMouseMove = (e) => {
                    const scrollRatio = listDiv.clientHeight / listDiv.scrollHeight;
                    const thumbHeight = Math.max(scrollRatio * listDiv.clientHeight, 30);
                    const scrollableDistance = listDiv.scrollHeight - listDiv.clientHeight;
                    const trackScrollableDistance = listDiv.clientHeight - thumbHeight;

                    if (trackScrollableDistance <= 0) return;

                    const multiplier = scrollableDistance / trackScrollableDistance;
                    const deltaY = e.clientY - thumb._startY;
                    listDiv.scrollTop = thumb._startScrollTop + (deltaY * multiplier);
                };

                const onMouseUp = () => {
                    document.body.style.userSelect = '';
                    thumb.style.opacity = '1';
                    document.removeEventListener('mousemove', onMouseMove);
                    document.removeEventListener('mouseup', onMouseUp);
                };

                thumb.addEventListener('mousedown', (e) => {
                    thumb._startY = e.clientY;
                    thumb._startScrollTop = listDiv.scrollTop;
                    document.body.style.userSelect = 'none';
                    thumb.style.opacity = '0.8';

                    document.addEventListener('mousemove', onMouseMove);
                    document.addEventListener('mouseup', onMouseUp);
                });
            }

            // Show scrollbar after animation completes (2.5s delay)
            setTimeout(() => {
                track.classList.add('scrollbar-visible');
                updateScrollbar(); // Ensure position is correct when showing
            }, 2000); // Reduced from 2.5s to 2s
        }
    },

    async completeClientAppointment(appointmentId) {
        try {
            const response = await fetch(`/api/appointments/${appointmentId}/status`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: 'completed' })
            });

            if (response.ok) {
                Utils.showAlert('Allenamento completato!', 'success');

                // Smooth UI update - update only the specific appointment
                const aptElement = document.getElementById(`client-apt-${appointmentId}`);
                if (aptElement) {
                    // Add smooth transition animation
                    aptElement.style.transition = 'all 0.5s cubic-bezier(0.4, 0.0, 0.2, 1)';

                    // Update border color to green
                    aptElement.style.borderLeft = '4px solid #4CAF50';

                    // Remove the complete button with fade-out animation
                    const completeBtn = aptElement.querySelector('button[onclick*="completeClientAppointment"]');
                    if (completeBtn) {
                        completeBtn.style.transition = 'opacity 0.3s ease-out, transform 0.3s ease-out';
                        completeBtn.style.opacity = '0';
                        completeBtn.style.transform = 'scale(0.8)';
                        setTimeout(() => completeBtn.remove(), 300);
                    }
                }

                // Reload data in background and update map
                const appointments = await API.getAppointments();
                this.renderClientAppointmentsMap(appointments);

                // Update monthly stats
                const thisMonth = new Date().getMonth();
                const thisYear = new Date().getFullYear();
                const logs = await API.getWorkoutHistory();

                // Count completed workout logs
                const thisMonthLogs = logs.filter(log => {
                    const logDate = new Date(log.date);
                    return logDate.getMonth() === thisMonth && logDate.getFullYear() === thisYear;
                });

                // Count completed appointments
                const completedAppointments = appointments.filter(apt => {
                    const aptDate = new Date(apt.date);
                    return aptDate.getMonth() === thisMonth &&
                        aptDate.getFullYear() === thisYear &&
                        apt.status === 'completed';
                });

                // Total workouts this month = logs + completed appointments
                const totalWorkouts = thisMonthLogs.length + completedAppointments.length;
                document.getElementById('workouts-count').textContent = totalWorkouts || '0';

                // Update weekly chart
                this.createWeeklyChart(logs, appointments);
            } else {
                Utils.showAlert('Errore nel completare l\'allenamento', 'error');
            }
        } catch (error) {
            console.error('Error completing appointment:', error);
            Utils.showAlert('Errore nel completare l\'allenamento', 'error');
        }
    },

    async deleteClientAppointment(appointmentId) {
        const confirmed = await Utils.showConfirm(
            'Sei sicuro di voler eliminare questo allenamento?',
            'Elimina Allenamento'
        );

        if (!confirmed) return;

        try {
            const response = await fetch(`/api/appointments/${appointmentId}`, {
                method: 'DELETE'
            });

            if (response.ok) {
                Utils.showAlert('Allenamento eliminato', 'success');

                // Smooth removal animation
                const aptElement = document.getElementById(`client-apt-${appointmentId}`);
                if (aptElement) {
                    aptElement.style.transition = 'all 0.4s ease-out';
                    aptElement.style.opacity = '0';
                    aptElement.style.transform = 'translateX(-20px)';
                    aptElement.style.marginBottom = '0';
                    aptElement.style.maxHeight = aptElement.offsetHeight + 'px';

                    // Force reflow
                    aptElement.offsetHeight;

                    aptElement.style.maxHeight = '0';
                    aptElement.style.padding = '0';

                    setTimeout(() => {
                        aptElement.remove();

                        // Check if list is now empty
                        const listDiv = document.getElementById('client-appointments-list');
                        if (listDiv && listDiv.children.length === 0) {
                            listDiv.innerHTML = '<p style="color: var(--gray);">Nessun allenamento programmato</p>';
                        }
                    }, 400);
                }

                // Reload data in background and update map
                const appointments = await API.getAppointments();
                this.renderClientAppointmentsMap(appointments);
            } else {
                Utils.showAlert('Errore nell\'eliminazione', 'error');
            }
        } catch (error) {
            console.error('Error deleting appointment:', error);
            Utils.showAlert('Errore nell\'eliminazione', 'error');
        }
    },

    openGoogleMaps(lat, lng) {
        // Open Google Maps with the location
        // On mobile, this opens the Google Maps app
        // On desktop, this opens Google Maps in the browser
        const url = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
        window.open(url, '_blank');
    }
};
