import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { UserPlus, Search, Edit2, Trash2, Eye, Phone, Mail, MapPin, Loader2, AlertCircle, ExternalLink, User } from 'lucide-react';
import { tenantService } from '../../services/tenantService';
import FormModal from '../../components/modals/FormModal';
import { FormField } from '../../components/forms/FormFields';
import Toast from '../../components/common/Toast';
import { slideInBottom, staggerContainer, staggerItem } from '../../utils/motionVariants';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Pagination from '../../components/common/Pagination';
import { resolveMediaUrl } from '../../utils/mediaResolver';

import MultiPhoneEditor, { initPhonesFromRecord, normalizePhonesForSubmit } from '../../components/forms/MultiPhoneEditor';

const emptyTenantForm = {
  name: '',
  phone: '',
  contactPhones: [{ name: '', phone: '' }],
  email: '',
  address: '',
  notes: '',
};

function formatPhoneNumber(phone) {
  if (!phone) return '';
  let clean = String(phone).trim().replace(/[\s\-\(\)]/g, '');
  if (!clean) return '';
  if (clean.startsWith('+')) return clean;
  if (clean.startsWith('00')) return '+' + clean.substring(2);
  if (/^07\d{9}$/.test(clean)) return '+44' + clean.substring(1);
  if (/^44\d{10}$/.test(clean)) return '+' + clean;
  if (/^[6-9]\d{9}$/.test(clean)) return '+91' + clean;
  if (/^0[6-9]\d{9}$/.test(clean)) return '+91' + clean.substring(1);
  if (/^91[6-9]\d{9}$/.test(clean)) return '+' + clean;
  if (/^\d{10}$/.test(clean)) return '+91' + clean;
  return clean;
}

function normalizeTenant(t) {
  let additionalPhones = [];
  const rawExtra = t.additionalPhones ?? t.additional_phones;
  if (Array.isArray(rawExtra)) {
    additionalPhones = rawExtra;
  } else if (typeof rawExtra === 'string' && rawExtra.trim()) {
    try {
      additionalPhones = JSON.parse(rawExtra);
    } catch {
      additionalPhones = [];
    }
  }
  return {
    id: t.id,
    name: t.full_name || t.name || '',
    full_name: t.full_name || t.name || '',
    phone: formatPhoneNumber(t.phone),
    additionalPhones: initPhonesFromRecord(t.phone, additionalPhones).filter((p) => p.phone),
    email: t.email || '',
    address: t.address || '',
    notes: t.notes || '',
    avatarUrl: t.avatar_url || '',
    documentUrl: t.document_url || '',
    createdAt: t.created_at ? new Date(t.created_at).toLocaleDateString() : 'N/A',
  };
}

