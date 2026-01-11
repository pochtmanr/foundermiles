/**
 * Run data formatters
 */

/**
 * Format duration in seconds to HH:MM:SS
 * @param {number} seconds - Duration in seconds
 * @returns {string} Formatted duration string
 */
export function formatDuration(seconds) {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Format duration in seconds to MM:SS (for shorter durations)
 * @param {number} seconds - Duration in seconds
 * @returns {string} Formatted duration string
 */
export function formatDurationShort(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);

  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Format pace in seconds per km to M'SS" format
 * @param {number} secondsPerKm - Pace in seconds per kilometer
 * @returns {string} Formatted pace string (e.g., "5'23\"" or "--'--\"")
 */
export function formatPace(secondsPerKm) {
  if (!isFinite(secondsPerKm) || secondsPerKm <= 0 || secondsPerKm > 3600) {
    return "--'--\"";
  }

  const mins = Math.floor(secondsPerKm / 60);
  const secs = Math.floor(secondsPerKm % 60);

  return `${mins}'${secs.toString().padStart(2, '0')}"`;
}

/**
 * Format distance in meters to km with 2 decimal places
 * @param {number} meters - Distance in meters
 * @returns {string} Formatted distance string (e.g., "5.24")
 */
export function formatDistance(meters) {
  const km = meters / 1000;
  return km.toFixed(2);
}

/**
 * Format speed in km/h with 1 decimal place
 * @param {number} kmh - Speed in km/h
 * @returns {string} Formatted speed string (e.g., "9.5")
 */
export function formatSpeed(kmh) {
  return kmh.toFixed(1);
}

/**
 * Format calories as integer
 * @param {number} calories - Calories burned
 * @returns {string} Formatted calories string
 */
export function formatCalories(calories) {
  return Math.round(calories).toString();
}

/**
 * Format elevation in meters
 * @param {number} meters - Elevation in meters
 * @returns {string} Formatted elevation string (e.g., "+45m" or "-12m")
 */
export function formatElevation(meters) {
  const sign = meters >= 0 ? '+' : '';
  return `${sign}${Math.round(meters)}m`;
}

/**
 * Format timestamp to time of day
 * @param {number|Date} timestamp - Timestamp or Date object
 * @returns {string} Formatted time string (e.g., "14:32")
 */
export function formatTimeOfDay(timestamp) {
  const date = new Date(timestamp);
  const hours = date.getHours().toString().padStart(2, '0');
  const minutes = date.getMinutes().toString().padStart(2, '0');
  return `${hours}:${minutes}`;
}

/**
 * Format date and time for run summary
 * @param {number|Date} timestamp - Timestamp or Date object
 * @returns {string} Formatted date string (e.g., "Jan 10, 2024 at 2:32 PM")
 */
export function formatRunDate(timestamp) {
  const date = new Date(timestamp);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}
