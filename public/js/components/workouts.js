// Workouts Component
window.WorkoutsComponent = {
    currentView: 'active',
    activeWorkout: null,
    restTimer: null,
    restTimeLeft: 90,

    async render(container) {
        container.innerHTML = `
            <div style="display: flex; gap: 1rem; margin-bottom: 1.5rem; margin-top: 1rem; justify-content: center; align-items: center;">
                <button class="btn btn-primary tab-btn" data-view="active">Schede Attive</button>
                <button class="btn btn-outline tab-btn" data-view="history">Storico</button>
                <button class="btn btn-outline tab-btn" data-view="progress">Progressi</button>
            </div>
            <div id="workout-content"></div>
        `;

        // Tab buttons
        container.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                container.querySelectorAll('.tab-btn').forEach(b => {
                    b.classList.remove('btn-primary');
                    b.classList.add('btn-outline');
                });
                btn.classList.add('btn-primary');
                btn.classList.remove('btn-outline');
                this.currentView = btn.getAttribute('data-view');
                this.loadView();
            });
        });

        this.loadView();
    },

    async loadView() {
        const contentDiv = document.getElementById('workout-content');
        if (!contentDiv) return;

        contentDiv.innerHTML = '<div class="spinner"></div>';

        switch (this.currentView) {
            case 'active':
                await this.renderActivePlans(contentDiv);
                break;
            case 'history':
                await this.renderHistory(contentDiv);
                break;
            case 'progress':
                await this.renderProgress(contentDiv);
                break;
        }
    },

    async renderActivePlans(container) {
        try {
            const plans = await API.getWorkoutPlans();

            if (plans.length === 0) {
                container.innerHTML = '<p style="color: var(--gray);">Nessuna scheda assegnata.</p>';
                return;
            }

            container.innerHTML = plans.map(plan => `
                <div class="card" style="margin-bottom: 1rem;">
                    <div style="display: flex; justify-content: space-between; align-items: start;">
                        <div style="flex: 1;">
                            <h4>${plan.name}</h4>
                            <p style="color: var(--gray); font-size: 0.9rem; margin: 0.5rem 0;">
                                ${plan.description || 'Nessuna descrizione'}
                            </p>
                            <p style="font-size: 0.85rem; color: var(--gray);">
                                Coach: ${plan.coach.name} | ${plan.exercises.length} esercizi
                            </p>
                        </div>
                        <div style="display: flex; gap: 0.5rem;">
                            <button class="btn btn-outline" onclick="API.exportPlanToPDF(${JSON.stringify(plan).replace(/"/g, '&quot;')})">
                                PDF
                            </button>
                            <button class="btn btn-primary" onclick="WorkoutsComponent.startWorkout('${plan._id}')">
                                Inizia Allenamento
                            </button>
                        </div>
                    </div>
                    <div style="margin-top: 1rem;">
                        ${plan.exercises.map((ex, i) => `
                            <div style="padding: 0.5rem; background: var(--light); border-radius: 4px; margin-bottom: 0.5rem;">
                                <strong>${i + 1}. ${ex.name}</strong> - ${ex.sets}x${ex.reps} @ ${ex.weight}kg${ex.restTime ? ` |  ${ex.restTime}s riposo` : ''}
                                ${ex.notes ? `<br><small style="color: var(--gray);">${ex.notes}</small>` : ''}
                            </div>
                        `).join('')}
                    </div>
                </div>
            `).join('');
        } catch (error) {
            console.error('Error loading plans:', error);
            container.innerHTML = '<p class="alert alert-error">Errore nel caricamento delle schede.</p>';
        }
    },

    async startWorkout(planId) {
        try {
            const plans = await API.getWorkoutPlans();
            const plan = plans.find(p => p._id === planId);
            if (!plan) return;

            this.activeWorkout = {
                planId: plan._id,
                planName: plan.name,
                exercises: plan.exercises.map(ex => ({
                    name: ex.name,
                    targetSets: ex.sets,
                    targetReps: ex.reps,
                    targetWeight: ex.weight,
                    restTime: ex.restTime || 90,
                    notes: ex.notes,
                    completedSets: []
                })),
                currentExerciseIndex: 0,
                currentSetIndex: 0,
                startTime: new Date()
            };

            this.renderWorkoutTracker();
        } catch (error) {
            console.error('Error' + error);
        }
    },

    renderWorkoutTracker() {
        const container = document.getElementById('workout-content');
        if (!container || !this.activeWorkout) return;

        const workout = this.activeWorkout;
        const currentEx = workout.exercises[workout.currentExerciseIndex];
        const isResting = this.restTimer !== null;

        // Calculate progress
        const totalSets = workout.exercises.reduce((sum, ex) => sum + ex.targetSets, 0);
        const completedSets = workout.exercises.reduce((sum, ex) => sum + ex.completedSets.length, 0);
        const progressPercent = Math.round((completedSets / totalSets) * 100);

        container.innerHTML = `
            <div class="card">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem;">
                    <div>
                        <h3>${workout.planName}</h3>
                        <p style="color: var(--gray); margin-top: 0.5rem;">
                            Esercizio ${workout.currentExerciseIndex + 1} di ${workout.exercises.length}
                        </p>
                    </div>
                    <button class="btn btn-outline" style="color: #dc3545; border-color: #dc3545;" onclick="WorkoutsComponent.cancelWorkout()">
                        Annulla
                    </button>
                </div>

                <!-- Progress Bar -->
                <div style="background: var(--light); border-radius: 8px; height: 12px; overflow: hidden; margin-bottom: 1.5rem;">
                    <div style="background: linear-gradient(90deg, var(--primary), var(--secondary)); height: 100%; width: ${progressPercent}%; transition: width 0.3s;"></div>
                </div>
                <p style="text-align: center; color: var(--gray); margin-bottom: 2rem;">
                    Progresso: ${completedSets}/${totalSets} serie completate (${progressPercent}%)
                </p>

                <!-- Current Exercise Card -->
                <div class="card" style="background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%); border: 2px solid var(--primary); margin-bottom: 1.5rem;">
                    <h2 style="margin-bottom: 0.5rem;">${currentEx.name}</h2>
                    <p style="font-size: 1.2rem; color: var(--dark); margin: 0.5rem 0;">
                        <strong>Serie ${workout.currentSetIndex + 1}/${currentEx.targetSets}</strong>
                    </p>
                    <p style="color: var(--gray); margin: 0.5rem 0;">
                        Target: ${currentEx.targetReps} reps @ ${currentEx.targetWeight}kg
                    </p>
                    ${currentEx.notes ? `<p style="font-size: 0.9rem; color: var(--primary); background: white; padding: 0.75rem; border-radius: 6px; margin-top: 1rem;">
                        ${currentEx.notes}
                    </p>` : ''}
                </div>

                ${isResting ? `
                    <!-- Rest Timer -->
                    <div class="card" style="text-align: center; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 2rem;">
                        <h3 style="color: white; margin-bottom: 1rem;">Riposo</h3>
                        <div id="timer-display" style="font-size: 4rem; font-weight: 700; margin: 1rem 0;">
                            ${this.restTimeLeft}
                        </div>
                        <p style="font-size: 1.1rem; opacity: 0.9;">Preparati per la prossima serie...</p>
                        <button class="btn" style="background: white; color: var(--primary); margin-top: 1.5rem;" onclick="WorkoutsComponent.skipRest()">
                            Salta Riposo →
                        </button>
                    </div>
                ` : `
                    <!-- Log Set Form -->
                    <div class="card" style="background: var(--light);">
                        <h4 style="margin-bottom: 1rem;">Registra Serie ${workout.currentSetIndex + 1}</h4>
                        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
                            <div class="form-group">
                                <label class="form-label">Reps Completate</label>
                                <input type="number" id="set-reps" class="form-input" value="${currentEx.targetReps}" min="1" style="font-size: 1.2rem; text-align: center;">
                            </div>
                            <div class="form-group">
                                <label class="form-label">Peso Utilizzato (kg)</label>
                                <input type="number" id="set-weight" class="form-input" value="${currentEx.targetWeight}" min="0" step="0.5" style="font-size: 1.2rem; text-align: center;">
                            </div>
                        </div>
                        <button class="btn btn-primary" style="width: 100%; margin-top: 1rem; font-size: 1.1rem;" onclick="WorkoutsComponent.completeSet()">
                            Serie Completata
                        </button>
                    </div>
                `}

                <!-- Completed Sets Summary -->
                ${currentEx.completedSets.length > 0 ? `
                    <div class="card" style="margin-top: 1.5rem;">
                        <h4>Serie Completate di ${currentEx.name}</h4>
                        <div style="margin-top: 1rem;">
                            ${currentEx.completedSets.map((set, i) => `
                                <div style="display: flex; justify-content: space-between; padding: 0.75rem; background: var(--light); border-radius: 6px; margin-bottom: 0.5rem;">
                                    <span><strong>Serie ${i + 1}</strong></span>
                                    <span>${set.reps} reps × ${set.weight}kg</span>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                ` : ''}

                <!-- All Exercises Summary -->
                <div class="card" style="margin-top: 1.5rem;">
                    <h4>Panoramica Esercizi</h4>
                    <div style="margin-top: 1rem;">
                        ${workout.exercises.map((ex, i) => `
                            <div style="display: flex; justify-content: space-between; align-items: center; padding: 0.75rem; background: ${i === workout.currentExerciseIndex ? 'var(--primary)' : 'var(--light)'}; color: ${i === workout.currentExerciseIndex ? 'white' : 'var(--dark)'}; border-radius: 6px; margin-bottom: 0.5rem;">
                                <span><strong>${ex.name}</strong></span>
                                <span>${ex.completedSets.length}/${ex.targetSets} serie</span>
                            </div>
                        `).join('')}
                    </div>
                </div>
            </div>
        `;
    },

    completeSet() {
        // Safety check
        if (!this.activeWorkout) {
            console.log('Nessun workout attivo');
            return;
        }

        const reps = parseInt(document.getElementById('set-reps').value);
        const weight = parseFloat(document.getElementById('set-weight').value);

        if (!reps || reps < 1) {
            Utils.showAlert('Inserisci un numero valido di reps', 'error');
            return;
        }

        const workout = this.activeWorkout;
        const currentEx = workout.exercises[workout.currentExerciseIndex];

        // Add completed set
        currentEx.completedSets.push({ reps, weight });

        // DEBUG LOGGING
        console.log('=== SERIE COMPLETATA ===');
        console.log(`Esercizio: ${currentEx.name}`);
        console.log(`Serie completate finora: ${currentEx.completedSets.length}`);
        console.log(`Serie target totali: ${currentEx.targetSets}`);
        console.log(`È l'ultima serie? ${currentEx.completedSets.length >= currentEx.targetSets}`);

        // Check if this was the LAST set of the current exercise
        if (currentEx.completedSets.length >= currentEx.targetSets) {
            // All sets of this exercise are done
            console.log(`ESERCIZIO COMPLETATO: ${currentEx.name}`);

            // Move to next exercise
            workout.currentExerciseIndex++;
            workout.currentSetIndex = 0;

            // Check if workout is complete
            if (workout.currentExerciseIndex >= workout.exercises.length) {
                console.log('WORKOUT COMPLETATO!');
                this.finishWorkout();
                return;
            }

            // Exercise change - NO rest timer, just move to next
            Utils.showAlert(`${currentEx.name} completato! Prossimo: ${workout.exercises[workout.currentExerciseIndex].name}`, 'success');
            this.renderWorkoutTracker();
        } else {
            // More sets remaining in THIS exercise - START REST TIMER IMMEDIATELY
            console.log(`AVVIO TIMER RIPOSO (Serie ${currentEx.completedSets.length}/${currentEx.targetSets})`);
            workout.currentSetIndex++;
            this.startRestTimer(currentEx.restTime || 90);
        }
        console.log('========================');
    },

    startRestTimer(duration = 90) {
        console.log('startRestTimer chiamato');

        // Reset timer if already running
        if (this.restTimer) {
            console.log('Timer già esistente, clearing...');
            clearInterval(this.restTimer);
        }

        this.restTimeLeft = duration;

        // Set timer to placeholder value FIRST so renderWorkoutTracker knows we're resting
        this.restTimer = true; // Placeholder, will be replaced by setInterval

        // NOW render with timer visible
        this.renderWorkoutTracker();

        console.log('Timer UI dovrebbe essere visibile ora');

        // Start actual countdown
        this.restTimer = setInterval(() => {
            this.restTimeLeft--;

            const timerDisplay = document.getElementById('timer-display');
            if (timerDisplay) {
                timerDisplay.textContent = this.restTimeLeft;
            }

            if (this.restTimeLeft <= 0) {
                this.skipRest();
            }
        }, 1000);

        console.log('Timer countdown avviato');
    },

    skipRest() {
        if (this.restTimer) {
            clearInterval(this.restTimer);
            this.restTimer = null;
        }
        this.renderWorkoutTracker();
    },

    async cancelWorkout() {
        if (this.restTimer) {
            clearInterval(this.restTimer);
            this.restTimer = null;
        }

        const confirmed = await Utils.showConfirm(
            'Sei sicuro di voler annullare l\'allenamento? Il progresso andrà perso.',
            'Annulla Allenamento'
        );

        if (confirmed) {
            this.activeWorkout = null;
            this.loadView();
        }
    },

    async finishWorkout() {
        if (this.restTimer) {
            clearInterval(this.restTimer);
            this.restTimer = null;
        }

        const workout = this.activeWorkout;

        // Prepare data for API
        const exercises = workout.exercises.map(ex => ({
            name: ex.name,
            sets: ex.completedSets
        }));

        try {
            await API.logWorkout(workout.planId, exercises);

            Utils.showAlert('Allenamento completato con successo!', 'success');

            // Clear workout BEFORE rendering to prevent clicks
            this.activeWorkout = null;
            this.loadView();
        } catch (error) {
            console.error('Error saving workout:', error);
            Utils.showAlert('Errore nel salvare l\'allenamento', 'error');
        }
    },

    async renderHistory(container) {
        try {
            const logs = await API.getWorkoutHistory();

            if (logs.length === 0) {
                container.innerHTML = '<p style="color: var(--gray);">Nessun allenamento registrato ancora.</p>';
                return;
            }

            // Add filter buttons
            container.innerHTML = `
                <div style="display: flex; gap: 0.5rem; margin-bottom: 1.5rem; flex-wrap: wrap; justify-content: center;">
                    <button class="btn btn-primary history-filter-btn" data-filter="all">Tutto</button>
                    <button class="btn btn-outline history-filter-btn" data-filter="week">Ultima Settimana</button>
                    <button class="btn btn-outline history-filter-btn" data-filter="month">Ultimo Mese</button>
                    <button class="btn btn-outline history-filter-btn" data-filter="3months">Ultimi 3 Mesi</button>
                </div>
                <div id="history-list"></div>
            `;

            // Filter button handlers
            const buttons = container.querySelectorAll('.history-filter-btn');
            buttons.forEach(btn => {
                btn.addEventListener('click', () => {
                    // Update button styles
                    buttons.forEach(b => {
                        b.classList.remove('btn-primary');
                        b.classList.add('btn-outline');
                    });
                    btn.classList.add('btn-primary');
                    btn.classList.remove('btn-outline');

                    // Filter and render
                    const filter = btn.getAttribute('data-filter');
                    this.renderFilteredHistory(logs, filter);
                });
            });

            // Initial render with all logs
            this.renderFilteredHistory(logs, 'all');
        } catch (error) {
            console.error('Error loading history:', error);
            container.innerHTML = '<p class="alert alert-error">Errore nel caricamento dello storico.</p>';
        }
    },

    renderFilteredHistory(logs, filter) {
        const historyList = document.getElementById('history-list');
        if (!historyList) return;

        // Apply date filter
        const now = new Date();
        let filteredLogs = logs;

        if (filter === 'week') {
            const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            filteredLogs = logs.filter(log => new Date(log.date) >= weekAgo);
        } else if (filter === 'month') {
            const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
            filteredLogs = logs.filter(log => new Date(log.date) >= monthAgo);
        } else if (filter === '3months') {
            const threeMonthsAgo = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
            filteredLogs = logs.filter(log => new Date(log.date) >= threeMonthsAgo);
        }

        if (filteredLogs.length === 0) {
            historyList.innerHTML = '<p style="color: var(--gray);">Nessun allenamento trovato per questo periodo.</p>';
            return;
        }

        historyList.innerHTML = filteredLogs.slice(0, 50).map(log => `
            <div class="card" style="margin-bottom: 1rem;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
                    <h4>${Utils.formatDate(log.date)}</h4>
                    ${log.plan ? `<span class="badge badge-primary">${log.plan.name}</span>` : ''}
                </div>
                ${log.exercises.map(ex => `
                    <div style="background: var(--light); padding: 1rem; margin-bottom: 0.5rem; border-radius: 8px;">
                        <strong>${ex.name}</strong>
                        <div style="display: flex; gap: 0.5rem; flex-wrap: wrap; margin-top: 0.5rem;">
                            ${ex.sets.map((set, idx) => `
                                <span style="background: white; padding: 4px 12px; border-radius: 4px; font-size: 0.9rem;">
                                    Set ${idx + 1}: ${set.reps} × ${set.weight}kg
                                </span>
                            `).join('')}
                        </div>
                    </div>
                `).join('')}
            </div>
        `).join('');
    },

    async renderProgress(container) {
        try {
            const logs = await API.getWorkoutHistory();

            if (logs.length === 0) {
                container.innerHTML = '<p style="color: var(--gray);">Nessun dato disponibile per i grafici.</p>';
                return;
            }

            // Group exercises by name
            const exerciseData = {};
            logs.forEach(log => {
                log.exercises.forEach(ex => {
                    if (!exerciseData[ex.name]) {
                        exerciseData[ex.name] = [];
                    }
                    const maxWeight = Math.max(...ex.sets.map(s => s.weight));
                    exerciseData[ex.name].push({
                        date: new Date(log.date),
                        weight: maxWeight
                    });
                });
            });

            container.innerHTML = '<h3 style="margin-bottom: 1.5rem; padding-left: 0.5rem;">Progressi per Esercizio</h3>';

            Object.keys(exerciseData).forEach(exerciseName => {
                const chartId = `chart-${exerciseName.replace(/\s/g, '-')}`;
                const chartCard = Utils.createElement(`
                    <div class="card" style="margin-bottom: 1.5rem;">
                        <h4>${exerciseName}</h4>
                        <div id="${chartId}" style="height: 300px; margin-top: 1rem;"></div>
                    </div>
                `);
                container.appendChild(chartCard);

                setTimeout(() => {
                    const data = exerciseData[exerciseName].sort((a, b) => a.date - b.date);
                    const ctx = document.getElementById(chartId);
                    if (ctx) {
                        // Calculate dynamic min for tighter Y-axis
                        const weights = data.map(d => d.weight);
                        const minWeight = Math.min(...weights);
                        const maxWeight = Math.max(...weights);
                        const range = maxWeight - minWeight;

                        // Handle case where all values are the same (range = 0)
                        const padding = range > 0 ? range * 0.03 : 5; // 3% or minimum 5kg padding
                        const yMin = Math.max(0, minWeight - padding);
                        const yMax = maxWeight + padding;

                        const options = {
                            series: [{
                                name: 'Peso Massimo (kg)',
                                data: weights
                            }],
                            chart: {
                                type: 'area',
                                height: 300,
                                toolbar: {
                                    show: true,
                                    tools: {
                                        download: false,
                                        selection: false,
                                        zoom: true,
                                        zoomin: false,
                                        zoomout: false,
                                        pan: false,
                                        reset: true  // Show reset zoom button
                                    }
                                },
                                animations: {
                                    enabled: true,
                                    easing: 'easeout',  // Slows down at the end
                                    speed: 1500  // 1.5 seconds - faster
                                }
                            },
                            stroke: {
                                curve: 'smooth',
                                width: 3
                            },
                            fill: {
                                type: 'gradient',
                                gradient: {
                                    shadeIntensity: 1,
                                    opacityFrom: 0.4,
                                    opacityTo: 0.1,
                                    stops: [0, 90, 100]
                                }
                            },
                            colors: ['#10A0D1'],
                            dataLabels: {
                                enabled: false
                            },
                            xaxis: {
                                categories: data.map(d => Utils.formatDate(d.date)),
                                labels: {
                                    style: {
                                        fontSize: '12px',
                                        fontFamily: 'inherit'
                                    }
                                }
                            },
                            yaxis: {
                                min: yMin,  // Dynamic min with tight padding
                                max: yMax,  // Dynamic max to handle flat data
                                title: {
                                    text: 'Peso (kg)',
                                    style: {
                                        fontSize: '12px',
                                        fontFamily: 'inherit'
                                    }
                                },
                                labels: {
                                    style: {
                                        fontSize: '12px',
                                        fontFamily: 'inherit'
                                    }
                                }
                            },
                            tooltip: {
                                theme: 'dark',
                                y: {
                                    formatter: (val) => `${val} kg`
                                }
                            },
                            markers: {
                                size: 5,
                                hover: {
                                    size: 7
                                }
                            }
                        };

                        new ApexCharts(ctx, options).render();
                    }
                }, 1);  // Start immediately
            });
        } catch (error) {
            console.error('Error loading progress:', error);
            container.innerHTML = '<p class="alert alert-error">Errore nel caricamento dei progressi.</p>';
        }
    }
};
