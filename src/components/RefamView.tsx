import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CalendarCheck,
  Clock,
  Download,
  FileUp,
  History,
  Home,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Search,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  MiembroEvangelismo,
  PerfilIglesia,
  RefamEstadoPunto,
  RefamPersona,
  RefamPunto,
  RefamVisitaRegistro,
  ZonaVizcaya,
} from '../types';
import { formatFechaMedia, getCurrentMonthPrefix, getTodayMadridISO } from '../utils/dates';
import { useI18n } from '../utils/i18n';
import { getRefamDict } from '../utils/refamI18n';
import { exportRefamOperationalPdf, getUltimaVisitaFecha } from '../utils/refamPdfExport';
import { DEFAULT_PERFIL_IGLESIA, generateId } from '../utils/storage';
import { ConfirmModal } from './ConfirmModal';
import { RefamEmblemIcon } from './RefamEmblemIcon';
import { RefamImportModal } from './RefamImportModal';
import { useHoverTip } from '../utils/useHoverTip';
import {
  RefamEvangelismCommitteeModal,
  RefamGroupMeetingModal,
  RefamPersonModal,
  RefamPointMeetingsHistoryModal,
  RefamPointModal,
  RefamVisitHistoryModal,
} from './RefamModals';

interface RefamViewProps {
  puntos: RefamPunto[];
  personas: RefamPersona[];
  evangelismoMiembros: MiembroEvangelismo[];
  zonasVizcaya: ZonaVizcaya[];
  perfilIglesia?: PerfilIglesia;
  onSavePuntos: (next: RefamPunto[]) => void;
  onSavePersonas: (next: RefamPersona[]) => void;
  onSaveEvangelismoMiembros: (next: MiembroEvangelismo[]) => void;
}

type VisitStatusFilter = 'todos' | 'sin_visitar' | 'visitados';
type PointStatusFilter = 'todas' | 'activa' | 'pausada';

