import React, { useState } from 'react';
import {
  X,
  Shield,
  Palette,
  FileText,
  Tag,
  Copy,
  Check,
  AlertCircle,
} from 'lucide-react';
import { supabase } from '../../../compartido/servicios/supabase';
import { useNotify } from '../../../compartido/ganchos/useNotificar';
import { useAuth } from '../../../aplicacion/proveedores/ContextoAutenticacion';
import {
  CustomRole,
  PRESET_ROLE_COLORS,
  ROLE_LABELS,
  ROLE_ORDER,
  ROLE_PERMISSIONS,
} from '../../../compartido/roles';

interface ModalRolProps {
  initialRole?: CustomRole | null;
  onClose: () => void;
  onSaved: (roleData: CustomRole) => void;
}

export default function ModalRol({ initialRole, onClose, onSaved }: ModalRolProps) {
  const isEditing = Boolean(initialRole);
  const { success: notifySuccess, error: notifyError } = useNotify();
  const { refreshRolePermissions, getRolePermissions } = useAuth();

  const [label, setLabel] = useState(initialRole?.label || '');
  const [roleSlug, setRoleSlug] = useState(initialRole?.role || '');
  const [description, setDescription] = useState(initialRole?.description || '');
  const [selectedColor, setSelectedColor] = useState(initialRole?.color || '#2563eb');
  const [cloneFromRole, setCloneFromRole] = useState<string>('administradores');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Generar slug automático al escribir el nombre si estamos creando
  const handleLabelChange = (val: string) => {
    setLabel(val);
    if (!isEditing) {
      const generated = val
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '') // Quitar tildes
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '');
      setRoleSlug(generated);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim()) {
      setErrorMsg('El nombre del rol es obligatorio.');
      return;
    }
    if (!roleSlug.trim()) {
      setErrorMsg('El identificador técnico del rol es obligatorio.');
      return;
    }

    setSaving(true);
    setErrorMsg('');

    try {
      // Determinar permisos iniciales
      let initialPermissions: string[] = [];
      if (isEditing && initialRole?.permissions) {
        initialPermissions = initialRole.permissions;
      } else if (!isEditing && cloneFromRole) {
        initialPermissions = getRolePermissions(cloneFromRole) || ROLE_PERMISSIONS[cloneFromRole] || [];
      }

      const payload = {
        role: roleSlug.trim().toLowerCase(),
        label: label.trim(),
        description: description.trim() || null,
        color: selectedColor,
        is_custom: isEditing ? (initialRole.is_custom ?? true) : true,
        permissions: initialPermissions,
        updated_at: new Date().toISOString(),
      };

      const { error: upsertError } = await supabase
        .from('role_permissions')
        .upsert(payload, { onConflict: 'role' });

      if (upsertError) {
        // Si la tabla no tiene las nuevas columnas aún, hacemos fallback seguro
        if (upsertError.message?.includes('column')) {
          await supabase
            .from('role_permissions')
            .upsert({
              role: payload.role,
              permissions: payload.permissions,
              updated_at: payload.updated_at,
            }, { onConflict: 'role' });
        } else {
          throw upsertError;
        }
      }

      await refreshRolePermissions();
      notifySuccess(isEditing ? 'Rol actualizado exitosamente' : 'Nuevo rol creado exitosamente');
      onSaved(payload as CustomRole);
      onClose();
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Error al guardar el rol');
      notifyError('No se pudo guardar el rol');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden flex flex-col max-h-[82dvh]">
        {/* Cabecera */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-xs"
              style={{ backgroundColor: selectedColor }}
            >
              <Shield size={20} />
            </div>
            <div>
              <h3 className="font-bold text-sm tracking-tight">
                {isEditing ? `Personalizar Rol: ${initialRole?.label || initialRole?.role}` : 'Crear Nuevo Rol'}
              </h3>
              <p className="text-[11px] text-slate-400">
                {isEditing ? 'Ajusta el color, nombre y descripción visual' : 'Define el nombre, color y permisos del rol'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="flex-1 min-h-0 p-4 sm:p-6 space-y-4 overflow-y-auto">
          {errorMsg && (
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              <AlertCircle size={16} className="shrink-0 mt-0.5 text-rose-500" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Nombre legible */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Nombre Público del Rol <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={label}
              onChange={(e) => handleLabelChange(e.target.value)}
              placeholder="Ej: Supervisor de Almacén, Auditor de Seguridad..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-800 text-sm font-medium focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all"
            />
          </div>

          {/* Identificador / Slug */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Identificador Técnico (Slug) <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <Tag size={15} className="absolute left-3.5 top-3 text-slate-400" />
              <input
                type="text"
                required
                disabled={isEditing}
                value={roleSlug}
                onChange={(e) => setRoleSlug(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '_'))}
                placeholder="ej: supervisor_almacen"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 font-mono text-xs text-slate-700 bg-slate-50/50 disabled:bg-slate-100 disabled:text-slate-500 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all"
              />
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              Código único en minúsculas y sin espacios que se almacena en la base de datos.
            </p>
          </div>

          {/* Descripción */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Descripción del Alcance
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe las responsabilidades o áreas a las que este rol tiene acceso..."
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-slate-800 text-xs focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all"
            />
          </div>

          {/* Selector de Color y Vista Previa */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <Palette size={14} className="text-slate-400" />
                Color del Rol & Badge
              </label>
              {/* Badge Preview en vivo */}
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] text-slate-400 uppercase font-semibold">Vista previa:</span>
                <span
                  className="px-2.5 py-0.5 rounded-md text-[11px] font-bold border tracking-wider uppercase transition-all"
                  style={{
                    backgroundColor: `${selectedColor}15`,
                    color: selectedColor,
                    borderColor: `${selectedColor}40`,
                  }}
                >
                  {label.trim() || 'Nuevo Rol'}
                </span>
              </div>
            </div>

            {/* Muestras de color predefinidas */}
            <div className="grid grid-cols-5 gap-2 p-3 bg-slate-50 rounded-xl border border-slate-200 mb-2">
              {PRESET_ROLE_COLORS.map((col) => {
                const isSelected = selectedColor.toLowerCase() === col.hex.toLowerCase();
                return (
                  <button
                    key={col.hex}
                    type="button"
                    onClick={() => setSelectedColor(col.hex)}
                    className={`h-9 rounded-lg flex items-center justify-center transition-all relative ${
                      isSelected ? 'ring-2 ring-offset-2 ring-slate-900 scale-105 shadow-sm' : 'hover:scale-105'
                    }`}
                    style={{ backgroundColor: col.hex }}
                    title={col.label}
                  >
                    {isSelected && <Check size={16} className="text-white drop-shadow-xs" />}
                  </button>
                );
              })}
            </div>

            {/* Selector de color personalizado Hex */}
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={selectedColor}
                onChange={(e) => setSelectedColor(e.target.value)}
                className="w-9 h-9 rounded-lg border border-slate-200 cursor-pointer p-0.5 shrink-0"
              />
              <input
                type="text"
                value={selectedColor}
                onChange={(e) => setSelectedColor(e.target.value)}
                placeholder="#3b82f6"
                className="w-28 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-mono uppercase text-slate-700"
              />
              <span className="text-[11px] text-slate-400">Personaliza con cualquier código HEX</span>
            </div>
          </div>

          {/* Clonar permisos iniciales (solo al crear) */}
          {!isEditing && (
            <div className="p-3.5 rounded-xl bg-blue-50/60 border border-blue-200/60">
              <label className="block text-xs font-bold text-blue-900 mb-1 flex items-center gap-1.5">
                <Copy size={13} className="text-blue-600" />
                Copiar Permisos Base de:
              </label>
              <select
                value={cloneFromRole}
                onChange={(e) => setCloneFromRole(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-blue-200 bg-white text-xs font-medium text-slate-800"
              >
                {ROLE_ORDER.filter(r => r !== 'super_admin').map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABELS[r] || r}
                  </option>
                ))}
              </select>
              <p className="text-[10px] text-blue-700/80 mt-1">
                El nuevo rol comenzará con los permisos del rol seleccionado. Luego podrás modificarlos en detalle.
              </p>
            </div>
          )}

          {/* Botones de acción */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl text-xs font-bold bg-[#002855] hover:bg-[#003875] text-white transition-all shadow-xs flex items-center gap-1.5 disabled:opacity-50"
            >
              {saving ? 'Guardando...' : isEditing ? 'Guardar Cambios' : 'Crear Rol'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