export default function MaintenanceTenantsPage() {
  const [tenants, setTenants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTenant, setEditingTenant] = useState(null);
  const [viewingTenant, setViewingTenant] = useState(null);
  const [deletingTenantId, setDeletingTenantId] = useState(null);
  const [avatarFile, setAvatarFile] = useState(null);
  const [documentFile, setDocumentFile] = useState(null);
  const [form, setForm] = useState(emptyTenantForm);

  const [addressSuggestions, setAddressSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [mapPickerOpen, setMapPickerOpen] = useState(false);

  const handleAddressChange = async (val) => {
    setForm(prev => ({ ...prev, address: val }));
    if (!val || val.length < 3) {
      setAddressSuggestions([]);
      setShowSuggestions(false);
      return;
    }
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(val)}&format=json&limit=5`);
      const data = await res.json();
      setAddressSuggestions(data || []);
      setShowSuggestions(true);
    } catch (e) {
      console.warn('Nominatim error:', e);
    }
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(async (position) => {
      const { latitude, longitude } = position.coords;
      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`);
        const data = await res.json();
        if (data && data.display_name) {
          setForm(prev => ({ ...prev, address: data.display_name }));
        }
      } catch (err) {
        alert("Failed to reverse-geocode current location.");
      }
    }, (err) => {
      alert("Error getting location: " + err.message);
    });
  };

  useEffect(() => {
    const handleMessage = async (e) => {
      if (e.data && e.data.type === 'MAP_COORDINATES_SELECTED') {
        const { lat, lng } = e.data;
        try {
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`);
          const data = await res.json();
          if (data && data.display_name) {
            setForm(prev => ({ ...prev, address: data.display_name }));
          }
        } catch (err) {
          console.warn('Reverse geocode error:', err);
        }
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const loadTenants = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await tenantService.getTenants();
      const list = Array.isArray(res) ? res : res?.data || [];
      setTenants(list.map(normalizeTenant));
    } catch (err) {
      setError(err.message || 'Failed to load residents from server');
      setTenants([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTenants();
  }, [loadTenants]);

  const openAddModal = () => {
    setEditingTenant(null);
    setForm({
      ...emptyTenantForm,
      contactPhones: [{ name: '', phone: '' }],
      avatarUrl: '',
      documentUrl: '',
    });
    setAvatarFile(null);
    setDocumentFile(null);
    setModalOpen(true);
  };

  const openEditModal = (tenant) => {
    setEditingTenant(tenant);
    setForm({
      name: tenant.name || tenant.full_name || '',
      phone: tenant.phone || '',
      contactPhones: initPhonesFromRecord(tenant.phone, tenant.additionalPhones),
      email: tenant.email || '',
      address: tenant.address || '',
      notes: tenant.notes || '',
      avatarUrl: tenant.avatarUrl || '',
      documentUrl: tenant.documentUrl || '',
    });
    setAvatarFile(null);
    setDocumentFile(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (!form.name.trim()) {
      alert('Full Name is mandatory.');
      return;
    }
    const preparedPhones = (Array.isArray(form.contactPhones) ? form.contactPhones : []).map((entry) => {
      const phoneVal = String(entry?.phone || '').trim();
      const nameVal = String(entry?.name || '').trim();
      if (!phoneVal && /^\+?[\d\s\-()]{7,}$/.test(nameVal)) {
        return { name: '', phone: nameVal };
      }
      return { name: nameVal, phone: phoneVal };
    });
    const { primaryPhone, contactPhones } = normalizePhonesForSubmit(preparedPhones);
    const effectivePhone = primaryPhone || form.phone.trim();
    if (!effectivePhone) {
      alert('At least one Phone Number is mandatory.');
      return;
    }
    if (!form.address.trim()) {
      alert('Full Property Address is mandatory.');
      return;
    }

    setSaving(true);
    try {
      const formattedPhone = formatPhoneNumber(effectivePhone);
      const formattedPhones = (contactPhones.length > 0 ? contactPhones : [{ name: '', phone: formattedPhone }]).map((p) => ({
        name: p.name || '',
        phone: formatPhoneNumber(p.phone),
      }));
      const formData = new FormData();
      formData.append('full_name', form.name.trim());
      formData.append('phone', formattedPhone);
      formData.append('additional_phones', JSON.stringify(formattedPhones));
      formData.append('email', form.email.trim());
      formData.append('address', form.address.trim());
      formData.append('notes', form.notes.trim());
      if (avatarFile) {
        formData.append('avatar', avatarFile);
      }
      if (documentFile) {
        formData.append('document', documentFile);
      }

      if (editingTenant) {
        await tenantService.updateTenant(editingTenant.id, formData);
      } else {
        await tenantService.addTenant(formData);
      }
      await loadTenants();
      setModalOpen(false);
      setAvatarFile(null);
      setDocumentFile(null);
    } catch (err) {
      alert(err.message || 'Failed to save resident.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteClick = (id) => {
    setDeletingTenantId(id);
  };

  const confirmDelete = async () => {
    if (!deletingTenantId) return;
    try {
      await tenantService.deleteTenant(deletingTenantId);
      await loadTenants();
      setDeletingTenantId(null);
    } catch (err) {
      alert(err.message || 'Failed to delete resident.');
    }
  };

  useEffect(() => {
    setCurrentPage(1);
  }, [search]);

  const filteredTenants = tenants.filter(
    (t) =>
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      t.email.toLowerCase().includes(search.toLowerCase()) ||
      t.address.toLowerCase().includes(search.toLowerCase()) ||
      t.phone.includes(search)
  );

  const paginatedTenants = filteredTenants.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  return (
    <div className="space-y-6 text-slate-800">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[#00204a] tracking-tight">Tenants & Residents Directory</h1>
          <p className="text-sm text-slate-500 mt-1 font-medium">Manage resident contacts and property maintenance notes</p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tenants or address..."
              className="w-full bg-white border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#00204a] shadow-xs"
            />
          </div>

          <motion.button
            whileHover={{ scale: 1.02, y: -1 }}
            whileTap={{ scale: 0.98 }}
            onClick={openAddModal}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-white bg-[#00204a] hover:bg-[#001738] shadow-md transition-all cursor-pointer flex-shrink-0"
          >
            <UserPlus size={18} /> Add Resident
          </motion.button>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="flex items-center gap-3 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-xs font-semibold">
          <AlertCircle size={16} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Loading State */}
      {loading ? (
        <LoadingSpinner message="Loading residents directory..." />
      ) : (
        <>
          {/* ========= MOBILE TENANT CARDS (visible below md) ========= */}
          <div className="md:hidden space-y-3">
            {filteredTenants.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-slate-400 text-sm">
                No residents found matching search.
              </div>
            ) : (
              paginatedTenants.map((t) => (
                <div
                  key={t.id}
                  className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3"
                >
                  <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-200 overflow-hidden flex items-center justify-center font-black flex-shrink-0 text-sky-700">
                        {t.avatarUrl ? (
                          <img
                            src={resolveMediaUrl(t.avatarUrl)}
                            alt={t.name}
                            className="w-full h-full object-cover"
                            onError={(e) => { e.currentTarget.style.display = 'none'; e.currentTarget.nextSibling.style.display = 'flex'; }}
                          />
                        ) : null}
                        <span
                          className="w-full h-full flex items-center justify-center font-black text-sky-700"
                          style={{ display: t.avatarUrl ? 'none' : 'flex' }}
                        >
                          {(t.full_name || t.name || '?').charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-slate-900 leading-tight">{t.name}</h3>
                        <p className="text-[10px] text-slate-400 mt-0.5 font-mono">Added {t.createdAt}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => setViewingTenant(t)}
                        className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer border border-slate-200"
                        title="View Resident"
                      >
                        <Eye size={15} />
                      </button>
                      <button
                        onClick={() => openEditModal(t)}
                        className="p-2 rounded-lg text-sky-600 hover:bg-sky-50 transition-colors cursor-pointer border border-sky-200"
                        title="Edit Resident"
                      >
                        <Edit2 size={15} />
                      </button>
                      <button
                        onClick={() => handleDeleteClick(t.id)}
                        className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer border border-slate-200"
                        title="Delete Resident"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="flex items-start gap-2 text-slate-700">
                      <MapPin size={14} className="text-slate-400 flex-shrink-0 mt-0.5" />
                      <span className="font-medium text-slate-800">{t.address}</span>
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(t.address)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#00204a] hover:text-sky-800 transition-colors ml-1 inline-flex items-center shrink-0"
                        title="View on Map"
                      >
                        <ExternalLink size={12} className="inline" />
                      </a>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                      <div className="flex flex-col gap-1 bg-slate-50 p-2 rounded-xl text-slate-700 border border-slate-200">
                        <div className="flex items-center gap-2">
                          <Phone size={13} className="text-emerald-600 flex-shrink-0" />
                          <span className="font-bold text-emerald-800">{t.phone}</span>
                        </div>
                        {Array.isArray(t.additionalPhones) && t.additionalPhones.slice(1).map((p, idx) => (
                          <div key={idx} className="flex items-center gap-1.5 text-[11px] text-slate-600 pl-5">
                            <span className="font-semibold">{p.phone}</span>
                            {p.name && <span className="text-slate-400">({p.name})</span>}
                          </div>
                        ))}
                      </div>
                      {t.email && (
                        <div className="flex items-center gap-2 bg-slate-50 p-2 rounded-xl text-slate-700 border border-slate-200 truncate">
                          <Mail size={13} className="text-sky-600 flex-shrink-0" />
                          <span className="truncate">{t.email}</span>
                        </div>
                      )}
                    </div>

                    {t.notes && (
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 italic">
                        {t.notes}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* ========= DESKTOP TENANTS TABLE (hidden below md) ========= */}
          <motion.div
            variants={slideInBottom}
            initial="hidden"
            animate="visible"
            className="hidden md:block bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm"
          >
            <div className="overflow-x-auto scrollbar-thin">
              <table className="w-full text-left text-xs min-w-[800px]">
                <thead className="bg-[#00204a] text-white font-extrabold uppercase tracking-wider">
                  <tr>
                    <th className="px-5 py-3.5 whitespace-nowrap">Resident Name</th>
                    <th className="px-5 py-3.5 whitespace-nowrap">Address / Unit</th>
                    <th className="px-5 py-3.5 whitespace-nowrap">Contact Details</th>
                    <th className="px-5 py-3.5 whitespace-nowrap">Notes</th>
                    <th className="px-5 py-3.5 text-right whitespace-nowrap min-w-[120px] pr-6">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700 font-medium">
                  {filteredTenants.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-8 text-center text-slate-400">
                        No residents found matching search.
                      </td>
                    </tr>
                  ) : (
                    paginatedTenants.map((t) => (
                      <tr key={t.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-5 py-4 font-bold text-slate-900 whitespace-nowrap">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-sky-50 border border-sky-200 overflow-hidden flex items-center justify-center font-black text-sky-800 shrink-0">
                              {t.avatarUrl ? (
                                <img
                                  src={resolveMediaUrl(t.avatarUrl)}
                                  alt={t.name}
                                  className="w-full h-full object-cover"
                                  onError={(e) => { e.currentTarget.style.display = 'none'; e.currentTarget.nextSibling.style.display = 'flex'; }}
                                />
                              ) : null}
                              <span
                                className="w-full h-full flex items-center justify-center font-black text-sky-800"
                                style={{ display: t.avatarUrl ? 'none' : 'flex' }}
                              >
                                {(t.full_name || t.name || '?').charAt(0).toUpperCase()}
                              </span>
                            </div>
                            <div>
                              <p className="text-sm font-bold text-slate-900">{t.name}</p>
                              <p className="text-[10px] text-slate-400 font-mono">Added {t.createdAt}</p>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center gap-1.5 text-slate-800">
                            <MapPin size={14} className="text-slate-400 flex-shrink-0" />
                            <span className="truncate max-w-[160px] lg:max-w-[200px]" title={t.address}>{t.address}</span>
                            <a
                              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(t.address)}`}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[#00204a] hover:text-sky-800 transition-colors shrink-0 inline-flex items-center"
                              title="View on Map"
                            >
                              <ExternalLink size={12} className="inline" />
                            </a>
                          </div>
                        </td>

                        <td className="px-5 py-4 space-y-1 whitespace-nowrap">
                          <div className="flex items-center gap-1.5 text-slate-800">
                            <Phone size={13} className="text-slate-400 shrink-0" />
                            <span>{t.phone}</span>
                            {Array.isArray(t.additionalPhones) && t.additionalPhones.length > 1 && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
                                +{t.additionalPhones.length - 1}
                              </span>
                            )}
                          </div>
                          {Array.isArray(t.additionalPhones) && t.additionalPhones.slice(1).map((p, idx) => (
                            <div key={idx} className="flex items-center gap-1.5 text-[11px] text-slate-500 pl-4">
                              <span>{p.phone}</span>
                              {p.name && <span className="text-slate-400">({p.name})</span>}
                            </div>
                          ))}
                          {t.email ? (
                            <div className="flex items-center gap-1.5 text-slate-500">
                              <Mail size={13} className="text-slate-400 shrink-0" />
                              <span className="truncate max-w-[160px] lg:max-w-none">{t.email}</span>
                            </div>
                          ) : (
                            <span className="text-[10px] text-slate-400 italic">No email</span>
                          )}
                        </td>

                        <td className="px-5 py-4 max-w-[160px] lg:max-w-xs truncate text-slate-600" title={t.notes || ''}>
                          {t.notes || <span className="text-slate-400 italic">No notes</span>}
                        </td>

                        <td className="px-5 py-4 text-right whitespace-nowrap min-w-[120px] pr-6">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => setViewingTenant(t)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                              title="View Resident"
                            >
                              <Eye size={15} />
                            </button>
                            <button
                              onClick={() => openEditModal(t)}
                              className="p-1.5 rounded-lg text-sky-600 hover:bg-sky-50 transition-colors cursor-pointer"
                              title="Edit Resident"
                            >
                              <Edit2 size={15} />
                            </button>
                            <button
                              onClick={() => handleDeleteClick(t.id)}
                              className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                              title="Delete Resident"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </motion.div>

          {/* Pagination Controls */}
          <Pagination
            currentPage={currentPage}
            totalItems={filteredTenants.length}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
            className="mt-4"
          />
        </>
      )}

      {/* Add / Edit Tenant Modal */}
      <FormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingTenant ? 'Edit Resident Information' : 'Add New Resident / Tenant'}
        onSubmit={handleSubmit}
        submitLabel={saving ? 'Saving...' : editingTenant ? 'Update Resident' : 'Save Resident'}
      >
        <div className="space-y-4">
          {/* Avatar / Profile Picture Uploader */}
          <div className="flex flex-col items-center justify-center pb-2">
            <div className="relative group cursor-pointer" onClick={() => document.getElementById('resident-avatar-input').click()}>
              <div className="w-20 h-20 rounded-full border-2 border-slate-200 overflow-hidden bg-slate-100 flex items-center justify-center relative shadow-sm group-hover:border-[#00204a] transition-all">
                {avatarFile ? (
                  <img
                    src={URL.createObjectURL(avatarFile)}
                    alt="Preview"
                    className="w-full h-full object-cover"
                  />
                ) : form.avatarUrl ? (
                  <img
                    src={resolveMediaUrl(form.avatarUrl)}
                    alt="Resident Avatar"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="text-slate-400 w-8 h-8" />
                )}
                
                {/* Overlay camera icon on hover */}
                <div className="absolute inset-0 bg-[#00204a]/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity rounded-full">
                  <span className="text-white text-[10px] font-bold">Upload</span>
                </div>
              </div>
            </div>
            <input
              id="resident-avatar-input"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => {
                if (e.target.files?.[0]) {
                  setAvatarFile(e.target.files[0]);
                }
              }}
              className="hidden"
            />
            <p className="text-[11px] text-slate-500 font-bold mt-1.5">Click to upload photo</p>
          </div>

          <FormField
            label="Full Name *"
            name="name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="e.g. John Doe"
          />

          <div className="space-y-3">
            <MultiPhoneEditor
              label="Contact Phone Numbers *"
              phones={form.contactPhones}
              onChange={(phones) =>
                setForm((prev) => ({
                  ...prev,
                  contactPhones: phones,
                  phone: phones[0]?.phone || '',
                }))
              }
              placeholder="e.g. 9999999999 or +44 7700 900077"
              helperText="Add multiple resident phone numbers for this property. All SMS numbers will receive booking links."
            />
            <FormField
              label="Email Address (Optional)"
              name="email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="resident@example.com"
            />
          </div>

          <div className="relative">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Property Address & Unit *</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={form.address}
                onChange={(e) => handleAddressChange(e.target.value)}
                placeholder="e.g. 742 Evergreen Terrace, Apt 4B"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#00204a] focus:bg-white"
              />
              <button
                type="button"
                onClick={handleUseCurrentLocation}
                className="px-2.5 py-2 bg-sky-50 border border-sky-200 rounded-xl text-sky-700 font-bold hover:bg-sky-100 text-xs shrink-0 cursor-pointer"
                title="Use Current Location"
              >
                📍 GPS
              </button>
              <button
                type="button"
                onClick={() => setMapPickerOpen(!mapPickerOpen)}
                className="px-2.5 py-2 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-700 font-bold hover:bg-emerald-100 text-xs shrink-0 cursor-pointer"
                title="Select on Map"
              >
                🗺️ Map
              </button>
            </div>

            {/* Address Suggestions Dropdown */}
            {showSuggestions && addressSuggestions.length > 0 && (
              <div className="absolute z-50 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-40 overflow-y-auto divide-y divide-slate-100 text-[11px] font-medium text-slate-700">
                {addressSuggestions.map((item, idx) => (
                  <div
                    key={idx}
                    onClick={() => {
                      setForm(prev => ({ ...prev, address: item.display_name }));
                      setShowSuggestions(false);
                    }}
                    className="px-3 py-2 hover:bg-slate-50 cursor-pointer"
                  >
                    {item.display_name}
                  </div>
                ))}
              </div>
            )}

            {/* Leaflet IFrame Map Picker */}
            {mapPickerOpen && (
              <div className="mt-2 h-44 rounded-xl overflow-hidden border border-slate-200 relative">
                <iframe
                  src="/map-picker.html"
                  className="w-full h-full border-0"
                  title="OSM Map Picker"
                />
                <button
                  type="button"
                  onClick={() => setMapPickerOpen(false)}
                  className="absolute top-2 right-2 bg-white/95 border border-slate-200 rounded-lg p-1 text-slate-600 hover:text-slate-900 shadow-sm text-[10px] font-bold cursor-pointer"
                >
                  Done
                </button>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Notes / Instructions</label>
            <textarea
              rows={3}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="e.g. Preferred contact hours, pet notes, gate codes..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#00204a] focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Agreement / ID Document</label>
            <input
              id="resident-document-input"
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              onChange={(e) => {
                if (e.target.files?.[0]) {
                  setDocumentFile(e.target.files[0]);
                }
              }}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-[#00204a]"
            />
            {form.documentUrl && (
              <p className="text-[10px] text-slate-400 mt-1">
                Current Document: <a href={resolveMediaUrl(form.documentUrl)} target="_blank" rel="noreferrer" className="underline font-bold text-slate-600">{form.documentUrl.substring(form.documentUrl.lastIndexOf('/') + 1)}</a>
              </p>
            )}
          </div>
        </div>
      </FormModal>

      {/* View Tenant Details Modal */}
      <FormModal
        isOpen={!!viewingTenant}
        onClose={() => setViewingTenant(null)}
        title={viewingTenant?.name || 'Resident Details'}
      >
        {viewingTenant && (
          <div className="space-y-4 text-xs">
            {/* Profile Avatar */}
            <div className="flex justify-center pb-1">
              <div className="w-16 h-16 rounded-full border-2 border-slate-200 overflow-hidden bg-sky-50 flex items-center justify-center shadow-sm">
                {viewingTenant.avatarUrl ? (
                  <img
                    src={resolveMediaUrl(viewingTenant.avatarUrl)}
                    alt={viewingTenant.name}
                    className="w-full h-full object-cover"
                    onError={(e) => { e.currentTarget.style.display = 'none'; e.currentTarget.nextSibling.style.display = 'flex'; }}
                  />
                ) : null}
                <span
                  className="text-2xl font-black text-sky-700"
                  style={{ display: viewingTenant.avatarUrl ? 'none' : 'flex' }}
                >
                  {(viewingTenant.name || '?').charAt(0).toUpperCase()}
                </span>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Resident Name:</span>
                <span className="text-slate-900 font-bold text-sm">{viewingTenant.name}</span>
              </div>
              <div className="flex items-start justify-between gap-4">
                <span className="text-slate-500 font-medium shrink-0">Phone(s):</span>
                <div className="text-right space-y-0.5">
                  {Array.isArray(viewingTenant.additionalPhones) && viewingTenant.additionalPhones.length > 0 ? (
                    viewingTenant.additionalPhones.map((p, idx) => (
                      <div key={idx} className="text-sky-700 font-bold">
                        {p.phone}
                        {p.name && <span className="text-slate-500 font-medium text-[11px] ml-1">({p.name})</span>}
                      </div>
                    ))
                  ) : (
                    <span className="text-sky-700 font-bold">{viewingTenant.phone}</span>
                  )}
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Email:</span>
                <span className="text-slate-800">{viewingTenant.email || 'N/A'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Address:</span>
                <span className="text-slate-800 font-medium">{viewingTenant.address}</span>
              </div>
              {viewingTenant.documentUrl && (
                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <span className="text-slate-500 font-medium">Agreement/ID Document:</span>
                  <a
                    href={resolveMediaUrl(viewingTenant.documentUrl)}
                    target="_blank"
                    rel="noreferrer"
                    className="text-emerald-700 hover:text-emerald-950 font-bold flex items-center gap-1 underline"
                  >
                    View Document <ExternalLink size={12} />
                  </a>
                </div>
              )}
            </div>

            <div>
              <p className="text-slate-500 font-medium mb-1">Notes & Access Info:</p>
              <p className="p-3 rounded-xl bg-slate-50 text-slate-800 leading-relaxed border border-slate-200">
                {viewingTenant.notes || 'No special notes recorded.'}
              </p>
            </div>
          </div>
        )}
      </FormModal>
      {/* Delete Confirmation Modal */}
      <FormModal
        isOpen={!!deletingTenantId}
        onClose={() => setDeletingTenantId(null)}
        title="Confirm Deletion"
      >
        <div className="space-y-4">
          <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 text-red-800 rounded-xl">
            <AlertCircle size={24} className="shrink-0 text-red-600" />
            <p className="text-sm font-medium">Are you sure you want to delete this resident contact? This action cannot be undone.</p>
          </div>
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              onClick={() => setDeletingTenantId(null)}
              className="px-4 py-2.5 rounded-xl text-sm font-bold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={confirmDelete}
              className="px-4 py-2.5 rounded-xl text-sm font-bold text-white bg-red-600 hover:bg-red-700 transition-colors shadow-md"
            >
              Yes, Delete Resident
            </button>
          </div>
        </div>
      </FormModal>
    </div>
  );
}