export const RefamView: React.FC<RefamViewProps> = ({
  puntos,
  personas,
  evangelismoMiembros,
  zonasVizcaya,
  perfilIglesia = DEFAULT_PERFIL_IGLESIA,
  onSavePuntos,
  onSavePersonas,
  onSaveEvangelismoMiembros,
}) => {
  const { t, lang } = useI18n();
  const tip = useHoverTip();
  const r = getRefamDict(lang);
  const hoy = getTodayMadridISO();
  const currentMonth = getCurrentMonthPrefix();

  const [bannerNotice, setBannerNotice] = useState<string | null>(null);

  // Houses filters
  const [pointSearch, setPointSearch] = useState('');
  const [pointStatusFilter, setPointStatusFilter] = useState<PointStatusFilter>('todas');

  // Dedicated single-house view state
  const [focusedPointId, setFocusedPointId] = useState<string | null>(null);
  const [focusedStatusFilter, setFocusedStatusFilter] = useState<VisitStatusFilter>('todos');
  const [focusedPersonSearch, setFocusedPersonSearch] = useState('');

  // Modals state
  const [pointModalOpen, setPointModalOpen] = useState(false);
  const [editingPoint, setEditingPoint] = useState<RefamPunto | null>(null);
  const [deletePointTarget, setDeletePointTarget] = useState<RefamPunto | null>(null);

  const [groupMeetingPoint, setGroupMeetingPoint] = useState<RefamPunto | null>(null);
  const [meetingsHistoryPointId, setMeetingsHistoryPointId] = useState<string | null>(null);

  const [personModalOpen, setPersonModalOpen] = useState(false);
  const [editingPerson, setEditingPerson] = useState<RefamPersona | null>(null);
  const [personModalPointOverride, setPersonModalPointOverride] = useState<string | null>(null);
  const [deletePersonTarget, setDeletePersonTarget] = useState<RefamPersona | null>(null);

  const [visitHistoryPersonId, setVisitHistoryPersonId] = useState<string | null>(null);
  const [evangelismModalOpen, setEvangelismModalOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);

  const showTempNotice = (msg: string) => {
    setBannerNotice(msg);
    setTimeout(() => {
      setBannerNotice((prev) => (prev === msg ? null : prev));
    }, 3500);
  };

  const handleOpenPointPeople = (puntoId: string) => {
    setFocusedPointId(puntoId);
    setFocusedStatusFilter('todos');
    setFocusedPersonSearch('');
  };

  const handleOpenAddPersonForPoint = (puntoId: string | null = null) => {
    setEditingPerson(null);
    setPersonModalPointOverride(puntoId);
    setPersonModalOpen(true);
  };

  // Lookups
  const puntoById = useMemo(() => {
    const map = new Map<string, RefamPunto>();
    puntos.forEach((p) => map.set(p.id, p));
    return map;
  }, [puntos]);

  const personaById = useMemo(() => {
    const map = new Map<string, RefamPersona>();
    personas.forEach((p) => map.set(p.id, p));
    return map;
  }, [personas]);

  const personasByPuntoId = useMemo(() => {
    const map = new Map<string, RefamPersona[]>();
    puntos.forEach((pt) => map.set(pt.id, []));
    personas.forEach((per) => {
      const list = map.get(per.puntoRefamId);
      if (list) {
        list.push(per);
      }
    });
    return map;
  }, [puntos, personas]);

  const uniqueZones = useMemo(() => {
    const set = new Set<string>();
    puntos.forEach((p) => {
      if (p.zonaBarrio.trim()) set.add(p.zonaBarrio.trim());
    });
    personas.forEach((p) => {
      if (p.zonaBarrio?.trim()) set.add(p.zonaBarrio.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, lang));
  }, [puntos, personas, lang]);

  // Top 2 Essential KPIs (Main REFAM screen)
  const kpis = useMemo(() => {
    const activePointsCount = puntos.filter((p) => p.estado === 'activa').length;
    let groupMeetingsMonth = 0;
    let housesWithMonthMeetingsCount = 0;

    puntos.forEach((pt) => {
      let houseMeetingsThisMonth = 0;
      pt.reuniones.forEach((mtg) => {
        if (mtg.fecha.startsWith(currentMonth)) {
          houseMeetingsThisMonth += 1;
        }
      });
      if (houseMeetingsThisMonth > 0) {
        housesWithMonthMeetingsCount += 1;
        groupMeetingsMonth += houseMeetingsThisMonth;
      }
    });

    return {
      activePointsCount,
      totalPointsCount: puntos.length,
      groupMeetingsMonth,
      housesWithMonthMeetingsCount,
    };
  }, [puntos, currentMonth]);

  // Filtered Points (Tab A)
  const filteredPuntos = useMemo(() => {
    const q = pointSearch.trim().toLowerCase();
    return [...puntos]
      .filter((pt) => {
        if (pointStatusFilter !== 'todas' && pt.estado !== pointStatusFilter) return false;
        if (!q) return true;
        return (
          pt.nombre.toLowerCase().includes(q) ||
          pt.direccion.toLowerCase().includes(q) ||
          pt.zonaBarrio.toLowerCase().includes(q) ||
          pt.diaHora.toLowerCase().includes(q) ||
          pt.equipoEvangelismo.some((m) => m.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        if (a.estado !== b.estado) return a.estado === 'activa' ? -1 : 1;
        return a.nombre.localeCompare(b.nombre, lang);
      });
  }, [puntos, pointStatusFilter, pointSearch, lang]);

  // Dedicated Single-House View derived data
  const focusedPoint = useMemo(
    () => (focusedPointId ? puntoById.get(focusedPointId) || null : null),
    [focusedPointId, puntoById]
  );

  const focusedHousePeople = useMemo(() => {
    if (!focusedPoint) return [];
    return [...(personasByPuntoId.get(focusedPoint.id) || [])].sort((a, b) =>
      a.nombre.localeCompare(b.nombre, lang)
    );
  }, [focusedPoint, personasByPuntoId, lang]);

  const focusedHouseKpis = useMemo(() => {
    if (!focusedPoint) return null;
    const totalPeople = focusedHousePeople.length;
    const visitedCount = focusedHousePeople.filter((p) => p.historialVisitas.length > 0).length;
    const pendingCount = totalPeople - visitedCount;
    const sortedMeetings = [...focusedPoint.reuniones].sort((a, b) =>
      b.fecha.localeCompare(a.fecha)
    );
    let individualVisitsCount = 0;
    focusedHousePeople.forEach((per) => {
      per.historialVisitas.forEach((v) => {
        if (v.origen === 'individual') individualVisitsCount += 1;
      });
    });
    return {
      totalPeople,
      visitedCount,
      pendingCount,
      meetingsCount: focusedPoint.reuniones.length,
      individualVisitsCount,
      lastMeeting: sortedMeetings[0] || null,
    };
  }, [focusedPoint, focusedHousePeople]);

  const focusedHouseScopedBySearch = useMemo(() => {
    const q = focusedPersonSearch.trim().toLowerCase();
    if (!q) return focusedHousePeople;
    return focusedHousePeople.filter((per) => {
      const addr = (per.direccion || focusedPoint?.direccion || '').toLowerCase();
      const zone = (per.zonaBarrio || focusedPoint?.zonaBarrio || '').toLowerCase();
      return (
        per.nombre.toLowerCase().includes(q) ||
        per.telefono.toLowerCase().includes(q) ||
        addr.includes(q) ||
        zone.includes(q) ||
        (per.nota || '').toLowerCase().includes(q)
      );
    });
  }, [focusedHousePeople, focusedPersonSearch, focusedPoint]);

  const focusedHouseCounts = useMemo(() => {
    let sinVisitar = 0;
    let visitados = 0;
    focusedHouseScopedBySearch.forEach((p) => {
      if (p.historialVisitas.length === 0) sinVisitar += 1;
      else visitados += 1;
    });
    return {
      all: focusedHouseScopedBySearch.length,
      sinVisitar,
      visitados,
    };
  }, [focusedHouseScopedBySearch]);

  const filteredFocusedHousePeople = useMemo(() => {
    return focusedHouseScopedBySearch.filter((p) => {
      if (focusedStatusFilter === 'sin_visitar') return p.historialVisitas.length === 0;
      if (focusedStatusFilter === 'visitados') return p.historialVisitas.length > 0;
      return true;
    });
  }, [focusedHouseScopedBySearch, focusedStatusFilter]);

  // Handlers: Points
  const handleSavePoint = (data: {
    nombre: string;
    direccion: string;
    zonaBarrio: string;
    equipoEvangelismo: string[];
    diaHora: string;
    estado: RefamEstadoPunto;
    notas: string;
  }) => {
    if (editingPoint) {
      const next = puntos.map((pt) =>
        pt.id === editingPoint.id
          ? {
              ...pt,
              nombre: data.nombre,
              direccion: data.direccion,
              zonaBarrio: data.zonaBarrio,
              equipoEvangelismo: data.equipoEvangelismo,
              diaHora: data.diaHora,
              estado: data.estado,
              notas: data.notas,
            }
          : pt
      );
      onSavePuntos(next);
    } else {
      const nuevo: RefamPunto = {
        id: generateId('refam_p'),
        nombre: data.nombre,
        direccion: data.direccion,
        zonaBarrio: data.zonaBarrio,
        equipoEvangelismo: data.equipoEvangelismo,
        diaHora: data.diaHora,
        estado: data.estado,
        notas: data.notas,
        reuniones: [],
        creadoEn: new Date().toISOString(),
      };
      onSavePuntos([nuevo, ...puntos]);
    }
    setPointModalOpen(false);
    setEditingPoint(null);
  };

  const handleConfirmDeletePoint = () => {
    if (!deletePointTarget) return;
    const targetId = deletePointTarget.id;
    onSavePuntos(puntos.filter((p) => p.id !== targetId));
    onSavePersonas(personas.filter((per) => per.puntoRefamId !== targetId));
    if (focusedPointId === targetId) setFocusedPointId(null);
    setDeletePointTarget(null);
  };

  // Handlers: Group Meeting
  const handleSaveGroupMeeting = (payload: {
    puntoId: string;
    fecha: string;
    equipoAsistente: string[];
    participantesPresentesIds: string[];
    nota: string;
  }) => {
    const reunionId = generateId('refam_r');
    const nextPuntos = puntos.map((pt) =>
      pt.id === payload.puntoId
        ? {
            ...pt,
            reuniones: [
              {
                id: reunionId,
                fecha: payload.fecha,
                equipoAsistente: payload.equipoAsistente,
                participantesPresentesIds: payload.participantesPresentesIds,
                nota: payload.nota,
              },
              ...pt.reuniones,
            ],
          }
        : pt
    );
    onSavePuntos(nextPuntos);

    if (payload.participantesPresentesIds.length > 0) {
      const presentSet = new Set(payload.participantesPresentesIds);
      const nextPersonas = personas.map((per) => {
        if (!presentSet.has(per.id)) return per;
        const visitEntry: RefamVisitaRegistro = {
          id: generateId('refam_v'),
          fecha: payload.fecha,
          equipo: payload.equipoAsistente,
          origen: 'grupal',
          reunionId,
          nota: payload.nota || undefined,
        };
        return {
          ...per,
          historialVisitas: [...per.historialVisitas, visitEntry],
        };
      });
      onSavePersonas(nextPersonas);
    }

    setGroupMeetingPoint(null);
    showTempNotice(r.groupMeetingSavedNotice);
  };

  const handleDeletePointReunion = (puntoId: string, reunionId: string) => {
    const nextPuntos = puntos.map((pt) =>
      pt.id === puntoId
        ? { ...pt, reuniones: pt.reuniones.filter((mtg) => mtg.id !== reunionId) }
        : pt
    );
    onSavePuntos(nextPuntos);

    const nextPersonas = personas.map((per) => {
      if (!per.historialVisitas.some((v) => v.reunionId === reunionId)) return per;
      return {
        ...per,
        historialVisitas: per.historialVisitas.filter((v) => v.reunionId !== reunionId),
      };
    });
    onSavePersonas(nextPersonas);
  };

  // Handlers: People
  const handleSavePerson = (
    data: {
      puntoRefamId: string;
      nombre: string;
      telefono: string;
      direccion: string;
      zonaBarrio: string;
      nota: string;
    },
    addAnother: boolean
  ) => {
    if (editingPerson) {
      const next = personas.map((per) =>
        per.id === editingPerson.id
          ? {
              ...per,
              puntoRefamId: data.puntoRefamId,
              nombre: data.nombre,
              telefono: data.telefono,
              direccion: data.direccion,
              zonaBarrio: data.zonaBarrio,
              nota: data.nota,
            }
          : per
      );
      onSavePersonas(next);
      setPersonModalOpen(false);
      setEditingPerson(null);
      setPersonModalPointOverride(null);
      return;
    }

    const nueva: RefamPersona = {
      id: generateId('refam_per'),
      puntoRefamId: data.puntoRefamId,
      nombre: data.nombre,
      telefono: data.telefono,
      direccion: data.direccion,
      zonaBarrio: data.zonaBarrio,
      nota: data.nota,
      historialVisitas: [],
      creadoEn: new Date().toISOString(),
    };
    onSavePersonas([nueva, ...personas]);

    if (!addAnother) {
      setPersonModalOpen(false);
      setPersonModalPointOverride(null);
    }
  };

  const handleConfirmDeletePerson = () => {
    if (!deletePersonTarget) return;
    onSavePersonas(personas.filter((p) => p.id !== deletePersonTarget.id));
    setDeletePersonTarget(null);
  };

  // Handlers: Visits
  const handleQuickAddTodayVisit = (persona: RefamPersona) => {
    const pt = puntoById.get(persona.puntoRefamId);
    const newVisit: RefamVisitaRegistro = {
      id: generateId('refam_v'),
      fecha: hoy,
      equipo: pt ? [...pt.equipoEvangelismo] : [],
      origen: 'individual',
    };
    const next = personas.map((p) =>
      p.id === persona.id
        ? { ...p, historialVisitas: [...p.historialVisitas, newVisit] }
        : p
    );
    onSavePersonas(next);
  };

  const handleUpdatePersonVisits = (
    personaId: string,
    nextHistorial: RefamVisitaRegistro[]
  ) => {
    const next = personas.map((p) =>
      p.id === personaId ? { ...p, historialVisitas: nextHistorial } : p
    );
    onSavePersonas(next);
  };

  const handleExportPdf = () => {
    exportRefamOperationalPdf({
      puntos,
      personas,
      perfil: perfilIglesia,
      lang,
    });
    showTempNotice(r.pdfExportedNotice);
  };

  const activeMeetingsHistoryPoint = meetingsHistoryPointId
    ? puntoById.get(meetingsHistoryPointId) || null
    : null;

  const activeVisitHistoryPerson = visitHistoryPersonId
    ? personaById.get(visitHistoryPersonId) || null
    : null;

  const renderParticipantsTable = (
    rows: RefamPersona[],
    options: { showPointColumn: boolean }
  ) => (
    <div className="overflow-x-auto">
      <table
        className={`w-full border-collapse text-left ${
          options.showPointColumn ? 'min-w-[780px]' : 'min-w-[640px]'
        }`}
      >
        <thead>
          <tr className="border-b border-[#242832] bg-[#14171d]">
            <th className="px-5 py-3.5 text-[14px] font-semibold uppercase tracking-wider text-[#b0b7c4]">
              {r.colNameContact}
            </th>
            {options.showPointColumn && (
              <th className="px-5 py-3.5 text-[14px] font-semibold uppercase tracking-wider text-[#b0b7c4]">
                {r.colPointTeam}
              </th>
            )}
            <th className="px-5 py-3.5 text-[14px] font-semibold uppercase tracking-wider text-[#b0b7c4]">
              {r.colVisits}
            </th>
            <th className="px-5 py-3.5 text-right text-[14px] font-semibold uppercase tracking-wider text-[#b0b7c4]">
              {r.colActions}
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#242832]">
          {rows.map((per) => {
            const pt = puntoById.get(per.puntoRefamId);
            const visitsCount = per.historialVisitas.length;
            const lastVisitDate = getUltimaVisitaFecha(per);
            const effectiveAddress = per.direccion || pt?.direccion || '';
            const effectiveZone = per.zonaBarrio || pt?.zonaBarrio || '';

            return (
              <tr
                key={per.id}
                className="bg-[#1a1d24] transition-colors hover:bg-[#1f232c]"
              >
                {/* NOMBRE Y CONTACTO */}
                <td className="px-5 py-4 align-top">
                  <div className="text-[17px] font-semibold text-white">{per.nombre}</div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[15px] text-[#c4cad6]">
                    {per.telefono && (
                      <span className="inline-flex items-center gap-1.5 font-mono-tabular">
                        <Phone className="h-4 w-4 text-[#9ea6b6] shrink-0" />
                        {per.telefono}
                      </span>
                    )}
                    {effectiveAddress && (
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-4 w-4 text-[#9ea6b6] shrink-0" />
                        {effectiveAddress}
                      </span>
                    )}
                    {!options.showPointColumn && effectiveZone && (
                      <span className="rounded-md border border-[#2d3340] bg-[#12151b] px-2.5 py-0.5 text-[13.5px] font-medium text-[#c4cad6]">
                        {effectiveZone}
                      </span>
                    )}
                  </div>
                  {per.nota && (
                    <p className="mt-1.5 text-[14.5px] italic text-[#9ea6b6]">{per.nota}</p>
                  )}
                </td>

                {/* PUNTO REFAM Y EQUIPO (Only in general view) */}
                {options.showPointColumn && (
                  <td className="px-5 py-4 align-top">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[16px] font-semibold text-[#e6e8ec]">
                        {pt ? pt.nombre : '—'}
                      </span>
                      {effectiveZone && (
                        <span className="rounded-md border border-[#2d3340] bg-[#12151b] px-2.5 py-0.5 text-[13.5px] font-medium text-[#c4cad6]">
                          {effectiveZone}
                        </span>
                      )}
                    </div>
                    {pt && pt.equipoEvangelismo.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[14.5px] text-[#b0b7c4]">
                        <Users className="h-4 w-4 text-[#9ea6b6] shrink-0" />
                        <span>{pt.equipoEvangelismo.join(', ')}</span>
                      </div>
                    )}
                  </td>
                )}

                {/* VISITAS / REUNIONES */}
                <td className="px-5 py-4 align-top">
                  <div className="flex flex-wrap items-center gap-2">
                    {visitsCount === 0 ? (
                      <button
                        type="button"
                        onClick={() => setVisitHistoryPersonId(per.id)}
                        title={tip('Historial de visitas: abre el registro para ver o añadir visitas de esta persona', 'Visit history: opens the log to view or add visits for this person')}
                        className="inline-flex min-h-[38px] items-center rounded-full border border-amber-500/40 bg-amber-500/12 px-3.5 py-1 text-[14.5px] font-semibold text-[#F2A65A] transition-colors hover:border-amber-400/70 hover:bg-amber-500/20"
                      >
                        {r.badgeUnvisited}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setVisitHistoryPersonId(per.id)}
                        title={tip('Historial de visitas: muestra todas las fechas y detalles de visita', 'Visit history: shows all visit dates and details')}
                        className="inline-flex min-h-[38px] items-center gap-2 rounded-full border border-emerald-500/45 bg-emerald-500/15 px-3.5 py-1 text-[14.5px] font-semibold text-emerald-300 transition-colors hover:border-emerald-400/80 hover:bg-emerald-500/25"
                      >
                        <span className="font-mono-tabular">
                          {r.badgeVisitedPrefix} ({visitsCount})
                        </span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleQuickAddTodayVisit(per)}
                      title={tip('Visita rápida hoy: anota una visita con la fecha de hoy en un clic', 'Quick visit today: logs a visit with today date in one click')}
                      aria-label={`${r.quickAddVisitTitle} (${per.nombre})`}
                      className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-full border border-[#2d3340] bg-[#12151b] text-[#e6e8ec] transition-colors hover:border-[#F2A65A] hover:bg-[#F2A65A]/15 hover:text-[#F2A65A]"
                    >
                      <Plus className="h-4 w-4 stroke-[2.5]" />
                    </button>
                  </div>

                  {visitsCount > 0 && lastVisitDate && (
                    <div className="mt-1.5 font-mono-tabular text-[14px] text-[#9ea6b6]">
                      {r.lastVisitShort} {formatFechaMedia(lastVisitDate)}
                    </div>
                  )}
                </td>

                {/* ACCIONES */}
                <td className="px-5 py-4 text-right align-top">
                  <div className="inline-flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPerson(per);
                        setPersonModalPointOverride(null);
                        setPersonModalOpen(true);
                      }}
                      aria-label={`${t('edit')} ${per.nombre}`}
                      title={tip('Editar persona: modifica los datos y el punto REFAM asignado', 'Edit person: modifies personal details and assigned REFAM house')}
                      className="flex h-[40px] w-[40px] items-center justify-center rounded-[10px] border border-[#2d3340] bg-[#12151b] text-[#c4cad6] transition-colors hover:border-[#F2A65A]/60 hover:text-white"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletePersonTarget(per)}
                      aria-label={`${t('delete')} ${per.nombre}`}
                      title={tip('Eliminar persona: quita a este participante del directorio REFAM', 'Delete person: removes this participant from REFAM')}
                      className="flex h-[40px] w-[40px] items-center justify-center rounded-[10px] border border-red-500/30 bg-red-500/10 text-red-300 transition-colors hover:bg-red-500/20"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="w-full px-4 py-6 sm:px-[24px]">
      {/* Top Module Header & Export PDF */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-4">
          <div className="flex h-[56px] w-[56px] shrink-0 items-center justify-center rounded-xl border border-[#D4A017]/35 bg-[#121722]">
            <RefamEmblemIcon className="h-11 w-11" />
          </div>
          <div>
            <h1 className="text-[28px] font-bold tracking-tight text-white sm:text-[32px]">
              {r.moduleTitle}
            </h1>
            <p className="mt-1 text-[16.5px] text-[#b4bac6]">{r.moduleSubtitle}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {bannerNotice && (
            <span className="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-4 py-2 text-[14.5px] font-medium text-emerald-300">
              {bannerNotice}
            </span>
          )}
          <button
            type="button"
            onClick={() => setEvangelismModalOpen(true)}
            title={tip('Comité de evangelismo: gestiona los hermanos disponibles para asignar a casas REFAM', 'Evangelism committee: manages team members assignable to REFAM houses')}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[12px] border border-[#2d3340] bg-[#1a1d24] px-4 text-[15.5px] font-semibold text-[#e6e8ec] transition-colors hover:border-[#0EA5E9]/70 hover:bg-[#222630] hover:text-white whitespace-nowrap shrink-0"
          >
            <Users className="h-5 w-5 text-[#0EA5E9]" />
            <span>{r.evangelismCommitteeBtn}</span>
            <span className="font-mono-tabular rounded-full bg-[#12151b] px-2.5 py-0.5 text-[13.5px] text-[#0EA5E9]">
              {evangelismoMiembros.filter((m) => m.activo).length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setImportModalOpen(true)}
            title={tip('Importar lista: carga casas REFAM y participantes desde Excel, CSV, PDF, Word o texto pegado', 'Import list: imports REFAM houses and participants from Excel, CSV, PDF, Word, or pasted text')}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[12px] border border-[#F2A65A]/75 bg-[#211c14] px-4 text-[15.5px] font-semibold text-[#F2A65A] transition-colors hover:bg-[#F2A65A]/20 whitespace-nowrap shrink-0"
          >
            <Download className="h-5 w-5" />
            <span>Importar lista</span>
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            title={tip('Exportar PDF: descarga el informe general de casas, equipos y visitas REFAM', 'Export PDF: downloads the full REFAM houses, teams, and visits report')}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[12px] border border-[#2d3340] bg-[#1a1d24] px-5 text-[16px] font-semibold text-[#e6e8ec] transition-colors hover:border-[#F2A65A]/60 hover:bg-[#222630] hover:text-white whitespace-nowrap shrink-0"
          >
            <FileUp className="h-5 w-5 text-[#F2A65A]" />
            {r.exportPdf}
          </button>
        </div>
      </div>

      {focusedPoint && focusedHouseKpis ? (
        /* ==================================================================
         * DEDICATED SINGLE-HOUSE VIEW (Isolated from global stats/tabs)
         * ================================================================== */
        <section className="mt-6 space-y-5" aria-label={focusedPoint.nombre}>
          {/* House Top Bar & Identity Panel */}
          <div className="rounded-xl border border-[#242832] bg-[#1a1d24] p-5 sm:p-6">
            <div className="flex flex-col gap-4 border-b border-[#242832] pb-4 lg:flex-row lg:items-center lg:justify-between">
              <button
                type="button"
                onClick={() => setFocusedPointId(null)}
                className="inline-flex min-h-[44px] w-fit items-center gap-2 rounded-[10px] border border-[#2d3340] bg-[#12151b] px-4 text-[15px] font-semibold text-[#e6e8ec] transition-colors hover:border-[#F2A65A]/70 hover:text-[#F2A65A]"
              >
                <ArrowLeft className="h-4 w-4 shrink-0" />
                <span>{r.backToPointsBtn}</span>
              </button>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => handleOpenAddPersonForPoint(focusedPoint.id)}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-[12px] bg-[#F2A65A] px-5 text-[15.5px] font-semibold text-[#111318] transition-colors hover:bg-[#f5b473] whitespace-nowrap shrink-0"
                >
                  <UserPlus className="h-5 w-5 shrink-0" />
                  <span>{r.addPersonDirectBtn}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setGroupMeetingPoint(focusedPoint)}
                  title={tip('Registrar reunión: anota una reunión grupal de esta casa y marca los asistentes', 'Record meeting: logs a group meeting for this house and marks attendees')}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-[12px] border border-[#2d3340] bg-[#12151b] px-4 text-[15px] font-semibold text-[#e6e8ec] transition-colors hover:border-[#F2A65A]/70 hover:text-white whitespace-nowrap shrink-0"
                >
                  <CalendarCheck className="h-4 w-4 text-[#F2A65A] shrink-0" />
                  <span>{r.registerGroupMeetingBtn}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setMeetingsHistoryPointId(focusedPoint.id)}
                  title={tip('Historial de reuniones: consulta o elimina reuniones registradas en esta casa', 'Meetings history: views or deletes recorded meetings for this house')}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-[12px] border border-[#2d3340] bg-[#12151b] px-4 text-[15px] font-medium text-[#c4cad6] transition-colors hover:border-[#F2A65A]/70 hover:text-white whitespace-nowrap shrink-0"
                >
                  <History className="h-4 w-4 text-[#F2A65A] shrink-0" />
                  <span>{r.viewPointMeetingsBtn}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setEditingPoint(focusedPoint);
                    setPointModalOpen(true);
                  }}
                  aria-label={`${t('edit')} ${focusedPoint.nombre}`}
                  title={tip('Editar casa: cambia el nombre, dirección, horario, estado o equipo de esta casa', 'Edit house: changes name, address, schedule, status, or team for this house')}
                  className="flex h-[46px] w-[46px] items-center justify-center rounded-[12px] border border-[#2d3340] bg-[#12151b] text-[#c4cad6] transition-colors hover:border-[#F2A65A]/60 hover:text-white shrink-0"
                >
                  <Pencil className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <Home className="h-6 w-6 text-[#D4A017] shrink-0" />
                  <h2 className="text-[24px] font-bold tracking-tight text-white sm:text-[26px]">
                    {focusedPoint.nombre}
                  </h2>
                  <span
                    className={`inline-flex items-center rounded-full border px-3 py-0.5 text-[13.5px] font-semibold ${
                      focusedPoint.estado === 'activa'
                        ? 'border-emerald-500/45 bg-emerald-500/15 text-emerald-300'
                        : 'border-[#3a4152] bg-[#222630] text-[#b0b7c4]'
                    }`}
                  >
                    {focusedPoint.estado === 'activa' ? r.statusActive : r.statusPaused}
                  </span>
                  {focusedPoint.zonaBarrio && (
                    <span className="rounded-md border border-[#2d3340] bg-[#12151b] px-3 py-0.5 text-[14px] font-medium text-[#d4d8e0]">
                      {focusedPoint.zonaBarrio}
                    </span>
                  )}
                </div>

                <p className="mt-1.5 text-[15px] text-[#9ea6b6]">{r.houseDedicatedSubtitle}</p>

                <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-[15.5px] text-[#c4cad6]">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-4 w-4 text-[#F2A65A] shrink-0" />
                    {focusedPoint.direccion}
                  </span>
                  {focusedPoint.diaHora && (
                    <span className="inline-flex items-center gap-1.5 font-mono-tabular text-[#b0b7c4]">
                      <Clock className="h-4 w-4 text-[#9ea6b6] shrink-0" />
                      {focusedPoint.diaHora}
                    </span>
                  )}
                </div>

                {focusedPoint.notas && (
                  <p className="mt-2 text-[15px] italic text-[#9ea6b6]">{focusedPoint.notas}</p>
                )}
              </div>

              <div className="rounded-[12px] border border-[#242832] bg-[#12151b] p-4 lg:max-w-md lg:min-w-[280px]">
                <span className="block text-[13px] font-semibold uppercase tracking-wider text-[#9ea6b6]">
                  {r.evangelismTeamLabel}
                </span>
                {focusedPoint.equipoEvangelismo.length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {focusedPoint.equipoEvangelismo.map((member) => (
                      <span
                        key={member}
                        className="inline-flex items-center rounded-full border border-[#2d3340] bg-[#1a1d24] px-3 py-1 text-[14.5px] font-medium text-[#e6e8ec]"
                      >
                        {member}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="mt-1.5 text-[14.5px] text-[#848d9e]">{r.noTeamAssigned}</p>
                )}
              </div>
            </div>
          </div>

          {/* House-Exclusive 4 KPI Summary Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl border border-[#242832] bg-[#1a1d24] p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[14.5px] font-medium text-[#b0b7c4]">
                  {r.kpiHouseParticipants}
                </span>
                <Users className="h-5 w-5 text-sky-400 shrink-0" />
              </div>
              <div className="mt-2.5 flex items-baseline gap-2">
                <span className="font-mono-tabular text-[34px] font-bold leading-none text-white">
                  {focusedHouseKpis.totalPeople}
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-[#242832] bg-[#1a1d24] p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[14.5px] font-medium text-[#b0b7c4]">
                  {r.kpiVisitedVsPending}
                </span>
                <CalendarCheck className="h-5 w-5 text-emerald-400 shrink-0" />
              </div>
              <div className="mt-2.5 flex flex-wrap items-baseline gap-3">
                <div className="flex items-baseline gap-1.5">
                  <span className="font-mono-tabular text-[34px] font-bold leading-none text-emerald-400">
                    {focusedHouseKpis.visitedCount}
                  </span>
                  <span className="text-[15px] font-medium text-emerald-300/90">
                    {r.kpiVisitedLabel}
                  </span>
                </div>
                <span className="text-[#4a5264]" aria-hidden="true">
                  /
                </span>
                <div className="flex items-baseline gap-1.5">
                  <span className="font-mono-tabular text-[26px] font-bold leading-none text-[#F2A65A]">
                    {focusedHouseKpis.pendingCount}
                  </span>
                  <span className="text-[15px] font-medium text-[#F2A65A]/90">
                    {r.kpiPendingLabel}
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-[#242832] bg-[#1a1d24] p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[14.5px] font-medium text-[#b0b7c4]">
                  {r.kpiHouseMeetings}
                </span>
                <History className="h-5 w-5 text-[#F2A65A] shrink-0" />
              </div>
              <div className="mt-2.5 flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-mono-tabular text-[34px] font-bold leading-none text-white">
                  {focusedHouseKpis.meetingsCount}
                </span>
                <span className="font-mono-tabular text-[14.5px] text-[#9ea6b6]">
                  {focusedHouseKpis.meetingsCount} {r.kpiGroupMeetingsShort} ·{' '}
                  {focusedHouseKpis.individualVisitsCount} {r.kpiIndividualVisitsShort}
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-[#242832] bg-[#1a1d24] p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[14.5px] font-medium text-[#b0b7c4]">
                  {r.kpiHouseLastMeeting}
                </span>
                <Clock className="h-5 w-5 text-[#F2A65A] shrink-0" />
              </div>
              <div className="mt-2.5">
                {focusedHouseKpis.lastMeeting ? (
                  <span className="font-mono-tabular text-[24px] font-bold leading-none text-white">
                    {formatFechaMedia(focusedHouseKpis.lastMeeting.fecha)}
                  </span>
                ) : (
                  <span className="text-[16px] font-medium text-[#9ea6b6]">{r.noMeetingsYet}</span>
                )}
              </div>
            </div>
          </div>

          {/* House-Only Filter Bar */}
          <div className="rounded-xl border border-[#242832] bg-[#1a1d24] p-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap items-center gap-3">
                <h3 className="text-[18px] font-bold text-white">{r.housePeopleHeading}</h3>
                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      { id: 'todos', label: r.filterAll, count: focusedHouseCounts.all },
                      {
                        id: 'sin_visitar',
                        label: r.filterUnvisited,
                        count: focusedHouseCounts.sinVisitar,
                      },
                      {
                        id: 'visitados',
                        label: r.filterVisited,
                        count: focusedHouseCounts.visitados,
                      },
                    ] as const
                  ).map((pill) => {
                    const active = focusedStatusFilter === pill.id;
                    return (
                      <button
                        key={pill.id}
                        type="button"
                        onClick={() => setFocusedStatusFilter(pill.id)}
                        aria-pressed={active}
                        className={`inline-flex min-h-[42px] items-center gap-2 rounded-full border px-4 text-[14.5px] font-semibold transition-colors ${
                          active
                            ? 'border-[#F2A65A] bg-[#F2A65A]/15 text-[#F2A65A]'
                            : 'border-[#2d3340] bg-[#12151b] text-[#c4cad6] hover:text-white'
                        }`}
                      >
                        <span>{pill.label}</span>
                        <span className="font-mono-tabular rounded-full bg-[#1a1d24] px-2 py-0.5 text-[13px] text-white">
                          {pill.count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {focusedHousePeople.length > 0 && (
                <div className="relative w-full lg:max-w-sm">
                  <Search className="pointer-events-none absolute top-1/2 left-3.5 h-5 w-5 -translate-y-1/2 text-[#848d9e]" />
                  <input
                    type="text"
                    value={focusedPersonSearch}
                    onChange={(e) => setFocusedPersonSearch(e.target.value)}
                    placeholder={r.searchPersonPlaceholder}
                    className="min-h-[44px] w-full rounded-[10px] border border-[#2d3340] bg-[#12151b] pr-4 pl-11 text-[15.5px] text-white placeholder:text-[#848d9e] focus:border-[#F2A65A] focus:outline-hidden"
                  />
                </div>
              )}
            </div>
          </div>

          {/* House-Only Participants Table or Empty State */}
          <div className="overflow-hidden rounded-xl border border-[#242832] bg-[#1a1d24]">
            {focusedHousePeople.length === 0 ? (
              <div className="p-10 text-center">
                <Users className="mx-auto h-10 w-10 text-[#697285]" />
                <h3 className="mt-4 text-[20px] font-semibold text-white">
                  {r.emptyHousePeoplePrefix}{' '}
                  <span className="text-[#F2A65A]">«{focusedPoint.nombre}»</span>{' '}
                  {r.emptyHousePeopleSuffix}
                </h3>
                <p className="mx-auto mt-2 max-w-xl text-[16px] text-[#9ea6b6]">
                  {r.emptyHousePeopleDesc}
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => handleOpenAddPersonForPoint(focusedPoint.id)}
                    className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[12px] bg-[#F2A65A] px-6 text-[16px] font-semibold text-[#111318] transition-colors hover:bg-[#f5b473]"
                  >
                    {r.addPersonDirectBtn}
                  </button>
                </div>
              </div>
            ) : filteredFocusedHousePeople.length === 0 ? (
              <div className="p-10 text-center">
                <Users className="mx-auto h-10 w-10 text-[#697285]" />
                <h3 className="mt-4 text-[20px] font-semibold text-white">{r.emptyPeopleTitle}</h3>
                <div className="mt-5 flex justify-center">
                  <button
                    type="button"
                    onClick={() => {
                      setFocusedStatusFilter('todos');
                      setFocusedPersonSearch('');
                    }}
                    className="inline-flex min-h-[46px] items-center justify-center rounded-[12px] border border-[#2d3340] bg-[#12151b] px-5 text-[15.5px] font-semibold text-[#d4d8e0] transition-colors hover:border-[#F2A65A]/60 hover:text-white"
                  >
                    {r.clearFiltersBtn}
                  </button>
                </div>
              </div>
            ) : (
              renderParticipantsTable(filteredFocusedHousePeople, { showPointColumn: false })
            )}
          </div>
        </section>
      ) : (
        <>
          {/* 2 Essential KPI Cards (Only in main REFAM houses view) */}
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* KPI 1: Casas activas */}
            <div className="rounded-xl border border-[#242832] bg-[#1a1d24] p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[15px] font-medium text-[#b0b7c4]">{r.kpiActivePoints}</span>
                <Home className="h-5 w-5 text-[#F2A65A] shrink-0" />
              </div>
              <div className="mt-2.5 flex items-baseline gap-2">
                <span className="font-mono-tabular text-[34px] font-bold leading-none text-white">
                  {kpis.activePointsCount}
                </span>
                <span className="font-mono-tabular text-[16px] text-[#9ea6b6]">
                  {r.kpiOfTotal} {kpis.totalPointsCount}
                </span>
              </div>
            </div>

            {/* KPI 2: Reuniones del mes */}
            <div className="rounded-xl border border-[#242832] bg-[#1a1d24] p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[15px] font-medium text-[#b0b7c4]">{r.kpiMonthMeetings}</span>
                <CalendarCheck className="h-5 w-5 text-[#F2A65A] shrink-0" />
              </div>
              <div className="mt-2.5 flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                <span className="font-mono-tabular text-[34px] font-bold leading-none text-white">
                  {kpis.groupMeetingsMonth}
                </span>
                <span className="font-mono-tabular text-[15.5px] text-[#b0b7c4]">
                  {kpis.groupMeetingsMonth === 1
                    ? r.meetingsCountSingular
                    : r.meetingsCountPlural}{' '}
                  · {r.kpiInHousesPrefix} {kpis.housesWithMonthMeetingsCount} {r.kpiOfTotal}{' '}
                  {kpis.totalPointsCount}{' '}
                  {kpis.totalPointsCount === 1 ? r.houseWordSingular : r.houseWordPlural}
                </span>
              </div>
            </div>
          </div>

          {/* ================================================================
           * CASAS / PUNTOS REFAM (Direct view without general people tab)
           * ================================================================ */}
          <section className="mt-6">
          {/* Toolbar */}
          <div className="flex flex-col gap-3 rounded-xl border border-[#242832] bg-[#1a1d24] p-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-5 w-5 -translate-y-1/2 text-[#848d9e]" />
                <input
                  type="text"
                  value={pointSearch}
                  onChange={(e) => setPointSearch(e.target.value)}
                  placeholder={r.searchPointPlaceholder}
                  className="min-h-[46px] w-full rounded-[10px] border border-[#2d3340] bg-[#12151b] pr-4 pl-11 text-[16px] text-white placeholder:text-[#848d9e] focus:border-[#F2A65A] focus:outline-hidden"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    { id: 'todas', label: r.filterStatusAll },
                    { id: 'activa', label: r.filterStatusActive },
                    { id: 'pausada', label: r.filterStatusPaused },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setPointStatusFilter(item.id)}
                    aria-pressed={pointStatusFilter === item.id}
                    className={`min-h-[44px] rounded-[10px] border px-4 text-[15px] font-medium transition-colors ${
                      pointStatusFilter === item.id
                        ? 'border-[#F2A65A] bg-[#F2A65A]/15 text-[#F2A65A]'
                        : 'border-[#2d3340] bg-[#12151b] text-[#b4bac6] hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setEditingPoint(null);
                setPointModalOpen(true);
              }}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[12px] bg-[#F2A65A] px-5 text-[16px] font-semibold text-[#111318] transition-colors hover:bg-[#f5b473] whitespace-nowrap shrink-0"
            >
              <Plus className="h-5 w-5" />
              {r.newPointBtn}
            </button>
          </div>

          {/* Points Grid */}
          {filteredPuntos.length === 0 ? (
            <div className="mt-6 rounded-xl border border-[#242832] bg-[#1a1d24] p-10 text-center">
              <Home className="mx-auto h-10 w-10 text-[#697285]" />
              <h3 className="mt-4 text-[20px] font-semibold text-white">{r.emptyPointsTitle}</h3>
              <p className="mx-auto mt-2 max-w-xl text-[16px] text-[#9ea6b6]">
                {r.emptyPointsDesc}
              </p>
              <button
                type="button"
                onClick={() => {
                  setEditingPoint(null);
                  setPointModalOpen(true);
                }}
                className="mt-5 inline-flex min-h-[48px] items-center gap-2 rounded-[12px] bg-[#F2A65A] px-6 text-[16px] font-semibold text-[#111318] hover:bg-[#f5b473]"
              >
                <Plus className="h-5 w-5" />
                {r.newPointBtn}
              </button>
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2 2xl:grid-cols-3">
              {filteredPuntos.map((pt) => {
                const linkedPeople = personasByPuntoId.get(pt.id) || [];
                const meetingsCount = pt.reuniones.length;
                const sortedMtgs = [...pt.reuniones].sort((a, b) => b.fecha.localeCompare(a.fecha));
                const lastMeeting = sortedMtgs[0];

                return (
                  <article
                    key={pt.id}
                    className="flex flex-col justify-between rounded-xl border border-[#242832] bg-[#1a1d24] p-6 transition-colors hover:border-[#323846]"
                  >
                    <div>
                      {/* Card Header */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <h3 className="text-[21px] font-bold leading-snug text-white">
                              {pt.nombre}
                            </h3>
                            <span
                              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[13.5px] font-semibold ${
                                pt.estado === 'activa'
                                  ? 'border-emerald-500/45 bg-emerald-500/15 text-emerald-300'
                                  : 'border-[#3a4152] bg-[#222630] text-[#b0b7c4]'
                              }`}
                            >
                              {pt.estado === 'activa' ? r.statusActive : r.statusPaused}
                            </span>
                          </div>

                          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[15.5px] text-[#c4cad6]">
                            <span className="inline-flex items-center gap-1.5">
                              <MapPin className="h-4 w-4 text-[#F2A65A] shrink-0" />
                              {pt.direccion}
                            </span>
                            {pt.zonaBarrio && (
                              <span className="rounded-md border border-[#2d3340] bg-[#12151b] px-2.5 py-0.5 text-[13.5px] font-medium text-[#d4d8e0]">
                                {pt.zonaBarrio}
                              </span>
                            )}
                          </div>

                          {pt.diaHora && (
                            <div className="mt-1.5 flex items-center gap-1.5 font-mono-tabular text-[15px] text-[#b0b7c4]">
                              <Clock className="h-4 w-4 text-[#9ea6b6] shrink-0" />
                              <span>{pt.diaHora}</span>
                            </div>
                          )}
                        </div>

                        {/* Edit / Delete Icons */}
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingPoint(pt);
                              setPointModalOpen(true);
                            }}
                            aria-label={`${t('edit')} ${pt.nombre}`}
                            title={tip('Editar casa: modifica los datos, equipo u horario de esta casa REFAM', 'Edit house: edits details, team, or schedule of this REFAM house')}
                            className="flex h-[40px] w-[40px] items-center justify-center rounded-[10px] border border-[#2d3340] bg-[#12151b] text-[#c4cad6] transition-colors hover:border-[#F2A65A]/60 hover:text-white"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletePointTarget(pt)}
                            aria-label={`${t('delete')} ${pt.nombre}`}
                            title={tip('Eliminar casa: borra esta casa REFAM tras confirmación', 'Delete house: removes this REFAM house after confirmation')}
                            className="flex h-[40px] w-[40px] items-center justify-center rounded-[10px] border border-red-500/30 bg-red-500/10 text-red-300 transition-colors hover:bg-red-500/20"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      {/* Evangelism Team Chips */}
                      <div className="mt-4">
                        <span className="block text-[13.5px] font-semibold uppercase tracking-wider text-[#9ea6b6]">
                          {r.evangelismTeamLabel}
                        </span>
                        {pt.equipoEvangelismo.length > 0 ? (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {pt.equipoEvangelismo.map((member) => (
                              <span
                                key={member}
                                className="inline-flex items-center rounded-full border border-[#2d3340] bg-[#12151b] px-3 py-1 text-[14.5px] font-medium text-[#e6e8ec]"
                              >
                                {member}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <p className="mt-1.5 text-[14.5px] text-[#848d9e]">{r.noTeamAssigned}</p>
                        )}
                      </div>

                      {pt.notas && (
                        <p className="mt-3 text-[15px] italic text-[#9ea6b6]">{pt.notas}</p>
                      )}
                    </div>

                    {/* Point Metrics & Actions Footer */}
                    <div className="mt-5 space-y-3 border-t border-[#242832] pt-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[#242832] bg-[#12151b] px-4 py-3">
                        <button
                          type="button"
                          onClick={() => handleOpenPointPeople(pt.id)}
                          className="inline-flex items-center gap-2 text-left text-[15.5px] font-semibold text-white transition-colors hover:text-[#F2A65A]"
                        >
                          <Users className="h-4 w-4 text-sky-400 shrink-0" />
                          <span className="font-mono-tabular">
                            {linkedPeople.length}{' '}
                            {linkedPeople.length === 1
                              ? r.participantsCountSingular
                              : r.participantsCountPlural}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setMeetingsHistoryPointId(pt.id)}
                          title={tip('Abre el detalle de fechas y asistencia de esta casa', 'Opens dates and attendance log for this house')}
                          className="inline-flex items-center gap-1.5 text-[15px] font-medium text-[#c4cad6] transition-colors hover:text-[#F2A65A]"
                        >
                          <History className="h-4 w-4 text-[#F2A65A] shrink-0" />
                          <span className="font-mono-tabular">
                            {meetingsCount}{' '}
                            {meetingsCount === 1 ? r.meetingsCountSingular : r.meetingsCountPlural}
                          </span>
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-[14px] text-[#9ea6b6]">
                        <span>
                          {lastMeeting ? (
                            <>
                              {r.lastMeetingLabel}{' '}
                              <span className="font-mono-tabular font-medium text-[#d4d8e0]">
                                {formatFechaMedia(lastMeeting.fecha)}
                              </span>
                            </>
                          ) : (
                            r.noMeetingsYet
                          )}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleOpenPointPeople(pt.id)}
                          className="font-medium text-[#F2A65A] hover:underline"
                        >
                          {linkedPeople.length === 0 ? r.addPointPeopleBtn : r.viewAddPointPeopleBtn} →
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => setGroupMeetingPoint(pt)}
                        title={tip('Registrar reunión: guarda una nueva reunión grupal y suma visita a los presentes', 'Record meeting: logs a new group meeting and records attendance')}
                        className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[12px] bg-[#F2A65A] px-4 text-[16px] font-semibold text-[#111318] transition-colors hover:bg-[#f5b473]"
                      >
                        <CalendarCheck className="h-5 w-5 shrink-0" />
                        {r.registerGroupMeetingBtn}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
          </section>
        </>
      )}

      {/* Modals */}
      <RefamPointModal
        open={pointModalOpen}
        editingPoint={editingPoint}
        evangelismoMiembros={evangelismoMiembros}
        zonasVizcaya={zonasVizcaya}
        existingZones={uniqueZones}
        onOpenEvangelismCommittee={() => setEvangelismModalOpen(true)}
        onSave={handleSavePoint}
        onClose={() => {
          setPointModalOpen(false);
          setEditingPoint(null);
        }}
      />

      <RefamEvangelismCommitteeModal
        open={evangelismModalOpen}
        miembros={evangelismoMiembros}
        onSaveMiembros={onSaveEvangelismoMiembros}
        onClose={() => setEvangelismModalOpen(false)}
      />

      <RefamGroupMeetingModal
        open={Boolean(groupMeetingPoint)}
        punto={groupMeetingPoint}
        participantes={
          groupMeetingPoint ? personasByPuntoId.get(groupMeetingPoint.id) || [] : []
        }
        onAddParticipantNow={(puntoId) => handleOpenAddPersonForPoint(puntoId)}
        onSave={handleSaveGroupMeeting}
        onClose={() => setGroupMeetingPoint(null)}
      />

      <RefamPointMeetingsHistoryModal
        open={Boolean(activeMeetingsHistoryPoint)}
        punto={activeMeetingsHistoryPoint}
        personasById={personaById}
        onDeleteReunion={handleDeletePointReunion}
        onClose={() => setMeetingsHistoryPointId(null)}
      />

      <RefamPersonModal
        open={personModalOpen}
        editingPerson={editingPerson}
        puntos={puntos}
        defaultPointId={
          personModalPointOverride || focusedPoint?.id || puntos[0]?.id || ''
        }
        onSave={handleSavePerson}
        onClose={() => {
          setPersonModalOpen(false);
          setEditingPerson(null);
          setPersonModalPointOverride(null);
        }}
      />

      <RefamVisitHistoryModal
        open={Boolean(activeVisitHistoryPerson)}
        persona={activeVisitHistoryPerson}
        punto={
          activeVisitHistoryPerson
            ? puntoById.get(activeVisitHistoryPerson.puntoRefamId) || null
            : null
        }
        onUpdateVisits={handleUpdatePersonVisits}
        onClose={() => setVisitHistoryPersonId(null)}
      />

      <ConfirmModal
        open={Boolean(deletePointTarget)}
        title={r.deletePointTitle}
        message={r.deletePointMsg}
        confirmLabel={t('delete')}
        onConfirm={handleConfirmDeletePoint}
        onCancel={() => setDeletePointTarget(null)}
      />

      <ConfirmModal
        open={Boolean(deletePersonTarget)}
        title={r.deletePersonTitle}
        message={r.deletePersonMsg}
        confirmLabel={t('delete')}
        onConfirm={handleConfirmDeletePerson}
        onCancel={() => setDeletePersonTarget(null)}
      />

      <RefamImportModal
        open={importModalOpen}
        existingPuntos={puntos}
        existingPersonas={personas}
        zonasVizcaya={zonasVizcaya}
        onClose={() => setImportModalOpen(false)}
        onImportConfirm={(nextPuntos, nextPersonas, summaryText) => {
          onSavePuntos(nextPuntos);
          onSavePersonas(nextPersonas);
          showTempNotice(summaryText);
        }}
      />
    </div>
  );
};
