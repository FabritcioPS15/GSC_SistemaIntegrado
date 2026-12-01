import { AssetWithDetails } from '../../../compartido/servicios/supabase';
import DynamicAssetForm from './FormularioActivoDinamico';

type AssetFormProps = {
  onClose: () => void;
  onSave: () => void;
  editAsset?: AssetWithDetails;
  initialCategoryId?: string;
  initialSubcategoryId?: string;
};

export default function AssetForm({
  onClose,
  onSave,
  editAsset,
  initialCategoryId,
}: AssetFormProps) {
  return (
    <DynamicAssetForm
      onClose={onClose}
      onSaved={onSave}
      editAsset={editAsset}
      initialCategoryId={initialCategoryId}
    />
  );
}
