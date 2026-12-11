/**
 * Parses start time and duration from a slot string (e.g. "09:00 - 10:30" or "09:00").
 * When a full range is present, durationHours reflects the exact clock span so Calendar
 * and Pipeline never show mismatched durations.
 */
export const parseTimeSlotHours = (timeSlotStr, defaultDuration = 1.5) => {
  const fallback = parseFloat(defaultDuration) || 1.5;
  if (!timeSlotStr) return { startHour: 9, startMinute: 0, durationHours: fallback, hasRange: false };

  const timeRegex = /(\d{1,2}):(\d{2})/;
  const match = String(timeSlotStr).match(timeRegex);
  if (match) {
    const startHour = parseInt(match[1], 10);
    const startMinute = parseInt(match[2], 10);
    const secondMatch = String(timeSlotStr).slice(match.index + match[0].length).match(timeRegex);
    if (secondMatch) {
      const endHour = parseInt(secondMatch[1], 10);
      const endMinute = parseInt(secondMatch[2], 10);
      const diff = (endHour + endMinute / 60) - (startHour + startMinute / 60);
      if (diff > 0) {
        return {
          startHour,
          startMinute,
          durationHours: Math.round(Math.min(Math.max(diff, 0.5), 8) * 100) / 100,
          hasRange: true,
        };
      }
    }
    return { startHour, startMinute, durationHours: fallback, hasRange: false };
  }
  return { startHour: 9, startMinute: 0, durationHours: fallback, hasRange: false };
};

export const getEffectiveDurationHours = (timeSlotStr, storedDurationHours = 1.5) => {
  const parsed = parseTimeSlotHours(timeSlotStr, storedDurationHours);
  return parsed.hasRange ? parsed.durationHours : (parseFloat(storedDurationHours) || 1.5);
};

export const formatDurationOption = (hours) => {
  const raw = parseFloat(hours) || 1.5;
  return raw % 1 === 0 ? raw.toFixed(1) : String(raw);
};

export const recomputeSlotEndFromDuration = (timeSlotStr, newDurationHours) => {
  if (!timeSlotStr) return timeSlotStr || '';
  const match = String(timeSlotStr).match(/(\d{1,2}):(\d{2})/);
  if (!match) return timeSlotStr;

  const startHour = parseInt(match[1], 10);
  const startMinute = parseInt(match[2], 10);
  const dur = parseFloat(newDurationHours) || 1.5;
  const endTotalMinutes = Math.round((startHour * 60) + startMinute + (dur * 60));
  const endHour = Math.floor(endTotalMinutes / 60) % 24;
  const endMinute = endTotalMinutes % 60;

  return `${String(startHour).padStart(2, '0')}:${String(startMinute).padStart(2, '0')} - ${String(endHour).padStart(2, '0')}:${String(endMinute).padStart(2, '0')}`;
};
