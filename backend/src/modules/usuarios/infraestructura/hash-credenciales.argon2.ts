import { Injectable } from '@nestjs/common';
import * as argon2 from 'argon2';
import { HashCredenciales } from '../aplicacion/puertos/hash-credenciales';

/** Algoritmo de protección de credenciales: argon2id (ADR-006, ADR-009). */
@Injectable()
export class HashCredencialesArgon2 implements HashCredenciales {
  hashear(contrasena: string): Promise<string> {
    return argon2.hash(contrasena, { type: argon2.argon2id });
  }

  async verificar(contrasena: string, hash: string): Promise<boolean> {
    try {
      return await argon2.verify(hash, contrasena);
    } catch {
      // Un hash malformado equivale a credencial incorrecta; nunca se propaga el detalle.
      return false;
    }
  }
}
