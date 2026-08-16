/**
 * pharmacyMapHelper.js
 * Handles Google Maps (with Leaflet/OSM fallback) for Pharmacy Picker and Viewer modes.
 */

window.PharmacyMapHelper = (function () {
    let googleMapsLoaded = false;
    let googleMapsLoadingPromise = null;

    // Helper to load external CSS dynamically
    function loadCSS(url) {
        if (document.querySelector(`link[href="${url}"]`)) return;
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = url;
        document.head.appendChild(link);
    }

    // Helper to load external JS dynamically
    function loadScript(url) {
        return new Promise((resolve, reject) => {
            if (document.querySelector(`script[src="${url}"]`)) {
                resolve();
                return;
            }
            const script = document.createElement('script');
            script.src = url;
            script.async = true;
            script.onload = resolve;
            script.onerror = reject;
            document.head.appendChild(script);
        });
    }

    // Load Google Maps JS API
    function loadGoogleMaps(apiKey) {
        if (window.google && window.google.maps) {
            return Promise.resolve();
        }
        if (googleMapsLoadingPromise) {
            return googleMapsLoadingPromise;
        }
        if (!apiKey) {
            return Promise.reject(new Error('MISSING_KEY'));
        }

        const url = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places`;
        googleMapsLoadingPromise = loadScript(url).then(() => {
            googleMapsLoaded = true;
        });
        return googleMapsLoadingPromise;
    }

    // Load Leaflet Fallback
    function loadLeaflet() {
        loadCSS('https://unpkg.com/leaflet@1.9.4/dist/leaflet.css');
        return loadScript('https://unpkg.com/leaflet@1.9.4/dist/leaflet.js');
    }

    // Initialize Map Picker (interactive map for registration & edit)
    async function initPicker(options) {
        const {
            containerId,
            latInputId,
            lngInputId,
            locateBtnId,
            apiKey,
            initialLat,
            initialLng
        } = options;

        const container = document.getElementById(containerId);
        if (!container) return null;

        const latInput = document.getElementById(latInputId);
        const lngInput = document.getElementById(lngInputId);
        const locateBtn = document.getElementById(locateBtnId);

        // Gaza defaults if none set
        const defaultLat = initialLat && !isNaN(initialLat) ? parseFloat(initialLat) : 31.509;
        const defaultLng = initialLng && !isNaN(initialLng) ? parseFloat(initialLng) : 34.463;

        const updateInputs = (lat, lng) => {
            if (latInput) latInput.value = lat.toFixed(6);
            if (lngInput) lngInput.value = lng.toFixed(6);
        };

        // Try Google Maps first
        let mapEngine = 'google';
        if (apiKey) {
            try {
                await loadGoogleMaps(apiKey);
            } catch (err) {
                console.warn('Google Maps API failed to load, falling back to Leaflet/OSM:', err);
                mapEngine = 'leaflet';
            }
        } else {
            mapEngine = 'leaflet';
        }

        if (mapEngine === 'google' && window.google && window.google.maps) {
            // Render with Google Maps
            container.style.height = '380px';
            container.style.minHeight = '380px';
            container.style.borderRadius = '12px';

            const map = new google.maps.Map(container, {
                center: { lat: defaultLat, lng: defaultLng },
                zoom: 14,
                mapTypeControl: false,
                streetViewControl: false
            });

            const marker = new google.maps.Marker({
                position: { lat: defaultLat, lng: defaultLng },
                map: map,
                draggable: true,
                title: 'موقع الصيدلية'
            });

            if (initialLat && initialLng) {
                updateInputs(defaultLat, defaultLng);
            }

            // Click map to reposition marker
            map.addListener('click', (e) => {
                const lat = e.latLng.lat();
                const lng = e.latLng.lng();
                marker.setPosition({ lat, lng });
                updateInputs(lat, lng);
            });

            // Drag marker
            marker.addListener('dragend', (e) => {
                const lat = e.latLng.lat();
                const lng = e.latLng.lng();
                updateInputs(lat, lng);
            });

            // Locate button
            if (locateBtn) {
                locateBtn.addEventListener('click', () => {
                    if (navigator.geolocation) {
                        locateBtn.disabled = true;
                        locateBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> جاري تحديد الموقع...';
                        navigator.geolocation.getCurrentPosition(
                            (pos) => {
                                const lat = pos.coords.latitude;
                                const lng = pos.coords.longitude;
                                const posObj = { lat, lng };
                                map.setCenter(posObj);
                                map.setZoom(16);
                                marker.setPosition(posObj);
                                updateInputs(lat, lng);
                                locateBtn.disabled = false;
                                locateBtn.innerHTML = '<i class="fa-solid fa-location-crosshairs me-1"></i> استخدام موقعي الحالي';
                            },
                            (err) => {
                                alert('تعذر الحصول على موقعك الحالي. يرجى التأكد من تفعيل صلاحيات الموقع.');
                                locateBtn.disabled = false;
                                locateBtn.innerHTML = '<i class="fa-solid fa-location-crosshairs me-1"></i> استخدام موقعي الحالي';
                            }
                        );
                    }
                });
            }

            return { map, marker, engine: 'google' };
        } else {
            // Render with Leaflet
            try {
                await loadLeaflet();
                container.style.height = '380px';
                container.style.minHeight = '380px';
                container.style.borderRadius = '12px';
                container.style.zIndex = '1';

                if (container._leaflet_id) {
                    container.innerHTML = '';
                }

                const map = L.map(container).setView([defaultLat, defaultLng], 14);

                L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                    maxZoom: 19,
                    attribution: '© OpenStreetMap'
                }).addTo(map);

                const marker = L.marker([defaultLat, defaultLng], { draggable: true }).addTo(map);

                if (initialLat && initialLng) {
                    updateInputs(defaultLat, defaultLng);
                }

                map.on('click', (e) => {
                    const lat = e.latlng.lat;
                    const lng = e.latlng.lng;
                    marker.setLatLng([lat, lng]);
                    updateInputs(lat, lng);
                });

                marker.on('dragend', (e) => {
                    const lat = e.target.getLatLng().lat;
                    const lng = e.target.getLatLng().lng;
                    updateInputs(lat, lng);
                });

                if (locateBtn) {
                    locateBtn.addEventListener('click', () => {
                        if (navigator.geolocation) {
                            locateBtn.disabled = true;
                            locateBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> جاري تحديد الموقع...';
                            navigator.geolocation.getCurrentPosition(
                                (pos) => {
                                    const lat = pos.coords.latitude;
                                    const lng = pos.coords.longitude;
                                    map.setView([lat, lng], 16);
                                    marker.setLatLng([lat, lng]);
                                    updateInputs(lat, lng);
                                    locateBtn.disabled = false;
                                    locateBtn.innerHTML = '<i class="fa-solid fa-location-crosshairs me-1"></i> استخدام موقعي الحالي';
                                },
                                (err) => {
                                    alert('تعذر الحصول على موقعك الحالي. يرجى التأكد من تفعيل صلاحيات الموقع.');
                                    locateBtn.disabled = false;
                                    locateBtn.innerHTML = '<i class="fa-solid fa-location-crosshairs me-1"></i> استخدام موقعي الحالي';
                                }
                            );
                        }
                    });
                }

                // Show notice if Google key was missing
                if (!apiKey && !document.getElementById(`${containerId}_notice`)) {
                    const notice = document.createElement('small');
                    notice.id = `${containerId}_notice`;
                    notice.className = 'text-muted d-block mt-1';
                    notice.style.fontSize = '12px';
                    notice.innerHTML = '<i class="fa-solid fa-info-circle me-1"></i> ملاحظة للمطور: أضف <code>GOOGLE_MAPS_API_KEY</code> في ملف <code>.env</code> لاستخدام Google Maps مباشرة.';
                    container.parentNode.appendChild(notice);
                }

                setTimeout(() => { map.invalidateSize(); }, 250);
                return { map, marker, engine: 'leaflet' };
            } catch (err) {
                console.error('Error loading Leaflet map:', err);
                return null;
            }
        }
    }

    // Initialize Map Viewer (read-only for pharmacy profile)
    async function initViewer(options) {
        const { containerId, lat, lng, apiKey } = options;
        const container = document.getElementById(containerId);
        if (!container) return null;

        const latitude = parseFloat(lat);
        const longitude = parseFloat(lng);

        if (isNaN(latitude) || isNaN(longitude)) {
            container.innerHTML = `
                <div class="p-3 text-center text-muted" style="background:#f8fafc; border-radius:12px;">
                    <i class="fa-solid fa-location-dot fa-2x mb-2 text-warning"></i>
                    <p class="mb-0 fw-bold">لم يتم تحديد موقع هذه الصيدلية بعد.</p>
                </div>
            `;
            return null;
        }

        let mapEngine = 'google';
        if (apiKey) {
            try {
                await loadGoogleMaps(apiKey);
            } catch (err) {
                mapEngine = 'leaflet';
            }
        } else {
            mapEngine = 'leaflet';
        }

        if (mapEngine === 'google' && window.google && window.google.maps) {
            container.style.height = '240px';
            container.style.borderRadius = '12px';
            const map = new google.maps.Map(container, {
                center: { lat: latitude, lng: longitude },
                zoom: 15,
                mapTypeControl: false,
                streetViewControl: false,
                zoomControl: true
            });
            const marker = new google.maps.Marker({
                position: { lat: latitude, lng: longitude },
                map: map,
                title: 'موقع الصيدلية'
            });
            return { map, marker, engine: 'google' };
        } else {
            try {
                await loadLeaflet();
                container.style.height = '240px';
                container.style.borderRadius = '12px';
                container.style.zIndex = '1';

                const map = L.map(container, { dragging: true, touchZoom: true, scrollWheelZoom: false }).setView([latitude, longitude], 15);
                L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                    maxZoom: 19,
                    attribution: '© OpenStreetMap'
                }).addTo(map);
                const marker = L.marker([latitude, longitude]).addTo(map);
                setTimeout(() => { map.invalidateSize(); }, 250);
                return { map, marker, engine: 'leaflet' };
            } catch (err) {
                console.error('Error rendering map viewer:', err);
                return null;
            }
        }
    }

    return {
        initPicker: initPicker,
        initViewer: initViewer
    };
})();
