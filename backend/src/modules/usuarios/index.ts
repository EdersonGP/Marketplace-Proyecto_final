// API pública del módulo Usuarios y autenticación: los demás módulos solo importan de aquí.
export { UsuariosModule } from './usuarios.module';
export { Actor } from './dominio/actor';
export { Rol } from './dominio/rol';
export { Decision, Operacion, PoliticaAcceso, Recurso } from './dominio/politica-acceso';
export { DatosInvalidos, ErrorDeDominio, PrimerAdministradorYaExiste } from './dominio/errores';
export { CrearPrimerAdministrador } from './aplicacion/crear-primer-administrador';
export { GuardiaAutenticacion } from './presentacion/guardia-autenticacion';
export { GuardiaRoles } from './presentacion/guardia-roles';
export { Roles } from './presentacion/roles.decorator';
export { ActorActual } from './presentacion/solicitud-autenticada';
export { MotivoRechazo, TipoEventoSeguridad } from './dominio/eventos-seguridad';
