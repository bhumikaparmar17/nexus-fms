import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FileText, Upload, Sparkles, CheckCircle2, AlertCircle, Trash2,
  RefreshCw, ArrowRight, User, Hash, MapPin, AlignLeft, Building2,
  Mail, Play, Layers, ExternalLink, HelpCircle
} from 'lucide-react';
import { workOrderTemplateService } from '../../services/workOrderTemplateService';
import Toast from '../../components/common/Toast';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { slideInBottom } from '../../utils/motionVariants';

const FIELD_DEFS = [
  {
    key: 'contactName',
    label: 'Contact Name',
    icon: User,
    color: 'border-blue-500 bg-blue-50/70 text-blue-700',
    badgeColor: 'bg-blue-100 text-blue-800 border-blue-200',
    ringColor: 'focus-within:border-blue-500',
    help: 'Resident, tenant, or contact person name',
  },
  {
    key: 'contactPhone',
    label: 'Contact Phone',
    icon: User,
    color: 'border-cyan-500 bg-cyan-50/70 text-cyan-700',
    badgeColor: 'bg-cyan-100 text-cyan-800 border-cyan-200',
    ringColor: 'focus-within:border-cyan-500',
    help: 'Direct telephone or mobile number',
  },
  {
    key: 'workOrderReference',
    label: 'Reference Number',
    icon: Hash,
    color: 'border-purple-500 bg-purple-50/70 text-purple-700',
    badgeColor: 'bg-purple-100 text-purple-800 border-purple-200',
    ringColor: 'focus-within:border-purple-500',
    help: 'Client Works Order, PO, or Job Reference (e.g. WO004531/TRUEB32)',
  },
  {
    key: 'address',
    label: 'Property Address',
    icon: MapPin,
    color: 'border-amber-500 bg-amber-50/70 text-amber-700',
    badgeColor: 'bg-amber-100 text-amber-800 border-amber-200',
    ringColor: 'focus-within:border-amber-500',
    help: 'Full property address including UK postcode',
  },
  {
    key: 'description',
    label: 'Work Description',
    icon: AlignLeft,
    color: 'border-emerald-500 bg-emerald-50/70 text-emerald-700',
    badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    ringColor: 'focus-within:border-emerald-500',
    help: 'Scope of repair or works requested',
  },
];

