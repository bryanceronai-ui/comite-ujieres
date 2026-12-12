import React, { useMemo, useState } from 'react';
import { CheckCircle2, Send, Users } from 'lucide-react';
import { CategoriaPersona, TarjetaPendiente, ZonaVizcaya } from '../types';
import { getTodayMadridISO } from '../utils/dates';
import { generateId } from '../utils/storage';
import { CATEGORIA_PERSONA_LABELS, DEFAULT_ZONAS_VIZCAYA } from '../utils/zonasVizcaya';

interface MobileAsistenteViewProps {
  pendientesCount: number;
  zonasVizcaya?: ZonaVizcaya[];
  onAddTarjeta: (tarjeta: TarjetaPendiente) => void;
  onGoSimpatizantes: () => void;
}

export const MobileAsistenteView: React.FC<MobileAsistenteViewProps> = ({
  pendientesCount,
  zonasVizcaya = DEFAULT_ZONAS_VIZCAYA,
  onAddTarjeta,
  onGoSimpatizantes,
}) => {
  const [categoria, setCategoria] = useState<CategoriaPersona>('visitas');
  const [nombre, setNombre] = useState('');
  const [zonaId, setZonaId] = useState('');
  const [municipio, setMunicipio] = useState('');
  const [referencia, setReferencia] = useState('');
  const [direccion, setDireccion] = useState('');
  const [telefono, setTelefono] = useState('');
  const [nota, setNota] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sentNotice, setSentNotice] = useState<string | null>(null);

  const selectedZona = useMemo(
    () => zonasVizcaya.find((z) => z.id === zonaId) || null,
    [zonasVizcaya, zonaId]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!nombre.trim()) {
      setErrorMsg('El nombre del visitante es obligatorio.');
      return;
    }

    const nueva: TarjetaPendiente = {
      id: generateId('tar'),
      nombre: nombre.trim(),
      categoria,
      zonaId: zonaId || undefined,
      municipio: municipio.trim() || undefined,
      referencia: referencia.trim() || undefined,
      direccion: direccion.trim(),
      telefono: telefono.trim(),
      nota: nota.trim() || undefined,
      fecha: getTodayMadridISO(),
      creadoEn: new Date().toISOString(),
    };

    onAddTarjeta(nueva);
    setCategoria('visitas');
    setNombre('');
    setZonaId('');
    setMunicipio('');
    setReferencia('');
    setDireccion('');
    setTelefono('');
    setNota('');
    setSentNotice(`Tarjeta de «${nueva.nombre}» enviada a revisión.`);
    setTimeout(() => setSentNotice(null), 4500);
  };

  return (
    <div className="flex w-full flex-col px-4 py-6 sm:px-[24px]">
      <div className="rounded-2xl border border-[#242832] bg-[#1a1d24] p-5 shadow-xl sm:p-[28px]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[13px] font-semibold tracking-wider text-[#F2A65A]">
              CHAT → AÑADIR ASISTENTE
            </p>
            <h2 className="mt-1 text-[24px] font-bold text-white">Nuevo registro</h2>
          </div>
          <button
            type="button"
            onClick={onGoSimpatizantes}
            className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[12px] border border-[#2d3340] bg-[#14171d] px-[28px] text-[17px] font-medium text-[#d4d8e0] hover:text-white md:w-auto"
          >
            <Users className="h-5 w-5 text-[#E8C547]" />
            Revisar ({pendientesCount})
          </button>
        </div>

        <p className="mt-3 text-[16.5px] leading-relaxed text-[#b4bac6]">
          Vista rápida para el móvil del ujier. Las tarjetas enviadas aparecen al instante en{' '}
          <strong className="text-[#f1f3f7]">Simpatizantes → Tarjetas por revisar</strong>.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <span className="block text-[16px] font-medium text-[#c4cad6]">Tipo</span>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {(['hermanos', 'amigos', 'visitas'] as CategoriaPersona[]).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoria(cat)}
                  className={`min-h-[46px] rounded-[10px] border text-[15.5px] font-semibold transition-colors ${
                    categoria === cat
                      ? 'border-[#F2A65A] bg-[#F2A65A]/15 text-[#F2A65A]'
                      : 'border-[#2d3340] bg-[#12151b] text-[#b4bac6]'
                  }`}
                >
                  {CATEGORIA_PERSONA_LABELS[cat]}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="movil-nombre" className="block text-[16px] font-medium text-[#c4cad6]">
              Nombre *
            </label>
            <input
              id="movil-nombre"
              type="text"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Nombre completo"
              className="mt-2 min-h-[54px] w-full rounded-[12px] border border-[#2d3340] bg-[#12151b] p-[16px] text-[17px] text-white placeholder:text-[#848d9e] focus:border-[#F2A65A] focus:outline-hidden"
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="movil-zona" className="block text-[16px] font-medium text-[#c4cad6]">
                Zona / Sector
              </label>
              <select
                id="movil-zona"
                value={zonaId}
                onChange={(e) => {
                  setZonaId(e.target.value);
                  setMunicipio('');
                }}
                className="mt-2 min-h-[52px] w-full rounded-[12px] border border-[#2d3340] bg-[#12151b] px-4 text-[17px] text-white focus:border-[#F2A65A] focus:outline-hidden"
              >
                <option value="">Sin especificar</option>
                {zonasVizcaya.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="movil-municipio" className="block text-[16px] font-medium text-[#c4cad6]">
                Localidad / Barrio
              </label>
              {selectedZona && selectedZona.municipios.length > 0 ? (
                <select
                  id="movil-municipio"
                  value={municipio}
                  onChange={(e) => setMunicipio(e.target.value)}
                  className="mt-2 min-h-[52px] w-full rounded-[12px] border border-[#2d3340] bg-[#12151b] px-4 text-[17px] text-white focus:border-[#F2A65A] focus:outline-hidden"
                >
                  <option value="">Sin especificar</option>
                  {selectedZona.municipios.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id="movil-municipio"
                  type="text"
                  value={municipio}
                  onChange={(e) => setMunicipio(e.target.value)}
                  placeholder="Ej. Centro, Barrio Norte..."
                  className="mt-2 min-h-[52px] w-full rounded-[12px] border border-[#2d3340] bg-[#12151b] px-4 text-[17px] text-white placeholder:text-[#848d9e] focus:border-[#F2A65A] focus:outline-hidden"
                />
              )}
            </div>
          </div>

          <div>
            <label htmlFor="movil-referencia" className="block text-[16px] font-medium text-[#c4cad6]">
              Referencia (opcional)
            </label>
            <input
              id="movil-referencia"
              type="text"
              value={referencia}
              onChange={(e) => setReferencia(e.target.value)}
              placeholder="Ej. Cerca de la estación"
              className="mt-2 min-h-[52px] w-full rounded-[12px] border border-[#2d3340] bg-[#12151b] px-4 text-[17px] text-white placeholder:text-[#848d9e] focus:border-[#F2A65A] focus:outline-hidden"
            />
          </div>

          <div>
            <label htmlFor="movil-direccion" className="block text-[16px] font-medium text-[#c4cad6]">
              Dirección o de dónde viene
            </label>
            <input
              id="movil-direccion"
              type="text"
              value={direccion}
              onChange={(e) => setDireccion(e.target.value)}
              placeholder="Calle, barrio o ciudad"
              className="mt-2 min-h-[52px] w-full rounded-[12px] border border-[#2d3340] bg-[#12151b] p-[16px] text-[17px] text-white placeholder:text-[#848d9e] focus:border-[#F2A65A] focus:outline-hidden"
            />
          </div>

          <div>
            <label htmlFor="movil-telefono" className="block text-[16px] font-medium text-[#c4cad6]">
              Teléfono
            </label>
            <input
              id="movil-telefono"
              type="tel"
              value={telefono}
              onChange={(e) => setTelefono(e.target.value)}
              placeholder="600 000 000"
              className="mt-2 min-h-[52px] w-full rounded-[12px] border border-[#2d3340] bg-[#12151b] p-[16px] font-mono-tabular text-[17px] text-white placeholder:text-[#848d9e] focus:border-[#F2A65A] focus:outline-hidden"
            />
          </div>

          <div>
            <label htmlFor="movil-nota" className="block text-[16px] font-medium text-[#c4cad6]">
              Nota (opcional)
            </label>
            <textarea
              id="movil-nota"
              rows={2}
              value={nota}
              onChange={(e) => setNota(e.target.value)}
              placeholder="Observaciones, quién le invitó..."
              className="mt-2 min-h-[52px] w-full rounded-[12px] border border-[#2d3340] bg-[#12151b] p-[16px] text-[17px] text-white placeholder:text-[#848d9e] focus:border-[#F2A65A] focus:outline-hidden"
            />
          </div>

          {errorMsg && <p className="text-[15px] font-medium text-red-400">{errorMsg}</p>}

          {sentNotice && (
            <div className="flex items-center gap-2 rounded-[12px] border border-emerald-500/30 bg-emerald-500/10 p-4 text-[16px] text-emerald-300">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <span>{sentNotice}</span>
            </div>
          )}

          <button
            type="submit"
            className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[12px] bg-[#F2A65A] px-[28px] text-[17px] font-semibold text-[#111318] transition-colors hover:bg-[#f5b473]"
          >
            <Send className="h-5 w-5" />
            Enviar a tarjetas por revisar
          </button>
        </form>
      </div>
    </div>
  );
};

