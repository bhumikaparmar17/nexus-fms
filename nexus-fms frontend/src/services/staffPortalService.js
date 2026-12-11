import { apiClient } from './api';

export const staffPortalService = {
  // Fetch jobs assigned specifically to the logged-in technician (resolved via JWT)
  async getMyJobs() {
    return apiClient.get('/staff/my-jobs');
  },

  // Fetch details of a single assigned job
  async getMyJobById(jobId) {
    return apiClient.get(`/staff/my-jobs/${jobId}`);
  },

  // Submit work completion report notes and actual hours spent
  async submitReport(jobId, reportData) {
    return apiClient.post(`/staff/jobs/${jobId}/report`, reportData);
  },

  // Upload proof photos (JPEG, PNG, WebP; max 5 photos, 5MB each)
  async uploadProofPhotos(jobId, formData) {
    return apiClient.post(`/staff/jobs/${jobId}/photos`, formData);
  },

  // Finalize job completion (verifies report + at least 1 proof photo exists)
  async finalizeCompletion(jobId) {
    return apiClient.put(`/staff/jobs/${jobId}/complete`);
  },

  // Cancel or reschedule a job
  async cancelJob(jobId, formData) {
    return apiClient.post(`/jobs/${jobId}/cancel`, formData);
  },

  // Atomic completion (Report, photos, materials)
  async completeJobAtomic(jobId, formData) {
    return apiClient.post(`/jobs/${jobId}/complete`, formData);
  },

  // Update completion evidence for an already-completed job (own jobs only)
  async updateCompletionEvidence(jobId, formData) {
    return apiClient.put(`/staff/jobs/${jobId}/completion-evidence`, formData);
  },

  // Get completion evidence for a job (report, photos, materials)
  async getCompletionEvidence(jobId) {
    return apiClient.get(`/staff/jobs/${jobId}/completion-evidence`);
  },

  // Fetch inventory items for the materials picker
  async getInventoryItems() {
    return apiClient.get('/staff/inventory');
  },

  // Delete a completion media item by ID
  async deleteCompletionMedia(mediaId) {
    return apiClient.delete(`/staff/media/${mediaId}`);
  },

  // Update duty status for the technician
  async updateDutyStatus(userId, status) {
    return apiClient.put(`/staff/${userId}`, { dutyStatus: status });
  },
};
