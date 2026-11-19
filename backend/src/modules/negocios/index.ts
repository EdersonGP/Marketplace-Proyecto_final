// API pública del módulo Negocios: los demás módulos solo importan de aquí.
export { NegociosModule } from './negocios.module';
// Contrato de solo lectura para otros módulos: negocio del que un usuario es responsable.
export { ObtenerNegocioDelResponsable } from './aplicacion/obtener-negocio-del-responsable';
