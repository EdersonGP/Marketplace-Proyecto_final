import { SetMetadata } from '@nestjs/common';
import { Rol } from '../dominio/rol';

export const ROLES_PERMITIDOS = 'roles_permitidos';

/** Roles que pueden invocar la ruta. Úsese junto con GuardiaAutenticacion y GuardiaRoles. */
export const Roles = (...roles: Rol[]) => SetMetadata(ROLES_PERMITIDOS, roles);
