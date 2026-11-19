import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import prettier from 'eslint-config-prettier';

// Módulos del monolito (ADR-001). Al añadir un módulo nuevo, agregarlo aquí.
const MODULOS = ['usuarios', 'auditoria', 'negocios', 'productos'];

const LIBRERIAS_DE_INFRAESTRUCTURA = [
  { group: ['@nestjs/*', 'typeorm', 'pg', 'argon2', 'class-validator', 'class-transformer'] },
];

/** Regla (c): un módulo solo puede importar de otro a través de su index.ts. */
function patronesEntreModulos(propio) {
  return MODULOS.filter((m) => m !== propio).map((otro) => ({
    group: [`**/${otro}/**`, `!**/${otro}/index`, `!**/${otro}`],
    message: `Un módulo solo puede importar de otro módulo a través de su index.ts (${otro}/index). Principios III y IV, ADR-001.`,
  }));
}

const reglasPorCapa = {
  // (a) El dominio no depende de NestJS, TypeORM ni argon2.
  dominio: [
    {
      group: LIBRERIAS_DE_INFRAESTRUCTURA[0].group,
      message: 'El dominio no puede importar NestJS, TypeORM, pg ni argon2 (ADR-002).',
    },
    {
      group: ['**/aplicacion/**', '**/infraestructura/**', '**/presentacion/**'],
      message: 'El dominio no puede depender de capas externas (ADR-002).',
    },
  ],
  // (b) La aplicación no depende de infraestructura ni de presentación.
  aplicacion: [
    {
      group: ['**/infraestructura/**', '**/presentacion/**'],
      message: 'La aplicación no puede importar infraestructura ni presentación (ADR-002).',
    },
  ],
};

const configuracionPorModulo = MODULOS.flatMap((modulo) => {
  const base = `src/modules/${modulo}`;
  return [
    {
      files: [`${base}/dominio/**/*.ts`],
      rules: {
        'no-restricted-imports': [
          'error',
          { patterns: [...reglasPorCapa.dominio, ...patronesEntreModulos(modulo)] },
        ],
      },
    },
    {
      files: [`${base}/aplicacion/**/*.ts`],
      rules: {
        'no-restricted-imports': [
          'error',
          { patterns: [...reglasPorCapa.aplicacion, ...patronesEntreModulos(modulo)] },
        ],
      },
    },
    {
      files: [`${base}/infraestructura/**/*.ts`, `${base}/presentacion/**/*.ts`, `${base}/*.ts`],
      ignores: [`${base}/index.ts`],
      rules: {
        'no-restricted-imports': ['error', { patterns: patronesEntreModulos(modulo) }],
      },
    },
  ];
});

export default tseslint.config(
  { ignores: ['dist/', 'coverage/', 'node_modules/'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  prettier,
  {
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  {
    files: ['scripts/**/*.mjs'],
    languageOptions: { globals: { process: 'readonly', console: 'readonly' } },
  },
  ...configuracionPorModulo,
  {
    // AppModule y el resto de src/ fuera de modules/ importan cada módulo solo por su index.ts.
    files: [
      'src/app.module.ts',
      'src/main.ts',
      'src/config/**/*.ts',
      'src/infraestructura/**/*.ts',
      'src/compartido/**/*.ts',
    ],
    rules: {
      'no-restricted-imports': ['error', { patterns: patronesEntreModulos(undefined) }],
    },
  },
);
