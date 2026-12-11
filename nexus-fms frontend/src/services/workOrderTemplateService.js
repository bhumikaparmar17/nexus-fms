import { apiClient } from './api';

export const workOrderTemplateService = {
  // Get all trained templates
  async getTemplates() {
    return apiClient.get('/work-order-templates');
  },

  // Get single template
  async getTemplateById(id) {
    return apiClient.get(`/work-order-templates/${id}`);
  },

  // Upload sample PDF for training
  async uploadSample(file) {
    const formData = new FormData();
    formData.append('pdf', file);
    return apiClient.post('/work-order-templates/upload-sample', formData);
  },

  // Create & train a new client template
  async createTemplate(payload) {
    return apiClient.post('/work-order-templates', payload);
  },

  // Update existing template
  async updateTemplate(id, payload) {
    return apiClient.put(`/work-order-templates/${id}`, payload);
  },

  // Delete a template
  async deleteTemplate(id) {
    return apiClient.delete(`/work-order-templates/${id}`);
  },

  // Test parse a PDF against a template (or auto-detect)
  async testParse(file, templateId = null, senderEmail = '') {
    const formData = new FormData();
    formData.append('pdf', file);
    if (templateId) formData.append('template_id', templateId);
    if (senderEmail) formData.append('sender_email', senderEmail);
    return apiClient.post('/work-order-templates/test-parse', formData);
  },

  // Create work order directly from parsed PDF
  async createJobFromPdf(payload) {
    return apiClient.post('/work-order-templates/create-job', payload);
  },
};
