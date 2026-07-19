// Map Component (Gym Finder)
window.MapComponent = {
    map: null,

    async render(container) {
        container.innerHTML = `
            <div class="card">
                <h3>Trova Palestre Vicino a Te</h3>
                
                <!-- Search Controls -->
                <div style="display: flex; gap: 0.75rem; margin-top: 1rem; flex-wrap: wrap;">
                    <div style="flex: 1; min-width: 250px; display: flex; gap: 0.5rem;">
                        <input 
                            type="text" 
                            id="map-search-input" 
                            class="form-input" 
                            placeholder="Cerca via, città, paese..."
                            style="flex: 1;"
                        >
                        <button class="btn btn-primary" onclick="MapComponent.searchAddress()" style="white-space: nowrap;">
                            Cerca
                        </button>
                    </div>
                    <button class="btn btn-primary" onclick="MapComponent.useMyLocation()" style="white-space: nowrap;">
                        Usa la mia posizione
                    </button>
                </div>
                
                <div id="map-view" style="height: 620px; margin-top: 1rem; border-radius: 8px;"></div>
            </div>
        `;

        await this.initMap();
    },

    async initMap() {
        setTimeout(async () => {
            const mapDiv = document.getElementById('map-view');
            if (!mapDiv) return;

            this.map = L.map('map-view').setView([37.5516495,14.1283212], 8);

            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '© OpenStreetMap contributors'
            }).addTo(this.map);

            try {
                const gyms = await API.getGyms();

                gyms.forEach(gym => {
                    if (gym.location && gym.location.lat && gym.location.lng) {
                        // Create custom icon with SVG - same style as dashboard
                        const customIcon = L.divIcon({
                            html: `
                                <div class="custom-gym-marker">
                                    <!-- Separate shadow element -->
                                    <svg class="marker-shadow" width="20" height="4" viewBox="0 0 20 4" style="position: absolute; bottom: 0; left: 50%; transform: translateX(-50%);">
                                        <ellipse cx="10" cy="2" rx="10" ry="2" fill="rgba(0,0,0,0.3)"/>
                                    </svg>
                                    <!-- Marker icon element -->
                                    <svg class="marker-icon" width="27" height="40" viewBox="0 0 27 40" style="display: block;">
                                        <path d="M13.5,0 C6.044,0 0,6.044 0,13.5 C0,23.686 13.5,40 13.5,40 C13.5,40 27,23.686 27,13.5 C27,6.044 20.956,0 13.5,0 Z" fill="#10A0D1" stroke="white" stroke-width="1.5"/>
                                        <circle cx="13.5" cy="13.5" r="6" fill="white"/>
                                    </svg>
                                </div>
                            `,
                            className: 'custom-marker-wrapper',
                            iconSize: [27, 43],
                            iconAnchor: [13.5, 43],
                            popupAnchor: [0, -43]
                        });

                        const marker = L.marker([gym.location.lat, gym.location.lng], { icon: customIcon }).addTo(this.map);

                        marker.bindPopup(`
                            <div style="min-width: 200px;">
                                <h4 style="margin-bottom: 0.5rem;">${gym.name}</h4>
                                ${gym.rating ? `<div style="color: #FF8C00; margin-bottom: 0.5rem; font-weight: 600;">${gym.rating}/5</div>` : ''}
                                ${gym.location.address ? `<p style="font-size: 0.9rem; margin-bottom: 0.5rem;">${gym.location.address}</p>` : ''}
                                ${gym.openingHours ? `<p style="font-size: 0.85rem; color: var(--gray);">Orari: ${gym.openingHours.open} - ${gym.openingHours.close}</p>` : ''}
                            </div>
                        `);
                    }
                });

                // Add mock gyms if database is empty
                if (gyms.length === 0) {
                    const mockGyms = [
                        { name: 'FitZone Centro', lat: 41.9028, lng: 12.4964, rating: 4.5 },
                        { name: 'PowerGym', lat: 41.9100, lng: 12.5000, rating: 4.2 },
                        { name: 'Active Fitness', lat: 41.8950, lng: 12.4850, rating: 4.7 }
                    ];

                    mockGyms.forEach(gym => {
                        // Create custom icon with SVG - same style as dashboard
                        const customIcon = L.divIcon({
                            html: `
                                <div class="custom-gym-marker">
                                    <!-- Separate shadow element -->
                                    <svg class="marker-shadow" width="20" height="4" viewBox="0 0 20 4" style="position: absolute; bottom: 0; left: 50%; transform: translateX(-50%);">
                                        <ellipse cx="10" cy="2" rx="10" ry="2" fill="rgba(0,0,0,0.3)"/>
                                    </svg>
                                    <!-- Marker icon element -->
                                    <svg class="marker-icon" width="27" height="40" viewBox="0 0 27 40" style="display: block;">
                                        <path d="M13.5,0 C6.044,0 0,6.044 0,13.5 C0,23.686 13.5,40 13.5,40 C13.5,40 27,23.686 27,13.5 C27,6.044 20.956,0 13.5,0 Z" fill="#10A0D1" stroke="white" stroke-width="1.5"/>
                                        <circle cx="13.5" cy="13.5" r="6" fill="white"/>
                                    </svg>
                                </div>
                            `,
                            className: 'custom-marker-wrapper',
                            iconSize: [27, 43],
                            iconAnchor: [13.5, 43],
                            popupAnchor: [0, -43]
                        });

                        const marker = L.marker([gym.lat, gym.lng], { icon: customIcon }).addTo(this.map);
                        marker.bindPopup(`<strong>${gym.name}</strong><br>${gym.rating}/5`);
                    });
                }
            } catch (error) {
                console.error('Error loading gyms:', error);
            }
        }, 100);
    },

    async searchAddress() {
        const input = document.getElementById('map-search-input');
        const address = input.value.trim();

        if (!address) {
            Utils.showAlert('Inserisci un indirizzo da cercare', 'error');
            return;
        }

        try {
            // Use Nominatim (OpenStreetMap) geocoding API
            const response = await fetch(
                `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}&countrycodes=it&limit=1`
            );
            const results = await response.json();

            if (results.length === 0) {
                Utils.showAlert('Indirizzo non trovato', 'error');
                return;
            }

            const location = results[0];
            const lat = parseFloat(location.lat);
            const lon = parseFloat(location.lon);

            // Center map on found location
            this.map.setView([lat, lon], 14);

            // Add temporary marker
            L.marker([lat, lon])
                .addTo(this.map)
                .bindPopup(`${location.display_name}`)
                .openPopup();

            Utils.showAlert('Posizione trovata!', 'success');
        } catch (error) {
            console.error('Geocoding error:', error);
            Utils.showAlert('Errore nella ricerca dell\'indirizzo', 'error');
        }
    },

    useMyLocation() {
        if (!navigator.geolocation) {
            Utils.showAlert('Geolocalizzazione non supportata dal browser', 'error');
            return;
        }

        Utils.showAlert('Rilevamento posizione in corso...', 'info');

        navigator.geolocation.getCurrentPosition(
            (position) => {
                const lat = position.coords.latitude;
                const lon = position.coords.longitude;

                // Center map on user location
                this.map.setView([lat, lon], 14);

                // Add marker for user location
                L.marker([lat, lon])
                    .addTo(this.map)
                    .bindPopup('La tua posizione')
                    .openPopup();

                Utils.showAlert('Posizione rilevata!', 'success');
            },
            (error) => {
                console.error('Geolocation error:', error);
                let message = 'Errore nel rilevamento della posizione';

                if (error.code === 1) {
                    message = 'Permesso di geolocalizzazione negato';
                } else if (error.code === 2) {
                    message = 'Posizione non disponibile';
                } else if (error.code === 3) {
                    message = 'Timeout nel rilevamento posizione';
                }

                Utils.showAlert(message, 'error');
            },
            {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 0
            }
        );
    }
};
