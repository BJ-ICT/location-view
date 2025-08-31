let map;
let markers = [];
let locations = [];

// Initialize the application
async function init() {
    try {
        // Get Google Maps API key from backend
        const configResponse = await fetch('/api/config');
        const config = await configResponse.json();
        
        if (!config.hasGoogleMapsKey) {
            showError('Google Maps API key is not configured. Please contact the administrator.');
            return;
        }
        
        // Load Google Maps API
        await loadGoogleMapsAPI(config.googleMapsApiKey);
        
        // Initialize map
        initMap();
        
        // Load locations
        await loadLocations();
        
        // Setup form handler
        setupAddLocationForm();
        
    } catch (error) {
        console.error('Initialization error:', error);
        showError('Failed to initialize application. Please check your connection and try again.');
    }
}

// Load Google Maps API dynamically
function loadGoogleMapsAPI(apiKey) {
    return new Promise((resolve, reject) => {
        if (window.google && window.google.maps) {
            resolve();
            return;
        }
        
        const script = document.createElement('script');
        script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&callback=initializeGoogleMaps`;
        script.async = true;
        script.defer = true;
        
        window.initializeGoogleMaps = resolve;
        script.onerror = reject;
        
        document.head.appendChild(script);
    });
}

// Initialize Google Map
function initMap() {
    const mapOptions = {
        zoom: 10,
        center: { lat: 40.7128, lng: -74.0060 }, // Default to New York
        mapTypeId: 'roadmap',
        styles: [
            {
                featureType: 'all',
                elementType: 'geometry.fill',
                stylers: [{ weight: '2.00' }]
            },
            {
                featureType: 'all',
                elementType: 'geometry.stroke',
                stylers: [{ color: '#9c9c9c' }]
            }
        ]
    };
    
    map = new google.maps.Map(document.getElementById('map'), mapOptions);
}

// Load locations from MongoDB
async function loadLocations() {
    try {
        const response = await fetch('/api/locations');
        if (!response.ok) {
            throw new Error('Failed to fetch locations');
        }
        
        locations = await response.json();
        
        if (locations.length === 0) {
            document.getElementById('locationsList').innerHTML = 
                '<p class="loading">No locations found. Add some locations to get started!</p>';
            return;
        }
        
        displayLocations();
        addMarkersToMap();
        fitMapToMarkers();
        
    } catch (error) {
        console.error('Error loading locations:', error);
        showError('Failed to load locations from database');
    }
}

// Display locations in sidebar
function displayLocations() {
    const locationsList = document.getElementById('locationsList');
    
    if (locations.length === 0) {
        locationsList.innerHTML = '<p class="loading">No locations available</p>';
        return;
    }
    
    const locationsHTML = locations.map((location, index) => {
        // Handle the coordinate structure from your MongoDB
        const lat = location.coordinates?.latitude || 0;
        const lng = location.coordinates?.longitude || 0;
        
        return `
            <div class="location-item" data-id="${location._id}">
                <div class="location-header">
                    <h4 onclick="focusOnLocation(${index})">${location.name || 'Unnamed Location'}</h4>
                    <button class="delete-btn" onclick="deleteLocation('${location._id}', '${location.name}')" title="Delete location">
                        🗑️
                    </button>
                </div>
                <p>${location.description || 'No description available'}</p>
                <p class="coordinates">Lat: ${lat.toFixed(6)}, Lng: ${lng.toFixed(6)}</p>
                <small class="created-date">Added: ${new Date(location.createdAt).toLocaleDateString()}</small>
            </div>
        `;
    }).join('');
    
    locationsList.innerHTML = locationsHTML;
}

// Add markers to map
function addMarkersToMap() {
    // Clear existing markers
    markers.forEach(marker => marker.setMap(null));
    markers = [];
    
    locations.forEach((location, index) => {
        // Handle the coordinate structure from your MongoDB (already transformed by backend)
        const lat = location.coordinates?.latitude || 0;
        const lng = location.coordinates?.longitude || 0;
        
        const marker = new google.maps.Marker({
            position: { lat: lat, lng: lng },
            map: map,
            title: location.name || 'Unnamed Location',
            animation: google.maps.Animation.DROP
        });
        
        // Create info window
        const infoWindow = new google.maps.InfoWindow({
            content: `
                <div style="padding: 10px;">
                    <h3 style="margin: 0 0 10px 0; color: #2c3e50;">${location.name || 'Unnamed Location'}</h3>
                    <p style="margin: 0 0 8px 0;">${location.description || 'No description available'}</p>
                    <p style="margin: 0; font-size: 12px; color: #7f8c8d;">
                        Coordinates: ${lat.toFixed(6)}, ${lng.toFixed(6)}
                    </p>
                </div>
            `
        });
        
        marker.addListener('click', () => {
            // Close all other info windows
            markers.forEach(m => {
                if (m.infoWindow) {
                    m.infoWindow.close();
                }
            });
            
            infoWindow.open(map, marker);
        });
        
        marker.infoWindow = infoWindow;
        markers.push(marker);
    });
}

// Fit map view to show all markers
function fitMapToMarkers() {
    if (markers.length === 0) return;
    
    const bounds = new google.maps.LatLngBounds();
    markers.forEach(marker => {
        bounds.extend(marker.getPosition());
    });
    
    map.fitBounds(bounds);
    
    // Ensure minimum zoom level
    google.maps.event.addListenerOnce(map, 'bounds_changed', () => {
        if (map.getZoom() > 15) {
            map.setZoom(15);
        }
    });
}

// Focus on specific location
function focusOnLocation(index) {
    if (index < 0 || index >= markers.length) return;
    
    const marker = markers[index];
    map.setCenter(marker.getPosition());
    map.setZoom(15);
    
    // Open info window
    marker.infoWindow.open(map, marker);
    
    // Animate marker
    marker.setAnimation(google.maps.Animation.BOUNCE);
    setTimeout(() => marker.setAnimation(null), 2000);
}

// Setup add location form
function setupAddLocationForm() {
    const form = document.getElementById('addLocationForm');
    const submitButton = form.querySelector('button[type="submit"]');
    
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        // Disable submit button and show loading state
        submitButton.disabled = true;
        submitButton.textContent = 'Adding...';
        
        const formData = {
            name: document.getElementById('locationName').value.trim(),
            latitude: document.getElementById('latitude').value,
            longitude: document.getElementById('longitude').value,
            description: document.getElementById('description').value.trim()
        };
        
        // Client-side validation
        if (!formData.name) {
            showError('Location name is required');
            resetFormButton(submitButton);
            return;
        }
        
        const lat = parseFloat(formData.latitude);
        const lng = parseFloat(formData.longitude);
        
        if (isNaN(lat) || isNaN(lng)) {
            showError('Please enter valid coordinates (numbers only)');
            resetFormButton(submitButton);
            return;
        }
        
        if (lat < -90 || lat > 90) {
            showError('Latitude must be between -90 and 90 degrees');
            resetFormButton(submitButton);
            return;
        }
        
        if (lng < -180 || lng > 180) {
            showError('Longitude must be between -180 and 180 degrees');
            resetFormButton(submitButton);
            return;
        }
        
        try {
            const response = await fetch('/api/locations', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(formData)
            });
            
            const result = await response.json();
            
            if (!response.ok) {
                throw new Error(result.error || 'Failed to add location');
            }
            
            // Reset form
            form.reset();
            
            // Reload locations
            await loadLocations();
            
            showSuccess('Location added successfully!');
            
        } catch (error) {
            console.error('Error adding location:', error);
            showError(error.message || 'Failed to add location. Please try again.');
        } finally {
            resetFormButton(submitButton);
        }
    });
}

// Reset form button to normal state
function resetFormButton(button) {
    button.disabled = false;
    button.textContent = 'Add Location';
}

// Utility functions
function showError(message) {
    const locationsList = document.getElementById('locationsList');
    locationsList.innerHTML = `<div class="error">${message}</div>`;
}

function showSuccess(message) {
    const locationsList = document.getElementById('locationsList');
    const successDiv = document.createElement('div');
    successDiv.className = 'success';
    successDiv.style.cssText = 'background: #d4edda; color: #155724; padding: 15px; border-radius: 5px; margin-bottom: 15px;';
    successDiv.textContent = message;
    
    locationsList.insertBefore(successDiv, locationsList.firstChild);
    
    setTimeout(() => {
        successDiv.remove();
    }, 3000);
}

// Delete location function
async function deleteLocation(id, name) {
    if (!confirm(`Are you sure you want to delete "${name}"?`)) {
        return;
    }
    
    try {
        const response = await fetch(`/api/locations/${id}`, {
            method: 'DELETE'
        });
        
        if (!response.ok) {
            const result = await response.json();
            throw new Error(result.error || 'Failed to delete location');
        }
        
        showSuccess('Location deleted successfully!');
        
        // Reload locations
        await loadLocations();
        
    } catch (error) {
        console.error('Error deleting location:', error);
        showError('Failed to delete location: ' + error.message);
    }
}

// Delete location function
async function deleteLocation(id, name) {
    if (!confirm(`Are you sure you want to delete "${name}"?`)) {
        return;
    }
    
    try {
        const response = await fetch(`/api/locations/${id}`, {
            method: 'DELETE'
        });
        
        if (!response.ok) {
            const result = await response.json();
            throw new Error(result.error || 'Failed to delete location');
        }
        
        showSuccess('Location deleted successfully!');
        
        // Reload locations
        await loadLocations();
        
    } catch (error) {
        console.error('Error deleting location:', error);
        showError('Failed to delete location: ' + error.message);
    }
}

// Debug database status
async function checkDatabaseStatus() {
    try {
        const response = await fetch('/api/debug');
        const debugInfo = await response.json();
        
        console.log('Database Debug Info:', debugInfo);
        
        const message = `
Database: ${debugInfo.database}
Collections: ${debugInfo.collections.join(', ')}
Locations Count: ${debugInfo.locationsCount}
Connection Status: ${debugInfo.connectionStatus ? '✅ Connected' : '❌ Disconnected'}
        `;
        
        alert('Database Debug Info:\n' + message);
        
    } catch (error) {
        console.error('Error getting debug info:', error);
        alert('Failed to get debug info: ' + error.message);
    }
}

// Start the application when page loads
document.addEventListener('DOMContentLoaded', init);