import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Cake,
  Check,
  Copy,
  Download,
  FileUp,
  Palette,
  Pencil,
  SlidersHorizontal,
  UserPlus,
  X,
} from 'lucide-react';
import {
  PerfilIglesia,
  ReglaComiteEdad,
  SexoPersona,
  Simpatizante,
  TarjetaPendiente,
  ZonaVizcaya,
} from '../types';
import {
  COMMITTEE_COLOR_PALETTE,
  DEFAULT_REGLAS_COMITE_EDAD,
  formatRuleRangeSummary,
  resolveComiteAsignado,
  UPCOMING_BIRTHDAYS_FILTER_ID,
  UPCOMING_BIRTHDAYS_WINDOW_DAYS,
} from '../utils/comitesEdad';
import { formatFechaDDMMYYYY, formatFechaMedia, getTodayMadridISO } from '../utils/dates';
import { HERMANOS_DIR_I18N } from '../utils/hermanosDirectoryI18n';
import { useI18n } from '../utils/i18n';
import { SIMPATIZANTES_EXT_I18N } from '../utils/simpatizantesI18n';
import { exportSimpatizantesComitePdf } from '../utils/simpatizantesPdfExport';
import {
  DEFAULT_PERFIL_IGLESIA,
  generateId,
  getNombreIglesiaCompleto,
} from '../utils/storage';
import {
  DEFAULT_ZONAS_VIZCAYA,
  formatDireccionCompleta,
  getPersonCategoria,
  normalizeZoneKey,
  resolvePersonMunicipio,
  resolvePersonZonaId,
} from '../utils/zonasVizcaya';
import { AmigoAsistenciaModal } from './AmigoAsistenciaModal';
import { BirthdayCakeThreeCandlesIcon } from './BirthdayCakeThreeCandlesIcon';
import { ConfirmModal } from './ConfirmModal';
import { SimpatizantesImportModal } from './SimpatizantesImportModal';
import { useHoverTip } from '../utils/useHoverTip';

interface SimpatizantesViewProps {
  simpatizantes: Simpatizante[];
  tarjetasPendientes?: TarjetaPendiente[];
  zonasVizcaya?: ZonaVizcaya[];
  reglasComiteEdad?: ReglaComiteEdad[];
  perfilIglesia?: PerfilIglesia;
  initialComiteFilter?: string;
  onSaveSimpatizantes: (next: Simpatizante[]) => void;
  onSaveTarjetasPendientes?: (next: TarjetaPendiente[]) => void;
  onSaveReglasComiteEdad?: (next: ReglaComiteEdad[]) => void;
}

type LeftFormMode =
  | { type: 'add' }
  | { type: 'edit-person'; personId: string; personName: string };

const CUSTOM_OPTION_VALUE = '__otro__';

function normalizePhone(tel: string): string {
  return tel.replace(/\D+/g, '').trim();
}

