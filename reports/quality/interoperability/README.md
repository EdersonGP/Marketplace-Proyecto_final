# Interoperabilidad (QA-05)

- La conformidad del contrato [OpenAPI](../../../docs/api/openapi.yaml) con la API real la comprueba
  `backend/tests/integration/interoperabilidad/openapi-contrato.e2e-spec.ts` (12 pruebas; resultado dentro de
  `reports/quality/summary/jest-resultados.json`). Para guardar solo ese resultado aquí:
  `npm run calidad:interoperabilidad` (genera `resultado-jest.json`).
- La colección Postman ([docs/api/postman/](../../../docs/api/postman/)) se ejecuta con `newman`
  mediante `npm run calidad:postman` y deja `newman-resultados.json` (evidencia saneada, sin contraseñas ni cookies):
  41 solicitudes y 84 aserciones, 0 fallos.