export default function WorkOrderTrainerPage() {
  const [activeTab, setActiveTab] = useState('trainer'); // 'trainer' | 'test' | 'templates'
  const [templates, setTemplates] = useState([]);
  const [loadingTemplates, setLoadingTemplates] = useState(false);
  const [toast, setToast] = useState(null);

  // --- TRAINER STATE ---
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [savingTemplate, setSavingTemplate] = useState(false);
  const [parsedDoc, setParsedDoc] = useState(null); // { fileName, fileUrl, lines, rawText }
  const [activeFieldKey, setActiveFieldKey] = useState('contactName'); // which field to assign clicked lines to
  const [selectedLineIndexes, setSelectedLineIndexes] = useState(new Set());

  const [clientForm, setClientForm] = useState({
    client_name: '',
    client_code: '',
    sender_email_domain: '',
    default_pipeline_stage: 'Jobs Waiting Booking',
    ai_prompt_instructions: '',
  });

  const [fieldValues, setFieldValues] = useState({
    contactName: '',
    contactPhone: '',
    contactEmail: '',
    workOrderReference: '',
    address: '',
    description: '',
  });

  const [fieldSources, setFieldSources] = useState({});
  const [lineFieldMap, setLineFieldMap] = useState({}); // lineIndex -> fieldKey

  // --- TEST INGESTION STATE ---
  const [testFile, setTestFile] = useState(null);
  const [testingParse, setTestingParse] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [creatingJob, setCreatingJob] = useState(false);
  const [selectedTemplateForTest, setSelectedTemplateForTest] = useState('');

  const fileInputRef = useRef(null);
  const testFileInputRef = useRef(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  }, []);

  // Load existing templates
  const loadTemplates = useCallback(async () => {
    try {
      setLoadingTemplates(true);
      const res = await workOrderTemplateService.getTemplates();
      setTemplates(Array.isArray(res?.data) ? res.data : []);
    } catch (err) {
      showToast(err.message || 'Failed to load templates', 'error');
    } finally {
      setLoadingTemplates(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadTemplates();
  }, [loadTemplates]);

  // Handle sample PDF upload in Trainer
  const handleSampleUpload = async (file) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      showToast('Please upload a PDF file (.pdf)', 'error');
      return;
    }

    try {
      setUploadingPdf(true);
      const res = await workOrderTemplateService.uploadSample(file);
      const data = res?.data;
      if (!data) throw new Error('No parsing data returned from server');

      setParsedDoc({
        fileName: data.fileName,
        fileUrl: data.fileUrl,
        lines: data.lines || [],
        rawText: data.rawText || '',
      });

      // Populate extracted values
      const ext = data.extractedFields || {};
      setFieldValues({
        contactName: ext.contactName || '',
        contactPhone: ext.contactPhone || '',
        contactEmail: ext.contactEmail || '',
        workOrderReference: ext.workOrderReference || '',
        address: ext.address || '',
        description: ext.description || '',
      });

      setFieldSources(data.fieldSources || {});

      // Build line map from suggested selections
      const newLineMap = {};
      const suggestions = data.suggestedSelections || {};
      Object.entries(suggestions).forEach(([fKey, sel]) => {
        if (sel?.lineIndexes) {
          sel.lineIndexes.forEach((idx) => {
            newLineMap[idx] = fKey;
          });
        }
      });
      setLineFieldMap(newLineMap);

      // Auto-fill client name if a matched template was detected
      if (data.matchedTemplate?.client_name && !clientForm.client_name) {
        setClientForm((prev) => ({
          ...prev,
          client_name: data.matchedTemplate.client_name,
        }));
        showToast(`Matched existing template "${data.matchedTemplate.client_name}"!`, 'success');
      } else {
        showToast('PDF loaded! You can now verify or adjust the highlighted fields.', 'success');
      }
    } catch (err) {
      showToast(err.message || 'Failed to upload & parse PDF', 'error');
    } finally {
      setUploadingPdf(false);
    }
  };

  // Click on a line in the PDF document viewer
  const handleLineClick = (idx, lineText) => {
    const currentAssigned = lineFieldMap[idx];

    // If already assigned to the active field, unassign it
    if (currentAssigned === activeFieldKey) {
      setLineFieldMap((prev) => {
        const next = { ...prev };
        delete next[idx];
        return next;
      });
      return;
    }

    // Assign line to the active field
    const updatedLineMap = {
      ...lineFieldMap,
      [idx]: activeFieldKey,
    };
    setLineFieldMap(updatedLineMap);

    // Recompute the field value from all lines assigned to this field
    if (parsedDoc?.lines) {
      const assignedLines = Object.entries(updatedLineMap)
        .filter(([, fKey]) => fKey === activeFieldKey)
        .map(([lIdx]) => Number(lIdx))
        .sort((a, b) => a - b)
        .map((lIdx) => parsedDoc.lines[lIdx]);

      const joiner = activeFieldKey === 'address' ? ', ' : ' ';
      const newVal = assignedLines.join(joiner).trim();

      setFieldValues((prev) => ({
        ...prev,
        [activeFieldKey]: newVal,
      }));
      setFieldSources((prev) => ({
        ...prev,
        [activeFieldKey]: 'manual',
      }));
    }
  };

  // Build selections object for backend learning
  const buildSelectionsPayload = () => {
    if (!parsedDoc?.lines) return {};
    const selections = {};

    FIELD_DEFS.forEach(({ key }) => {
      // 1. First check if line was explicitly clicked / highlighted
      let assignedIndices = Object.entries(lineFieldMap)
        .filter(([, fKey]) => fKey === key)
        .map(([lIdx]) => Number(lIdx))
        .sort((a, b) => a - b);

      const val = (fieldValues[key] || '').trim();

      // 2. If not clicked, but user typed a value on the right, auto-find matching line in document
      if (assignedIndices.length === 0 && val && parsedDoc.lines.length > 0) {
        const lowerVal = val.toLowerCase();
        const foundIdx = parsedDoc.lines.findIndex((l) => l.toLowerCase().includes(lowerVal));
        if (foundIdx >= 0) {
          assignedIndices = [foundIdx];
        } else {
          // Fallback to first line so template saves without error
          assignedIndices = [0];
        }
      }

      if (assignedIndices.length > 0 && val) {
        const firstLine = parsedDoc.lines[assignedIndices[0]] || '';
        const pos = firstLine.toLowerCase().indexOf(val.toLowerCase());

        selections[key] = {
          lineIndexes: assignedIndices,
          value: val,
          before: pos >= 0 ? firstLine.slice(0, pos) : '',
          after: pos >= 0 ? firstLine.slice(pos + val.length) : '',
        };
      }
    });

    return selections;
  };

  // Save / Train the Template
  const handleSaveTemplate = async (e) => {
    e.preventDefault();
    if (!clientForm.client_name.trim()) {
      showToast('Please provide a Client / Layout Name', 'error');
      return;
    }
    if (!parsedDoc) {
      showToast('Please upload a sample PDF work order first', 'error');
      return;
    }

    const selections = buildSelectionsPayload();
    if (Object.keys(selections).length === 0) {
      showToast('Please highlight at least one field on the document', 'error');
      return;
    }

    try {
      setSavingTemplate(true);
      const payload = {
        client_name: clientForm.client_name.trim(),
        client_code: clientForm.client_code.trim() || undefined,
        sender_email_domain: clientForm.sender_email_domain.trim() || undefined,
        sample_file_url: parsedDoc.fileUrl,
        sample_file_name: parsedDoc.fileName,
        default_pipeline_stage: clientForm.default_pipeline_stage,
        ai_prompt_instructions: clientForm.ai_prompt_instructions.trim() || undefined,
        lines: parsedDoc.lines,
        selections,
      };

      await workOrderTemplateService.createTemplate(payload);
      showToast(`✓ Template for "${clientForm.client_name}" trained and saved successfully!`, 'success');
      loadTemplates();
      setActiveTab('templates');
    } catch (err) {
      showToast(err.message || 'Failed to save template', 'error');
    } finally {
      setSavingTemplate(false);
    }
  };

  // Test Ingestion Execution
  const handleTestParse = async (file) => {
    if (!file) return;
    try {
      setTestingParse(true);
      setTestResult(null);
      const res = await workOrderTemplateService.testParse(file, selectedTemplateForTest || undefined);
      setTestResult(res?.data);
      showToast('PDF parsed successfully! Review the extracted fields below.', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to parse test PDF', 'error');
    } finally {
      setTestingParse(false);
    }
  };

  // Direct Create Work Order from Test Result
  const handleCreateJobFromTest = async () => {
    if (!testResult?.extractedFields) return;
    const f = testResult.extractedFields;

    try {
      setCreatingJob(true);
      const res = await workOrderTemplateService.createJobFromPdf({
        contactName: f.contactName,
        contactPhone: f.contactPhone,
        contactEmail: f.contactEmail,
        workOrderReference: f.workOrderReference,
        address: f.address,
        description: f.description,
        priority: f.priority || 'NORMAL',
        section: testResult.defaultStage || 'Jobs Waiting Booking',
        templateId: testResult.templateId || undefined,
      });

      showToast(`✓ Work Order #${res?.data?.jobNumber} created in "${res?.data?.stage}"!`, 'success');
      setTestResult(null);
      setTestFile(null);
    } catch (err) {
      showToast(err.message || 'Failed to create work order', 'error');
    } finally {
      setCreatingJob(false);
    }
  };

  // Delete Template
  const handleDeleteTemplate = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete template "${name}"?`)) return;
    try {
      await workOrderTemplateService.deleteTemplate(id);
      showToast(`✓ Template "${name}" deleted`, 'success');
      loadTemplates();
    } catch (err) {
      showToast(err.message || 'Failed to delete template', 'error');
    }
  };

  return (
    <div className="space-y-6 max-w-full overflow-x-hidden text-slate-800">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#00204a] text-white flex items-center justify-center shadow-md">
              <Sparkles size={20} className="text-amber-400" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl md:text-3xl font-black text-[#00204a] tracking-tight leading-tight">
                Work Order AI Trainer
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 font-medium">
                Teach the system different client PDF formats so incoming jobs are processed automatically.
              </p>
            </div>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl border border-slate-200">
          <button
            onClick={() => setActiveTab('trainer')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'trainer'
                ? 'bg-white text-[#00204a] shadow-xs'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Train New Layout
          </button>
          <button
            onClick={() => setActiveTab('test')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'test'
                ? 'bg-white text-[#00204a] shadow-xs'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Test Live Ingestion
          </button>
          <button
            onClick={() => setActiveTab('templates')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'templates'
                ? 'bg-white text-[#00204a] shadow-xs'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <span>Saved Clients</span>
            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-slate-200 text-slate-700 font-black">
              {templates.length}
            </span>
          </button>
        </div>
      </div>

      {/* --- TAB 1: TRAINER --- */}
      {activeTab === 'trainer' && (
        <motion.div variants={slideInBottom} initial="hidden" animate="visible" className="space-y-6">
          {/* Top Client Setup Card */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
            <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider mb-4 flex items-center gap-2">
              <Building2 size={16} className="text-[#00204a]" />
              Step 1: Client & Layout Profile
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Client / Company Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Martin & Co, True Blue, Asana"
                  value={clientForm.client_name}
                  onChange={(e) => setClientForm({ ...clientForm, client_name: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#00204a]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Client Code (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. MC, TRUEB, ASANA"
                  value={clientForm.client_code}
                  onChange={(e) => setClientForm({ ...clientForm, client_code: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#00204a]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Email Domain for Auto-Match
                </label>
                <input
                  type="text"
                  placeholder="e.g. martinco.com, fixflo.com"
                  value={clientForm.sender_email_domain}
                  onChange={(e) => setClientForm({ ...clientForm, sender_email_domain: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#00204a]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Default Pipeline Stage
                </label>
                <select
                  value={clientForm.default_pipeline_stage}
                  onChange={(e) => setClientForm({ ...clientForm, default_pipeline_stage: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-800 focus:outline-none focus:border-[#00204a]"
                >
                  <option value="Jobs Waiting Booking">Jobs Waiting Booking</option>
                  <option value="Quotes">Quotes (Awaiting Photos)</option>
                  <option value="Jobs">Jobs (Active)</option>
                  <option value="Completed Quotes">Completed Quotes</option>
                </select>
              </div>
            </div>
          </div>

          {/* Interactive Training Split Canvas */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Document Viewer (7 cols) */}
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <FileText size={16} className="text-[#00204a]" />
                    Step 2: Upload & Highlight Work Order
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Click any line to link it with the active field on the right.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingPdf}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-[#00204a] bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
                >
                  <Upload size={14} />
                  {parsedDoc ? 'Change PDF' : 'Upload Sample PDF'}
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files?.[0]) handleSampleUpload(e.target.files[0]);
                  }}
                />
              </div>

              {/* Upload Zone / Document Lines */}
              {!parsedDoc ? (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-slate-300 hover:border-[#00204a] rounded-2xl p-12 text-center cursor-pointer transition-all bg-slate-50/50 hover:bg-blue-50/20"
                >
                  {uploadingPdf ? (
                    <LoadingSpinner message="Reading and analyzing PDF layout with AI..." />
                  ) : (
                    <div className="flex flex-col items-center gap-3">
                      <div className="w-14 h-14 rounded-2xl bg-white border border-slate-200 flex items-center justify-center text-[#00204a] shadow-xs">
                        <Upload size={24} />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-800">
                          Click to upload sample PDF work order
                        </p>
                        <p className="text-xs text-slate-400 mt-1">
                          Supported format: Standard text-based PDF (up to 25 MB)
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-500 pb-2 border-b border-slate-100">
                    <span className="font-semibold truncate max-w-[280px]">
                      📄 {parsedDoc.fileName}
                    </span>
                    <span>{parsedDoc.lines.length} readable lines</span>
                  </div>

                  {/* Document Lines Viewer */}
                  <div className="max-h-[560px] overflow-y-auto space-y-1 p-2 rounded-xl bg-slate-50 border border-slate-200 font-mono text-xs">
                    {parsedDoc.lines.map((line, idx) => {
                      const assignedFieldKey = lineFieldMap[idx];
                      const fieldDef = FIELD_DEFS.find((f) => f.key === assignedFieldKey);

                      return (
                        <div
                          key={idx}
                          onClick={() => handleLineClick(idx, line)}
                          className={`group flex items-start gap-3 p-2 rounded-lg cursor-pointer transition-all select-none ${
                            fieldDef
                              ? `${fieldDef.color} border shadow-xs`
                              : 'hover:bg-white hover:shadow-xs border border-transparent text-slate-700'
                          }`}
                        >
                          <span className="w-6 text-[10px] text-slate-400 font-mono text-right flex-shrink-0 pt-0.5">
                            {idx + 1}
                          </span>
                          <span className="flex-1 break-words leading-relaxed font-sans font-medium text-xs">
                            {line}
                          </span>
                          {fieldDef && (
                            <span
                              className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border flex-shrink-0 ${fieldDef.badgeColor}`}
                            >
                              {fieldDef.label}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Right: Field Mapping Cards (5 cols) */}
            <div className="lg:col-span-5 space-y-4">
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
                <div>
                  <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <Layers size={16} className="text-[#00204a]" />
                    Step 3: Map Key Client Fields
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Select a field below, then click lines on the document to link them.
                  </p>
                </div>

                <div className="space-y-3">
                  {FIELD_DEFS.map((field) => {
                    const Icon = field.icon;
                    const isActive = activeFieldKey === field.key;
                    const value = fieldValues[field.key];
                    const source = fieldSources[field.key];

                    return (
                      <div
                        key={field.key}
                        onClick={() => setActiveFieldKey(field.key)}
                        className={`p-3.5 rounded-xl border-2 transition-all cursor-pointer ${
                          isActive
                            ? 'border-[#00204a] bg-blue-50/30 shadow-xs'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <div className="flex items-center gap-2">
                            <Icon size={14} className={isActive ? 'text-[#00204a]' : 'text-slate-400'} />
                            <span className="text-xs font-black text-slate-800">
                              {field.label}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            {source && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-600 uppercase">
                                {source}
                              </span>
                            )}
                            {isActive && (
                              <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-[#00204a] text-white">
                                Active Target
                              </span>
                            )}
                          </div>
                        </div>

                        <input
                          type="text"
                          value={value || ''}
                          placeholder={`No ${field.label.toLowerCase()} selected`}
                          onChange={(e) => {
                            setFieldValues({ ...fieldValues, [field.key]: e.target.value });
                            setFieldSources({ ...fieldSources, [field.key]: 'manual' });
                          }}
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-[#00204a]"
                        />
                        <p className="text-[11px] text-slate-400 mt-1">{field.help}</p>
                      </div>
                    );
                  })}
                </div>

                {/* Additional AI Instructions */}
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Special Parsing Notes (Optional)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="e.g. Reference is always prefixed with 'Job ID:'. Postcode is in address line 3."
                    value={clientForm.ai_prompt_instructions}
                    onChange={(e) => setClientForm({ ...clientForm, ai_prompt_instructions: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-[#00204a]"
                  />
                </div>

                {/* Save Button */}
                <motion.button
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                  disabled={savingTemplate || !parsedDoc}
                  onClick={handleSaveTemplate}
                  className="w-full py-3 rounded-xl font-black text-xs uppercase tracking-wider text-white bg-[#00204a] hover:bg-[#001738] disabled:opacity-50 disabled:cursor-not-allowed shadow-md cursor-pointer transition-all flex items-center justify-center gap-2"
                >
                  {savingTemplate ? (
                    <LoadingSpinner message="Training and saving template..." />
                  ) : (
                    <>
                      <CheckCircle2 size={16} />
                      Save & Train Client Template
                    </>
                  )}
                </motion.button>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* --- TAB 2: TEST LIVE INGESTION --- */}
      {activeTab === 'test' && (
        <motion.div variants={slideInBottom} initial="hidden" animate="visible" className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
            <div>
              <h3 className="text-base font-black text-slate-900 tracking-tight flex items-center gap-2">
                <Play size={18} className="text-[#00204a]" />
                Test Work Order Ingestion on a Live PDF
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Upload any PDF work order. The system will auto-detect the matching client template, extract the 4 fields, and let you create a live job with one click.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-3">
              <div className="w-full sm:w-64">
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Force Specific Template (Optional)
                </label>
                <select
                  value={selectedTemplateForTest}
                  onChange={(e) => setSelectedTemplateForTest(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-[#00204a]"
                >
                  <option value="">⚡ Auto-Detect Matching Client</option>
                  {templates.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.client_name} {t.client_code ? `(${t.client_code})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="w-full sm:flex-1 pt-4 sm:pt-0">
                <button
                  type="button"
                  onClick={() => testFileInputRef.current?.click()}
                  disabled={testingParse}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-[#00204a] hover:bg-[#001738] shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  <Upload size={16} />
                  {testingParse ? 'Parsing with AI Engine...' : 'Choose PDF to Test'}
                </button>
                <input
                  ref={testFileInputRef}
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      setTestFile(f);
                      handleTestParse(f);
                    }
                  }}
                />
              </div>
            </div>

            {/* Test Results Card */}
            {testResult && (
              <div className="mt-6 p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                      Extraction Results
                    </span>
                    <h4 className="text-sm font-black text-slate-800">
                      📄 {testResult.fileName}
                    </h4>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-800 border border-blue-200">
                      Template: {testResult.templateUsed}
                    </span>
                    {testResult.detection === 'auto' && (
                      <span className="px-2 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-200">
                        Auto-Matched
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-3 bg-white rounded-xl border border-slate-200">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">
                      Contact Name & Phone
                    </span>
                    <p className="text-sm font-black text-slate-800 mt-0.5">
                      {testResult.extractedFields?.contactName || 'N/A'}
                    </p>
                    <p className="text-xs text-slate-600">
                      📞 {testResult.extractedFields?.contactPhone || 'No phone'}
                      {testResult.extractedFields?.contactEmail ? ` • ✉️ ${testResult.extractedFields.contactEmail}` : ''}
                    </p>
                  </div>

                  <div className="p-3 bg-white rounded-xl border border-slate-200">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">
                      Reference Number
                    </span>
                    <p className="text-sm font-black text-purple-700 mt-0.5">
                      {testResult.extractedFields?.workOrderReference || 'No reference found'}
                    </p>
                    <span className="text-[10px] text-slate-400">
                      Source: {testResult.fieldSources?.workOrderReference || 'heuristic'}
                    </span>
                  </div>

                  <div className="p-3 bg-white rounded-xl border border-slate-200">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">
                      Property Address
                    </span>
                    <p className="text-xs font-bold text-slate-800 mt-0.5">
                      📍 {testResult.extractedFields?.address || 'N/A'}
                    </p>
                  </div>

                  <div className="p-3 bg-white rounded-xl border border-slate-200">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">
                      Scope of Works
                    </span>
                    <p className="text-xs text-slate-700 mt-0.5 line-clamp-3">
                      {testResult.extractedFields?.description || 'N/A'}
                    </p>
                  </div>
                </div>

                {/* Live Create Job Button */}
                <div className="pt-2 flex justify-end">
                  <button
                    onClick={handleCreateJobFromTest}
                    disabled={creatingJob}
                    className="px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider text-white bg-emerald-600 hover:bg-emerald-700 shadow-md transition-all cursor-pointer flex items-center gap-2"
                  >
                    {creatingJob ? (
                      <LoadingSpinner message="Creating job in pipeline..." />
                    ) : (
                      <>
                        <CheckCircle2 size={16} />
                        Create Work Order in Pipeline ({testResult.defaultStage})
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      )}

      {/* --- TAB 3: SAVED CLIENT TEMPLATES --- */}
      {activeTab === 'templates' && (
        <motion.div variants={slideInBottom} initial="hidden" animate="visible" className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs overflow-hidden">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider">
                  Trained Client Formats
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Templates currently active for automatic email and upload parsing.
                </p>
              </div>

              <button
                onClick={() => setActiveTab('trainer')}
                className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-white bg-[#00204a] hover:bg-[#001738] shadow-xs transition-all cursor-pointer"
              >
                + Train Another Client
              </button>
            </div>

            {loadingTemplates ? (
              <LoadingSpinner message="Loading client templates..." />
            ) : templates.length === 0 ? (
              <div className="text-center py-12 text-slate-500 text-xs">
                No client templates trained yet. Click "Train New Layout" to get started!
              </div>
            ) : (
              <div className="overflow-x-auto mt-4">
                <table className="w-full text-left text-xs whitespace-nowrap">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-400 font-bold uppercase tracking-wider">
                      <th className="pb-3">Client / Layout Name</th>
                      <th className="pb-3">Client Code</th>
                      <th className="pb-3">Email Domain</th>
                      <th className="pb-3">Target Pipeline Stage</th>
                      <th className="pb-3 text-center">Jobs Processed</th>
                      <th className="pb-3">Last Used</th>
                      <th className="pb-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                    {templates.map((tpl) => (
                      <tr key={tpl.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 font-bold text-slate-900 flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center font-black text-xs border border-blue-200">
                            {tpl.client_name.charAt(0).toUpperCase()}
                          </div>
                          <span>{tpl.client_name}</span>
                        </td>
                        <td className="py-3 font-mono text-purple-700">
                          {tpl.client_code || '—'}
                        </td>
                        <td className="py-3 font-mono text-slate-500">
                          {tpl.sender_email_domain ? `@${tpl.sender_email_domain}` : '—'}
                        </td>
                        <td className="py-3">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                            {tpl.default_pipeline_stage}
                          </span>
                        </td>
                        <td className="py-3 text-center font-bold text-emerald-700">
                          {tpl.total_processed_count || 0}
                        </td>
                        <td className="py-3 text-slate-400 text-[11px]">
                          {tpl.last_used_at ? new Date(tpl.last_used_at).toLocaleDateString() : 'Never'}
                        </td>
                        <td className="py-3 text-right">
                          <button
                            onClick={() => handleDeleteTemplate(tpl.id, tpl.client_name)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                            title="Delete Template"
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </motion.div>
      )}

      {/* Toast notifications */}
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}
