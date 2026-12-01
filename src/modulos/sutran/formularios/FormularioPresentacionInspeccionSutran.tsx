import { useState } from 'react';
import { AlertTriangle, ClipboardCheck } from 'lucide-react';
import { supabase } from '../../../compartido/servicios/supabase';
import type { SutranInspectionPresentation, SutranLetter, SutranVisit } from '../../../compartido/servicios/supabase';
import BaseForm, { FormField, FormInput, FormSection, FormSelect, FormTextarea } from '../../../compartido/componentes/formularios/FormularioBase';
import { useNotify } from '../../../compartido/ganchos/useNotificar';
import { useSupabaseQuery } from '../../../compartido/ganchos/useConsultaSupabase';
import { useAuth } from '../../../aplicacion/proveedores/ContextoAutenticacion';

interface SutranInspectionPresentationFormProps {
  presentation?: SutranInspectionPresentation;
  onSave: () => void;
  onClose: () => void;
}

type VisitOption = Pick<SutranVisit, 'id' | 'visit_date' | 'location_name' | 'inspector_name'>;
type LetterOption = Pick<SutranLetter, 'id' | 'letter_number' | 'subject'>;

const formatDate = (value: string) => new Date(`${value}T12:00:00`).toLocaleDateString('es-PE');

const getErrorMessage = (error: unknown, fallback: string) => {
  if (error && typeof error === 'object' && 'message' in error && typeof error.message === 'string') {
    return error.message;
  }
  return fallback;
};

