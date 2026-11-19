import { ObtenerNegocioDelResponsable } from '../../../../src/modules/negocios/aplicacion/obtener-negocio-del-responsable';
import { Negocio } from '../../../../src/modules/negocios/dominio/negocio';
import { RelojSimulado } from '../../../soporte/reloj-simulado';
import { NegocioRepositorioMemoria } from '../soporte/dobles';

// Contrato público de Negocios para Productos · funcionalidad 003, research.md §1
describe('ObtenerNegocioDelResponsable', () => {
  it('devuelve el identificador del negocio del responsable', async () => {
    const negocios = new NegocioRepositorioMemoria();
    const negocio = Negocio.registrar({
      responsableId: 'u-a',
      nombre: 'Negocio A',
      ahora: new RelojSimulado().ahora(),
    });
    await negocios.guardar(negocio);

    const id = await new ObtenerNegocioDelResponsable(negocios).ejecutar('u-a');

    expect(id).toBe(negocio.id);
  });

  it('devuelve null si el usuario no tiene negocio', async () => {
    const negocios = new NegocioRepositorioMemoria();

    expect(await new ObtenerNegocioDelResponsable(negocios).ejecutar('u-sin-negocio')).toBeNull();
  });

  it('devuelve solo el identificador: ni datos del negocio ni del responsable', async () => {
    const negocios = new NegocioRepositorioMemoria();
    await negocios.guardar(
      Negocio.registrar({ responsableId: 'u-a', nombre: 'Negocio A', ahora: new Date() }),
    );

    const resultado = await new ObtenerNegocioDelResponsable(negocios).ejecutar('u-a');

    expect(typeof resultado).toBe('string');
    expect(String(resultado)).not.toContain('u-a');
  });
});
