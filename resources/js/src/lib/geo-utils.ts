/**
 * Calculate the distance between two geographic coordinates using the Haversine formula
 * @param lat1 Latitude of point 1
 * @param lng1 Longitude of point 1
 * @param lat2 Latitude of point 2
 * @param lng2 Longitude of point 2
 * @returns Distance in miles
 */
export const calculateDistanceMiles = (
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number => {
  const R = 3959; // Earth's radius in miles
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
    Math.cos(toRadians(lat2)) *
    Math.sin(dLng / 2) *
    Math.sin(dLng / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  
  return R * c;
};

const toRadians = (degrees: number): number => {
  return degrees * (Math.PI / 180);
};

/**
 * Check if a worker is within the allowed check-in radius
 * @param workerLat Worker's current latitude
 * @param workerLng Worker's current longitude
 * @param shiftLat Shift location latitude
 * @param shiftLng Shift location longitude
 * @param maxDistanceMiles Maximum allowed distance in miles (default 0.5)
 * @returns Object with validation result
 */
export const validateCheckInLocation = (
  workerLat: number,
  workerLng: number,
  shiftLat: number | null,
  shiftLng: number | null,
  maxDistanceMiles: number = 0.5
): { isValid: boolean; distance: number | null; message: string } => {
  // If shift doesn't have coordinates, allow check-in
  if (shiftLat === null || shiftLng === null) {
    return {
      isValid: true,
      distance: null,
      message: 'Shift location not configured for GPS validation'
    };
  }

  const distance = calculateDistanceMiles(workerLat, workerLng, shiftLat, shiftLng);
  const isValid = distance <= maxDistanceMiles;

  return {
    isValid,
    distance,
    message: isValid
      ? `Location verified (${distance.toFixed(2)} miles from shift)`
      : `You are ${distance.toFixed(2)} miles from the shift location. You must be within ${maxDistanceMiles} miles to check in.`
  };
};

/**
 * Format distance for display
 * @param miles Distance in miles
 * @returns Formatted string
 */
export const formatDistance = (miles: number): string => {
  if (miles < 0.1) {
    const feet = miles * 5280;
    return `${Math.round(feet)} feet`;
  }
  return `${miles.toFixed(2)} miles`;
};

/**
 * Check if a check-in time is late
 * @param checkInTime The actual check-in time
 * @param shiftStartTime The shift start time (HH:mm format)
 * @param shiftDate The shift date
 * @param graceMinutes Grace period in minutes (default 5)
 * @returns Object with late status
 */
export const checkLateStatus = (
  checkInTime: Date | string,
  shiftStartTime: string,
  shiftDate: string,
  graceMinutes: number = 5
): { isLate: boolean; minutesLate: number } => {
  const checkIn = new Date(checkInTime);
  const [hours, minutes] = shiftStartTime.split(':').map(Number);
  
  // Parse the shift date correctly to avoid UTC conversion issues
  // shiftDate is in 'YYYY-MM-DD' format - we need to create a local date
  const [year, month, day] = shiftDate.split('-').map(Number);
  const shiftStart = new Date(year, month - 1, day, hours, minutes, 0, 0);
  
  const graceEndTime = new Date(shiftStart.getTime() + graceMinutes * 60 * 1000);
  
  // Only late if checked in AFTER the grace period ends
  // Early check-ins (before shift start) are never late
  const isLate = checkIn > graceEndTime;
  const minutesLate = isLate 
    ? Math.round((checkIn.getTime() - shiftStart.getTime()) / (60 * 1000))
    : 0;

  return { isLate, minutesLate };
};

/**
 * Check if a worker can check in now (within the allowed window)
 * Workers can only check in starting 15 minutes before shift start time
 * @param shiftStartTime The shift start time (HH:mm format)
 * @param shiftDate The shift date (YYYY-MM-DD format)
 * @param earlyWindowMinutes How many minutes before shift start can check-in begin (default 15)
 * @returns Object with check-in eligibility
 */
export const canCheckInNow = (
  shiftStartTime: string,
  shiftDate: string,
  earlyWindowMinutes: number = 15
): { canCheckIn: boolean; message: string; minutesUntilWindow: number } => {
  const now = new Date();
  const [hours, minutes] = shiftStartTime.split(':').map(Number);
  
  // Parse the shift date as local date
  const [year, month, day] = shiftDate.split('-').map(Number);
  const shiftStart = new Date(year, month - 1, day, hours, minutes, 0, 0);
  
  // Calculate when the check-in window opens (15 min before shift)
  const windowOpensAt = new Date(shiftStart.getTime() - earlyWindowMinutes * 60 * 1000);
  
  // Check if today is the shift day
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const shiftDay = new Date(year, month - 1, day, 0, 0, 0, 0);
  
  if (today.getTime() !== shiftDay.getTime()) {
    return {
      canCheckIn: false,
      message: 'Check-in is only available on the day of the shift',
      minutesUntilWindow: -1
    };
  }
  
  if (now < windowOpensAt) {
    const minutesUntilWindow = Math.ceil((windowOpensAt.getTime() - now.getTime()) / (60 * 1000));
    return {
      canCheckIn: false,
      message: `Check-in opens ${minutesUntilWindow} minute${minutesUntilWindow !== 1 ? 's' : ''} before shift start`,
      minutesUntilWindow
    };
  }
  
  return {
    canCheckIn: true,
    message: 'Check-in window is open',
    minutesUntilWindow: 0
  };
};