export default function SutranInspectionPresentationForm({ presentation, onSave, onClose }: SutranInspectionPresentationFormProps) {
  const { user } = useAuth();
  const { success, error: notifyError } = useNotify();
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formData, setFormData] = useState({
    visit_id: presentation?.visit_id || '',
    letter_id: presentation?.letter_id || '',
    presentation_date: presentation?.presentation_date || '',
    description: presentation?.description || '',
    notes: presentation?.notes || '',
  });

  const { data: visits, loading: visitsLoading, error: visitsError, refetch: refetchVisits } = useSupabaseQuery<VisitOption[]>(
    'sutran_visits:presentation-options',
    async () => {
      const result = await supabase
        .from('sutran_visits')
        .select('id, visit_date, location_name, inspector_name')
        .order('visit_date', { ascending: false });
      return { data: result.data as VisitOption[] | null, error: result.error };
    },
    { ttl: 0 },
  );

  const { data: letters, loading: lettersLoading, error: lettersError, refetch: refetchLetters } = useSupabaseQuery<LetterOption[]>(
    'sutran_letters:presentation-options',
    async () => {
      const result = await supabase
        .from('sutran_letters')
        .select('id, letter_number, subject')
        .order('issue_date', { ascending: false });
      return { data: result.data as LetterOption[] | null, error: result.error };
    },
    { ttl: 0 },
  );

  const handleChange = (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = event.target;
    setFormData(previous => ({ ...previous, [name]: value }));
    if (errors[name]) setErrors(previous => ({ ...previous, [name]: '' }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!formData.visit_id) nextErrors.visit_id = 'Debe seleccionar una visita SUTRAN.';
    if (!formData.presentation_date) nextErrors.presentation_date = 'La fecha de presentación es obligatoria.';
    if (!formData.description.trim()) nextErrors.description = 'Debe describir lo presentado en la inspección.';
    if (visitsError) nextErrors.visit_id = 'No se pudieron cargar las visitas SUTRAN.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setLoading(true);
    try {
      const payload = {
        visit_id: formData.visit_id,
        letter_id: formData.letter_id || null,
        presentation_date: formData.presentation_date,
        description: formData.description.trim(),
        notes: formData.notes.trim() || null,
      };
      const { error } = presentation
        ? await supabase.from('sutran_inspection_presentations').update(payload).eq('id', presentation.id)
        : await supabase.from('sutran_inspection_presentations').insert([{ ...payload, created_by: user?.id ?? null }]);

      if (error) throw error;
      success(presentation ? 'La presentación se actualizó correctamente.' : 'La presentación se registró correctamente.');
      onSave();
    } catch (error) {
      const message = getErrorMessage(error, 'No se pudo guardar la presentación.');
      setErrors({ submit: message });
      notifyError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <BaseForm
      title={presentation ? 'Editar Presentación en Inspección' : 'Nueva Presentación en Inspección'}
      subtitle="Cada presentación debe estar vinculada a una visita SUTRAN"
      onClose={onClose}
      onSubmit={handleSubmit}
      loading={loading || visitsLoading}
      error={errors.submit}
      maxWidth="3xl"
      accent="orange"
      icon={<ClipboardCheck size={24} />}
      submitLabel="Guardar Presentación"
    >
      <div className="space-y-5 p-1">
        {!visitsLoading && !visitsError && visits?.length === 0 && (
          <div className="flex items-start gap-3 border border-amber-200 bg-amber-50 p-3 text-[11px] text-amber-800">
            <AlertTriangle size={18} className="shrink-0" />
            <p>No hay visitas SUTRAN registradas. Debe crear una visita en “Visitas de Sutran” antes de registrar una presentación.</p>
          </div>
        )}

        {(visitsError || lettersError) && (
          <div className="flex items-start gap-3 border border-amber-200 bg-amber-50 p-3 text-[11px] text-amber-800">
            <AlertTriangle size={18} className="shrink-0" />
            <div className="flex-1">
              <p>{getErrorMessage(visitsError || lettersError, 'No se pudieron cargar las opciones.')}</p>
              <button
                type="button"
                className="mt-1 font-semibold underline"
                onClick={() => {
                  if (visitsError) void refetchVisits();
                  if (lettersError) void refetchLetters();
                }}
              >
                Reintentar carga
              </button>
            </div>
          </div>
        )}

        <FormSection title="Relación con SUTRAN" color="orange" columns={2}>
          <FormField label="Visita SUTRAN" required error={errors.visit_id}>
            <FormSelect
              name="visit_id"
              value={formData.visit_id}
              onChange={handleChange}
              disabled={visitsLoading || Boolean(visitsError)}
              error={errors.visit_id}
            >
              <option value="">Seleccione una visita</option>
              {visits?.map(visit => (
                <option key={visit.id} value={visit.id}>
                  {formatDate(visit.visit_date)} · {visit.location_name} · {visit.inspector_name}
                </option>
              ))}
            </FormSelect>
          </FormField>

          <FormField label="Carta SUTRAN (Opcional)">
            <FormSelect
              name="letter_id"
              value={formData.letter_id}
              onChange={handleChange}
              disabled={lettersLoading || Boolean(lettersError)}
            >
              <option value="">Sin carta relacionada</option>
              {letters?.map(letter => (
                <option key={letter.id} value={letter.id}>
                  {letter.letter_number} · {letter.subject}
                </option>
              ))}
            </FormSelect>
          </FormField>
        </FormSection>

        <FormSection title="Detalle de la Presentación" color="orange" columns={2}>
          <FormField label="Fecha de Presentación" required error={errors.presentation_date}>
            <FormInput
              type="date"
              name="presentation_date"
              value={formData.presentation_date}
              onChange={handleChange}
              error={errors.presentation_date}
            />
          </FormField>
          <FormField label="Documento o Entrega Realizada" required error={errors.description}>
            <FormInput
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Ej. Expediente técnico y acta de inspección"
              error={errors.description}
            />
          </FormField>
          <FormField label="Observaciones" className="sm:col-span-2">
            <FormTextarea
              name="notes"
              value={formData.notes}
              onChange={handleChange}
              rows={5}
              placeholder="Observaciones de la inspección o entrega"
            />
          </FormField>
        </FormSection>
      </div>
    </BaseForm>
  );
}