function normalizeName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export const SimpatizantesView: React.FC<SimpatizantesViewProps> = ({
  simpatizantes,
  zonasVizcaya = DEFAULT_ZONAS_VIZCAYA,
  reglasComiteEdad = DEFAULT_REGLAS_COMITE_EDAD,
  perfilIglesia = DEFAULT_PERFIL_IGLESIA,
  initialComiteFilter = 'all',
  onSaveSimpatizantes,
  onSaveReglasComiteEdad,
}) => {
  const { t, lang } = useI18n();
  const tip = useHoverTip();
  const ext = SIMPATIZANTES_EXT_I18N[lang] ?? SIMPATIZANTES_EXT_I18N.es;
  const dDir = HERMANOS_DIR_I18N[lang] ?? HERMANOS_DIR_I18N.es;
  const hoy = getTodayMadridISO();

  const [comiteFilter, setComiteFilter] = useState<string>(initialComiteFilter);
  const [onlyTodayVisits, setOnlyTodayVisits] = useState<boolean>(false);
  const [busqueda, setBusqueda] = useState('');

  useEffect(() => {
    setComiteFilter(initialComiteFilter || 'all');
  }, [initialComiteFilter]);

  // Left form state (100% exclusive to Amigos)
  const [formMode, setFormMode] = useState<LeftFormMode>({ type: 'add' });
  const [showAddForm, setShowAddForm] = useState<boolean>(true);
  const [nombre, setNombre] = useState('');
  const [fechaCumpleanos, setFechaCumpleanos] = useState('');
  const [sexo, setSexo] = useState<SexoPersona | ''>('');
  const [comiteManualId, setComiteManualId] = useState('');
  const [zonaTexto, setZonaTexto] = useState('');
  const [municipioTexto, setMunicipioTexto] = useState('');
  const [referencia, setReferencia] = useState('');
  const [direccion, setDireccion] = useState('');
  const [pisoSelect, setPisoSelect] = useState('');
  const [pisoOtro, setPisoOtro] = useState('');
  const [puertaSelect, setPuertaSelect] = useState('');
  const [puertaOtro, setPuertaOtro] = useState('');
  const [telefono, setTelefono] = useState('');
  const [nota, setNota] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [copiedMsg, setCopiedMsg] = useState<string | null>(null);

  // Committee age-range rules configuration modal state
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [ruleEditId, setRuleEditId] = useState<string | null>(null);
  const [ruleNombre, setRuleNombre] = useState('');
  const [ruleMinAge, setRuleMinAge] = useState('12');
  const [ruleMaxAge, setRuleMaxAge] = useState('29');
  const [ruleSexo, setRuleSexo] = useState<SexoPersona | 'todos'>('todos');
  const [ruleColor, setRuleColor] = useState(COMMITTEE_COLOR_PALETTE[0]);
  const [ruleErrorMsg, setRuleErrorMsg] = useState<string | null>(null);

  // Confirmation, import & individual attendance chart modal
  const [deletePerson, setDeletePerson] = useState<Simpatizante | null>(null);
  const [attendancePerson, setAttendancePerson] = useState<Simpatizante | null>(null);
  const [showImportModal, setShowImportModal] = useState(false);

  // Exclusively Amigos/non-hermanos (preserves Hermanos in shared storage for UbicacionView)
  const amigosPersonas = useMemo(
    () => simpatizantes.filter((p) => getPersonCategoria(p) !== 'hermanos'),
    [simpatizantes]
  );

  const zoneNameById = useMemo(() => {
    const map = new Map<string, string>();
    zonasVizcaya.forEach((z) => map.set(z.id, z.nombre));
    return map;
  }, [zonasVizcaya]);

  // Live preview of calculated age + assigned committee inside the add/edit form
  const formAssignmentPreview = useMemo(
    () =>
      resolveComiteAsignado(
        {
          fechaCumpleanos: fechaCumpleanos || undefined,
          sexo: sexo || undefined,
          comiteManualId: comiteManualId || undefined,
        },
        reglasComiteEdad,
        hoy
      ),
    [fechaCumpleanos, sexo, comiteManualId, reglasComiteEdad, hoy]
  );

  // Reactive assignment map for every person in Amigos
  const assignmentsByPersonId = useMemo(() => {
    const map = new Map<string, ReturnType<typeof resolveComiteAsignado>>();
    amigosPersonas.forEach((p) => {
      map.set(p.id, resolveComiteAsignado(p, reglasComiteEdad, hoy));
    });
    return map;
  }, [amigosPersonas, reglasComiteEdad, hoy]);

  // Live counts per committee, upcoming birthdays, and visits today
  const {
    countHoyVisits,
    countsByCommitteeId,
    upcomingBirthdaysList,
  } = useMemo(() => {
    let hoyVisits = 0;
    const counts = new Map<string, number>();
    reglasComiteEdad.forEach((r) => counts.set(r.id, 0));
    const upcoming: { person: Simpatizante; daysUntil: number; ageNextOrCurrent: number | null }[] = [];

    amigosPersonas.forEach((p) => {
      if (p.ultimaVisita === hoy) hoyVisits += 1;
      const resolved = assignmentsByPersonId.get(p.id);
      if (resolved?.comiteId && counts.has(resolved.comiteId)) {
        counts.set(resolved.comiteId, (counts.get(resolved.comiteId) || 0) + 1);
      }
      if (
        resolved &&
        resolved.diasCumpleanos !== null &&
        resolved.diasCumpleanos <= UPCOMING_BIRTHDAYS_WINDOW_DAYS
      ) {
        upcoming.push({
          person: p,
          daysUntil: resolved.diasCumpleanos,
          ageNextOrCurrent: resolved.edad,
        });
      }
    });

    upcoming.sort(
      (a, b) => a.daysUntil - b.daysUntil || a.person.nombre.localeCompare(b.person.nombre, lang)
    );

    return {
      countHoyVisits: hoyVisits,
      countsByCommitteeId: counts,
      upcomingBirthdaysList: upcoming,
    };
  }, [amigosPersonas, reglasComiteEdad, assignmentsByPersonId, hoy, lang]);

  // People filtered only by selected committee / birthday tab (before search, used cleanly for scope PDF)
  const scopedPeopleByTab = useMemo(() => {
    return amigosPersonas.filter((p) => {
      if (onlyTodayVisits && p.ultimaVisita !== hoy) return false;
      const resolved = assignmentsByPersonId.get(p.id);
      if (comiteFilter === UPCOMING_BIRTHDAYS_FILTER_ID) {
        return (
          Boolean(resolved) &&
          resolved!.diasCumpleanos !== null &&
          resolved!.diasCumpleanos <= UPCOMING_BIRTHDAYS_WINDOW_DAYS
        );
      }
      if (comiteFilter !== 'all') {
        return resolved?.comiteId === comiteFilter;
      }
      return true;
    });
  }, [amigosPersonas, onlyTodayVisits, hoy, comiteFilter, assignmentsByPersonId]);

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return [...scopedPeopleByTab]
      .filter((s) => {
        if (!q) return true;
        const zId = resolvePersonZonaId(s, zonasVizcaya);
        const zNombre = zId ? zoneNameById.get(zId) || '' : '';
        const mun = resolvePersonMunicipio(s, zonasVizcaya);
        const resolved = assignmentsByPersonId.get(s.id);
        const committeeName = resolved?.regla?.nombre || ext.unassignedCommitteeLabel;
        const bdayFormatted = s.fechaCumpleanos ? formatFechaDDMMYYYY(s.fechaCumpleanos) : '';
        return (
          s.nombre.toLowerCase().includes(q) ||
          s.direccion.toLowerCase().includes(q) ||
          (s.piso || '').toLowerCase().includes(q) ||
          (s.puerta || '').toLowerCase().includes(q) ||
          s.telefono.toLowerCase().includes(q) ||
          (s.nota || '').toLowerCase().includes(q) ||
          (s.referencia || '').toLowerCase().includes(q) ||
          zNombre.toLowerCase().includes(q) ||
          mun.toLowerCase().includes(q) ||
          committeeName.toLowerCase().includes(q) ||
          bdayFormatted.includes(q)
        );
      })
      .sort((a, b) => {
        if (comiteFilter === UPCOMING_BIRTHDAYS_FILTER_ID) {
          const da = assignmentsByPersonId.get(a.id)?.diasCumpleanos ?? 999;
          const db = assignmentsByPersonId.get(b.id)?.diasCumpleanos ?? 999;
          if (da !== db) return da - db;
        }
        if (a.ultimaVisita !== b.ultimaVisita) {
          return b.ultimaVisita.localeCompare(a.ultimaVisita);
        }
        return a.nombre.localeCompare(b.nombre, lang);
      });
  }, [
    scopedPeopleByTab,
    busqueda,
    zonasVizcaya,
    zoneNameById,
    assignmentsByPersonId,
    ext.unassignedCommitteeLabel,
    comiteFilter,
    lang,
  ]);

  const activeScopeMeta = useMemo(() => {
    if (comiteFilter === UPCOMING_BIRTHDAYS_FILTER_ID) {
      return { name: ext.upcomingBirthdaysTab, rule: null, isGeneral: false };
    }
    if (comiteFilter !== 'all') {
      const matched = reglasComiteEdad.find((r) => r.id === comiteFilter) || null;
      return {
        name: matched?.nombre || ext.pdfGeneralScopeName,
        rule: matched,
        isGeneral: !matched,
      };
    }
    return { name: ext.pdfGeneralScopeName, rule: null, isGeneral: true };
  }, [comiteFilter, reglasComiteEdad, ext]);

  const resolveManualZoneInput = (
    rawZona: string,
    rawMunicipio: string
  ): { zonaId?: string; municipio?: string } => {
    const zClean = rawZona.trim();
    const mClean = rawMunicipio.trim();
    if (!zClean) {
      return { zonaId: undefined, municipio: mClean || undefined };
    }
    const zKey = normalizeZoneKey(zClean);
    const matched = zonasVizcaya.find(
      (z) =>
        normalizeZoneKey(z.nombre) === zKey ||
        z.municipios.some((m) => normalizeZoneKey(m) === zKey)
    );
    if (matched) {
      return {
        zonaId: matched.id,
        municipio: mClean || (normalizeZoneKey(matched.nombre) !== zKey ? zClean : undefined),
      };
    }
    const combined =
      mClean && normalizeZoneKey(mClean) !== zKey
        ? `${mClean} · ${zClean}`
        : mClean || zClean;
    return { zonaId: undefined, municipio: combined || undefined };
  };

  const resetForm = () => {
    setFormMode({ type: 'add' });
    setNombre('');
    setFechaCumpleanos('');
    setSexo('');
    setComiteManualId('');
    setZonaTexto('');
    setMunicipioTexto('');
    setReferencia('');
    setDireccion('');
    setPisoSelect('');
    setPisoOtro('');
    setPuertaSelect('');
    setPuertaOtro('');
    setTelefono('');
    setNota('');
    setErrorMsg(null);
  };

  const handleCopyNames = async () => {
    const names = filtrados.map((s) => s.nombre.trim()).filter(Boolean);
    const text = names.join('\n');
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        throw new Error('Clipboard API unavailable');
      }
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
      } finally {
        document.body.removeChild(ta);
      }
    }
    setCopiedMsg(`${names.length} nombres copiados`);
    setTimeout(() => setCopiedMsg(null), 3500);
  };

  const handleExportPdfCurrentScope = () => {
    const listToExport = busqueda.trim() ? filtrados : scopedPeopleByTab;
    const fileName = exportSimpatizantesComitePdf({
      personas: listToExport,
      reglas: reglasComiteEdad,
      perfil: perfilIglesia,
      lang,
      scopeName: activeScopeMeta.name,
      scopeRule: activeScopeMeta.rule,
      includeSummary: activeScopeMeta.isGeneral,
    });
    setCopiedMsg(`${ext.pdfDownloadedMsg}: ${fileName}`);
    setTimeout(() => setCopiedMsg(null), 4000);
  };

  const handleExportPdfGeneral = () => {
    const fileName = exportSimpatizantesComitePdf({
      personas: amigosPersonas,
      reglas: reglasComiteEdad,
      perfil: perfilIglesia,
      lang,
      scopeName: ext.pdfGeneralScopeName,
      scopeRule: null,
      includeSummary: true,
    });
    setCopiedMsg(`${ext.pdfDownloadedMsg}: ${fileName}`);
    setTimeout(() => setCopiedMsg(null), 4000);
  };

  /**
   * Inserts or merges an Amigo into the database without duplicating existing phone or name.
   */
  const upsertVisitor = (
    data: {
      nombre: string;
      direccion: string;
      piso?: string;
      puerta?: string;
      telefono: string;
      nota?: string;
      fechaCumpleanos?: string;
      sexo?: SexoPersona;
      comiteManualId?: string;
      zonaId?: string;
      municipio?: string;
      referencia?: string;
    },
    visitDate: string
  ): { nextList: Simpatizante[]; merged: boolean } => {
    const cleanName = data.nombre.trim();
    const normName = normalizeName(cleanName);
    const normTel = normalizePhone(data.telefono);

    const existingIdx = simpatizantes.findIndex((s) => {
      if (getPersonCategoria(s) === 'hermanos') return false;
      if (normTel && normalizePhone(s.telefono) === normTel) return true;
      return normalizeName(s.nombre) === normName;
    });

    if (existingIdx >= 0) {
      const prev = simpatizantes[existingIdx];
      const existingHistory = Array.isArray(prev.historialVisitas)
        ? prev.historialVisitas
        : prev.ultimaVisita
        ? [{ fecha: prev.ultimaVisita }]
        : [];
      const updated: Simpatizante = {
        ...prev,
        categoria: 'amigos',
        fechaCumpleanos: data.fechaCumpleanos?.trim() || prev.fechaCumpleanos,
        sexo: data.sexo || prev.sexo,
        comiteManualId:
          data.comiteManualId !== undefined
            ? data.comiteManualId || undefined
            : prev.comiteManualId,
        zonaId: data.zonaId?.trim() || prev.zonaId,
        municipio: data.municipio?.trim() || prev.municipio,
        referencia: data.referencia?.trim() || prev.referencia,
        direccion: data.direccion.trim() || prev.direccion,
        piso: data.piso?.trim() || prev.piso,
        puerta: data.puerta?.trim() || prev.puerta,
        telefono: data.telefono.trim() || prev.telefono,
        nota: data.nota?.trim() || prev.nota,
        visitas: prev.visitas + 1,
        ultimaVisita: visitDate >= prev.ultimaVisita ? visitDate : prev.ultimaVisita,
        historialVisitas: [...existingHistory, { fecha: visitDate }],
      };
      const nextList = [...simpatizantes];
      nextList[existingIdx] = updated;
      return { nextList, merged: true };
    }

    const nuevo: Simpatizante = {
      id: generateId('sim'),
      nombre: cleanName,
      categoria: 'amigos',
      fechaCumpleanos: data.fechaCumpleanos?.trim() || undefined,
      sexo: data.sexo || undefined,
      comiteManualId: data.comiteManualId?.trim() || undefined,
      zonaId: data.zonaId?.trim() || undefined,
      municipio: data.municipio?.trim() || undefined,
      referencia: data.referencia?.trim() || undefined,
      direccion: data.direccion.trim(),
      piso: data.piso?.trim() || undefined,
      puerta: data.puerta?.trim() || undefined,
      telefono: data.telefono.trim(),
      nota: data.nota?.trim() || undefined,
      visitas: 1,
      ultimaVisita: visitDate,
      historialVisitas: [{ fecha: visitDate }],
    };
    return { nextList: [nuevo, ...simpatizantes], merged: false };
  };

  const startEditPerson = (person: Simpatizante) => {
    setShowAddForm(true);
    setFormMode({ type: 'edit-person', personId: person.id, personName: person.nombre });
    setNombre(person.nombre);
    setFechaCumpleanos(person.fechaCumpleanos || '');
    setSexo(person.sexo || '');
    setComiteManualId(person.comiteManualId || '');
    setDireccion(person.direccion);
    const rawPiso = (person.piso || '').trim();
    if (!rawPiso) {
      setPisoSelect('');
      setPisoOtro('');
    } else if (dDir.floorQuickOptions.includes(rawPiso)) {
      setPisoSelect(rawPiso);
      setPisoOtro('');
    } else {
      setPisoSelect(CUSTOM_OPTION_VALUE);
      setPisoOtro(rawPiso);
    }

    const rawPuerta = (person.puerta || '').trim();
    if (!rawPuerta) {
      setPuertaSelect('');
      setPuertaOtro('');
    } else if (dDir.doorQuickOptions.includes(rawPuerta)) {
      setPuertaSelect(rawPuerta);
      setPuertaOtro('');
    } else {
      setPuertaSelect(CUSTOM_OPTION_VALUE);
      setPuertaOtro(rawPuerta);
    }

    setTelefono(person.telefono);
    setNota(person.nota || '');
    const zId = resolvePersonZonaId(person, zonasVizcaya);
    const zNombre = zId ? zoneNameById.get(zId) || '' : '';
    const munRaw = (person.municipio || '').trim();
    if (zNombre) {
      setZonaTexto(zNombre);
      setMunicipioTexto(munRaw && normalizeZoneKey(munRaw) !== normalizeZoneKey(zNombre) ? munRaw : '');
    } else {
      setZonaTexto(munRaw);
      setMunicipioTexto('');
    }
    setReferencia(person.referencia || '');
    setErrorMsg(null);
    setSavedMsg(null);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!nombre.trim()) {
      setErrorMsg(ext.nameRequiredErr);
      return;
    }

    if (sexo !== 'femenino' && sexo !== 'masculino') {
      setErrorMsg(ext.sexRequiredErr);
      return;
    }

    const { zonaId: resolvedZonaId, municipio: resolvedMun } = resolveManualZoneInput(
      zonaTexto,
      municipioTexto
    );
    const refVal = referencia.trim();
    const pisoVal =
      pisoSelect === CUSTOM_OPTION_VALUE ? pisoOtro.trim() : pisoSelect.trim();
    const puertaVal =
      puertaSelect === CUSTOM_OPTION_VALUE ? puertaOtro.trim() : puertaSelect.trim();

    if (formMode.type === 'edit-person') {
      const next = simpatizantes.map((s) =>
        s.id === formMode.personId
          ? {
              ...s,
              categoria: 'amigos' as const,
              nombre: nombre.trim(),
              fechaCumpleanos: fechaCumpleanos.trim() || undefined,
              sexo,
              comiteManualId: comiteManualId || undefined,
              zonaId: resolvedZonaId,
              municipio: resolvedMun,
              referencia: refVal || undefined,
              direccion: direccion.trim(),
              piso: pisoVal || undefined,
              puerta: puertaVal || undefined,
              telefono: telefono.trim(),
              nota: nota.trim() || undefined,
            }
          : s
      );
      onSaveSimpatizantes(next);
      setSavedMsg('Datos guardados');
      resetForm();
    } else {
      const { nextList, merged } = upsertVisitor(
        {
          nombre,
          direccion,
          piso: pisoVal || undefined,
          puerta: puertaVal || undefined,
          telefono,
          nota,
          fechaCumpleanos: fechaCumpleanos.trim() || undefined,
          sexo,
          comiteManualId: comiteManualId || undefined,
          zonaId: resolvedZonaId,
          municipio: resolvedMun,
          referencia: refVal || undefined,
        },
        hoy
      );
      onSaveSimpatizantes(nextList);
      setSavedMsg(
        merged ? 'Ya existía: se sumó 1 visita y se actualizó hoy' : 'Datos guardados'
      );
      resetForm();
    }

    setTimeout(() => setSavedMsg(null), 4000);
  };

  // Committee age-range rules modal handlers
  const resetRuleEditor = () => {
    setRuleEditId(null);
    setRuleNombre('');
    setRuleMinAge('12');
    setRuleMaxAge('29');
    setRuleSexo('todos');
    setRuleColor(COMMITTEE_COLOR_PALETTE[reglasComiteEdad.length % COMMITTEE_COLOR_PALETTE.length]);
    setRuleErrorMsg(null);
  };

  const startEditRule = (regla: ReglaComiteEdad) => {
    setRuleEditId(regla.id);
    setRuleNombre(regla.nombre);
    setRuleMinAge(String(regla.edadMin));
    setRuleMaxAge(String(regla.edadMax));
    setRuleSexo(regla.sexo || 'todos');
    setRuleColor(regla.color || COMMITTEE_COLOR_PALETTE[0]);
    setRuleErrorMsg(null);
  };

  const handleSaveRule = (e: React.FormEvent) => {
    e.preventDefault();
    setRuleErrorMsg(null);
    const cleanName = ruleNombre.trim();
    if (!cleanName) {
      setRuleErrorMsg(ext.ruleInvalidNameErr);
      return;
    }
    const min = parseInt(ruleMinAge, 10);
    const max = parseInt(ruleMaxAge, 10);
    if (!Number.isFinite(min) || !Number.isFinite(max) || min < 0 || max > 120 || min > max) {
      setRuleErrorMsg(ext.ruleInvalidRangeErr);
      return;
    }

    let nextRules: ReglaComiteEdad[];
    if (ruleEditId) {
      nextRules = reglasComiteEdad.map((r) =>
        r.id === ruleEditId
          ? {
              ...r,
              nombre: cleanName,
              edadMin: min,
              edadMax: max,
              sexo: ruleSexo,
              color: ruleColor,
            }
          : r
      );
    } else {
      const created: ReglaComiteEdad = {
        id: generateId('comite'),
        nombre: cleanName,
        edadMin: min,
        edadMax: max,
        sexo: ruleSexo,
        color: ruleColor,
      };
      nextRules = [...reglasComiteEdad, created];
    }

    onSaveReglasComiteEdad?.(nextRules);
    resetRuleEditor();
  };

  const handleDeleteRule = (id: string) => {
    const nextRules = reglasComiteEdad.filter((r) => r.id !== id);
    onSaveReglasComiteEdad?.(nextRules);
    if (comiteFilter === id) {
      setComiteFilter('all');
    }
    if (ruleEditId === id) {
      resetRuleEditor();
    }
  };

  const formTitle =
    formMode.type === 'edit-person'
      ? `${t('edit')} ${formMode.personName}`
      : t('addToDatabase');

  return (
    <div className="w-full px-4 py-6 sm:px-[24px]">
      <div className="flex flex-col items-start gap-[24px] lg:flex-row">
        {/* Left Panel: Registro exclusivo para Amigos */}
        <section className="w-full rounded-xl border border-[#242832] bg-[#1a1d24] p-5 sm:p-[28px] lg:w-[410px] xl:w-[440px] lg:shrink-0">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[24px] font-bold text-white">{formTitle}</h2>
              {!showAddForm && (
                <button
                  type="button"
                  onClick={() => {
                    resetForm();
                    setShowAddForm(true);
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1.5 text-[16px] font-semibold text-[#F2A65A] hover:text-[#f6b879]"
                >
                  <UserPlus className="h-5 w-5" />+ {t('newVisitor')}
                </button>
              )}
            </div>

            {showAddForm && (
              <form onSubmit={handleFormSubmit} className="mt-4 space-y-4">
                <div>
                  <label htmlFor="sim-nombre" className="block text-[16px] font-medium text-[#c4cad6]">
                    {t('nameLabel')}
                  </label>
                  <input
                    id="sim-nombre"
                    type="text"
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    placeholder={t('nameLabel')}
                    className="mt-2 min-h-[52px] w-full rounded-[12px] border border-[#2d3340] bg-[#12151b] px-4 py-3 text-[17.5px] text-white placeholder:text-[#848d9e] focus:border-[#F2A65A] focus:outline-hidden"
                    required
                  />
                </div>

                {/* Birthday + Sex + Live Auto Committee Preview */}
                <div className="rounded-[12px] border border-[#262b36] bg-[#14171d] p-3.5 space-y-3">
                  <div>
                    <label
                      htmlFor="sim-cumpleanos"
                      className="block text-[15.5px] font-medium text-[#c4cad6]"
                    >
                      {ext.birthdayLabel}
                    </label>
                    <input
                      id="sim-cumpleanos"
                      type="date"
                      max={hoy}
                      value={fechaCumpleanos}
                      onChange={(e) => setFechaCumpleanos(e.target.value)}
                      className="mt-1.5 min-h-[48px] w-full rounded-[12px] border border-[#2d3340] bg-[#12151b] px-3.5 py-2.5 font-mono-tabular text-[16.5px] text-white focus:border-[#F2A65A] focus:outline-hidden [color-scheme:dark]"
                    />
                  </div>

                  <div>
                    <span className="block text-[15px] font-medium text-[#c4cad6]">{ext.sexLabel}</span>
                    <div className="mt-1.5 grid grid-cols-2 gap-2">
                      {(
                        [
                          { val: 'femenino', label: ext.sexFemaleLabel },
                          { val: 'masculino', label: ext.sexMaleLabel },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.val}
                          type="button"
                          aria-pressed={sexo === opt.val}
                          onClick={() => {
                            setSexo(opt.val);
                            if (errorMsg === ext.sexRequiredErr) {
                              setErrorMsg(null);
                            }
                          }}
                          title={tip(`${opt.label}: ayuda a asignar automáticamente el comité según edad y sexo`, `${opt.label}: helps assign the committee automatically by age and sex`)}
                          className={`min-h-[44px] rounded-[10px] border px-3 text-[15.5px] font-medium transition-colors ${
                            sexo === opt.val
                              ? 'border-[#F2A65A] bg-[#F2A65A]/15 text-[#F2A65A]'
                              : 'border-[#2d3340] bg-[#12151b] text-[#b4bac6] hover:text-white'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Live Age & Assigned Committee Status */}
                  <div className="rounded-[10px] border border-[#242832] bg-[#12151b] px-3.5 py-2.5 text-[15px]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[#b0b7c4]">{ext.autoPreviewAgePrefix}</span>
                      <span className="font-mono-tabular font-semibold text-white">
                        {formAssignmentPreview.edad !== null
                          ? `${formAssignmentPreview.edad} ${ext.yearsOldWord}`
                          : ext.noBirthdayDash}
                      </span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[#b0b7c4]">{ext.autoPreviewCommitteePrefix}</span>
                      {formAssignmentPreview.regla ? (
                        <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-300">
                          <span
                            className="h-2.5 w-2.5 rounded-full shrink-0"
                            style={{
                              backgroundColor: formAssignmentPreview.regla.color || '#059669',
                            }}
                            aria-hidden="true"
                          />
                          {formAssignmentPreview.regla.nombre}
                        </span>
                      ) : (
                        <span className="font-medium text-[#b4bac6]">
                          {ext.unassignedCommitteeLabel}
                        </span>
                      )}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="sim-comite-manual"
                      className="block text-[15px] font-medium text-[#c4cad6]"
                    >
                      {ext.manualCommitteeLabel}
                    </label>
                    <select
                      id="sim-comite-manual"
                      value={comiteManualId}
                      onChange={(e) => setComiteManualId(e.target.value)}
                      title={tip('Comité manual: elige si quieres fijar un comité distinto al automático por edad', 'Manual committee: choose a committee manually instead of age-based assignment')}
                      className="mt-1.5 min-h-[48px] w-full rounded-[10px] border border-[#2d3340] bg-[#12151b] px-3.5 py-2 text-[15.5px] text-white focus:border-[#F2A65A] focus:outline-hidden"
                    >
                      <option value="">{ext.autoByRangeOption}</option>
                      {reglasComiteEdad.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.nombre} (
                          {formatRuleRangeSummary(
                            r,
                            ext.yearsOldWord,
                            ext.sexFemaleLabel,
                            ext.sexMaleLabel
                          )}
                          )
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Manual Address (Street + Floor + Door) FIRST, followed by Reference */}
                <div>
                  <label htmlFor="sim-direccion" className="block text-[16px] font-medium text-[#c4cad6]">
                    {ext.streetAddressLabel}
                  </label>
                  <input
                    id="sim-direccion"
                    type="text"
                    value={direccion}
                    onChange={(e) => setDireccion(e.target.value)}
                    placeholder={ext.streetAddressPlaceholder}
                    className="mt-2 min-h-[50px] w-full rounded-[12px] border border-[#2d3340] bg-[#12151b] px-4 py-3 text-[17px] text-white placeholder:text-[#848d9e] focus:border-[#F2A65A] focus:outline-hidden"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="min-w-0">
                    <label htmlFor="sim-piso" className="block text-[15.5px] font-medium text-[#c4cad6]">
                      {dDir.floorLabel}
                    </label>
                    <select
                      id="sim-piso"
                      value={pisoSelect}
                      onChange={(e) => setPisoSelect(e.target.value)}
                      className="mt-1.5 min-h-[50px] w-full min-w-0 rounded-[12px] border border-[#2d3340] bg-[#12151b] px-3.5 py-2.5 text-[16px] text-white focus:border-[#F2A65A] focus:outline-hidden"
                    >
                      <option value="">{ext.floorSelectPrompt}</option>
                      {dDir.floorQuickOptions.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                      <option value={CUSTOM_OPTION_VALUE}>{dDir.otherOptionWrite}</option>
                    </select>
                    {pisoSelect === CUSTOM_OPTION_VALUE && (
                      <input
                        id="sim-piso-otro"
                        type="text"
                        value={pisoOtro}
                        onChange={(e) => setPisoOtro(e.target.value)}
                        placeholder={dDir.floorCustomPlaceholder}
                        className="mt-2 min-h-[46px] w-full rounded-[12px] border border-[#2d3340] bg-[#12151b] px-3.5 py-2 text-[16px] text-white placeholder:text-[#848d9e] focus:border-[#F2A65A] focus:outline-hidden"
                      />
                    )}
                  </div>
                  <div className="min-w-0">
                    <label htmlFor="sim-puerta" className="block text-[15.5px] font-medium text-[#c4cad6]">
                      {dDir.doorLabel}
                    </label>
                    <select
                      id="sim-puerta"
                      value={puertaSelect}
                      onChange={(e) => setPuertaSelect(e.target.value)}
                      className="mt-1.5 min-h-[50px] w-full min-w-0 rounded-[12px] border border-[#2d3340] bg-[#12151b] px-3.5 py-2.5 text-[16px] text-white focus:border-[#F2A65A] focus:outline-hidden"
                    >
                      <option value="">{ext.doorSelectPrompt}</option>
                      {dDir.doorQuickOptions.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                      <option value={CUSTOM_OPTION_VALUE}>{dDir.otherOptionWrite}</option>
                    </select>
                    {puertaSelect === CUSTOM_OPTION_VALUE && (
                      <input
                        id="sim-puerta-otro"
                        type="text"
                        value={puertaOtro}
                        onChange={(e) => setPuertaOtro(e.target.value)}
                        placeholder={dDir.doorCustomPlaceholder}
                        className="mt-2 min-h-[46px] w-full rounded-[12px] border border-[#2d3340] bg-[#12151b] px-3.5 py-2 text-[16px] text-white placeholder:text-[#848d9e] focus:border-[#F2A65A] focus:outline-hidden"
                      />
                    )}
                  </div>
                </div>

                <div>
                  <label htmlFor="sim-referencia" className="block text-[15.5px] font-medium text-[#c4cad6]">
                    {ext.referenceLabel}
                  </label>
                  <input
                    id="sim-referencia"
                    type="text"
                    value={referencia}
                    onChange={(e) => setReferencia(e.target.value)}
                    placeholder={ext.referencePlaceholder}
                    className="mt-1.5 min-h-[48px] w-full rounded-[12px] border border-[#2d3340] bg-[#12151b] px-4 py-2.5 text-[16.5px] text-white placeholder:text-[#848d9e] focus:border-[#F2A65A] focus:outline-hidden"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="sim-zona" className="block text-[15.5px] font-medium text-[#c4cad6]">
                      {t('ubicacionSectorLabel')}
                    </label>
                    <input
                      id="sim-zona"
                      type="text"
                      list="sim-zonas-list"
                      value={zonaTexto}
                      onChange={(e) => setZonaTexto(e.target.value)}
                      placeholder="Ej. Bilbao, Barakaldo, Centro..."
                      className="mt-1.5 min-h-[50px] w-full rounded-[12px] border border-[#2d3340] bg-[#12151b] px-3.5 py-2.5 text-[16px] text-white placeholder:text-[#848d9e] focus:border-[#F2A65A] focus:outline-hidden"
                    />
                    <datalist id="sim-zonas-list">
                      {zonasVizcaya.map((z) => (
                        <option key={z.id} value={z.nombre} />
                      ))}
                    </datalist>
                  </div>

                  <div>
                    <label htmlFor="sim-municipio" className="block text-[15.5px] font-medium text-[#c4cad6]">
                      {t('ubicacionLocalityLabel')}
                    </label>
                    <input
                      id="sim-municipio"
                      type="text"
                      value={municipioTexto}
                      onChange={(e) => setMunicipioTexto(e.target.value)}
                      placeholder="Ej. Centro, Barrio Norte..."
                      className="mt-1.5 min-h-[50px] w-full rounded-[12px] border border-[#2d3340] bg-[#12151b] px-3.5 py-2.5 text-[16px] text-white placeholder:text-[#848d9e] focus:border-[#F2A65A] focus:outline-hidden"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="sim-telefono" className="block text-[16px] font-medium text-[#c4cad6]">
                    {t('phoneLabel')}
                  </label>
                  <input
                    id="sim-telefono"
                    type="tel"
                    value={telefono}
                    onChange={(e) => setTelefono(e.target.value)}
                    placeholder="600 000 000"
                    className="mt-2 min-h-[50px] w-full rounded-[12px] border border-[#2d3340] bg-[#12151b] px-4 py-3 font-mono-tabular text-[17px] text-white placeholder:text-[#848d9e] focus:border-[#F2A65A] focus:outline-hidden"
                  />
                </div>

                <div>
                  <label htmlFor="sim-nota" className="block text-[16px] font-medium text-[#c4cad6]">
                    {t('noteOptional')}
                  </label>
                  <input
                    id="sim-nota"
                    type="text"
                    value={nota}
                    onChange={(e) => setNota(e.target.value)}
                    placeholder={t('noteOptional')}
                    className="mt-2 min-h-[50px] w-full rounded-[12px] border border-[#2d3340] bg-[#12151b] px-4 py-3 text-[17px] text-white placeholder:text-[#848d9e] focus:border-[#F2A65A] focus:outline-hidden"
                  />
                </div>

                {errorMsg && (
                  <p className="text-[15.5px] font-medium text-red-400" role="alert">
                    {errorMsg}
                  </p>
                )}

                {savedMsg && (
                  <p className="flex items-center gap-2 text-[15.5px] font-medium text-emerald-400">
                    <Check className="h-5 w-5" />
                    {savedMsg}
                  </p>
                )}

                <div className="flex flex-col-reverse gap-2.5 pt-1 md:flex-row md:items-center md:justify-end">
                  {formMode.type !== 'add' && (
                    <button
                      type="button"
                      onClick={resetForm}
                      className="min-h-[52px] w-full rounded-[12px] border border-[#2d3340] bg-[#222630] px-[28px] text-[17px] font-medium text-[#e6e8ec] hover:text-white md:w-auto"
                    >
                      {t('cancel')}
                    </button>
                  )}
                  <button
                    type="submit"
                    className="min-h-[52px] w-full rounded-[12px] bg-[#F2A65A] px-[28px] text-[17.5px] font-semibold text-[#111318] transition-colors hover:bg-[#f5b473] whitespace-nowrap shrink-0 md:w-auto"
                  >
                    {formMode.type === 'add' ? t('addToDatabase') : t('saveChanges')}
                  </button>
                </div>
              </form>
            )}

            <div className="mt-5 text-[14.5px] leading-relaxed text-[#9ca3b0]">
              <p>Estos datos se guardan localmente en este dispositivo.</p>
            </div>
          </div>
        </section>

        {/* Right Panel: Base de datos + Comités + Cumpleaños + PDF */}
        <section className="w-full min-w-0 flex-1 space-y-5 rounded-xl border border-[#242832] bg-[#1a1d24] p-5 sm:p-[28px]">
          {/* Header & Actions */}
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-[24px] font-bold text-white">
                {t('visitorsDbTitle')} ({filtrados.length})
              </h2>
              {copiedMsg && (
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/15 px-3 py-1.5 text-[14.5px] font-medium text-emerald-300">
                  <Check className="h-4 w-4 shrink-0" />
                  {copiedMsg}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setShowImportModal(true)}
                title={tip(
                  'Importar lista: carga simpatizantes desde Excel, CSV, PDF, Word o texto pegado',
                  'Import list: imports visitors from Excel, CSV, PDF, Word, or pasted text'
                )}
                className="inline-flex h-[46px] items-center gap-2 rounded-full border border-[#F2A65A]/75 bg-[#211c14] px-4 text-[15.5px] font-medium text-[#F2A65A] transition-colors hover:bg-[#F2A65A]/20 whitespace-nowrap shrink-0"
              >
                <Download className="h-4 w-4" />
                <span>Importar lista</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  resetRuleEditor();
                  setShowRulesModal(true);
                }}
                title={tip('Configurar comités: define rangos de edad, sexo y colores para asignar comités', 'Configure committees: sets age ranges, sex, and colors to assign committees')}
                className="inline-flex h-[46px] items-center gap-2 rounded-full border border-[#2d3340] bg-[#14171d] px-4 text-[15.5px] font-medium text-[#e6e8ec] transition-colors hover:border-[#F2A65A]/70 hover:text-[#F2A65A] whitespace-nowrap shrink-0"
              >
                <SlidersHorizontal className="h-4 w-4 text-[#F2A65A]" />
                <span>{ext.configureCommitteesBtn}</span>
              </button>

              <button
                type="button"
                onClick={handleExportPdfCurrentScope}
                title={tip('Exportar PDF: descarga el listado visible de la pestaña actual', 'Export PDF: downloads the list for the currently selected tab')}
                className="inline-flex h-[46px] items-center gap-2 rounded-full border border-[#38BDF8]/70 bg-[#14171d] px-4 text-[15.5px] font-medium text-[#38BDF8] transition-colors hover:bg-[#38BDF8]/15 whitespace-nowrap shrink-0"
              >
                <FileUp className="h-4 w-4" />
                <span>
                  {activeScopeMeta.isGeneral
                    ? `${ext.exportPdfScopeBtn} (${ext.generalViewTab})`
                    : `${ext.exportPdfScopeBtn}: ${activeScopeMeta.name}`}
                </span>
              </button>

              {!activeScopeMeta.isGeneral && (
                <button
                  type="button"
                  onClick={handleExportPdfGeneral}
                  title={tip('PDF General: descarga el informe completo de todos los amigos y comités', 'General PDF: downloads the full report for all friends and committees')}
                  className="inline-flex h-[46px] items-center gap-2 rounded-full border border-[#2d3340] bg-[#14171d] px-4 text-[15.5px] font-medium text-[#d4d8e0] transition-colors hover:border-[#38BDF8]/60 hover:text-[#38BDF8] whitespace-nowrap shrink-0"
                >
                  <FileUp className="h-4 w-4" />
                  <span>{ext.exportPdfGeneralBtn}</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleCopyNames}
                title={tip('Copiar nombres: copia al portapapeles los nombres filtrados de la tabla', 'Copy names: copies the filtered table names to the clipboard')}
                className="inline-flex h-[46px] items-center gap-2 rounded-full border border-[#F2A65A]/80 bg-[#14171d] px-4 text-[15.5px] font-medium text-[#F2A65A] transition-colors hover:bg-[#F2A65A]/15 whitespace-nowrap shrink-0"
              >
                <Copy className="h-4 w-4" />
                <span>{t('copyNames')}</span>
              </button>
            </div>
          </div>

          {/* Upcoming Birthdays Reminder Strip (only when birthdays today or next 14 days exist) */}
          {upcomingBirthdaysList.length > 0 && (
            <div className="flex items-start gap-2.5 rounded-xl border border-[#F59E0B]/30 bg-[#14171d] px-4 py-3.5">
              <BirthdayCakeThreeCandlesIcon className="mt-0.5 h-5 w-5 shrink-0" />
              <div className="min-w-0 text-[15.5px]">
                <span className="font-semibold text-white">{ext.upcomingBirthdaysTitle}: </span>
                <span className="text-[#e6e8ec]">
                  {upcomingBirthdaysList
                    .slice(0, 4)
                    .map((item) => {
                      const whenLabel =
                        item.daysUntil === 0
                          ? ext.birthdayTodayBadge
                          : item.daysUntil === 1
                          ? ext.birthdayTomorrowBadge
                          : `${ext.birthdaySoonPrefix} ${item.daysUntil}${ext.birthdaySoonDaysSuffix}`;
                      return `${item.person.nombre} (${whenLabel})`;
                    })
                    .join(' · ')}
                  {upcomingBirthdaysList.length > 4
                    ? ` · +${upcomingBirthdaysList.length - 4}`
                    : ''}
                </span>
              </div>
            </div>
          )}

          {/* Committee Switcher Tabs + Secondary Today / Birthdays Toggles & Search */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setComiteFilter('all')}
                className={`flex h-[42px] items-center rounded-full border px-4 text-[15px] font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  comiteFilter === 'all'
                    ? 'border-[#F2A65A] bg-[#F2A65A]/15 text-[#F2A65A]'
                    : 'border-[#2d3340] bg-[#14171d] text-[#d4d8e0] hover:text-white'
                }`}
              >
                {ext.generalViewTab} ({amigosPersonas.length})
              </button>

              {reglasComiteEdad.map((regla) => {
                const count = countsByCommitteeId.get(regla.id) || 0;
                const isActive = comiteFilter === regla.id;
                return (
                  <button
                    key={regla.id}
                    type="button"
                    onClick={() => setComiteFilter(regla.id)}
                    className={`flex h-[42px] items-center gap-2 rounded-full border px-4 text-[15px] font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                      isActive
                        ? 'border-[#F2A65A] bg-[#F2A65A]/15 text-[#F2A65A]'
                        : 'border-[#2d3340] bg-[#14171d] text-[#d4d8e0] hover:text-white'
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: regla.color || '#059669' }}
                      aria-hidden="true"
                    />
                    <span>
                      {regla.nombre} ({count})
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setOnlyTodayVisits((prev) => !prev)}
                  title={tip('Filtro Hoy: muestra únicamente a quienes asistieron hoy', 'Today filter: shows only friends who visited today')}
                  className={`flex h-[42px] items-center rounded-full border px-4 text-[15px] font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                    onlyTodayVisits
                      ? 'border-[#F2A65A] bg-[#F2A65A]/15 text-[#F2A65A]'
                      : 'border-[#2d3340] bg-[#14171d] text-[#b4bac6] hover:text-white'
                  }`}
                >
                  {t('today')} ({countHoyVisits})
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setComiteFilter(
                      comiteFilter === UPCOMING_BIRTHDAYS_FILTER_ID
                        ? 'all'
                        : UPCOMING_BIRTHDAYS_FILTER_ID
                    )
                  }
                  title={tip('Cumpleaños próximos: filtra quienes cumplen años hoy o en los próximos días', 'Upcoming birthdays: filters friends celebrating a birthday soon')}
                  className={`inline-flex h-[42px] items-center gap-2 rounded-full border px-4 text-[15px] font-semibold transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                    upcomingBirthdaysList.length > 0
                      ? comiteFilter === UPCOMING_BIRTHDAYS_FILTER_ID
                        ? 'birthday-cake-pulse border-[#F59E0B] bg-[#33250f] text-[#FCD34D]'
                        : 'birthday-cake-pulse border-[#F59E0B]/55 bg-[#261c0c] text-[#F59E0B] hover:border-[#F59E0B] hover:bg-[#33250f]'
                      : comiteFilter === UPCOMING_BIRTHDAYS_FILTER_ID
                      ? 'border-[#F2A65A] bg-[#F2A65A]/15 text-[#F2A65A]'
                      : 'border-[#2d3340] bg-[#14171d] text-[#b4bac6] hover:text-white'
                  }`}
                >
                  {upcomingBirthdaysList.length > 0 ? (
                    <BirthdayCakeThreeCandlesIcon className="h-4 w-4 shrink-0" />
                  ) : (
                    <Cake className="h-4 w-4 shrink-0" />
                  )}
                  <span>
                    {ext.upcomingBirthdaysTab} ({upcomingBirthdaysList.length})
                  </span>
                </button>
              </div>

              <div className="w-full sm:max-w-md">
                <input
                  id="sim-search"
                  type="search"
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  placeholder={t('searchDbPlaceholder')}
                  className="min-h-[48px] w-full rounded-[12px] border border-[#2d3340] bg-[#12151b] px-4 py-2.5 text-[16.5px] text-white placeholder:text-[#848d9e] focus:border-[#F2A65A] focus:outline-hidden"
                />
              </div>
            </div>
          </div>

          {filtrados.length === 0 ? (
            <div className="mt-4 rounded-lg border border-dashed border-[#2a2f3a] bg-[#14171d] px-6 py-12 text-center">
              <p className="text-[19px] font-medium text-[#e6e8ec]">
                {amigosPersonas.length === 0
                  ? 'La base de datos de amigos está vacía'
                  : 'No hay coincidencias con ese filtro'}
              </p>
              <p className="mt-1.5 text-[16px] text-[#b0b7c4]">
                {amigosPersonas.length === 0
                  ? 'Añade un amigo desde el formulario de la izquierda.'
                  : 'Prueba cambiando de comité o limpiando la búsqueda.'}
              </p>
            </div>
          ) : (
            <div className="mt-2 overflow-x-auto">
              <table className="w-full min-w-[700px] border-collapse text-left text-[16px]">
                <thead>
                  <tr className="border-b border-[#242832] text-[14px] font-semibold uppercase tracking-wider text-[#b0b7c4]">
                    <th className="py-3.5 pr-2.5">{t('nameLabel')}</th>
                    <th className="px-2.5 py-3.5">{ext.birthdayCol}</th>
                    <th className="px-2.5 py-3.5">{ext.contactCol}</th>
                    <th className="px-2.5 py-3.5">{ext.committeeCol}</th>
                    <th className="px-2.5 py-3.5 text-right">{t('visitsCol')}</th>
                    <th className="py-3.5 pl-2.5 text-right">{t('actionsCol')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#222630]">
                  {filtrados.map((person) => {
                    const esHoy = person.ultimaVisita === hoy;
                    const zId = resolvePersonZonaId(person, zonasVizcaya);
                    const zNombre = zId ? zoneNameById.get(zId) || '' : '';
                    const mun = resolvePersonMunicipio(person, zonasVizcaya);
                    const zonaMunLine =
                      zNombre && mun && normalizeZoneKey(zNombre) === normalizeZoneKey(mun)
                        ? zNombre
                        : [zNombre, mun].filter(Boolean).join(' · ');

                    const assignment = assignmentsByPersonId.get(person.id);
                    const isBdaySoon =
                      assignment &&
                      assignment.diasCumpleanos !== null &&
                      assignment.diasCumpleanos <= UPCOMING_BIRTHDAYS_WINDOW_DAYS;
                    const bdayBadgeText =
                      assignment?.diasCumpleanos === 0
                        ? ext.birthdayTodayBadge
                        : assignment?.diasCumpleanos === 1
                        ? ext.birthdayTomorrowBadge
                        : assignment?.diasCumpleanos !== null && assignment?.diasCumpleanos !== undefined
                        ? `${ext.birthdaySoonPrefix} ${assignment.diasCumpleanos}${ext.birthdaySoonDaysSuffix}`
                        : '';

                    return (
                      <tr
                        key={person.id}
                        className="bg-[#161920]/40 transition-colors hover:bg-[#222731]"
                      >
                        <td className="py-[14px] pr-2.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[16.5px] font-semibold text-white">
                              {person.nombre}
                            </span>
                            {esHoy && (
                              <span className="rounded-md bg-[#F2A65A]/15 px-2 py-0.5 text-[12.5px] font-semibold text-[#F2A65A]">
                                hoy
                              </span>
                            )}
                            {isBdaySoon && (
                              <span className="inline-flex items-center gap-1 rounded-md border border-[#F2A65A]/35 bg-[#F2A65A]/12 px-2 py-0.5 text-[12.5px] font-semibold text-[#F2A65A]">
                                <Cake className="h-3.5 w-3.5 shrink-0" />
                                {bdayBadgeText}
                              </span>
                            )}
                          </div>
                          {person.nota && (
                            <p
                              className="mt-1 max-w-[260px] truncate text-[14px] text-[#b4bac6]"
                              title={person.nota}
                            >
                              {person.nota}
                            </p>
                          )}
                        </td>

                        <td className="whitespace-nowrap px-2.5 py-[14px] font-mono-tabular">
                          {person.fechaCumpleanos ? (
                            <div>
                              <span className="text-[16px] font-semibold text-white">
                                {assignment?.edad !== null && assignment?.edad !== undefined
                                  ? `${assignment.edad} ${ext.yearsOldWord}`
                                  : '—'}
                              </span>
                              <p className="text-[14px] text-[#b4bac6]">
                                {formatFechaMedia(person.fechaCumpleanos)}
                              </p>
                            </div>
                          ) : (
                            <span className="text-[14.5px] text-[#848d9e]">
                              {ext.noBirthdayDash}
                            </span>
                          )}
                        </td>

                        <td className="px-2.5 py-[14px] text-[15.5px]">
                          <p className="font-mono-tabular text-[#f1f3f7]">
                            {person.telefono || <span className="text-[#848d9e]">—</span>}
                          </p>
                          {(zonaMunLine || formatDireccionCompleta(person)) && (
                            <p className="mt-0.5 text-[14px] text-[#b4bac6]">
                              {[zonaMunLine, formatDireccionCompleta(person)].filter(Boolean).join(' · ')}
                            </p>
                          )}
                        </td>

                        <td className="px-2.5 py-[14px]">
                          {assignment?.regla ? (
                            <div className="space-y-1">
                              <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#2d3340] bg-[#14171d] px-2.5 py-1 text-[13.5px] font-semibold leading-snug text-[#f1f3f7]">
                                <span
                                  className="h-2.5 w-2.5 rounded-full shrink-0"
                                  style={{
                                    backgroundColor: assignment.regla.color || '#059669',
                                  }}
                                  aria-hidden="true"
                                />
                                <span>{assignment.regla.nombre}</span>
                              </span>
                              {assignment.isManual && (
                                <p className="text-[12.5px] text-[#b0b7c4]">
                                  {ext.manualOverrideBadge}
                                </p>
                              )}
                            </div>
                          ) : (
                            <div>
                              <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#2d3340] bg-[#12151b] px-2.5 py-1 text-[13.5px] font-medium leading-snug text-[#b4bac6]">
                                <span
                                  className="h-2.5 w-2.5 rounded-full shrink-0 bg-[#64748B]"
                                  aria-hidden="true"
                                />
                                <span>{ext.unassignedCommitteeLabel}</span>
                              </span>
                              {assignment?.reason === 'missing-sex' && (
                                <p className="mt-0.5 text-[12.5px] text-[#b0b7c4]">
                                  {ext.unassignedMissingSexHint}
                                </p>
                              )}
                            </div>
                          )}
                        </td>

                        <td className="whitespace-nowrap px-2.5 py-[14px] text-right font-mono-tabular">
                          <button
                            type="button"
                            onClick={() => setAttendancePerson(person)}
                            aria-label={`${ext.visitsChartActionAria} ${person.nombre}`}
                            title={tip(`Historial de visitas: abre el gráfico de asistencia de ${person.nombre}`, `Visit history: opens the attendance chart for ${person.nombre}`)}
                            className="group/visitas inline-flex flex-col items-end rounded-lg border border-transparent px-2.5 py-1.5 text-right transition-colors hover:border-[#F2A65A]/45 hover:bg-[#F2A65A]/10 focus-visible:outline-2 focus-visible:outline-[#F2A65A] cursor-pointer"
                          >
                            <span className="inline-flex items-center gap-1.5 text-[16px] font-semibold text-[#f1f3f7] group-hover/visitas:text-[#F2A65A]">
                              <BarChart3
                                className="h-4 w-4 text-[#F2A65A]/80 transition-colors group-hover/visitas:text-[#F2A65A]"
                                aria-hidden="true"
                              />
                              <span>{person.visitas}</span>
                            </span>
                            <span className="text-[13.5px] text-[#b4bac6]">
                              {formatFechaMedia(person.ultimaVisita)}
                            </span>
                          </button>
                        </td>

                        <td className="whitespace-nowrap py-[14px] pl-2.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => startEditPerson(person)}
                              className="inline-flex h-[40px] w-[40px] items-center justify-center rounded-[10px] border border-[#2d3340] bg-[#222630] text-[#9ca3b0] transition-colors hover:border-[#434c60] hover:text-white"
                              aria-label={`Editar a ${person.nombre}`}
                              title={tip('Editar: carga los datos de este amigo en el formulario para modificarlos', 'Edit: loads this friend details into the form to update them')}
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletePerson(person)}
                              className="inline-flex h-[40px] w-[40px] items-center justify-center rounded-[10px] border border-[#2d3340] bg-[#222630] text-[#9ca3b0] transition-colors hover:border-red-500/40 hover:bg-red-500/15 hover:text-red-400"
                              aria-label={`Borrar a ${person.nombre}`}
                              title={tip('Borrar: elimina a este amigo de la base de datos previa confirmación', 'Delete: removes this friend from the database after confirmation')}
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
          )}
        </section>
      </div>

      {/* Modal: Configure Age Ranges & Committees */}
      {showRulesModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="rules-modal-title"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#2d3340] bg-[#1a1d24] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 id="rules-modal-title" className="text-[22px] font-bold text-white">
                  {ext.rulesModalTitle}
                </h3>
                <p className="mt-1 text-[15.5px] leading-relaxed text-[#b4bac6]">
                  {ext.rulesModalSub}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowRulesModal(false)}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#2d3340] bg-[#14171d] text-[#b4bac6] hover:text-white"
                aria-label={ext.ruleCloseBtn}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Add / Edit Rule Form */}
            <form
              onSubmit={handleSaveRule}
              className="mt-5 space-y-3.5 rounded-xl border border-[#262b36] bg-[#14171d] p-4"
            >
              <p className="text-[16.5px] font-semibold text-white">
                {ruleEditId ? ext.rulesEditTitle : ext.rulesAddTitle}
              </p>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="rule-nombre" className="block text-[15px] font-medium text-[#c4cad6]">
                    {ext.ruleNameLabel}
                  </label>
                  <input
                    id="rule-nombre"
                    type="text"
                    value={ruleNombre}
                    onChange={(e) => setRuleNombre(e.target.value)}
                    placeholder={ext.ruleNamePlaceholder}
                    className="mt-1 min-h-[46px] w-full rounded-[10px] border border-[#2d3340] bg-[#12151b] px-3.5 py-2 text-[16.5px] text-white placeholder:text-[#848d9e] focus:border-[#F2A65A] focus:outline-hidden"
                  />
                </div>

                <div>
                  <label htmlFor="rule-min-age" className="block text-[15px] font-medium text-[#c4cad6]">
                    {ext.ruleMinAgeLabel}
                  </label>
                  <input
                    id="rule-min-age"
                    type="number"
                    min={0}
                    max={120}
                    value={ruleMinAge}
                    onChange={(e) => setRuleMinAge(e.target.value)}
                    className="mt-1 min-h-[46px] w-full rounded-[10px] border border-[#2d3340] bg-[#12151b] px-3.5 py-2 font-mono-tabular text-[16.5px] text-white focus:border-[#F2A65A] focus:outline-hidden"
                  />
                </div>

                <div>
                  <label htmlFor="rule-max-age" className="block text-[15px] font-medium text-[#c4cad6]">
                    {ext.ruleMaxAgeLabel}
                  </label>
                  <input
                    id="rule-max-age"
                    type="number"
                    min={0}
                    max={120}
                    value={ruleMaxAge}
                    onChange={(e) => setRuleMaxAge(e.target.value)}
                    className="mt-1 min-h-[46px] w-full rounded-[10px] border border-[#2d3340] bg-[#12151b] px-3.5 py-2 font-mono-tabular text-[16.5px] text-white focus:border-[#F2A65A] focus:outline-hidden"
                  />
                </div>

                <div>
                  <label htmlFor="rule-sexo" className="block text-[15px] font-medium text-[#c4cad6]">
                    {ext.ruleSexLabel}
                  </label>
                  <select
                    id="rule-sexo"
                    value={ruleSexo}
                    onChange={(e) => setRuleSexo(e.target.value as SexoPersona | 'todos')}
                    className="mt-1 min-h-[46px] w-full rounded-[10px] border border-[#2d3340] bg-[#12151b] px-3 py-2 text-[16px] text-white focus:border-[#F2A65A] focus:outline-hidden"
                  >
                    <option value="todos">{ext.sexAllLabel}</option>
                    <option value="femenino">{ext.sexFemaleLabel}</option>
                    <option value="masculino">{ext.sexMaleLabel}</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <span className="block text-[15px] font-medium text-[#c4cad6]">{ext.ruleColorLabel}</span>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {COMMITTEE_COLOR_PALETTE.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => setRuleColor(hex)}
                        className={`h-7 w-7 rounded-full border-2 transition-transform ${
                          ruleColor.toUpperCase() === hex.toUpperCase()
                            ? 'scale-110 border-white'
                            : 'border-transparent hover:scale-105'
                        }`}
                        style={{ backgroundColor: hex }}
                        aria-label={hex}
                      />
                    ))}

                    <label
                      htmlFor="rule-custom-color"
                      className={`inline-flex h-8 cursor-pointer items-center gap-2 rounded-full border px-3 text-[13.5px] font-medium transition-colors ${
                        !COMMITTEE_COLOR_PALETTE.some(
                          (hex) => hex.toUpperCase() === ruleColor.toUpperCase()
                        )
                          ? 'border-white bg-[#1f242f] text-white'
                          : 'border-[#2d3340] bg-[#12151b] text-[#d4d8e0] hover:border-[#F2A65A]/70 hover:text-white'
                      }`}
                    >
                      <input
                        id="rule-custom-color"
                        type="color"
                        value={/^#[0-9A-Fa-f]{6}$/.test(ruleColor) ? ruleColor : '#059669'}
                        onChange={(e) => setRuleColor(e.target.value.toUpperCase())}
                        aria-label={ext.ruleCustomColorLabel}
                        className="h-5 w-5 cursor-pointer rounded-full border-0 bg-transparent p-0 [color-scheme:dark]"
                      />
                      <Palette className="h-3.5 w-3.5 text-[#b4bac6]" aria-hidden="true" />
                      <span>{ext.ruleCustomColorLabel}</span>
                      <span className="font-mono-tabular text-[12.5px] uppercase text-[#b4bac6]">
                        {ruleColor}
                      </span>
                    </label>
                  </div>
                </div>
              </div>

              {ruleErrorMsg && (
                <p className="text-[14.5px] font-medium text-red-400" role="alert">
                  {ruleErrorMsg}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                {ruleEditId && (
                  <button
                    type="button"
                    onClick={resetRuleEditor}
                    className="min-h-[42px] rounded-[10px] border border-[#2d3340] bg-[#222630] px-4 text-[15px] font-medium text-[#e6e8ec] hover:text-white"
                  >
                    {ext.ruleCancelEditBtn}
                  </button>
                )}
                <button
                  type="submit"
                  className="min-h-[42px] rounded-[10px] bg-[#F2A65A] px-4 text-[15px] font-semibold text-[#111318] transition-colors hover:bg-[#f5b473]"
                >
                  {ruleEditId ? ext.ruleSaveBtn : ext.ruleAddBtn}
                </button>
              </div>
            </form>

            {/* Configured Rules List */}
            <div className="mt-4 space-y-2.5">
              {reglasComiteEdad.length === 0 ? (
                <p className="rounded-xl border border-dashed border-[#2a2f3a] bg-[#14171d] px-4 py-6 text-center text-[15.5px] text-[#b0b7c4]">
                  {ext.ruleEmptyList}
                </p>
              ) : (
                reglasComiteEdad.map((regla) => {
                  const count = countsByCommitteeId.get(regla.id) || 0;
                  return (
                    <div
                      key={regla.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#262b36] bg-[#14171d] px-4 py-3"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className="h-3.5 w-3.5 rounded-full shrink-0"
                          style={{ backgroundColor: regla.color || '#059669' }}
                          aria-hidden="true"
                        />
                        <div>
                          <p className="text-[16px] font-semibold text-white">
                            {regla.nombre}{' '}
                            <span className="font-mono-tabular text-[14.5px] font-normal text-[#b4bac6]">
                              ({count})
                            </span>
                          </p>
                          <p className="text-[14px] text-[#b4bac6]">
                            {formatRuleRangeSummary(
                              regla,
                              ext.yearsOldWord,
                              ext.sexFemaleLabel,
                              ext.sexMaleLabel
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => startEditRule(regla)}
                          title={tip(`Editar comité ${regla.nombre}: modifica su nombre, edad o color`, `Edit committee ${regla.nombre}: changes name, age range, or color`)}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#2d3340] bg-[#222630] text-[#b4bac6] hover:text-white"
                          aria-label={`Editar regla ${regla.nombre}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteRule(regla.id)}
                          title={tip(`Eliminar comité ${regla.nombre}: quita esta regla de asignación`, `Delete committee ${regla.nombre}: removes this assignment rule`)}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#2d3340] bg-[#222630] text-[#b4bac6] hover:border-red-500/40 hover:text-red-400"
                          aria-label={`Eliminar regla ${regla.nombre}`}
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setShowRulesModal(false)}
                className="min-h-[46px] rounded-[10px] border border-[#2d3340] bg-[#222630] px-5 text-[16px] font-semibold text-white hover:border-[#434c60]"
              >
                {ext.ruleCloseBtn}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Individual Friend Attendance Chart Modal */}
      <AmigoAsistenciaModal
        person={attendancePerson}
        reglaComite={
          attendancePerson
            ? assignmentsByPersonId.get(attendancePerson.id)?.regla || null
            : null
        }
        onClose={() => setAttendancePerson(null)}
      />

      {/* Confirm delete person */}
      <ConfirmModal
        open={Boolean(deletePerson)}
        title="Borrar amigo"
        message={
          deletePerson
            ? `¿Seguro que quieres borrar a «${deletePerson.nombre}» de la base de datos?`
            : ''
        }
        confirmLabel="Borrar"
        onConfirm={() => {
          if (!deletePerson) return;
          onSaveSimpatizantes(simpatizantes.filter((s) => s.id !== deletePerson.id));
          if (formMode.type === 'edit-person' && formMode.personId === deletePerson.id) {
            resetForm();
          }
          setDeletePerson(null);
        }}
        onCancel={() => setDeletePerson(null)}
      />

      {/* Import list modal */}
      <SimpatizantesImportModal
        open={showImportModal}
        simpatizantes={simpatizantes}
        zonasVizcaya={zonasVizcaya}
        reglasComiteEdad={reglasComiteEdad}
        onClose={() => setShowImportModal(false)}
        onImportConfirm={(newAmigos) => {
          onSaveSimpatizantes([...newAmigos, ...simpatizantes]);
          setCopiedMsg(
            `${newAmigos.length} ${newAmigos.length === 1 ? 'simpatizante importado' : 'simpatizantes importados'}`
          );
          setTimeout(() => setCopiedMsg(null), 4500);
        }}
      />
    </div>
  );
};
