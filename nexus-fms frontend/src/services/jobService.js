import { apiClient } from './api';

export const jobService = {
  // Fetch all work orders (supports filters: section, staffId, search)
  async getJobs(params = {}) {
    const query = new URLSearchParams(params).toString();
    const endpoint = `/jobs${query ? `?${query}` : ''}`;
    return apiClient.get(endpoint);
  },

  // Fetch single work order by ID
  async getJobById(id) {
    return apiClient.get(`/jobs/${id}`);
  },

  // Create new work order (passes resident_id, assigned_staff_id, durationHours, section)
  async createJob(jobData) {
    return apiClient.post('/jobs', jobData);
  },

  // Move pipeline stage (Drag & Drop / Tab Change)
  async moveJobStage(id, section) {
    return apiClient.put(`/jobs/${id}/stage`, { section });
  },

  // Update work order status & assigned staff
  async updateJobStatus(id, updateData) {
    return apiClient.put(`/jobs/${id}/status`, updateData);
  },

  // Tick / update job description checklist tasks
  async updateJobTasks(id, jobTasks) {
    return apiClient.put(`/jobs/${id}/tasks`, { jobTasks });
  },

  // Delete work order (Admin only)
  async deleteJob(id) {
    return apiClient.delete(`/jobs/${id}`);
  },

  // Generate public resident token link (type: 'BOOKING' or 'QUOTE_UPLOAD')
  async generatePublicLink(jobId, type = 'BOOKING') {
    return apiClient.post(`/public/jobs/${jobId}/generate-link`, { type });
  },

  // Resend Quote Photo Request SMS and Email to Resident
  async resendQuoteRequest(jobId) {
    return apiClient.post(`/jobs/${jobId}/resend-quote-request`);
  },

  // Resend Tenant Booking Request SMS and Email with calendar slot link
  async resendBookingRequest(jobId) {
    return apiClient.post(`/jobs/${jobId}/resend-booking-request`);
  },

  // Bulk Send Reminders to all tenants in a section ('Jobs Waiting Booking' or 'Quotes')
  async bulkSendReminders(section) {
    return apiClient.post('/jobs/bulk-reminder', { section });
  },

  // Fetch technician completion report, evidence photos, and materials
  async getJobCompletion(id) {
    return apiClient.get(`/staff/jobs/${id}/completion`);
  },

  // Fetch full job assignment & appointment/reschedule history
  async getJobHistory(id) {
    return apiClient.get(`/jobs/${id}/assignment-history`);
  },

  // Send formal quote email to Property Manager and move to Completed Quotes
  async sendQuoteToManager(id, payload = {}) {
    return apiClient.post(`/jobs/${id}/send-quote-to-manager`, payload);
  },

  // Send instant reminder to assigned contractor(s) for missing photos / report
  // and enable daily reminders until both are uploaded
  async remindContractor(id) {
    return apiClient.post(`/jobs/${id}/remind-contractor`);
  },

  // Fetch public booking or quote request details by secure token
  async getPublicRequest(token) {
    return apiClient.get(`/public/request/${token}`);
  },
};


