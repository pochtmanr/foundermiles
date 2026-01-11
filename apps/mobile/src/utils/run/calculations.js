/**
 * Run calculation utilities
 */

/**
 * Calculate distance between two GPS coordinates using Haversine formula
 * @param {number} lat1 - Latitude of first point
 * @param {number} lon1 - Longitude of first point
 * @param {number} lat2 - Latitude of second point
 * @param {number} lon2 - Longitude of second point
 * @returns {number} Distance in meters
 */
export function calculateHaversineDistance(lat1, lon1, lat2, lon2) {
  const R = 6371000; // Earth's radius in meters
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

function toRadians(degrees) {
  return degrees * (Math.PI / 180);
}

/**
 * Calculate pace in seconds per kilometer
 * @param {number} durationSeconds - Duration in seconds
 * @param {number} distanceMeters - Distance in meters
 * @returns {number} Pace in seconds per km, or Infinity if no distance
 */
export function calculatePace(durationSeconds, distanceMeters) {
  const distanceKm = distanceMeters / 1000;
  if (distanceKm <= 0) return Infinity;
  return durationSeconds / distanceKm;
}

/**
 * Calculate speed in km/h
 * @param {number} durationSeconds - Duration in seconds
 * @param {number} distanceMeters - Distance in meters
 * @returns {number} Speed in km/h
 */
export function calculateSpeed(durationSeconds, distanceMeters) {
  if (durationSeconds <= 0) return 0;
  const distanceKm = distanceMeters / 1000;
  const hours = durationSeconds / 3600;
  return distanceKm / hours;
}

/**
 * Estimate calories burned during run
 * Uses MET (Metabolic Equivalent of Task) formula
 * Running MET ≈ 8-10 depending on pace
 * @param {number} distanceMeters - Distance in meters
 * @param {number} durationMinutes - Duration in minutes
 * @param {number} weightKg - Body weight in kg (default 70)
 * @returns {number} Estimated calories burned
 */
export function estimateCalories(distanceMeters, durationMinutes, weightKg = 70) {
  // Calculate speed to determine MET value
  const speedKmh = (distanceMeters / 1000) / (durationMinutes / 60);

  // MET values based on running speed
  let met;
  if (speedKmh < 6) met = 6; // Light jogging
  else if (speedKmh < 8) met = 8; // Jogging
  else if (speedKmh < 10) met = 10; // Running
  else if (speedKmh < 12) met = 11.5; // Fast running
  else met = 13; // Very fast running

  // Calories = MET × weight (kg) × time (hours)
  const hours = durationMinutes / 60;
  return Math.round(met * weightKg * hours);
}

/**
 * Filter GPS jumps by checking if the speed between points is realistic
 * @param {Object} newPoint - New GPS point {latitude, longitude, timestamp}
 * @param {Object} lastPoint - Previous GPS point {latitude, longitude, timestamp}
 * @param {number} maxSpeedKmh - Maximum realistic speed in km/h (default 50)
 * @returns {boolean} True if the point is valid, false if it's a GPS jump
 */
export function filterGPSJump(newPoint, lastPoint, maxSpeedKmh = 50) {
  if (!lastPoint) return true; // First point is always valid

  const distance = calculateHaversineDistance(
    lastPoint.latitude,
    lastPoint.longitude,
    newPoint.latitude,
    newPoint.longitude
  );

  const timeDiffSeconds = (newPoint.timestamp - lastPoint.timestamp) / 1000;
  if (timeDiffSeconds <= 0) return false; // Invalid timestamp

  const speedKmh = (distance / 1000) / (timeDiffSeconds / 3600);

  return speedKmh <= maxSpeedKmh;
}

/**
 * Calculate total distance from an array of coordinates
 * @param {Array} coordinates - Array of {latitude, longitude} objects
 * @returns {number} Total distance in meters
 */
export function calculateTotalDistance(coordinates) {
  if (!coordinates || coordinates.length < 2) return 0;

  let totalDistance = 0;
  for (let i = 1; i < coordinates.length; i++) {
    totalDistance += calculateHaversineDistance(
      coordinates[i - 1].latitude,
      coordinates[i - 1].longitude,
      coordinates[i].latitude,
      coordinates[i].longitude
    );
  }

  return totalDistance;
}

/**
 * Calculate splits (time per kilometer)
 * @param {Array} coordinates - Array of {latitude, longitude, timestamp} objects
 * @returns {Array} Array of split objects {km, time, pace}
 */
export function calculateSplits(coordinates) {
  if (!coordinates || coordinates.length < 2) return [];

  const splits = [];
  let accumulatedDistance = 0;
  let lastSplitIndex = 0;
  let currentKm = 1;

  for (let i = 1; i < coordinates.length; i++) {
    const segmentDistance = calculateHaversineDistance(
      coordinates[i - 1].latitude,
      coordinates[i - 1].longitude,
      coordinates[i].latitude,
      coordinates[i].longitude
    );

    accumulatedDistance += segmentDistance;

    // Check if we've completed a kilometer
    while (accumulatedDistance >= currentKm * 1000) {
      const splitTime = coordinates[i].timestamp - coordinates[lastSplitIndex].timestamp;
      const splitTimeSeconds = splitTime / 1000;

      splits.push({
        km: currentKm,
        time: splitTimeSeconds,
        pace: splitTimeSeconds, // Pace per km is the same as time for 1km
      });

      lastSplitIndex = i;
      currentKm++;
    }
  }

  return splits;
}
