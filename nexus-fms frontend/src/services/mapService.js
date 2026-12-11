// =============================================================================
// Map Service — Uses FREE OpenStreetMap (Nominatim + OSRM) via our backend proxy
// No Google Maps API Key required. 100% free.
// =============================================================================

import { apiClient } from './api';

export const mapService = {
  /**
   * Get the best staff member to assign based on proximity to the job address.
   * Uses our backend proxy which calls free OpenStreetMap APIs.
   *
   * @param {string} jobAddress - The full address of the job/property
   * @param {Array<Object>} staffList - Array of staff objects with id, name, homeAddress
   * @returns {Promise<Object|null>} Suggested staff with driveTimeText + distanceText, or null
   */
  async getSmartSuggestion(jobAddress, staffList) {
    if (!jobAddress || !staffList || staffList.length === 0) return null;

    // Filter to staff who have a home address set
    const staffWithAddress = staffList.filter(s => (s.homeAddress || s.home_address) && (s.homeAddress || s.home_address).trim() !== '');
    if (staffWithAddress.length === 0) {
      console.info('[MapService] No staff have home addresses configured. Add them in Staff Management.');
      return null;
    }

    try {
      const payload = {
        jobAddress,
        staffList: staffWithAddress.map(s => ({
          id: s.id,
          name: s.name,
          homeAddress: s.homeAddress || s.home_address,
        })),
      };

      const res = await apiClient.post('/maps/smart-suggestion', payload);

      if (!res?.data) return null;

      return {
        staff: res.data.recommendedStaff,
        driveTimeText: res.data.driveTimeText,
        distanceText: res.data.distanceText,
        durationMins: res.data.durationMins,
        allOptions: res.data.allOptions || [],
      };
    } catch (err) {
      console.warn('[MapService] Smart suggestion failed:', err.message);
      return null;
    }
  },
};
