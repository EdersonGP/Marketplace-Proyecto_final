export interface HashCredenciales {
  hashear(contrasena: string): Promise<string>;
  verificar(contrasena: string, hash: string): Promise<boolean>;
}

export const HASH_CREDENCIALES = Symbol('HashCredenciales');
