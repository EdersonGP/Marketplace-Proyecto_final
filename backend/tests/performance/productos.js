// QA-01 Rendimiento y QA-06 Disponibilidad del módulo Productos (funcionalidad 003).
// Prueba de carga LIGERA y reproducible en una máquina local; no es una prueba destructiva.
// Endpoints reales: POST /productos · GET /productos/:id · PATCH /productos/:id ·
// PUT /productos/:id/estado · PUT /productos/:id/publicacion (+ GET /salud como precondición).
//
// Ejecución (ver specs/003-gestion-productos/quickstart.md, sección "Rendimiento con k6"):
//   k6 run --summary-export=../reports/quality/performance/productos-resumen.json \
//     -e ADMIN_CORREO=... -e ADMIN_CONTRASENA=... tests/performance/productos.js
//
// Variables (todas opcionales salvo las del Administrador):
//   BASE_URL (http://localhost:3000) · VUS (5) · DURACION (30s) · VENDEDORES (5)
//   ADMIN_CORREO / ADMIN_CONTRASENA: credenciales del primer Administrador (npm run admin:crear).
//
// Cada ejecución crea sus propios usuarios, negocios y productos con un identificador de corrida;
// usar una base de datos de desarrollo o de pruebas, no una de producción.
import http from 'k6/http';
import { check, fail, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';
const VUS = Number(__ENV.VUS || 5);
const DURACION = __ENV.DURACION || '30s';
const VENDEDORES = Number(__ENV.VENDEDORES || 5);
const CONTRASENA = 'contrasena-de-prueba-k6';
const JSON_HEADERS = { 'Content-Type': 'application/json' };

// Umbrales definidos en docs/calidad/atributos-de-calidad.md (QA-01 y QA-06). Son criterios, no resultados.
export const options = {
  scenarios: {
    productos: {
      executor: 'ramping-vus',
      startVUs: 1,
      stages: [
        { duration: '10s', target: VUS },
        { duration: DURACION, target: VUS },
        { duration: '5s', target: 0 },
      ],
      gracefulRampDown: '5s',
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    checks: ['rate>0.99'],
    'http_req_duration{escenario:productos}': ['p(95)<500', 'p(99)<1000'],
    'http_req_duration{operacion:registrar}': ['p(95)<500'],
    'http_req_duration{operacion:consultar}': ['p(95)<500'],
    'http_req_duration{operacion:actualizar}': ['p(95)<500'],
    'http_req_duration{operacion:estado}': ['p(95)<500'],
    'http_req_duration{operacion:publicacion}': ['p(95)<500'],
  },
  summaryTrendStats: ['avg', 'min', 'med', 'max', 'p(90)', 'p(95)', 'p(99)'],
};

function parametros(cookie, operacion) {
  return {
    headers: { ...JSON_HEADERS, Cookie: cookie },
    tags: { operacion, escenario: 'productos' },
    // Se envía la cookie a mano: cada VU debe actuar como el vendedor que le corresponde.
    jar: new http.CookieJar(),
  };
}

function iniciarSesion(correo, contrasena) {
  const res = http.post(
    `${BASE_URL}/auth/sesion`,
    JSON.stringify({ correo, contrasena }),
    { headers: JSON_HEADERS, jar: new http.CookieJar() },
  );
  if (res.status !== 200 || !res.cookies.sesion) {
    fail(`No se pudo iniciar sesión (${res.status}) para ${correo}`);
  }
  return `sesion=${res.cookies.sesion[0].value}`;
}

// Prepara datos: un Administrador asigna el rol Negocio/Vendedor a N usuarios y cada uno registra su negocio.
export function setup() {
  const salud = http.get(`${BASE_URL}/salud`);
  if (!check(salud, { 'GET /salud responde 200 (API y base de datos disponibles)': (r) => r.status === 200 })) {
    fail('La API no está disponible: levante el backend y la base de datos antes de ejecutar k6.');
  }
  if (!__ENV.ADMIN_CORREO || !__ENV.ADMIN_CONTRASENA) {
    fail('Defina ADMIN_CORREO y ADMIN_CONTRASENA (primer Administrador, npm run admin:crear).');
  }
  const admin = iniciarSesion(__ENV.ADMIN_CORREO, __ENV.ADMIN_CONTRASENA);
  const corrida = Date.now();
  const vendedores = [];
  for (let i = 0; i < VENDEDORES; i++) {
    const correo = `k6-${corrida}-${i}@ejemplo.com`;
    const registro = http.post(
      `${BASE_URL}/auth/registro`,
      JSON.stringify({ correo, contrasena: CONTRASENA, nombreCompleto: `Vendedor k6 ${i}` }),
      { headers: JSON_HEADERS, jar: new http.CookieJar() },
    );
    if (registro.status !== 201) fail(`Registro de usuario falló (${registro.status})`);
    const id = registro.json('id');
    const rol = http.put(
      `${BASE_URL}/usuarios/${id}/rol`,
      JSON.stringify({ rol: 'NEGOCIO_VENDEDOR' }),
      { headers: { ...JSON_HEADERS, Cookie: admin }, jar: new http.CookieJar() },
    );
    if (rol.status !== 200) fail(`Asignación de rol falló (${rol.status})`);
    const cookie = iniciarSesion(correo, CONTRASENA);
    const negocio = http.post(
      `${BASE_URL}/negocios`,
      JSON.stringify({ nombre: `Negocio k6 ${corrida}-${i}` }),
      { headers: { ...JSON_HEADERS, Cookie: cookie }, jar: new http.CookieJar() },
    );
    if (negocio.status !== 201) fail(`Registro de negocio falló (${negocio.status})`);
    vendedores.push({ cookie });
  }
  return { vendedores };
}

export default function (datos) {
  const { cookie } = datos.vendedores[(__VU - 1) % datos.vendedores.length];

  // POST /productos — HU-09 (RF-11, RF-15, RF-16)
  const creado = http.post(
    `${BASE_URL}/productos`,
    JSON.stringify({
      nombre: `Producto k6 ${__VU}-${__ITER}`,
      descripcion: 'Producto de la prueba de carga',
      categoria: 'ALIMENTOS',
      precio: '12.50',
    }),
    parametros(cookie, 'registrar'),
  );
  const registrado = check(creado, {
    'POST /productos → 201': (r) => r.status === 201,
    'POST /productos → ACTIVO, no publicado': (r) =>
      r.status === 201 && r.json('estado') === 'ACTIVO' && r.json('publicado') === false,
  });
  if (!registrado) return;
  const id = creado.json('id');

  // GET /productos/:id — consulta de gestión
  const consultado = http.get(`${BASE_URL}/productos/${id}`, parametros(cookie, 'consultar'));
  check(consultado, { 'GET /productos/:id → 200': (r) => r.status === 200 });

  // PATCH /productos/:id — HU-10 (RF-12, RF-14)
  const actualizado = http.patch(
    `${BASE_URL}/productos/${id}`,
    JSON.stringify({ nombre: `Producto k6 editado ${__VU}-${__ITER}`, precio: '15.00' }),
    parametros(cookie, 'actualizar'),
  );
  check(actualizado, {
    'PATCH /productos/:id → 200': (r) => r.status === 200,
    'PATCH /productos/:id → precio 15.00': (r) => r.status === 200 && r.json('precio') === '15.00',
  });

  // PUT /productos/:id/estado — HU-11 (RF-13)
  const estado = http.put(
    `${BASE_URL}/productos/${id}/estado`,
    JSON.stringify({ estado: 'DESACTIVADO' }),
    parametros(cookie, 'estado'),
  );
  check(estado, {
    'PUT /productos/:id/estado → 200': (r) => r.status === 200,
    'PUT /productos/:id/estado → DESACTIVADO': (r) =>
      r.status === 200 && r.json('estado') === 'DESACTIVADO',
  });

  // PUT /productos/:id/publicacion — HU-12 (RF-17)
  const publicacion = http.put(
    `${BASE_URL}/productos/${id}/publicacion`,
    JSON.stringify({ publicado: true }),
    parametros(cookie, 'publicacion'),
  );
  check(publicacion, {
    'PUT /productos/:id/publicacion → 200': (r) => r.status === 200,
    'PUT /productos/:id/publicacion → publicado': (r) =>
      r.status === 200 && r.json('publicado') === true,
  });

  sleep(1);
}
