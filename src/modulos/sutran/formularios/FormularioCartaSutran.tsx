import { useState } from 'react';
import { Mail } from 'lucide-react';
import { supabase } from '../../../compartido/servicios/supabase';
import type { SutranLetter } from '../../../compartido/servicios/supabase';
import BaseForm, { FormField, FormInput, FormSection, FormTextarea } from '../../../compartido/componentes/formularios/FormularioBase';
import { useNotify } from '../../../compartido/ganchos/useNotificar';
import { useAuth } from '../../../aplicacion/proveedores/ContextoAutenticacion';

interface SutranLetterFormProps {
  letter?: SutranLetter;
  onSave: () => void;
  onClose: () => void;
}

export default function SutranLetterForm({ letter, onSave, onClose }: SutranLetterFormProps) {
  const { user } = useAuth();
  const { success, error: notifyError } = useNotify();
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formData, setFormData] = useState({
    letter_number: letter?.letter_number || '',
    issue_date: letter?.issue_date || '',
    subject: letter?.subject || '',
    recipient: letter?.recipient || '',
    content: letter?.content || '',
  });

  const handleChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = event.target;
    setFormData(previous => ({ ...previous, [name]: value }));
    if (errors[name]) setErrors(previous => ({ ...previous, [name]: '' }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!formData.letter_number.trim()) nextErrors.letter_number = 'El número de carta es obligatorio.';
    if (!formData.issue_date) nextErrors.issue_date = 'La fecha de emisión es obligatoria.';
    if (!formData.subject.trim()) nextErrors.subject = 'El asunto es obligatorio.';
    if (!formData.content.trim()) nextErrors.content = 'El contenido de la carta es obligatorio.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setLoading(true);
    try {
      const payload = {
        letter_number: formData.letter_number.trim(),
        issue_date: formData.issue_date,
        subject: formData.subject.trim(),
        recipient: formData.recipient.trim() || null,
        content: formData.content.trim(),
      };
      const { error } = letter
        ? await supabase.from('sutran_letters').update(payload).eq('id', letter.id)
        : await supabase.from('sutran_letters').insert([{ ...payload, created_by: user?.id ?? null }]);

      if (error) throw error;
      success(letter ? 'La carta SUTRAN se actualizó correctamente.' : 'La carta SUTRAN se registró correctamente.');
      onSave();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'No se pudo guardar la carta SUTRAN.';
      setErrors({ submit: message });
      notifyError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <BaseForm
      title={letter ? 'Editar Carta SUTRAN' : 'Nueva Carta SUTRAN'}
      subtitle="Registro de correspondencia SUTRAN"
      onClose={onClose}
      onSubmit={handleSubmit}
      loading={loading}
      error={errors.submit}
      maxWidth="3xl"
      accent="orange"
      icon={<Mail size={24} />}
      submitLabel="Guardar Carta"
    >
      <div className="space-y-5 p-1">
        <FormSection title="Identificación de la Carta" color="orange" columns={2}>
          <FormField label="Número de Carta" required error={errors.letter_number}>
            <FormInput
              name="letter_number"
              value={formData.letter_number}
              onChange={handleChange}
              placeholder="Ej. SUTRAN-2026-001"
              error={errors.letter_number}
            />
          </FormField>
          <FormField label="Fecha de Emisión" required error={errors.issue_date}>
            <FormInput
              type="date"
              name="issue_date"
              value={formData.issue_date}
              onChange={handleChange}
              error={errors.issue_date}
            />
          </FormField>
          <FormField label="Destinatario" error={errors.recipient}>
            <FormInput
              name="recipient"
              value={formData.recipient}
              onChange={handleChange}
              placeholder="Entidad o persona destinataria"
              error={errors.recipient}
            />
          </FormField>
          <FormField label="Asunto" required error={errors.subject}>
            <FormInput
              name="subject"
              value={formData.subject}
              onChange={handleChange}
              placeholder="Asunto de la carta"
              error={errors.subject}
            />
          </FormField>
        </FormSection>

        <FormSection title="Contenido" color="orange">
          <FormField label="Contenido de la Carta" required error={errors.content}>
            <FormTextarea
              name="content"
              value={formData.content}
              onChange={handleChange}
              rows={10}
              placeholder="Escriba el contenido de la carta"
              error={errors.content}
            />
          </FormField>
        </FormSection>
      </div>
    </BaseForm>
  );
}
