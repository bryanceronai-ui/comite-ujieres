import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  Check,
  History,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  MiembroEvangelismo,
  RefamEstadoPunto,
  RefamPersona,
  RefamPunto,
  RefamReunionPunto,
  RefamVisitaRegistro,
  ZonaVizcaya,
} from '../types';
import { formatFechaMedia, getTodayMadridISO } from '../utils/dates';
import { useI18n } from '../utils/i18n';
import { getRefamDict } from '../utils/refamI18n';
import { generateId } from '../utils/storage';
import { useHoverTip } from '../utils/useHoverTip';

/* ============================================================================
 * 1. Create / Edit REFAM Point Modal
 * ========================================================================== */

interface RefamPointModalProps {
  open: boolean;
  editingPoint: RefamPunto | null;
  evangelismoMiembros: MiembroEvangelismo[];
  zonasVizcaya: ZonaVizcaya[];
  existingZones: string[];
  onOpenEvangelismCommittee?: () => void;
  onSave: (data: {
    nombre: string;
    direccion: string;
    zonaBarrio: string;
    equipoEvangelismo: string[];
    diaHora: string;
    estado: RefamEstadoPunto;
    notas: string;
  }) => void;
  onClose: () => void;
}

export const RefamPointModal: React.FC<RefamPointModalProps> = ({
  open,
  editingPoint,
  evangelismoMiembros,
  zonasVizcaya,
  existingZones,
  onOpenEvangelismCommittee,
  onSave,
  onClose,
}) => {
  const { t, lang } = useI18n();
  const r = getRefamDict(lang);

  const [nombre, setNombre] = useState('');
  const [direccion, setDireccion] = useState('');
  const [zonaBarrio, setZonaBarrio] = useState('');
  const [diaHora, setDiaHora] = useState('');
  const [estado, setEstado] = useState<RefamEstadoPunto>('activa');
  const [equipo, setEquipo] = useState<string[]>([]);
  const [teamInput, setTeamInput] = useState('');
  const [notas, setNotas] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (editingPoint) {
      setNombre(editingPoint.nombre);
      setDireccion(editingPoint.direccion);
      setZonaBarrio(editingPoint.zonaBarrio);
      setDiaHora(editingPoint.diaHora);
      setEstado(editingPoint.estado);
      setEquipo([...editingPoint.equipoEvangelismo]);
      setNotas(editingPoint.notas || '');
    } else {
      setNombre('');
      setDireccion('');
      setZonaBarrio('');
      setDiaHora('');
      setEstado('activa');
      setEquipo([]);
      setNotas('');
    }
    setTeamInput('');
    setError(null);
  }, [open, editingPoint]);

  const zoneSuggestions = useMemo(() => {
    const set = new Set<string>();
    existingZones.forEach((z) => {
      if (z.trim()) set.add(z.trim());
    });
    zonasVizcaya.forEach((z) => {
      if (z.nombre.trim()) set.add(z.nombre.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, lang));
  }, [existingZones, zonasVizcaya, lang]);

  const activeEvangelismSuggestions = useMemo(
    () =>
      evangelismoMiembros
        .filter((m) => m.activo && m.nombre.trim())
        .map((m) => m.nombre.trim())
        .filter((n) => !equipo.some((e) => e.toLowerCase() === n.toLowerCase())),
    [evangelismoMiembros, equipo]
  );

  const hasAnyActiveEvangelismMembers = useMemo(
    () => evangelismoMiembros.some((m) => m.activo && m.nombre.trim()),
    [evangelismoMiembros]
  );

  if (!open) return null;

  const addTeamMember = (rawName: string) => {
    const clean = rawName.trim();
    if (!clean) return;
    if (equipo.some((e) => e.toLowerCase() === clean.toLowerCase())) {
      setTeamInput('');
      return;
    }
    setEquipo((prev) => [...prev, clean]);
    setTeamInput('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombre.trim()) {
      setError(r.pointNameRequired);
      return;
    }
    if (!direccion.trim()) {
      setError(r.pointAddressRequired);
      return;
    }
    const pendingMember = teamInput.trim();
    const finalEquipo =
      pendingMember && !equipo.some((m) => m.toLowerCase() === pendingMember.toLowerCase())
        ? [...equipo, pendingMember]
        : equipo;
    onSave({
      nombre: nombre.trim(),
      direccion: direccion.trim(),
      zonaBarrio: zonaBarrio.trim(),
      equipoEvangelismo: finalEquipo,
      diaHora: diaHora.trim(),
      estado,
      notas: notas.trim(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="refam-point-modal-title"
    >
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[#2a2f3a] bg-[#1a1d24] p-6 shadow-2xl sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <h3 id="refam-point-modal-title" className="text-[22px] font-bold text-white">
            {editingPoint ? r.editPointTitle : r.newPointTitle}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[12px] text-[#b0b7c4] transition-colors hover:bg-[#252a34] hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {error && (
            <div className="rounded-[12px] border border-red-500/40 bg-red-500/10 px-4 py-3 text-[15.5px] text-red-300">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="refam-pt-name" className="block text-[15.5px] font-medium text-[#c4cad6]">
              {r.pointNameLabel} <span className="text-[#F2A65A]">*</span>
            </label>
            <input
              id="refam-pt-name"
              type="text"
              value={nombre}
              onChange={(e) => {
                setNombre(e.target.value);
                if (error) setError(null);
              }}
              placeholder={r.pointNamePlaceholder}
              className="mt-1.5 min-h-[48px] w-full rounded-[12px] border border-[#2d3340] bg-[#12151b] px-4 py-2.5 text-[17px] text-white placeholder:text-[#848d9e] focus:border-[#F2A65A] focus:outline-hidden"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="refam-pt-dir" className="block text-[15.5px] font-medium text-[#c4cad6]">
                {r.pointAddressLabel} <span className="text-[#F2A65A]">*</span>
              </label>
              <input
                id="refam-pt-dir"
                type="text"
                value={direccion}
                onChange={(e) => {
                  setDireccion(e.target.value);
                  if (error) setError(null);
                }}
                placeholder={r.pointAddressPlaceholder}
                className="mt-1.5 min-h-[48px] w-full rounded-[12px] border border-[#2d3340] bg-[#12151b] px-4 py-2.5 text-[17px] text-white placeholder:text-[#848d9e] focus:border-[#F2A65A] focus:outline-hidden"
              />
            </div>

            <div>
              <label htmlFor="refam-pt-zone" className="block text-[15.5px] font-medium text-[#c4cad6]">
                {r.pointZoneLabel}
              </label>
              <input
                id="refam-pt-zone"
                type="text"
                list="refam-zones-datalist"
                value={zonaBarrio}
                onChange={(e) => setZonaBarrio(e.target.value)}
                placeholder={r.pointZonePlaceholder}
                className="mt-1.5 min-h-[48px] w-full rounded-[12px] border border-[#2d3340] bg-[#12151b] px-4 py-2.5 text-[17px] text-white placeholder:text-[#848d9e] focus:border-[#F2A65A] focus:outline-hidden"
              />
              <datalist id="refam-zones-datalist">
                {zoneSuggestions.map((z) => (
                  <option key={z} value={z} />
                ))}
              </datalist>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="refam-pt-daytime" className="block text-[15.5px] font-medium text-[#c4cad6]">
                {r.pointDayTimeLabel}
              </label>
              <input
                id="refam-pt-daytime"
                type="text"
                value={diaHora}
                onChange={(e) => setDiaHora(e.target.value)}
                placeholder={r.pointDayTimePlaceholder}
                className="mt-1.5 min-h-[48px] w-full rounded-[12px] border border-[#2d3340] bg-[#12151b] px-4 py-2.5 text-[17px] text-white placeholder:text-[#848d9e] focus:border-[#F2A65A] focus:outline-hidden"
              />
            </div>

            <div>
              <span className="block text-[15.5px] font-medium text-[#c4cad6]">
                {r.pointStatusLabel}
              </span>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setEstado('activa')}
                  aria-pressed={estado === 'activa'}
                  className={`min-h-[48px] rounded-[12px] border px-3 text-[16px] font-semibold transition-colors ${
                    estado === 'activa'
                      ? 'border-emerald-500/70 bg-emerald-500/15 text-emerald-300'
                      : 'border-[#2d3340] bg-[#12151b] text-[#b4bac6] hover:text-white'
                  }`}
                >
                  {r.statusActive}
                </button>
                <button
                  type="button"
                  onClick={() => setEstado('pausada')}
                  aria-pressed={estado === 'pausada'}
                  className={`min-h-[48px] rounded-[12px] border px-3 text-[16px] font-semibold transition-colors ${
                    estado === 'pausada'
                      ? 'border-amber-500/70 bg-amber-500/15 text-amber-300'
                      : 'border-[#2d3340] bg-[#12151b] text-[#b4bac6] hover:text-white'
                  }`}
                >
                  {r.statusPaused}
                </button>
              </div>
            </div>
          </div>

          {/* Evangelism Team Multi-Member Builder */}
          <div className="rounded-[12px] border border-[#242832] bg-[#12151b] p-4">
            <label htmlFor="refam-pt-team-input" className="block text-[15.5px] font-medium text-[#e6e8ec]">
              {r.pointTeamLabel}
            </label>
            <p className="mt-1 text-[14.5px] text-[#9ea6b6]">{r.pointTeamHint}</p>

            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <input
                id="refam-pt-team-input"
                type="text"
                value={teamInput}
                onChange={(e) => setTeamInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addTeamMember(teamInput);
                  }
                }}
                placeholder={r.pointTeamPlaceholder}
                className="min-h-[46px] flex-1 rounded-[10px] border border-[#2d3340] bg-[#1a1d24] px-3.5 py-2 text-[16.5px] text-white placeholder:text-[#848d9e] focus:border-[#F2A65A] focus:outline-hidden"
              />
              <button
                type="button"
                onClick={() => addTeamMember(teamInput)}
                className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-[10px] border border-[#F2A65A]/50 bg-[#F2A65A]/15 px-4 text-[15.5px] font-semibold text-[#F2A65A] transition-colors hover:bg-[#F2A65A]/25 shrink-0"
              >
                <Plus className="h-4 w-4" />
                {r.pointTeamAddBtn}
              </button>
            </div>

            {equipo.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {equipo.map((member) => (
                  <span
                    key={member}
                    className="inline-flex items-center gap-2 rounded-full border border-[#343b4a] bg-[#1c212b] px-3.5 py-1.5 text-[15px] font-medium text-white"
                  >
                    <span>{member}</span>
                    <button
                      type="button"
                      onClick={() => setEquipo((prev) => prev.filter((m) => m !== member))}
                      aria-label={`${t('delete')} ${member}`}
                      className="rounded-full p-0.5 text-[#9ea6b6] transition-colors hover:bg-[#2d3340] hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            <div className="mt-3 border-t border-[#242832] pt-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[13.5px] font-medium text-[#9ea6b6]">
                  {r.pointTeamSuggestions}
                </span>
                {onOpenEvangelismCommittee && (
                  <button
                    type="button"
                    onClick={onOpenEvangelismCommittee}
                    className="text-[13.5px] font-medium text-[#F2A65A] transition-colors hover:underline"
                  >
                    {r.manageEvangelismCommitteeLink}
                  </button>
                )}
              </div>

              {activeEvangelismSuggestions.length > 0 ? (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {activeEvangelismSuggestions.slice(0, 10).map((name) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => addTeamMember(name)}
                      className="inline-flex items-center gap-1 rounded-full border border-[#2d3340] bg-[#1a1d24] px-3 py-1 text-[14px] text-[#c4cad6] transition-colors hover:border-[#F2A65A]/60 hover:text-white"
                    >
                      <Plus className="h-3 w-3 text-[#F2A65A]" />
                      {name}
                    </button>
                  ))}
                </div>
              ) : (
                !hasAnyActiveEvangelismMembers && (
                  <p className="mt-1.5 text-[13.5px] text-[#848d9e]">
                    {r.noEvangelismSuggestionsHint}
                  </p>
                )
              )}
            </div>
          </div>

          <div>
            <label htmlFor="refam-pt-notes" className="block text-[15.5px] font-medium text-[#c4cad6]">
              {r.pointNotesLabel}
            </label>
            <textarea
              id="refam-pt-notes"
              rows={2}
              value={notas}
              onChange={(e) => setNotas(e.target.value)}
              placeholder={r.pointNotesPlaceholder}
              className="mt-1.5 w-full rounded-[12px] border border-[#2d3340] bg-[#12151b] px-4 py-2.5 text-[16.5px] text-white placeholder:text-[#848d9e] focus:border-[#F2A65A] focus:outline-hidden"
            />
          </div>

          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[50px] rounded-[12px] border border-[#2d3340] bg-[#222630] px-6 text-[16.5px] font-medium text-[#d4d8e0] transition-colors hover:bg-[#2a2f3c] hover:text-white"
            >
              {t('cancel')}
            </button>
            <button
              type="submit"
              className="min-h-[50px] rounded-[12px] bg-[#F2A65A] px-7 text-[16.5px] font-semibold text-[#111318] transition-colors hover:bg-[#f5b473]"
            >
              {editingPoint ? t('saveChanges') : t('save')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* ============================================================================
 * 2. Group Meeting / Visit Modal for a REFAM Point
 * ========================================================================== */

interface RefamGroupMeetingModalProps {
  open: boolean;
  punto: RefamPunto | null;
  participantes: RefamPersona[];
  onAddParticipantNow?: (puntoId: string) => void;
  onSave: (payload: {
    puntoId: string;
    fecha: string;
    equipoAsistente: string[];
    participantesPresentesIds: string[];
    nota: string;
  }) => void;
  onClose: () => void;
}

export const RefamGroupMeetingModal: React.FC<RefamGroupMeetingModalProps> = ({
  open,
  punto,
  participantes,
  onAddParticipantNow,
  onSave,
  onClose,
}) => {
  const { t, lang } = useI18n();
  const r = getRefamDict(lang);
  const hoy = getTodayMadridISO();

  const [fecha, setFecha] = useState(hoy);
  const [selectedTeam, setSelectedTeam] = useState<string[]>([]);
  const [extraTeamList, setExtraTeamList] = useState<string[]>([]);
  const [extraMemberInput, setExtraMemberInput] = useState('');
  const [selectedParticipantIds, setSelectedParticipantIds] = useState<string[]>([]);
  const [nota, setNota] = useState('');

  const activePointSessionRef = useRef<string | null>(null);
  const knownParticipantIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!open || !punto) {
      activePointSessionRef.current = null;
      knownParticipantIdsRef.current = new Set();
      return;
    }

    if (activePointSessionRef.current !== punto.id) {
      activePointSessionRef.current = punto.id;
      knownParticipantIdsRef.current = new Set(participantes.map((p) => p.id));
      setFecha(hoy);
      setSelectedTeam([...punto.equipoEvangelismo]);
      setExtraTeamList([]);
      setExtraMemberInput('');
      setSelectedParticipantIds(participantes.map((p) => p.id));
      setNota('');
      return;
    }

    const newlyAddedIds: string[] = [];
    participantes.forEach((p) => {
      if (!knownParticipantIdsRef.current.has(p.id)) {
        knownParticipantIdsRef.current.add(p.id);
        newlyAddedIds.push(p.id);
      }
    });

    if (newlyAddedIds.length > 0) {
      setSelectedParticipantIds((prev) => Array.from(new Set([...prev, ...newlyAddedIds])));
    }
  }, [open, punto, participantes, hoy]);

  if (!open || !punto) return null;

  const allTeamOptions = Array.from(new Set([...punto.equipoEvangelismo, ...extraTeamList]));

  const toggleTeamMember = (name: string) => {
    setSelectedTeam((prev) =>
      prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name]
    );
  };

  const handleAddExtraMember = () => {
    const clean = extraMemberInput.trim();
    if (!clean) return;
    if (!allTeamOptions.some((m) => m.toLowerCase() === clean.toLowerCase())) {
      setExtraTeamList((prev) => [...prev, clean]);
    }
    if (!selectedTeam.some((m) => m.toLowerCase() === clean.toLowerCase())) {
      setSelectedTeam((prev) => [...prev, clean]);
    }
    setExtraMemberInput('');
  };

  const toggleParticipant = (id: string) => {
    setSelectedParticipantIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      puntoId: punto.id,
      fecha: fecha || hoy,
      equipoAsistente: selectedTeam,
      participantesPresentesIds: selectedParticipantIds,
      nota: nota.trim(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="refam-group-modal-title"
    >
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[#2a2f3a] bg-[#1a1d24] p-6 shadow-2xl sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 id="refam-group-modal-title" className="text-[22px] font-bold text-white">
              {r.groupMeetingTitle}
            </h3>
            <p className="mt-1 text-[16px] font-medium text-[#F2A65A]">{punto.nombre}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[12px] text-[#b0b7c4] transition-colors hover:bg-[#252a34] hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          <div>
            <label htmlFor="refam-gm-date" className="block text-[15.5px] font-medium text-[#c4cad6]">
              {r.groupMeetingDateLabel}
            </label>
            <input
              id="refam-gm-date"
              type="date"
              value={fecha}
              onChange={(e) => setFecha(e.target.value)}
              className="mt-1.5 min-h-[48px] w-full rounded-[12px] border border-[#2d3340] bg-[#12151b] px-4 py-2.5 font-mono-tabular text-[17px] text-white focus:border-[#F2A65A] focus:outline-hidden [color-scheme:dark]"
            />
          </div>

          {/* Attending Evangelism Team */}
          <div className="rounded-[12px] border border-[#242832] bg-[#12151b] p-4">
            <span className="block text-[15.5px] font-medium text-[#e6e8ec]">
              {r.groupMeetingTeamLabel}
            </span>
            {allTeamOptions.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {allTeamOptions.map((member) => {
                  const checked = selectedTeam.includes(member);
                  return (
                    <button
                      key={member}
                      type="button"
                      onClick={() => toggleTeamMember(member)}
                      aria-pressed={checked}
                      className={`inline-flex min-h-[40px] items-center gap-2 rounded-full border px-3.5 py-1.5 text-[15px] font-medium transition-colors ${
                        checked
                          ? 'border-[#F2A65A] bg-[#F2A65A]/15 text-[#F2A65A]'
                          : 'border-[#2d3340] bg-[#1a1d24] text-[#b4bac6] hover:text-white'
                      }`}
                    >
                      <span
                        className={`flex h-4 w-4 items-center justify-center rounded-sm border ${
                          checked
                            ? 'border-[#F2A65A] bg-[#F2A65A] text-[#111318]'
                            : 'border-[#4a5264]'
                        }`}
                      >
                        {checked && <Check className="h-3 w-3 stroke-[3]" />}
                      </span>
                      {member}
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="mt-2 text-[14.5px] text-[#9ea6b6]">{r.noTeamAssigned}</p>
            )}

            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={extraMemberInput}
                onChange={(e) => setExtraMemberInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddExtraMember();
                  }
                }}
                placeholder={r.groupMeetingExtraMemberPlaceholder}
                className="min-h-[42px] flex-1 rounded-[10px] border border-[#2d3340] bg-[#1a1d24] px-3.5 py-2 text-[15.5px] text-white placeholder:text-[#848d9e] focus:border-[#F2A65A] focus:outline-hidden"
              />
              <button
                type="button"
                onClick={handleAddExtraMember}
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-[10px] border border-[#2d3340] bg-[#222630] px-4 text-[15px] font-medium text-[#d4d8e0] hover:bg-[#2a2f3c] hover:text-white"
              >
                <Plus className="h-4 w-4" />
                {r.pointTeamAddBtn}
              </button>
            </div>
          </div>

          {/* Linked Participants Checklist */}
          <div className="rounded-[12px] border border-[#242832] bg-[#12151b] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[15.5px] font-medium text-[#e6e8ec]">
                {r.groupMeetingParticipantsLabel}{' '}
                <span className="font-mono-tabular text-[#9ea6b6]">
                  ({selectedParticipantIds.length}/{participantes.length})
                </span>
              </span>
              {participantes.length > 0 && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedParticipantIds(participantes.map((p) => p.id))}
                    className="rounded-lg border border-[#2d3340] bg-[#1a1d24] px-2.5 py-1 text-[13.5px] font-medium text-[#c4cad6] hover:text-white"
                  >
                    {r.selectAll}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedParticipantIds([])}
                    className="rounded-lg border border-[#2d3340] bg-[#1a1d24] px-2.5 py-1 text-[13.5px] font-medium text-[#c4cad6] hover:text-white"
                  >
                    {r.selectNone}
                  </button>
                </div>
              )}
            </div>

            {participantes.length === 0 ? (
              <div className="mt-3 flex flex-col gap-3 rounded-[10px] border border-dashed border-[#2d3340] bg-[#1a1d24]/70 p-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[15px] text-[#9ea6b6]">{r.noParticipantsInPoint}</p>
                {onAddParticipantNow && (
                  <button
                    type="button"
                    onClick={() => onAddParticipantNow(punto.id)}
                    className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-[10px] border border-[#F2A65A]/60 bg-[#F2A65A]/15 px-4 text-[14.5px] font-semibold text-[#F2A65A] transition-colors hover:bg-[#F2A65A]/25"
                  >
                    <UserPlus className="h-4 w-4 shrink-0" />
                    {r.addParticipantNowBtn}
                  </button>
                )}
              </div>
            ) : (
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {participantes.map((per) => {
                  const checked = selectedParticipantIds.includes(per.id);
                  return (
                    <button
                      key={per.id}
                      type="button"
                      onClick={() => toggleParticipant(per.id)}
                      aria-pressed={checked}
                      className={`flex min-h-[46px] items-center justify-between gap-2 rounded-[10px] border px-3.5 py-2 text-left transition-colors ${
                        checked
                          ? 'border-emerald-500/60 bg-emerald-500/10 text-white'
                          : 'border-[#2d3340] bg-[#1a1d24] text-[#b4bac6] hover:text-white'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border ${
                            checked
                              ? 'border-emerald-400 bg-emerald-400 text-[#0d0f14]'
                              : 'border-[#4a5264]'
                          }`}
                        >
                          {checked && <Check className="h-3 w-3 stroke-[3]" />}
                        </span>
                        <span className="truncate text-[15.5px] font-medium">{per.nombre}</span>
                      </span>
                      <span className="font-mono-tabular text-[13.5px] text-[#9ea6b6] shrink-0">
                        {per.historialVisitas.length}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div>
            <label htmlFor="refam-gm-note" className="block text-[15.5px] font-medium text-[#c4cad6]">
              {r.groupMeetingNoteLabel}
            </label>
            <textarea
              id="refam-gm-note"
              rows={2}
              value={nota}
              onChange={(e) => setNota(e.target.value)}
              placeholder={r.groupMeetingNotePlaceholder}
              className="mt-1.5 w-full rounded-[12px] border border-[#2d3340] bg-[#12151b] px-4 py-2.5 text-[16.5px] text-white placeholder:text-[#848d9e] focus:border-[#F2A65A] focus:outline-hidden"
            />
          </div>

          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[50px] rounded-[12px] border border-[#2d3340] bg-[#222630] px-6 text-[16.5px] font-medium text-[#d4d8e0] transition-colors hover:bg-[#2a2f3c] hover:text-white"
            >
              {t('cancel')}
            </button>
            <button
              type="submit"
              className="min-h-[50px] rounded-[12px] bg-[#F2A65A] px-7 text-[16.5px] font-semibold text-[#111318] transition-colors hover:bg-[#f5b473]"
            >
              {r.saveGroupMeetingBtn}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* ============================================================================
 * 3. Point Meetings History Modal
 * ========================================================================== */

interface RefamPointMeetingsHistoryModalProps {
  open: boolean;
  punto: RefamPunto | null;
  personasById: Map<string, RefamPersona>;
  onDeleteReunion: (puntoId: string, reunionId: string) => void;
  onClose: () => void;
}

export const RefamPointMeetingsHistoryModal: React.FC<RefamPointMeetingsHistoryModalProps> = ({
  open,
  punto,
  personasById,
  onDeleteReunion,
  onClose,
}) => {
  const { t, lang } = useI18n();
  const r = getRefamDict(lang);

  if (!open || !punto) return null;

  const sortedMeetings = [...punto.reuniones].sort((a, b) => b.fecha.localeCompare(a.fecha));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="refam-pt-meetings-title"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[#2a2f3a] bg-[#1a1d24] p-6 shadow-2xl sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 id="refam-pt-meetings-title" className="text-[22px] font-bold text-white">
              {r.pointMeetingsHistoryTitle}
            </h3>
            <p className="mt-1 text-[16px] font-medium text-[#F2A65A]">{punto.nombre}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[12px] text-[#b0b7c4] transition-colors hover:bg-[#252a34] hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-3">
          {sortedMeetings.length === 0 ? (
            <div className="rounded-[12px] border border-[#242832] bg-[#12151b] p-5 text-center text-[16px] text-[#9ea6b6]">
              {r.noMeetingsYet}
            </div>
          ) : (
            sortedMeetings.map((mtg: RefamReunionPunto) => {
              const attendeeNames = mtg.participantesPresentesIds
                .map((id) => personasById.get(id)?.nombre)
                .filter((n): n is string => Boolean(n));

              return (
                <div
                  key={mtg.id}
                  className="rounded-[12px] border border-[#242832] bg-[#12151b] p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-mono-tabular text-[17px] font-bold text-white">
                          {formatFechaMedia(mtg.fecha)}
                        </span>
                        <span className="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-0.5 text-[13px] font-semibold text-emerald-300">
                          {mtg.participantesPresentesIds.length}{' '}
                          {mtg.participantesPresentesIds.length === 1
                            ? r.participantsCountSingular
                            : r.participantsCountPlural}
                        </span>
                      </div>
                      {mtg.equipoAsistente.length > 0 && (
                        <p className="mt-1.5 text-[15px] text-[#c4cad6]">
                          <span className="text-[#9ea6b6]">{r.evangelismTeamLabel}:</span>{' '}
                          {mtg.equipoAsistente.join(', ')}
                        </p>
                      )}
                      {attendeeNames.length > 0 && (
                        <p className="mt-1 text-[14.5px] text-[#b0b7c4]">
                          {attendeeNames.join(' · ')}
                        </p>
                      )}
                      {mtg.nota && (
                        <p className="mt-1.5 text-[14.5px] italic text-[#9ea6b6]">{mtg.nota}</p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onDeleteReunion(punto.id, mtg.id)}
                      title={r.deleteMeetingBtn}
                      aria-label={r.deleteMeetingBtn}
                      className="inline-flex h-[38px] items-center gap-1.5 rounded-[10px] border border-red-500/30 bg-red-500/10 px-3 text-[14px] font-medium text-red-300 transition-colors hover:bg-red-500/20"
                    >
                      <Trash2 className="h-4 w-4" />
                      <span>{t('delete')}</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 4. Add / Edit REFAM Participant Modal (supports "Guardar y añadir otra")
 * ========================================================================== */

interface RefamPersonModalProps {
  open: boolean;
  editingPerson: RefamPersona | null;
  puntos: RefamPunto[];
  defaultPointId: string;
  onSave: (
    data: {
      puntoRefamId: string;
      nombre: string;
      telefono: string;
      direccion: string;
      zonaBarrio: string;
      nota: string;
    },
    addAnother: boolean
  ) => void;
  onClose: () => void;
}

export const RefamPersonModal: React.FC<RefamPersonModalProps> = ({
  open,
  editingPerson,
  puntos,
  defaultPointId,
  onSave,
  onClose,
}) => {
  const { t, lang } = useI18n();
  const r = getRefamDict(lang);
  const nameInputRef = useRef<HTMLInputElement>(null);

  const [puntoRefamId, setPuntoRefamId] = useState('');
  const [nombre, setNombre] = useState('');
  const [telefono, setTelefono] = useState('');
  const [direccion, setDireccion] = useState('');
  const [zonaBarrio, setZonaBarrio] = useState('');
  const [nota, setNota] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [quickNotice, setQuickNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (editingPerson) {
      setPuntoRefamId(editingPerson.puntoRefamId);
      setNombre(editingPerson.nombre);
      setTelefono(editingPerson.telefono);
      setDireccion(editingPerson.direccion || '');
      setZonaBarrio(editingPerson.zonaBarrio || '');
      setNota(editingPerson.nota || '');
    } else {
      const initialPtId =
        defaultPointId && puntos.some((p) => p.id === defaultPointId)
          ? defaultPointId
          : puntos[0]?.id || '';
      const pt = puntos.find((p) => p.id === initialPtId);
      setPuntoRefamId(initialPtId);
      setNombre('');
      setTelefono('');
      setDireccion(pt?.direccion || '');
      setZonaBarrio(pt?.zonaBarrio || '');
      setNota('');
    }
    setError(null);
    setQuickNotice(null);
  }, [open, editingPerson, defaultPointId, puntos]);

  if (!open) return null;

  const handlePointChange = (nextPointId: string) => {
    const prevPt = puntos.find((p) => p.id === puntoRefamId);
    const nextPt = puntos.find((p) => p.id === nextPointId);
    setPuntoRefamId(nextPointId);
    if (!editingPerson && nextPt) {
      if (!direccion.trim() || (prevPt && direccion.trim() === prevPt.direccion.trim())) {
        setDireccion(nextPt.direccion);
      }
      if (!zonaBarrio.trim() || (prevPt && zonaBarrio.trim() === prevPt.zonaBarrio.trim())) {
        setZonaBarrio(nextPt.zonaBarrio);
      }
    }
    if (error) setError(null);
  };

  const handleSaveInternal = (addAnother: boolean) => {
    if (!puntoRefamId) {
      setError(r.personPointRequired);
      return;
    }
    if (!nombre.trim()) {
      setError(r.personNameRequired);
      return;
    }
    onSave(
      {
        puntoRefamId,
        nombre: nombre.trim(),
        telefono: telefono.trim(),
        direccion: direccion.trim(),
        zonaBarrio: zonaBarrio.trim(),
        nota: nota.trim(),
      },
      addAnother
    );
    if (addAnother) {
      const currentPt = puntos.find((p) => p.id === puntoRefamId);
      setNombre('');
      setTelefono('');
      setNota('');
      setDireccion(currentPt?.direccion || '');
      setZonaBarrio(currentPt?.zonaBarrio || '');
      setError(null);
      setQuickNotice(r.savedAddAnotherNotice);
      setTimeout(() => nameInputRef.current?.focus(), 40);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="refam-person-modal-title"
    >
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-xl border border-[#2a2f3a] bg-[#1a1d24] p-6 shadow-2xl sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <h3 id="refam-person-modal-title" className="text-[22px] font-bold text-white">
            {editingPerson ? r.editPersonTitle : r.newPersonTitle}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[12px] text-[#b0b7c4] transition-colors hover:bg-[#252a34] hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSaveInternal(false);
          }}
          className="mt-5 space-y-4"
        >
          {error && (
            <div className="rounded-[12px] border border-red-500/40 bg-red-500/10 px-4 py-3 text-[15.5px] text-red-300">
              {error}
            </div>
          )}

          {quickNotice && (
            <div className="rounded-[12px] border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-[15px] font-medium text-emerald-300">
              {quickNotice}
            </div>
          )}

          <div>
            <label htmlFor="refam-per-point" className="block text-[15.5px] font-medium text-[#c4cad6]">
              {r.personPointLabel} <span className="text-[#F2A65A]">*</span>
            </label>
            <select
              id="refam-per-point"
              value={puntoRefamId}
              onChange={(e) => handlePointChange(e.target.value)}
              className="mt-1.5 min-h-[48px] w-full rounded-[12px] border border-[#2d3340] bg-[#12151b] px-4 py-2.5 text-[17px] text-white focus:border-[#F2A65A] focus:outline-hidden"
            >
              {puntos.length === 0 && <option value="">{r.emptyPointsTitle}</option>}
              {puntos.map((pt) => (
                <option key={pt.id} value={pt.id}>
                  {pt.nombre} {pt.zonaBarrio ? `(${pt.zonaBarrio})` : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="refam-per-name" className="block text-[15.5px] font-medium text-[#c4cad6]">
                {r.personNameLabel} <span className="text-[#F2A65A]">*</span>
              </label>
              <input
                ref={nameInputRef}
                id="refam-per-name"
                type="text"
                value={nombre}
                onChange={(e) => {
                  setNombre(e.target.value);
                  if (error) setError(null);
                  if (quickNotice) setQuickNotice(null);
                }}
                placeholder={r.personNamePlaceholder}
                className="mt-1.5 min-h-[48px] w-full rounded-[12px] border border-[#2d3340] bg-[#12151b] px-4 py-2.5 text-[17px] text-white placeholder:text-[#848d9e] focus:border-[#F2A65A] focus:outline-hidden"
              />
            </div>

            <div>
              <label htmlFor="refam-per-tel" className="block text-[15.5px] font-medium text-[#c4cad6]">
                {r.personPhoneLabel}
              </label>
              <input
                id="refam-per-tel"
                type="text"
                value={telefono}
                onChange={(e) => setTelefono(e.target.value)}
                placeholder={r.personPhonePlaceholder}
                className="mt-1.5 min-h-[48px] w-full rounded-[12px] border border-[#2d3340] bg-[#12151b] px-4 py-2.5 font-mono-tabular text-[17px] text-white placeholder:text-[#848d9e] focus:border-[#F2A65A] focus:outline-hidden"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="refam-per-dir" className="block text-[15.5px] font-medium text-[#c4cad6]">
                {r.personAddressLabel}
              </label>
              <input
                id="refam-per-dir"
                type="text"
                value={direccion}
                onChange={(e) => setDireccion(e.target.value)}
                placeholder={r.personAddressPlaceholder}
                className="mt-1.5 min-h-[48px] w-full rounded-[12px] border border-[#2d3340] bg-[#12151b] px-4 py-2.5 text-[16.5px] text-white placeholder:text-[#848d9e] focus:border-[#F2A65A] focus:outline-hidden"
              />
            </div>

            <div>
              <label htmlFor="refam-per-zone" className="block text-[15.5px] font-medium text-[#c4cad6]">
                {r.personZoneLabel}
              </label>
              <input
                id="refam-per-zone"
                type="text"
                value={zonaBarrio}
                onChange={(e) => setZonaBarrio(e.target.value)}
                placeholder={r.personZonePlaceholder}
                className="mt-1.5 min-h-[48px] w-full rounded-[12px] border border-[#2d3340] bg-[#12151b] px-4 py-2.5 text-[16.5px] text-white placeholder:text-[#848d9e] focus:border-[#F2A65A] focus:outline-hidden"
              />
            </div>
          </div>

          <div>
            <label htmlFor="refam-per-note" className="block text-[15.5px] font-medium text-[#c4cad6]">
              {r.personNoteLabel}
            </label>
            <textarea
              id="refam-per-note"
              rows={2}
              value={nota}
              onChange={(e) => setNota(e.target.value)}
              placeholder={r.personNotePlaceholder}
              className="mt-1.5 w-full rounded-[12px] border border-[#2d3340] bg-[#12151b] px-4 py-2.5 text-[16.5px] text-white placeholder:text-[#848d9e] focus:border-[#F2A65A] focus:outline-hidden"
            />
          </div>

          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:flex-wrap sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[50px] rounded-[12px] border border-[#2d3340] bg-[#222630] px-5 text-[16px] font-medium text-[#d4d8e0] transition-colors hover:bg-[#2a2f3c] hover:text-white"
            >
              {t('cancel')}
            </button>
            {!editingPerson && (
              <button
                type="button"
                onClick={() => handleSaveInternal(true)}
                className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-[12px] border border-[#F2A65A]/60 bg-[#F2A65A]/15 px-5 text-[16px] font-semibold text-[#F2A65A] transition-colors hover:bg-[#F2A65A]/25"
              >
                <UserPlus className="h-4 w-4" />
                {r.saveAndAddAnotherBtn}
              </button>
            )}
            <button
              type="submit"
              className="min-h-[50px] rounded-[12px] bg-[#F2A65A] px-6 text-[16px] font-semibold text-[#111318] transition-colors hover:bg-[#f5b473]"
            >
              {editingPerson ? t('saveChanges') : t('save')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* ============================================================================
 * 5. Participant Visit History Modal (View, Add manual date, Edit, Delete)
 * ========================================================================== */

interface RefamVisitHistoryModalProps {
  open: boolean;
  persona: RefamPersona | null;
  punto: RefamPunto | null;
  onUpdateVisits: (personaId: string, nextHistorial: RefamVisitaRegistro[]) => void;
  onClose: () => void;
}

export const RefamVisitHistoryModal: React.FC<RefamVisitHistoryModalProps> = ({
  open,
  persona,
  punto,
  onUpdateVisits,
  onClose,
}) => {
  const { t, lang } = useI18n();
  const r = getRefamDict(lang);
  const hoy = getTodayMadridISO();

  const [editingVisitId, setEditingVisitId] = useState<string | null>(null);
  const [fecha, setFecha] = useState(hoy);
  const [equipoText, setEquipoText] = useState('');
  const [nota, setNota] = useState('');
  const [confirmDeleteVisitId, setConfirmDeleteVisitId] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !persona) return;
    setEditingVisitId(null);
    setFecha(hoy);
    setEquipoText(punto?.equipoEvangelismo.join(', ') || '');
    setNota('');
    setConfirmDeleteVisitId(null);
  }, [open, persona, punto, hoy]);

  if (!open || !persona) return null;

  const sortedVisits = [...persona.historialVisitas].sort((a, b) =>
    b.fecha.localeCompare(a.fecha)
  );

  const startEditVisit = (visit: RefamVisitaRegistro) => {
    setEditingVisitId(visit.id);
    setFecha(visit.fecha);
    setEquipoText(visit.equipo.join(', '));
    setNota(visit.nota || '');
  };

  const resetForm = () => {
    setEditingVisitId(null);
    setFecha(hoy);
    setEquipoText(punto?.equipoEvangelismo.join(', ') || '');
    setNota('');
  };

  const handleSaveVisit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedTeam = equipoText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (editingVisitId) {
      const next = persona.historialVisitas.map((v) =>
        v.id === editingVisitId
          ? {
              ...v,
              fecha: fecha || hoy,
              equipo: parsedTeam,
              nota: nota.trim(),
            }
          : v
      );
      onUpdateVisits(persona.id, next);
      resetForm();
      return;
    }

    const newVisit: RefamVisitaRegistro = {
      id: generateId('refam_v'),
      fecha: fecha || hoy,
      equipo: parsedTeam,
      origen: 'individual',
      nota: nota.trim(),
    };
    onUpdateVisits(persona.id, [...persona.historialVisitas, newVisit]);
    resetForm();
  };

  const handleDeleteVisit = (visitId: string) => {
    const next = persona.historialVisitas.filter((v) => v.id !== visitId);
    onUpdateVisits(persona.id, next);
    setConfirmDeleteVisitId(null);
    if (editingVisitId === visitId) {
      resetForm();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="refam-visit-history-title"
    >
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[#2a2f3a] bg-[#1a1d24] p-6 shadow-2xl sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 id="refam-visit-history-title" className="text-[22px] font-bold text-white">
              {r.visitHistoryTitle}
            </h3>
            <div className="mt-1 flex flex-wrap items-center gap-2.5 text-[15.5px]">
              <span className="font-semibold text-[#F2A65A]">{persona.nombre}</span>
              {punto && <span className="text-[#9ea6b6]">· {punto.nombre}</span>}
              <span className="font-mono-tabular rounded-full border border-[#2d3340] bg-[#12151b] px-3 py-0.5 text-[14px] font-semibold text-white">
                {persona.historialVisitas.length} {r.visitHistoryTotalLabel}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[12px] text-[#b0b7c4] transition-colors hover:bg-[#252a34] hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Add or Edit Visit Form */}
        <form
          onSubmit={handleSaveVisit}
          className="mt-5 rounded-[12px] border border-[#242832] bg-[#12151b] p-4 space-y-3.5"
        >
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-[16px] font-semibold text-white">
              {editingVisitId ? r.editVisitHeading : r.addManualVisitHeading}
            </h4>
            {editingVisitId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-[14px] font-medium text-[#b4bac6] hover:text-white"
              >
                {t('cancel')}
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="refam-vh-date" className="block text-[14.5px] font-medium text-[#c4cad6]">
                {r.visitDateLabel}
              </label>
              <input
                id="refam-vh-date"
                type="date"
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-[10px] border border-[#2d3340] bg-[#1a1d24] px-3 py-2 font-mono-tabular text-[16px] text-white focus:border-[#F2A65A] focus:outline-hidden [color-scheme:dark]"
              />
            </div>

            <div>
              <label htmlFor="refam-vh-team" className="block text-[14.5px] font-medium text-[#c4cad6]">
                {r.visitTeamLabel}
              </label>
              <input
                id="refam-vh-team"
                type="text"
                value={equipoText}
                onChange={(e) => setEquipoText(e.target.value)}
                placeholder="Ej. Mateo Roldán, Ruth Benítez"
                className="mt-1 min-h-[44px] w-full rounded-[10px] border border-[#2d3340] bg-[#1a1d24] px-3 py-2 text-[15.5px] text-white placeholder:text-[#848d9e] focus:border-[#F2A65A] focus:outline-hidden"
              />
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label htmlFor="refam-vh-note" className="block text-[14.5px] font-medium text-[#c4cad6]">
                {r.visitNoteLabel}
              </label>
              <input
                id="refam-vh-note"
                type="text"
                value={nota}
                onChange={(e) => setNota(e.target.value)}
                placeholder={r.visitNotePlaceholder}
                className="mt-1 min-h-[44px] w-full rounded-[10px] border border-[#2d3340] bg-[#1a1d24] px-3 py-2 text-[15.5px] text-white placeholder:text-[#848d9e] focus:border-[#F2A65A] focus:outline-hidden"
              />
            </div>

            <button
              type="submit"
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[10px] bg-[#F2A65A] px-5 text-[15.5px] font-semibold text-[#111318] transition-colors hover:bg-[#f5b473] shrink-0"
            >
              <Plus className="h-4 w-4" />
              {editingVisitId ? r.saveVisitBtn : r.addVisitBtn}
            </button>
          </div>
        </form>

        {/* Recorded Visit List */}
        <div className="mt-5 space-y-2.5">
          {sortedVisits.length === 0 ? (
            <div className="rounded-[12px] border border-amber-500/35 bg-amber-500/10 p-4 text-center text-[15.5px] font-medium text-amber-200">
              {r.noVisitsRecordedYet}
            </div>
          ) : (
            sortedVisits.map((visit) => (
              <div
                key={visit.id}
                className="rounded-[12px] border border-[#242832] bg-[#12151b] p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Calendar className="h-4 w-4 text-[#F2A65A] shrink-0" />
                      <span className="font-mono-tabular text-[16.5px] font-semibold text-white">
                        {formatFechaMedia(visit.fecha)}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[13px] font-medium ${
                          visit.origen === 'grupal'
                            ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                            : 'border-sky-500/35 bg-sky-500/10 text-sky-300'
                        }`}
                      >
                        {visit.origen === 'grupal' ? r.meetingGroupBadge : r.visitIndividualBadge}
                      </span>
                    </div>

                    {visit.equipo.length > 0 && (
                      <p className="mt-1.5 flex items-center gap-1.5 text-[15px] text-[#c4cad6]">
                        <Users className="h-4 w-4 text-[#9ea6b6] shrink-0" />
                        <span>{visit.equipo.join(', ')}</span>
                      </p>
                    )}

                    {visit.nota && (
                      <p className="mt-1 text-[14.5px] italic text-[#9ea6b6]">{visit.nota}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEditVisit(visit)}
                      aria-label={t('edit')}
                      title={t('edit')}
                      className="flex h-[38px] w-[38px] items-center justify-center rounded-[10px] border border-[#2d3340] bg-[#1a1d24] text-[#c4cad6] transition-colors hover:border-[#F2A65A]/60 hover:text-white"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    {confirmDeleteVisitId === visit.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleDeleteVisit(visit.id)}
                          className="h-[38px] rounded-[10px] bg-red-600 px-3 text-[13.5px] font-semibold text-white hover:bg-red-500"
                        >
                          {t('delete')}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteVisitId(null)}
                          className="h-[38px] rounded-[10px] border border-[#2d3340] bg-[#1a1d24] px-2.5 text-[13.5px] text-[#c4cad6] hover:text-white"
                        >
                          {t('cancel')}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteVisitId(visit.id)}
                        aria-label={t('delete')}
                        title={t('delete')}
                        className="flex h-[38px] w-[38px] items-center justify-center rounded-[10px] border border-red-500/30 bg-red-500/10 text-red-300 transition-colors hover:bg-red-500/20"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[48px] rounded-[12px] border border-[#2d3340] bg-[#222630] px-6 text-[16px] font-medium text-[#d4d8e0] hover:bg-[#2a2f3c] hover:text-white"
          >
            {t('close')}
          </button>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 6. Evangelism Committee Members Modal (Strictly separate from Ushers)
 * ========================================================================== */

interface RefamEvangelismCommitteeModalProps {
  open: boolean;
  miembros: MiembroEvangelismo[];
  onSaveMiembros: (next: MiembroEvangelismo[]) => void;
  onClose: () => void;
}

export const RefamEvangelismCommitteeModal: React.FC<RefamEvangelismCommitteeModalProps> = ({
  open,
  miembros,
  onSaveMiembros,
  onClose,
}) => {
  const { t, lang } = useI18n();
  const tip = useHoverTip();
  const r = getRefamDict(lang);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [nombre, setNombre] = useState('');
  const [telefono, setTelefono] = useState('');
  const [nota, setNota] = useState('');
  const [activo, setActivo] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setEditingId(null);
    setNombre('');
    setTelefono('');
    setNota('');
    setActivo(true);
    setError(null);
  }, [open]);

  if (!open) return null;

  const resetForm = () => {
    setEditingId(null);
    setNombre('');
    setTelefono('');
    setNota('');
    setActivo(true);
    setError(null);
  };

  const handleStartEdit = (member: MiembroEvangelismo) => {
    setEditingId(member.id);
    setNombre(member.nombre);
    setTelefono(member.telefono || '');
    setNota(member.nota || '');
    setActivo(member.activo);
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = nombre.trim();
    if (!cleanName) {
      setError(r.evangelismMemberNameRequired);
      return;
    }
    const duplicate = miembros.some(
      (m) => m.id !== editingId && m.nombre.trim().toLowerCase() === cleanName.toLowerCase()
    );
    if (duplicate) {
      setError(r.evangelismMemberDuplicateError);
      return;
    }

    if (editingId) {
      const next = miembros.map((m) =>
        m.id === editingId
          ? {
              ...m,
              nombre: cleanName,
              telefono: telefono.trim(),
              nota: nota.trim(),
              activo,
            }
          : m
      );
      onSaveMiembros(next);
      resetForm();
      return;
    }

    const created: MiembroEvangelismo = {
      id: generateId('ev_m'),
      nombre: cleanName,
      telefono: telefono.trim(),
      nota: nota.trim(),
      activo,
    };
    onSaveMiembros([...miembros, created]);
    resetForm();
  };

  const handleToggleActive = (id: string) => {
    onSaveMiembros(miembros.map((m) => (m.id === id ? { ...m, activo: !m.activo } : m)));
  };

  const handleDelete = (id: string) => {
    onSaveMiembros(miembros.filter((m) => m.id !== id));
    if (editingId === id) {
      resetForm();
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="refam-ev-committee-title"
    >
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[#2a2f3a] bg-[#1a1d24] p-6 shadow-2xl sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 id="refam-ev-committee-title" className="text-[22px] font-bold text-white">
              {r.evangelismCommitteeTitle}
            </h3>
            <p className="mt-1 text-[15px] text-[#b0b7c4]">{r.evangelismCommitteeSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[12px] text-[#b0b7c4] transition-colors hover:bg-[#252a34] hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Add / Edit Form */}
        <form
          onSubmit={handleSubmit}
          className="mt-5 space-y-3.5 rounded-[12px] border border-[#242832] bg-[#12151b] p-4"
        >
          {error && (
            <div className="rounded-[10px] border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-[15px] text-red-300">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="refam-ev-name"
                className="block text-[14.5px] font-medium text-[#c4cad6]"
              >
                {r.evangelismMemberNameLabel} <span className="text-[#F2A65A]">*</span>
              </label>
              <input
                id="refam-ev-name"
                type="text"
                value={nombre}
                onChange={(e) => {
                  setNombre(e.target.value);
                  if (error) setError(null);
                }}
                placeholder={r.evangelismMemberNamePlaceholder}
                className="mt-1 min-h-[46px] w-full rounded-[10px] border border-[#2d3340] bg-[#1a1d24] px-3.5 py-2 text-[16px] text-white placeholder:text-[#848d9e] focus:border-[#F2A65A] focus:outline-hidden"
              />
            </div>

            <div>
              <label
                htmlFor="refam-ev-phone"
                className="block text-[14.5px] font-medium text-[#c4cad6]"
              >
                {r.evangelismMemberPhoneLabel}
              </label>
              <input
                id="refam-ev-phone"
                type="text"
                value={telefono}
                onChange={(e) => setTelefono(e.target.value)}
                placeholder={r.evangelismMemberPhonePlaceholder}
                className="mt-1 min-h-[46px] w-full rounded-[10px] border border-[#2d3340] bg-[#1a1d24] px-3.5 py-2 font-mono-tabular text-[16px] text-white placeholder:text-[#848d9e] focus:border-[#F2A65A] focus:outline-hidden"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="refam-ev-note"
              className="block text-[14.5px] font-medium text-[#c4cad6]"
            >
              {r.evangelismMemberNoteLabel}
            </label>
            <input
              id="refam-ev-note"
              type="text"
              value={nota}
              onChange={(e) => setNota(e.target.value)}
              placeholder={r.evangelismMemberNotePlaceholder}
              className="mt-1 min-h-[46px] w-full rounded-[10px] border border-[#2d3340] bg-[#1a1d24] px-3.5 py-2 text-[15.5px] text-white placeholder:text-[#848d9e] focus:border-[#F2A65A] focus:outline-hidden"
            />
          </div>

          <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
            <label className="inline-flex cursor-pointer items-center gap-2.5 text-[15px] text-[#d4d8e0]">
              <input
                type="checkbox"
                checked={activo}
                onChange={(e) => setActivo(e.target.checked)}
                className="h-4 w-4 accent-[#F2A65A]"
              />
              <span>{r.evangelismMemberActiveLabel}</span>
            </label>

            <div className="flex items-center justify-end gap-2">
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="min-h-[44px] rounded-[10px] border border-[#2d3340] bg-[#1a1d24] px-4 text-[15px] font-medium text-[#c4cad6] hover:text-white"
                >
                  {t('cancel')}
                </button>
              )}
              <button
                type="submit"
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[10px] bg-[#F2A65A] px-5 text-[15.5px] font-semibold text-[#111318] transition-colors hover:bg-[#f5b473]"
              >
                <Plus className="h-4 w-4" />
                {editingId ? r.evangelismMemberSaveBtn : r.evangelismMemberAddBtn}
              </button>
            </div>
          </div>
        </form>

        {/* Registered Members List */}
        <div className="mt-5 space-y-2.5">
          {miembros.length === 0 ? (
            <div className="rounded-[12px] border border-[#242832] bg-[#12151b] p-6 text-center">
              <Users className="mx-auto h-9 w-9 text-[#697285]" />
              <p className="mt-2.5 text-[17px] font-semibold text-white">
                {r.evangelismMemberEmptyTitle}
              </p>
              <p className="mt-1 text-[15px] text-[#9ea6b6]">{r.evangelismMemberEmptyDesc}</p>
            </div>
          ) : (
            miembros.map((member) => (
              <div
                key={member.id}
                className="flex flex-col gap-3 rounded-[12px] border border-[#242832] bg-[#12151b] p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[16.5px] font-semibold text-white">{member.nombre}</span>
                    <button
                      type="button"
                      onClick={() => handleToggleActive(member.id)}
                      title={tip('Alterna entre miembro activo o inactivo para sugerirlo en casas REFAM', 'Toggles active or inactive status for REFAM house suggestions')}
                      className={`rounded-full border px-2.5 py-0.5 text-[13px] font-semibold transition-colors ${
                        member.activo
                          ? 'border-emerald-500/45 bg-emerald-500/15 text-emerald-300'
                          : 'border-[#3a4152] bg-[#222630] text-[#9ea6b6]'
                      }`}
                    >
                      {member.activo ? r.evangelismActiveBadge : r.evangelismInactiveBadge}
                    </button>
                  </div>
                  {(member.telefono || member.nota) && (
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[14.5px] text-[#9ea6b6]">
                      {member.telefono && (
                        <span className="font-mono-tabular text-[#c4cad6]">{member.telefono}</span>
                      )}
                      {member.nota && <span className="italic">{member.nota}</span>}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleStartEdit(member)}
                    aria-label={`${t('edit')} ${member.nombre}`}
                    title={t('edit')}
                    className="flex h-[38px] w-[38px] items-center justify-center rounded-[10px] border border-[#2d3340] bg-[#1a1d24] text-[#c4cad6] transition-colors hover:border-[#F2A65A]/60 hover:text-white"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(member.id)}
                    aria-label={`${t('delete')} ${member.nombre}`}
                    title={t('delete')}
                    className="flex h-[38px] w-[38px] items-center justify-center rounded-[10px] border border-red-500/30 bg-red-500/10 text-red-300 transition-colors hover:bg-red-500/20"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[48px] rounded-[12px] border border-[#2d3340] bg-[#222630] px-6 text-[16px] font-medium text-[#d4d8e0] hover:bg-[#2a2f3c] hover:text-white"
          >
            {t('close')}
          </button>
        </div>
      </div>
    </div>
  );
};

// Re-export icons used externally if needed
export { History, MapPin };
