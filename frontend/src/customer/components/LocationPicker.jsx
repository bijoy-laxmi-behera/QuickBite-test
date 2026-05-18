// src/customer/components/LocationPicker.jsx
import { useState } from "react";
import { FaMapMarkerAlt, FaCrosshairs, FaSpinner, FaSearch } from "react-icons/fa";

function LocationPicker({ onLocationSelect, initialAddress = "", onCoordinatesChange }) {
  const [loading, setLoading] = useState(false);
  const [address, setAddress] = useState(initialAddress);
  const [coordinates, setCoordinates] = useState(null);
  const [locationError, setLocationError] = useState(null);
  const [searchResults, setSearchResults] = useState([]);
  const [showResults, setShowResults] = useState(false);

  // Get current location
  const getCurrentLocation = () => {
    setLoading(true);
    setLocationError(null);
    
    if (!navigator.geolocation) {
      setLocationError("Geolocation is not supported by your browser");
      setLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        const coords = { lat: latitude, lng: longitude };
        setCoordinates(coords);
        
        if (onCoordinatesChange) {
          onCoordinatesChange(coords);
        }
        
        try {
          const addressText = await reverseGeocode(latitude, longitude);
          setAddress(addressText);
          onLocationSelect(addressText, coords);
        } catch (error) {
          console.error("Reverse geocoding error:", error);
          onLocationSelect(address, coords);
        }
        setLoading(false);
      },
      (error) => {
        let errorMsg = "Unable to get your location. ";
        switch(error.code) {
          case error.PERMISSION_DENIED:
            errorMsg += "Please enable location permissions.";
            break;
          case error.POSITION_UNAVAILABLE:
            errorMsg += "Location information is unavailable.";
            break;
          case error.TIMEOUT:
            errorMsg += "Location request timed out.";
            break;
          default:
            errorMsg += "Please try again.";
        }
        setLocationError(errorMsg);
        setLoading(false);
      }
    );
  };

  // Reverse geocoding using OpenStreetMap Nominatim
  const reverseGeocode = async (lat, lng) => {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&addressdetails=1`
      );
      const data = await response.json();
      
      if (data.display_name) {
        // Format address nicely
        const addressParts = [];
        if (data.address?.road) addressParts.push(data.address.road);
        if (data.address?.suburb) addressParts.push(data.address.suburb);
        if (data.address?.city || data.address?.town) addressParts.push(data.address.city || data.address.town);
        if (data.address?.state) addressParts.push(data.address.state);
        if (data.address?.postcode) addressParts.push(data.address.postcode);
        
        return addressParts.length > 0 ? addressParts.join(", ") : data.display_name;
      }
      return `${lat}, ${lng}`;
    } catch (error) {
      console.error("Reverse geocoding failed:", error);
      return `${lat}, ${lng}`;
    }
  };

  // Search address using OpenStreetMap
  const searchAddress = async (query) => {
    if (!query || query.length < 3) {
      setSearchResults([]);
      setShowResults(false);
      return;
    }
    
    setLoading(true);
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5&addressdetails=1`
      );
      const data = await response.json();
      
      if (data && data.length > 0) {
        const results = data.map(result => ({
          display_name: result.display_name,
          lat: parseFloat(result.lat),
          lon: parseFloat(result.lon),
          address: {
            road: result.address?.road,
            city: result.address?.city || result.address?.town,
            state: result.address?.state,
            pincode: result.address?.postcode
          }
        }));
        setSearchResults(results);
        setShowResults(true);
      } else {
        setSearchResults([]);
        setShowResults(false);
      }
    } catch (error) {
      console.error("Address search failed:", error);
      setSearchResults([]);
    } finally {
      setLoading(false);
    }
  };

  const selectSearchResult = (result) => {
    const coords = { lat: result.lat, lng: result.lon };
    setCoordinates(coords);
    setAddress(result.display_name);
    setShowResults(false);
    onLocationSelect(result.display_name, coords);
    
    if (onCoordinatesChange) {
      onCoordinatesChange(coords);
    }
  };

  // Handle manual address change
  const handleAddressChange = (e) => {
    const newAddress = e.target.value;
    setAddress(newAddress);
    onLocationSelect(newAddress, coordinates);
    
    // Search as user types
    if (newAddress.length > 2) {
      searchAddress(newAddress);
    } else {
      setSearchResults([]);
      setShowResults(false);
    }
  };

  return (
    <div className="space-y-3">
      {/* Location Picker Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <FaMapMarkerAlt className="text-orange-500" />
          <span className="text-sm font-medium text-gray-700">Pick Location</span>
        </div>
        <button
          type="button"
          onClick={getCurrentLocation}
          disabled={loading}
          className="flex items-center gap-2 text-xs bg-orange-500 text-white px-3 py-1.5 rounded-full hover:bg-orange-600 transition disabled:opacity-50"
        >
          {loading ? (
            <FaSpinner className="animate-spin" />
          ) : (
            <FaCrosshairs />
          )}
          Use Current Location
        </button>
      </div>

      {/* Address Input with Search */}
      <div className="relative">
        <div className="relative">
          <input
            type="text"
            value={address}
            onChange={handleAddressChange}
            onFocus={() => address.length > 2 && setShowResults(true)}
            placeholder="Search or enter your full address..."
            className="w-full border border-gray-200 rounded-xl p-3 text-sm outline-none focus:border-orange-400 transition pr-10"
          />
          <FaSearch className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm" />
        </div>
        
        {/* Search Results Dropdown */}
        {showResults && searchResults.length > 0 && (
          <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-xl shadow-lg max-h-60 overflow-y-auto">
            {searchResults.map((result, index) => (
              <button
                key={index}
                onClick={() => selectSearchResult(result)}
                className="w-full text-left px-4 py-2 hover:bg-orange-50 transition border-b border-gray-100 last:border-0"
              >
                <p className="text-sm text-gray-700">{result.display_name}</p>
                {result.address?.city && (
                  <p className="text-xs text-gray-400 mt-0.5">
                    {result.address.city}, {result.address.state}
                  </p>
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Error Message */}
      {locationError && (
        <p className="text-xs text-red-500">{locationError}</p>
      )}

      {/* Coordinates Display */}
      {coordinates && (
        <div className="flex items-center justify-between text-xs text-gray-400 bg-gray-50 p-2 rounded-lg">
          <span>📍 {coordinates.lat.toFixed(6)}, {coordinates.lng.toFixed(6)}</span>
          <button 
            onClick={() => {
              navigator.clipboard.writeText(`${coordinates.lat}, ${coordinates.lng}`);
              alert("Coordinates copied!");
            }}
            className="text-orange-500 hover:underline"
          >
            Copy
          </button>
        </div>
      )}

      {/* Map Preview (Optional) */}
      {coordinates && (
        <div className="mt-2 rounded-xl overflow-hidden border border-gray-200">
          <img
            src={`https://maps.googleapis.com/maps/api/staticmap?center=${coordinates.lat},${coordinates.lng}&zoom=15&size=400x200&markers=color:red%7C${coordinates.lat},${coordinates.lng}&key=YOUR_GOOGLE_MAPS_API_KEY`}
            alt="Location preview"
            className="w-full h-32 object-cover"
            onError={(e) => {
              e.target.style.display = "none";
            }}
          />
        </div>
      )}
    </div>
  );
}

export default LocationPicker;