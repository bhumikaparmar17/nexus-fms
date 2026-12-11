import { Plus, X, Phone } from 'lucide-react';

export function initPhonesFromRecord(primaryPhone = '', extraPhones = []) {
  const list = [];
  const seen = new Map();

  const pushEntry = (phoneVal, nameVal = '') => {
    const trimmed = String(phoneVal || '').trim();
    if (!trimmed) return;
    const key = trimmed.replace(/\s+/g, '').toLowerCase();
    const rawName = String(nameVal || '').trim();
    const nameLooksLikePhone = /^\+?[\d\s\-()]{7,}$/.test(rawName);
    const cleanName = nameLooksLikePhone ? '' : rawName;
    if (seen.has(key)) {
      const existing = seen.get(key);
      if (!existing.name && cleanName) {
        existing.name = cleanName;
      }
    } else {
      const entry = { name: cleanName, phone: trimmed };
      seen.set(key, entry);
      list.push(entry);
    }
    if (nameLooksLikePhone) {
      pushEntry(rawName, '');
    }
  };

  let parsed = extraPhones;
  if (typeof extraPhones === 'string') {
    try {
      parsed = JSON.parse(extraPhones);
    } catch {
      parsed = [];
    }
  }
  if (Array.isArray(parsed)) {
    for (const item of parsed) {
      if (typeof item === 'string') pushEntry(item, '');
      else if (item && typeof item === 'object') pushEntry(item.phone || item.number, item.name || item.label);
    }
  }

  if (primaryPhone) pushEntry(primaryPhone, '');

  return list.length > 0 ? list : [{ name: '', phone: '' }];
}

export function normalizePhonesForSubmit(phones) {
  const seen = new Set();
  const clean = [];
  for (const item of Array.isArray(phones) ? phones : []) {
    const phone = String(item?.phone || '').trim();
    if (!phone) continue;
    const key = phone.replace(/\s+/g, '').toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    clean.push({
      name: String(item?.name || '').trim(),
      phone,
    });
  }
  return {
    primaryPhone: clean[0]?.phone || '',
    contactPhones: clean,
  };
}

export default function MultiPhoneEditor({
  phones = [],
  onChange,
  label = 'Tenant Phone Number(s) *',
  placeholder = 'e.g. +44 7700 900123',
  showLabelInput = false,
}) {
  const safePhones = phones.length > 0 ? phones : [{ name: '', phone: '' }];

  const handleFieldChange = (idx, field, value) => {
    const updated = safePhones.map((item, i) => (i === idx ? { ...item, [field]: value } : item));
    onChange(updated);
  };

  const handleAddPhone = () => {
    onChange([...safePhones, { name: '', phone: '' }]);
  };

  const handleRemovePhone = (idx) => {
    if (safePhones.length <= 1) {
      onChange([{ name: '', phone: '' }]);
      return;
    }
    onChange(safePhones.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className="block text-xs font-bold text-slate-800">{label}</label>
        <button
          type="button"
          onClick={handleAddPhone}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-extrabold transition-colors cursor-pointer"
        >
          <Plus size={12} /> Add Phone Number
        </button>
      </div>

      <div className="space-y-2">
        {safePhones.map((entry, idx) => (
          <div key={idx} className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-lg bg-slate-100 border border-slate-200 text-slate-500 flex items-center justify-center shrink-0">
              <Phone size={11} />
            </span>
            {showLabelInput && (
              <input
                type="text"
                value={entry.name || ''}
                onChange={(e) => handleFieldChange(idx, 'name', e.target.value)}
                placeholder={`Name / Label (opt.)`}
                className="w-28 sm:w-36 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#00204a] focus:bg-white font-medium"
              />
            )}
            <input
              type="text"
              value={entry.phone || ''}
              onChange={(e) => handleFieldChange(idx, 'phone', e.target.value)}
              placeholder={`Phone #${idx + 1}: ${placeholder}`}
              className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#00204a] focus:bg-white font-medium"
            />
            {safePhones.length > 1 && (
              <button
                type="button"
                onClick={() => handleRemovePhone(idx)}
                className="p-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 border border-red-200 transition-colors cursor-pointer shrink-0"
                title="Remove phone"
              >
                <X size={13} />
              </button>
            )}
          </div>
        ))}
      </div>
      <p className="text-[10px] text-slate-500 font-medium">
        Booking links are sent to all mobile numbers added; only one tenant needs to confirm.
      </p>
    </div>
  );
}
