import { ComponentType } from 'react';
import TecnologiaForm from '../formularios/categorias/FormularioTecnologia';
import SeguridadControlForm from '../formularios/categorias/FormularioSeguridadControl';
import EquiposOperativosForm from '../formularios/categorias/FormularioEquiposOperativos';
import FlotaVehicularForm from '../formularios/categorias/FormularioFlotaVehicular';
import InfraestructuraTIForm from '../formularios/categorias/FormularioInfraestructuraTI';
import HerramientasEquiposForm from '../formularios/categorias/FormularioHerramientasEquipos';
import InstalacionesForm from '../formularios/categorias/FormularioInstalaciones';
import GenericForm from '../formularios/categorias/FormularioGenerico';
import { UseAssetFormReturn } from '../ganchos/useFormularioActivo';

export type CategoryFormProps = {
  form: UseAssetFormReturn;
  editAsset?: any;
  onClose: () => void;
};

export const CATEGORY_FORM_REGISTRY: Record<string, ComponentType<CategoryFormProps>> = {
  'tecnologia': TecnologiaForm,
  'seguridad-control': SeguridadControlForm,
  'equipos-operativos': EquiposOperativosForm,
  'flota-vehicular': FlotaVehicularForm,
  'infraestructura-ti': InfraestructuraTIForm,
  'herramientas-equipos': HerramientasEquiposForm,
  'instalaciones': InstalacionesForm,
  'mobiliario': GenericForm,
  'utiles-suministros': GenericForm,
  'otros-activos': GenericForm,
};

export const DEFAULT_CATEGORY_FORM = GenericForm;
