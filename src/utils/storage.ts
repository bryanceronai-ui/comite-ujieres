import {
  AjustesPantalla,
  ConfigConexiones,
  ConfigRuleta,
  CopiaSeguridad,
  DispositivoConectado,
  MiembroComite,
  MiembroEvangelismo,
  ModuloRemoto,
  PantallaRuletaState,
  PerfilIglesia,
  RefamPersona,
  RefamPunto,
  RegistroAsistencia,
  ReglaComiteEdad,
  Simpatizante,
  TarjetaPendiente,
  TurnoComite,
  ZonaVizcaya,
} from '../types';
import { APARIENCIA_STORAGE_KEY } from './apariencia';
import { COMMITTEE_COLOR_PALETTE, DEFAULT_REGLAS_COMITE_EDAD } from './comitesEdad';
import { addDaysISO, getTodayMadridISO, parseISOParts } from './dates';
import { DEFAULT_ZONAS_VIZCAYA, ZONE_COLOR_PALETTE } from './zonasVizcaya';

export const STORAGE_KEYS = {
  REGISTROS: 'ipue_registros',
  TIPOS_CULTO: 'ipue_tipos_culto',
  ROTULOS_GRUPOS: 'ipue_rotulos_grupos',
  AJUSTES_PANTALLA: 'ipue_ajustes_pantalla',
  SIMPATIZANTES: 'ipue_simpatizantes',
  TARJETAS_PENDIENTES: 'ipue_tarjetas_pendientes',
  MIEMBROS_COMITE: 'ipue_miembros_comite',
  TURNOS_COMITE: 'ipue_turnos_comite',
  PUESTOS_COMITE: 'ipue_puestos_comite',
  PANTALLA_ACTUAL: 'ipue_pantalla_actual',
  RULETA: 'ipue_ruleta',
  PANTALLA_RULETA: 'ipue_pantalla_ruleta',
  EJEMPLO_CARGADO: 'ipue_ejemplo_cargado',
  PERFIL_IGLESIA: 'ipue_perfil_iglesia',
  CONEXIONES_CONFIG: 'ipue_conexiones_config',
  CONEXIONES_DISPOSITIVOS: 'ipue_conexiones_dispositivos',
  ZONAS_VIZCAYA: 'ipue_zonas_vizcaya',
  REGLAS_COMITE_EDAD: 'ipue_reglas_comite_edad',
  REFAM_PUNTOS: 'ipue_refam_puntos',
  REFAM_PERSONAS: 'ipue_refam_personas',
  REFAM_EQUIPO: 'ipue_refam_equipo',
  APARIENCIA: APARIENCIA_STORAGE_KEY,
} as const;

export const DEFAULT_TIPOS_CULTO: string[] = [
  'Sin especificar',
  'Culto de jóvenes',
  'Culto de damas Dorcas',
  'Culto de escuela dominical',
  'Culto de obra social',
  'Culto de evangelismo',
  'Culto de oración y enseñanza',
];

export const DEFAULT_ROTULOS_GRUPOS: string[] = ['Hermanos', 'Niños', 'Amigos'];

export const DEFAULT_PUESTOS_COMITE: string[] = [
  'Puerta principal',
  'Pasillo central',
  'Ofrenda',
  'Bienvenida',
  'Altar / Plataforma',
];

export const DEFAULT_AJUSTES_PANTALLA: AjustesPantalla = {
  modoGrupos: 'cada-grupo',
  tamanoTexto: 85,
  colorTotal: '#FFD84D',
  colorCulto: '#FFFFFF',
  letraCulto: 'Georgia',
  cursivaCulto: true,
  acompanarCon: 'ninguno',
  distanciaInferior: 65,
};

export const DEFAULT_CONFIG_RULETA: ConfigRuleta = {
  listas: [
    {
      id: 'lista_hermanos',
      nombre: 'Hermanos',
      nombresTexto: 'Samuel Paredes\nElena Morales\nDaniel Ortiz\nRebeca Vargas\nJoel Navarro',
      excluidos: [],
    },
  ],
  listaActivaId: 'lista_hermanos',
  tituloPantalla: '',
  fondo: 'estrellas',
  fondoPersonalizado: { tipo: 'color', valor: '#0c1c47' },
  sonido: 'clasico',
  confeti: true,
  sinRepetir: false,
};

export const DEFAULT_CHURCH_LOGO_URL = '/assets/aistudio/Color-Borde-blanco_fcabe59b.png';

export const DEFAULT_PERFIL_IGLESIA: PerfilIglesia = {
  esIpue: true,
  distrito: 'Ninguno',
  distritoPersonalizado: '',
  congregacion: 'Barakaldo',
  ciudad: 'Barakaldo',
  pastor: '',
  logoDataUrl: DEFAULT_CHURCH_LOGO_URL,
};

export const DEFAULT_PERMISOS_MODULOS_REMOTOS: Record<ModuloRemoto, boolean> = {
  registro: true,
  simpatizantes: true,
  refam: false,
  graficos: false,
  ubicacion: false,
  turnos: true,
  ruleta: false,
  usuario: false,
};

export const DEFAULT_CONFIG_CONEXIONES: ConfigConexiones = {
  servidorActivo: true,
  nombreLocal: 'iglesia.local',
  direccionFija: 'http://iglesia.local:8890/',
  direccionIp: 'http://192.168.1.21:8890/',
  puerto: 8890,
  usarDireccionEnQr: 'ip',
  pedirClave: true,
  clave: '1874',
  esperarPermiso: true,
  permisosPorDefecto: { ...DEFAULT_PERMISOS_MODULOS_REMOTOS },
  protegerRefamConClave: true,
  claveEvangelismo: '4290',
  accesoPastorTiempoReal: true,
};

export function getNombreIglesiaCompleto(perfil: PerfilIglesia): string {
  const nombre = (perfil.congregacion || '').trim();
  if (perfil.esIpue) {
    return nombre ? `IPUE ${nombre}` : 'IPUE';
  }
  return nombre || 'Iglesia Local';
}

export function getDistritoIglesia(perfil: PerfilIglesia): string {
  if (perfil.distrito === 'Otro') {
    return (perfil.distritoPersonalizado || '').trim();
  }
  if (!perfil.distrito || perfil.distrito === 'Ninguno') {
    return '';
  }
  return perfil.distrito.trim();
}

export const PANTALLA_CHANNEL_NAME = 'ipue_barakaldo_pantalla_sync';

export function generateId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function safeWrite<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors silently
  }
}

export function ensureInitialData(): void {
  const yaInicializado =
    localStorage.getItem(STORAGE_KEYS.REGISTROS) !== null ||
    localStorage.getItem(STORAGE_KEYS.SIMPATIZANTES) !== null ||
    localStorage.getItem(STORAGE_KEYS.MIEMBROS_COMITE) !== null ||
    localStorage.getItem(STORAGE_KEYS.EJEMPLO_CARGADO) !== null;

  if (yaInicializado) {
    // Ensure config keys exist
    if (localStorage.getItem(STORAGE_KEYS.TIPOS_CULTO) === null) {
      safeWrite(STORAGE_KEYS.TIPOS_CULTO, DEFAULT_TIPOS_CULTO);
    }
    if (localStorage.getItem(STORAGE_KEYS.ROTULOS_GRUPOS) === null) {
      safeWrite(STORAGE_KEYS.ROTULOS_GRUPOS, DEFAULT_ROTULOS_GRUPOS);
    }
    if (localStorage.getItem(STORAGE_KEYS.AJUSTES_PANTALLA) === null) {
      safeWrite(STORAGE_KEYS.AJUSTES_PANTALLA, DEFAULT_AJUSTES_PANTALLA);
    }
    if (localStorage.getItem(STORAGE_KEYS.PUESTOS_COMITE) === null) {
      safeWrite(STORAGE_KEYS.PUESTOS_COMITE, DEFAULT_PUESTOS_COMITE);
    }
    if (localStorage.getItem(STORAGE_KEYS.RULETA) === null) {
      safeWrite(STORAGE_KEYS.RULETA, DEFAULT_CONFIG_RULETA);
    }
    if (localStorage.getItem(STORAGE_KEYS.ZONAS_VIZCAYA) === null) {
      safeWrite(STORAGE_KEYS.ZONAS_VIZCAYA, DEFAULT_ZONAS_VIZCAYA);
    }
    if (localStorage.getItem(STORAGE_KEYS.REGLAS_COMITE_EDAD) === null) {
      safeWrite(STORAGE_KEYS.REGLAS_COMITE_EDAD, DEFAULT_REGLAS_COMITE_EDAD);
    }
    if (localStorage.getItem(STORAGE_KEYS.REFAM_PUNTOS) === null) {
      const ejemploActivo = safeRead<boolean>(STORAGE_KEYS.EJEMPLO_CARGADO, false);
      if (ejemploActivo) {
        const { sampleRefamPuntos, sampleRefamPersonas, sampleRefamEquipo } = buildSampleRefamData(
          getTodayMadridISO()
        );
        safeWrite(STORAGE_KEYS.REFAM_PUNTOS, sampleRefamPuntos);
        if (localStorage.getItem(STORAGE_KEYS.REFAM_PERSONAS) === null) {
          safeWrite(STORAGE_KEYS.REFAM_PERSONAS, sampleRefamPersonas);
        }
        if (localStorage.getItem(STORAGE_KEYS.REFAM_EQUIPO) === null) {
          safeWrite(STORAGE_KEYS.REFAM_EQUIPO, sampleRefamEquipo);
        }
      } else {
        safeWrite(STORAGE_KEYS.REFAM_PUNTOS, []);
        if (localStorage.getItem(STORAGE_KEYS.REFAM_PERSONAS) === null) {
          safeWrite(STORAGE_KEYS.REFAM_PERSONAS, []);
        }
        if (localStorage.getItem(STORAGE_KEYS.REFAM_EQUIPO) === null) {
          safeWrite(STORAGE_KEYS.REFAM_EQUIPO, []);
        }
      }
    }
    if (localStorage.getItem(STORAGE_KEYS.REFAM_PERSONAS) === null) {
      safeWrite(STORAGE_KEYS.REFAM_PERSONAS, []);
    }
    if (localStorage.getItem(STORAGE_KEYS.REFAM_EQUIPO) === null) {
      safeWrite(STORAGE_KEYS.REFAM_EQUIPO, []);
    }
    return;
  }

  const hoy = getTodayMadridISO();
  const buildBirthdayOffsetYears = (offsetDays: number, yearsAgo: number): string => {
    const target = parseISOParts(addDaysISO(hoy, offsetDays));
    const year = target.year - yearsAgo;
    return `${year}-${String(target.month).padStart(2, '0')}-${String(target.day).padStart(2, '0')}`;
  };

  const sampleRegistros: RegistroAsistencia[] = [
    {
      id: 'ej_reg_1',
      fecha: hoy,
      modo: 'simple',
      total: 180,
      tipoCulto: 'Culto de damas Dorcas',
      nota: 'Hna. Marta predicó · Tema: Mujeres de fe',
      creadoEn: new Date().toISOString(),
    },
    {
      id: 'ej_reg_2',
      fecha: addDaysISO(hoy, -2),
      modo: 'grupos',
      total: 138,
      grupos: { Hermanos: 100, Niños: 30, Amigos: 8 },
      tipoCulto: 'Culto de jóvenes',
      nota: 'Dirigió David · Alabanza juvenil',
      creadoEn: new Date(Date.now() - 86400000 * 2).toISOString(),
    },
    {
      id: 'ej_reg_3',
      fecha: addDaysISO(hoy, -6),
      modo: 'grupos',
      total: 164,
      grupos: { Hermanos: 122, Niños: 28, Amigos: 14 },
      tipoCulto: 'Culto de escuela dominical',
      nota: 'Pastor Carlos · Estudio bíblico',
      creadoEn: new Date(Date.now() - 86400000 * 6).toISOString(),
    },
    {
      id: 'ej_reg_4',
      fecha: addDaysISO(hoy, -9),
      modo: 'grupos',
      total: 96,
      grupos: { Hermanos: 78, Niños: 14, Amigos: 4 },
      tipoCulto: 'Culto de oración y enseñanza',
      creadoEn: new Date(Date.now() - 86400000 * 9).toISOString(),
    },
    {
      id: 'ej_reg_5',
      fecha: addDaysISO(hoy, -13),
      modo: 'grupos',
      total: 152,
      grupos: { Hermanos: 112, Niños: 29, Amigos: 11 },
      tipoCulto: 'Culto de evangelismo',
      nota: 'Noche misionera Barakaldo',
      creadoEn: new Date(Date.now() - 86400000 * 13).toISOString(),
    },
  ];

  const sampleSimpatizantes: Simpatizante[] = [
    {
      id: 'ej_sim_1',
      nombre: 'Laura Echevarría',
      direccion: 'Av. Libertad 14',
      telefono: '645 128 390',
      nota: 'Invitada por Hna. Sofía',
      visitas: 2,
      ultimaVisita: hoy,
      fechaCumpleanos: buildBirthdayOffsetYears(2, 35),
      sexo: 'femenino',
      categoria: 'visitas',
      zonaId: 'zona-barakaldo',
      municipio: 'Barakaldo',
    },
    {
      id: 'ej_sim_2',
      nombre: 'Mateo Salgado',
      direccion: 'Plaza Mayor 8',
      telefono: '688 410 219',
      nota: 'Primera visita en culto de jóvenes',
      visitas: 1,
      ultimaVisita: addDaysISO(hoy, -2),
      fechaCumpleanos: buildBirthdayOffsetYears(0, 22),
      sexo: 'masculino',
      categoria: 'amigos',
      zonaId: 'zona-bilbao',
      municipio: 'Bilbao',
    },
    {
      id: 'ej_sim_3',
      nombre: 'Carmen Ruiz Mendoza',
      direccion: 'Calle El Peregrín 3',
      piso: '2º',
      puerta: 'Izq.',
      telefono: '622 904 115',
      visitas: 4,
      ultimaVisita: addDaysISO(hoy, -6),
      categoria: 'hermanos',
      zonaId: 'zona-barakaldo',
      municipio: 'Barakaldo',
    },
    {
      id: 'ej_sim_4',
      nombre: 'Samuel Paredes Villa',
      direccion: 'Alameda Urquijo 42',
      piso: '4º',
      puerta: 'B',
      telefono: '611 203 401',
      visitas: 12,
      ultimaVisita: hoy,
      categoria: 'hermanos',
      zonaId: 'zona-bilbao',
      municipio: 'Bilbao',
    },
    {
      id: 'ej_sim_5',
      nombre: 'Elena Morales Ríos',
      direccion: 'Gran Vía Don Diego López de Haro 18',
      piso: '1º',
      puerta: 'Dcha.',
      telefono: '622 548 910',
      visitas: 8,
      ultimaVisita: addDaysISO(hoy, -2),
      categoria: 'hermanos',
      zonaId: 'zona-bilbao',
      municipio: 'Bilbao',
    },
    {
      id: 'ej_sim_6',
      nombre: 'Daniel Ortiz Serrano',
      direccion: 'Calle Los Baños 11',
      piso: 'Bajo',
      puerta: 'A',
      telefono: '633 891 024',
      visitas: 6,
      ultimaVisita: addDaysISO(hoy, -4),
      categoria: 'hermanos',
      zonaId: 'zona-sestao',
      municipio: 'Sestao',
    },
  ];

  const sampleTarjetas: TarjetaPendiente[] = [
    {
      id: 'ej_tar_1',
      nombre: 'Andrés Mendizábal',
      direccion: 'Av. Europa 5',
      telefono: '639 771 042',
      nota: 'Llegó con su familia, pide visita pastoral',
      fecha: hoy,
      creadoEn: new Date().toISOString(),
      categoria: 'visitas',
      zonaId: 'sector-sur',
      municipio: 'Barrio Sur',
      referencia: 'Cerca de la estación',
    },
  ];

  const sampleMiembros: MiembroComite[] = [
    { id: 'ej_uj_1', nombre: 'Samuel Paredes', telefono: '611 203 401', nota: 'Coordinador', activo: true },
    { id: 'ej_uj_2', nombre: 'Elena Morales', telefono: '622 548 910', activo: true },
    { id: 'ej_uj_3', nombre: 'Daniel Ortiz', telefono: '633 891 024', activo: true },
    { id: 'ej_uj_4', nombre: 'Rebeca Vargas', telefono: '644 312 678', activo: true },
    { id: 'ej_uj_5', nombre: 'Joel Navarro', telefono: '655 740 129', nota: 'Disponible fines de semana', activo: true },
    { id: 'ej_uj_6', nombre: 'Miriam Castro', telefono: '666 195 832', activo: false },
  ];

  const sampleTurnos: TurnoComite[] = [
    {
      id: 'ej_tur_1',
      fecha: hoy,
      tipoCulto: 'Culto de damas Dorcas',
      ujierIds: ['ej_uj_1', 'ej_uj_2'],
      puesto: 'Puerta principal',
      nota: 'Llegar 20 min antes',
    },
    {
      id: 'ej_tur_2',
      fecha: addDaysISO(hoy, 1),
      tipoCulto: 'Culto de escuela dominical',
      ujierIds: ['ej_uj_3', 'ej_uj_4'],
      puesto: 'Bienvenida',
    },
    {
      id: 'ej_tur_3',
      fecha: addDaysISO(hoy, 4),
      tipoCulto: 'Culto de oración y enseñanza',
      ujierIds: ['ej_uj_5', 'ej_uj_1'],
      puesto: 'Pasillo central',
    },
    {
      id: 'ej_tur_4',
      fecha: addDaysISO(hoy, -2),
      tipoCulto: 'Culto de jóvenes',
      ujierIds: ['ej_uj_2', 'ej_uj_5'],
      puesto: 'Puerta principal',
    },
    {
      id: 'ej_tur_5',
      fecha: addDaysISO(hoy, -6),
      tipoCulto: 'Culto de escuela dominical',
      ujierIds: ['ej_uj_3', 'ej_uj_1'],
      puesto: 'Ofrenda',
    },
  ];

  const { sampleRefamPuntos, sampleRefamPersonas, sampleRefamEquipo } = buildSampleRefamData(hoy);

  safeWrite(STORAGE_KEYS.TIPOS_CULTO, DEFAULT_TIPOS_CULTO);
  safeWrite(STORAGE_KEYS.ROTULOS_GRUPOS, DEFAULT_ROTULOS_GRUPOS);
  safeWrite(STORAGE_KEYS.AJUSTES_PANTALLA, DEFAULT_AJUSTES_PANTALLA);
  safeWrite(STORAGE_KEYS.PUESTOS_COMITE, DEFAULT_PUESTOS_COMITE);
  safeWrite(STORAGE_KEYS.REGISTROS, sampleRegistros);
  safeWrite(STORAGE_KEYS.SIMPATIZANTES, sampleSimpatizantes);
  safeWrite(STORAGE_KEYS.TARJETAS_PENDIENTES, sampleTarjetas);
  safeWrite(STORAGE_KEYS.MIEMBROS_COMITE, sampleMiembros);
  safeWrite(STORAGE_KEYS.TURNOS_COMITE, sampleTurnos);
  safeWrite(STORAGE_KEYS.RULETA, DEFAULT_CONFIG_RULETA);
  safeWrite(STORAGE_KEYS.ZONAS_VIZCAYA, DEFAULT_ZONAS_VIZCAYA);
  safeWrite(STORAGE_KEYS.REGLAS_COMITE_EDAD, DEFAULT_REGLAS_COMITE_EDAD);
  safeWrite(STORAGE_KEYS.REFAM_PUNTOS, sampleRefamPuntos);
  safeWrite(STORAGE_KEYS.REFAM_PERSONAS, sampleRefamPersonas);
  safeWrite(STORAGE_KEYS.REFAM_EQUIPO, sampleRefamEquipo);
  safeWrite(STORAGE_KEYS.EJEMPLO_CARGADO, true);
}

function buildSampleRefamData(hoy: string): {
  sampleRefamPuntos: RefamPunto[];
  sampleRefamPersonas: RefamPersona[];
  sampleRefamEquipo: MiembroEvangelismo[];
} {
  const sampleRefamEquipo: MiembroEvangelismo[] = [
    { id: 'ej_ev_1', nombre: 'Mateo Roldán', telefono: '614 280 119', nota: 'Coordinador REFAM', activo: true },
    { id: 'ej_ev_2', nombre: 'Ruth Benítez', telefono: '629 415 308', activo: true },
    { id: 'ej_ev_3', nombre: 'Esteban Salazar', telefono: '641 720 554', activo: true },
    { id: 'ej_ev_4', nombre: 'Abigail Montes', telefono: '653 902 184', activo: true },
    { id: 'ej_ev_5', nombre: 'Lucas Herrera', telefono: '668 134 790', activo: true },
  ];

  const sampleRefamPuntos: RefamPunto[] = [
    {
      id: 'ej_refam_p1',
      nombre: 'Casa Familia Pérez',
      direccion: 'Calle San Vicente 24, 2º Izq.',
      zonaBarrio: 'Barakaldo Centro',
      equipoEvangelismo: ['Mateo Roldán', 'Ruth Benítez', 'Esteban Salazar'],
      diaHora: 'Martes · 7:30 PM',
      estado: 'activa',
      notas: 'Hogar abierto para vecinos del edificio y familiares cercanos.',
      reuniones: [
        {
          id: 'ej_refam_r1',
          fecha: addDaysISO(hoy, -7),
          equipoAsistente: ['Mateo Roldán', 'Ruth Benítez'],
          participantesPresentesIds: ['ej_refam_per1', 'ej_refam_per2'],
          nota: 'Primera reunión familiar con oración y estudio breve.',
        },
        {
          id: 'ej_refam_r2',
          fecha: addDaysISO(hoy, -1),
          equipoAsistente: ['Mateo Roldán', 'Ruth Benítez', 'Esteban Salazar'],
          participantesPresentesIds: ['ej_refam_per1', 'ej_refam_per2', 'ej_refam_per3'],
          nota: 'Asistió nuevo invitado del mismo portal.',
        },
      ],
      creadoEn: new Date(Date.now() - 86400000 * 14).toISOString(),
    },
    {
      id: 'ej_refam_p2',
      nombre: 'Casa Hna. Lucía Gómez',
      direccion: 'Av. Zumalacárregui 18, 4º B',
      zonaBarrio: 'Cruces',
      equipoEvangelismo: ['Abigail Montes', 'Lucas Herrera'],
      diaHora: 'Jueves · 7:00 PM',
      estado: 'activa',
      notas: 'Reunión semanal con familias jóvenes del sector.',
      reuniones: [
        {
          id: 'ej_refam_r3',
          fecha: addDaysISO(hoy, -3),
          equipoAsistente: ['Abigail Montes', 'Lucas Herrera'],
          participantesPresentesIds: ['ej_refam_per4'],
          nota: 'Visita inicial y presentación del grupo.',
        },
      ],
      creadoEn: new Date(Date.now() - 86400000 * 8).toISOString(),
    },
  ];

  const sampleRefamPersonas: RefamPersona[] = [
    {
      id: 'ej_refam_per1',
      puntoRefamId: 'ej_refam_p1',
      nombre: 'Carlos Pérez Navarro',
      telefono: '645 310 218',
      direccion: 'Calle San Vicente 24, 2º Izq.',
      zonaBarrio: 'Barakaldo Centro',
      nota: 'Anfitrión del punto REFAM',
      historialVisitas: [
        {
          id: 'ej_refam_v1',
          fecha: addDaysISO(hoy, -7),
          equipo: ['Mateo Roldán', 'Ruth Benítez'],
          origen: 'grupal',
          reunionId: 'ej_refam_r1',
          nota: 'Primera reunión familiar con oración y estudio breve.',
        },
        {
          id: 'ej_refam_v2',
          fecha: addDaysISO(hoy, -1),
          equipo: ['Mateo Roldán', 'Ruth Benítez', 'Esteban Salazar'],
          origen: 'grupal',
          reunionId: 'ej_refam_r2',
          nota: 'Asistió nuevo invitado del mismo portal.',
        },
      ],
      creadoEn: new Date(Date.now() - 86400000 * 14).toISOString(),
    },
    {
      id: 'ej_refam_per2',
      puntoRefamId: 'ej_refam_p1',
      nombre: 'María Teresa León',
      telefono: '677 812 045',
      direccion: 'Calle San Vicente 24, 3º Dcha.',
      zonaBarrio: 'Barakaldo Centro',
      nota: 'Vecina invitada por la familia Pérez',
      historialVisitas: [
        {
          id: 'ej_refam_v3',
          fecha: addDaysISO(hoy, -7),
          equipo: ['Mateo Roldán', 'Ruth Benítez'],
          origen: 'grupal',
          reunionId: 'ej_refam_r1',
        },
        {
          id: 'ej_refam_v4',
          fecha: addDaysISO(hoy, -1),
          equipo: ['Mateo Roldán', 'Ruth Benítez', 'Esteban Salazar'],
          origen: 'grupal',
          reunionId: 'ej_refam_r2',
        },
      ],
      creadoEn: new Date(Date.now() - 86400000 * 12).toISOString(),
    },
    {
      id: 'ej_refam_per3',
      puntoRefamId: 'ej_refam_p1',
      nombre: 'Javier Ibáñez Cruz',
      telefono: '619 504 882',
      direccion: 'Calle San Vicente 26, Bajo',
      zonaBarrio: 'Barakaldo Centro',
      historialVisitas: [
        {
          id: 'ej_refam_v5',
          fecha: addDaysISO(hoy, -1),
          equipo: ['Mateo Roldán', 'Ruth Benítez', 'Esteban Salazar'],
          origen: 'grupal',
          reunionId: 'ej_refam_r2',
        },
      ],
      creadoEn: new Date(Date.now() - 86400000 * 3).toISOString(),
    },
    {
      id: 'ej_refam_per4',
      puntoRefamId: 'ej_refam_p2',
      nombre: 'Andrea Molina Castro',
      telefono: '688 941 330',
      direccion: 'Av. Zumalacárregui 18, 4º B',
      zonaBarrio: 'Cruces',
      historialVisitas: [
        {
          id: 'ej_refam_v6',
          fecha: addDaysISO(hoy, -3),
          equipo: ['Abigail Montes', 'Lucas Herrera'],
          origen: 'grupal',
          reunionId: 'ej_refam_r3',
        },
      ],
      creadoEn: new Date(Date.now() - 86400000 * 6).toISOString(),
    },
    {
      id: 'ej_refam_per5',
      puntoRefamId: 'ej_refam_p2',
      nombre: 'Roberto Sánchez Vega',
      telefono: '622 419 775',
      direccion: 'Calle Balejo 6, 1º C',
      zonaBarrio: 'Cruces',
      nota: 'Confirmó interés para la próxima reunión',
      historialVisitas: [],
      creadoEn: new Date(Date.now() - 86400000 * 2).toISOString(),
    },
  ];

  return { sampleRefamPuntos, sampleRefamPersonas, sampleRefamEquipo };
}

export function loadAllData() {
  ensureInitialData();
  return {
    registros: safeRead<RegistroAsistencia[]>(STORAGE_KEYS.REGISTROS, []),
    tiposCulto: safeRead<string[]>(STORAGE_KEYS.TIPOS_CULTO, DEFAULT_TIPOS_CULTO),
    rotulosGrupos: safeRead<string[]>(STORAGE_KEYS.ROTULOS_GRUPOS, DEFAULT_ROTULOS_GRUPOS),
    ajustesPantalla: {
      ...DEFAULT_AJUSTES_PANTALLA,
      ...safeRead<Partial<AjustesPantalla>>(STORAGE_KEYS.AJUSTES_PANTALLA, {}),
    },
    simpatizantes: safeRead<Simpatizante[]>(STORAGE_KEYS.SIMPATIZANTES, []),
    tarjetasPendientes: safeRead<TarjetaPendiente[]>(STORAGE_KEYS.TARJETAS_PENDIENTES, []),
    miembrosComite: safeRead<MiembroComite[]>(STORAGE_KEYS.MIEMBROS_COMITE, []),
    turnosComite: safeRead<TurnoComite[]>(STORAGE_KEYS.TURNOS_COMITE, []),
    puestosComite: safeRead<string[]>(STORAGE_KEYS.PUESTOS_COMITE, DEFAULT_PUESTOS_COMITE),
    ruleta: loadRuletaConfig(),
    perfilIglesia: loadPerfilIglesia(),
    zonasVizcaya: loadZonasVizcaya(),
    reglasComiteEdad: loadReglasComiteEdad(),
    refamPuntos: loadRefamPuntos(),
    refamPersonas: loadRefamPersonas(),
    refamEquipo: loadRefamEquipo(),
    ejemploCargado: safeRead<boolean>(STORAGE_KEYS.EJEMPLO_CARGADO, false),
  };
}

export function loadRuletaConfig(): ConfigRuleta {
  const saved = safeRead<Partial<ConfigRuleta> | null>(STORAGE_KEYS.RULETA, null);
  if (!saved || !Array.isArray(saved.listas) || saved.listas.length === 0) {
    return DEFAULT_CONFIG_RULETA;
  }
  const listas = saved.listas.map((l) => ({
    id: l.id || generateId('lista'),
    nombre: l.nombre || 'Lista',
    nombresTexto: typeof l.nombresTexto === 'string' ? l.nombresTexto : '',
    excluidos: Array.isArray(l.excluidos) ? l.excluidos : [],
  }));
  const listaActivaId = listas.some((l) => l.id === saved.listaActivaId)
    ? (saved.listaActivaId as string)
    : listas[0].id;
  return {
    ...DEFAULT_CONFIG_RULETA,
    ...saved,
    listas,
    listaActivaId,
  };
}

export function saveRuletaConfig(config: ConfigRuleta): void {
  safeWrite(STORAGE_KEYS.RULETA, config);
}

export function loadPerfilIglesia(): PerfilIglesia {
  const saved = safeRead<Partial<PerfilIglesia> | null>(STORAGE_KEYS.PERFIL_IGLESIA, null);
  if (!saved || typeof saved !== 'object') {
    return DEFAULT_PERFIL_IGLESIA;
  }
  return {
    esIpue: typeof saved.esIpue === 'boolean' ? saved.esIpue : DEFAULT_PERFIL_IGLESIA.esIpue,
    distrito: typeof saved.distrito === 'string' ? saved.distrito : DEFAULT_PERFIL_IGLESIA.distrito,
    distritoPersonalizado:
      typeof saved.distritoPersonalizado === 'string' ? saved.distritoPersonalizado : '',
    congregacion:
      typeof saved.congregacion === 'string'
        ? saved.congregacion
        : DEFAULT_PERFIL_IGLESIA.congregacion,
    ciudad: typeof saved.ciudad === 'string' ? saved.ciudad : DEFAULT_PERFIL_IGLESIA.ciudad,
    pastor: typeof saved.pastor === 'string' ? saved.pastor : '',
    logoDataUrl:
      typeof saved.logoDataUrl === 'string' ? saved.logoDataUrl : DEFAULT_CHURCH_LOGO_URL,
  };
}

export function savePerfilIglesia(perfil: PerfilIglesia): void {
  safeWrite(STORAGE_KEYS.PERFIL_IGLESIA, perfil);
  broadcastPantallaSync({ type: 'PERFIL_ACTUALIZADO', payload: perfil });
}

export function loadPantallaActual(): RegistroAsistencia | null {
  return safeRead<RegistroAsistencia | null>(STORAGE_KEYS.PANTALLA_ACTUAL, null);
}

export function loadPantallaRuleta(): PantallaRuletaState | null {
  return safeRead<PantallaRuletaState | null>(STORAGE_KEYS.PANTALLA_RULETA, null);
}

export function sendToPantalla(registro: RegistroAsistencia | null): void {
  safeWrite(STORAGE_KEYS.PANTALLA_ACTUAL, registro);
  broadcastPantallaSync({ type: 'PANTALLA_REGISTRO', payload: registro });
  if (registro !== null) {
    safeWrite(STORAGE_KEYS.PANTALLA_RULETA, null);
    broadcastPantallaSync({ type: 'PANTALLA_RULETA', payload: null });
  }
}

export function sendRuletaToPantalla(state: PantallaRuletaState | null): void {
  safeWrite(STORAGE_KEYS.PANTALLA_RULETA, state);
  broadcastPantallaSync({ type: 'PANTALLA_RULETA', payload: state });
}

export function broadcastAjustesPantalla(ajustes: AjustesPantalla): void {
  safeWrite(STORAGE_KEYS.AJUSTES_PANTALLA, ajustes);
  broadcastPantallaSync({ type: 'PANTALLA_AJUSTES', payload: ajustes });
}

export function normalizeModulosRemotos(
  raw: Record<string, unknown> | undefined | null,
  fallback: Record<ModuloRemoto, boolean> = DEFAULT_PERMISOS_MODULOS_REMOTOS
): Record<ModuloRemoto, boolean> {
  const r = raw && typeof raw === 'object' ? raw : {};
  return {
    registro:
      typeof r.registro === 'boolean'
        ? r.registro
        : typeof r.asistencia === 'boolean'
          ? r.asistencia
          : fallback.registro,
    simpatizantes:
      typeof r.simpatizantes === 'boolean'
        ? r.simpatizantes
        : typeof r.visitas === 'boolean'
          ? r.visitas
          : fallback.simpatizantes,
    refam: typeof r.refam === 'boolean' ? r.refam : fallback.refam,
    graficos: typeof r.graficos === 'boolean' ? r.graficos : fallback.graficos,
    ubicacion: typeof r.ubicacion === 'boolean' ? r.ubicacion : fallback.ubicacion,
    turnos: typeof r.turnos === 'boolean' ? r.turnos : fallback.turnos,
    ruleta: typeof r.ruleta === 'boolean' ? r.ruleta : fallback.ruleta,
    usuario: typeof r.usuario === 'boolean' ? r.usuario : fallback.usuario,
  };
}

export function loadConfigConexiones(): ConfigConexiones {
  const saved = safeRead<Partial<ConfigConexiones> | null>(STORAGE_KEYS.CONEXIONES_CONFIG, null);
  if (!saved || typeof saved !== 'object') {
    return DEFAULT_CONFIG_CONEXIONES;
  }
  const puerto =
    typeof saved.puerto === 'number' && Number.isInteger(saved.puerto) && saved.puerto > 0
      ? saved.puerto
      : DEFAULT_CONFIG_CONEXIONES.puerto;

  const sanitizeHostUrl = (raw: unknown, fallback: string): string => {
    if (typeof raw !== 'string' || !raw.trim()) return fallback;
    return raw.trim().replace(/proyectorp\.local/gi, 'iglesia.local');
  };

  const direccionFija = sanitizeHostUrl(
    saved.direccionFija,
    `http://iglesia.local:${puerto}/`
  );
  const direccionIp = sanitizeHostUrl(
    saved.direccionIp,
    `http://192.168.1.21:${puerto}/`
  );

  let derivedLocalName = 'iglesia.local';
  try {
    const u = new URL(direccionFija.includes('://') ? direccionFija : `http://${direccionFija}`);
    if (u.hostname) derivedLocalName = u.hostname;
  } catch {
    derivedLocalName = 'iglesia.local';
  }

  const nombreLocal =
    typeof saved.nombreLocal === 'string' && saved.nombreLocal.trim()
      ? saved.nombreLocal.trim().replace(/proyectorp\.local/gi, 'iglesia.local')
      : derivedLocalName;

  return {
    servidorActivo:
      typeof saved.servidorActivo === 'boolean'
        ? saved.servidorActivo
        : DEFAULT_CONFIG_CONEXIONES.servidorActivo,
    nombreLocal,
    direccionFija,
    direccionIp,
    puerto,
    usarDireccionEnQr: saved.usarDireccionEnQr === 'fija' ? 'fija' : 'ip',
    pedirClave:
      typeof saved.pedirClave === 'boolean'
        ? saved.pedirClave
        : DEFAULT_CONFIG_CONEXIONES.pedirClave,
    clave:
      typeof saved.clave === 'string' && /^\d{4}$/.test(saved.clave)
        ? saved.clave
        : DEFAULT_CONFIG_CONEXIONES.clave,
    esperarPermiso:
      typeof saved.esperarPermiso === 'boolean'
        ? saved.esperarPermiso
        : DEFAULT_CONFIG_CONEXIONES.esperarPermiso,
    permisosPorDefecto: normalizeModulosRemotos(
      saved.permisosPorDefecto as Record<string, unknown> | undefined,
      DEFAULT_PERMISOS_MODULOS_REMOTOS
    ),
    protegerRefamConClave:
      typeof saved.protegerRefamConClave === 'boolean'
        ? saved.protegerRefamConClave
        : DEFAULT_CONFIG_CONEXIONES.protegerRefamConClave,
    claveEvangelismo:
      typeof saved.claveEvangelismo === 'string' && /^\d{4}$/.test(saved.claveEvangelismo)
        ? saved.claveEvangelismo
        : DEFAULT_CONFIG_CONEXIONES.claveEvangelismo,
    accesoPastorTiempoReal:
      typeof saved.accesoPastorTiempoReal === 'boolean'
        ? saved.accesoPastorTiempoReal
        : DEFAULT_CONFIG_CONEXIONES.accesoPastorTiempoReal,
    ultimaIpActualizacion:
      typeof saved.ultimaIpActualizacion === 'string' ? saved.ultimaIpActualizacion : undefined,
  };
}

export function saveConfigConexiones(config: ConfigConexiones): void {
  safeWrite(STORAGE_KEYS.CONEXIONES_CONFIG, config);
  broadcastPantallaSync({ type: 'CONEXIONES_CONFIG', payload: config });
}

export function loadDispositivosConectados(): DispositivoConectado[] {
  const saved = safeRead<unknown>(STORAGE_KEYS.CONEXIONES_DISPOSITIVOS, []);
  if (!Array.isArray(saved)) return [];
  return (saved as Partial<DispositivoConectado>[])
    .filter((d) => d && typeof d.id === 'string' && typeof d.nombre === 'string')
    .map((d) => {
      const rol =
        d.rol === 'evangelismo' || d.rol === 'pastor' || d.rol === 'ujier' ? d.rol : 'ujier';
      const tipo =
        d.tipo === 'tablet' || d.tipo === 'pc' || d.tipo === 'movil' ? d.tipo : 'movil';
      const roleFallback: Record<ModuloRemoto, boolean> =
        rol === 'pastor'
          ? {
              registro: true,
              simpatizantes: true,
              refam: true,
              graficos: true,
              ubicacion: true,
              turnos: true,
              ruleta: true,
              usuario: true,
            }
          : rol === 'evangelismo'
            ? {
                ...DEFAULT_PERMISOS_MODULOS_REMOTOS,
                refam: true,
              }
            : DEFAULT_PERMISOS_MODULOS_REMOTOS;
      return {
        id: d.id!,
        nombre: d.nombre!,
        tipo,
        rol,
        estado:
          d.estado === 'permitido' || d.estado === 'bloqueado' || d.estado === 'pendiente'
            ? d.estado
            : 'pendiente',
        conectado: Boolean(d.conectado),
        modulos: normalizeModulosRemotos(
          d.modulos as Record<string, unknown> | undefined,
          roleFallback
        ),
        ultimaActividad:
          typeof d.ultimaActividad === 'string' ? d.ultimaActividad : new Date().toISOString(),
      };
    });
}

export function saveDispositivosConectados(list: DispositivoConectado[]): void {
  safeWrite(STORAGE_KEYS.CONEXIONES_DISPOSITIVOS, list);
  broadcastPantallaSync({ type: 'CONEXIONES_DISPOSITIVOS', payload: list });
}

export function loadZonasVizcaya(): ZonaVizcaya[] {
  const saved = safeRead<unknown>(STORAGE_KEYS.ZONAS_VIZCAYA, null);
  if (saved === null || !Array.isArray(saved)) {
    return DEFAULT_ZONAS_VIZCAYA;
  }
  return (saved as Partial<ZonaVizcaya>[])
    .filter((z) => z && typeof z.nombre === 'string' && z.nombre.trim().length > 0)
    .map((z, idx) => ({
      id: typeof z.id === 'string' && z.id.trim() ? z.id : generateId(`zona_${idx}`),
      nombre: z.nombre!.trim(),
      municipios: Array.isArray(z.municipios)
        ? z.municipios.filter((m): m is string => typeof m === 'string' && m.trim().length > 0)
        : [],
      color:
        typeof z.color === 'string' && z.color.trim()
          ? z.color.trim()
          : ZONE_COLOR_PALETTE[idx % ZONE_COLOR_PALETTE.length],
    }));
}

export function saveZonasVizcaya(zonas: ZonaVizcaya[]): void {
  safeWrite(STORAGE_KEYS.ZONAS_VIZCAYA, zonas);
  broadcastPantallaSync({ type: 'ZONAS_ACTUALIZADAS', payload: zonas });
}

export function loadReglasComiteEdad(): ReglaComiteEdad[] {
  const saved = safeRead<unknown>(STORAGE_KEYS.REGLAS_COMITE_EDAD, null);
  if (saved === null || !Array.isArray(saved)) {
    return DEFAULT_REGLAS_COMITE_EDAD;
  }
  return (saved as Partial<ReglaComiteEdad>[])
    .filter((r) => r && typeof r.nombre === 'string' && r.nombre.trim().length > 0)
    .map((r, idx) => {
      const min =
        typeof r.edadMin === 'number' && Number.isFinite(r.edadMin) && r.edadMin >= 0
          ? Math.floor(r.edadMin)
          : 0;
      const maxRaw =
        typeof r.edadMax === 'number' && Number.isFinite(r.edadMax) && r.edadMax >= min
          ? Math.floor(r.edadMax)
          : min;
      return {
        id: typeof r.id === 'string' && r.id.trim() ? r.id : generateId(`comite_${idx}`),
        nombre: r.nombre!.trim(),
        edadMin: min,
        edadMax: maxRaw,
        sexo:
          r.sexo === 'femenino' || r.sexo === 'masculino' ? r.sexo : 'todos',
        color:
          typeof r.color === 'string' && r.color.trim()
            ? r.color.trim()
            : COMMITTEE_COLOR_PALETTE[idx % COMMITTEE_COLOR_PALETTE.length],
      };
    });
}

export function saveReglasComiteEdad(reglas: ReglaComiteEdad[]): void {
  safeWrite(STORAGE_KEYS.REGLAS_COMITE_EDAD, reglas);
  broadcastPantallaSync({ type: 'REGLAS_COMITE_ACTUALIZADAS', payload: reglas });
}

export function loadRefamPuntos(): RefamPunto[] {
  const saved = safeRead<unknown>(STORAGE_KEYS.REFAM_PUNTOS, []);
  if (!Array.isArray(saved)) return [];
  return (saved as Partial<RefamPunto>[])
    .filter((p) => p && typeof p.nombre === 'string' && p.nombre.trim().length > 0)
    .map((p, idx) => ({
      id: typeof p.id === 'string' && p.id.trim() ? p.id : generateId(`refam_p_${idx}`),
      nombre: p.nombre!.trim(),
      direccion: typeof p.direccion === 'string' ? p.direccion.trim() : '',
      zonaBarrio: typeof p.zonaBarrio === 'string' ? p.zonaBarrio.trim() : '',
      equipoEvangelismo: Array.isArray(p.equipoEvangelismo)
        ? p.equipoEvangelismo.filter((m): m is string => typeof m === 'string' && m.trim().length > 0)
        : [],
      diaHora: typeof p.diaHora === 'string' ? p.diaHora.trim() : '',
      estado: p.estado === 'pausada' ? 'pausada' : 'activa',
      notas: typeof p.notas === 'string' ? p.notas : '',
      reuniones: Array.isArray(p.reuniones)
        ? p.reuniones.map((r, rIdx) => ({
            id: typeof r.id === 'string' && r.id.trim() ? r.id : generateId(`refam_r_${rIdx}`),
            fecha: typeof r.fecha === 'string' ? r.fecha : getTodayMadridISO(),
            equipoAsistente: Array.isArray(r.equipoAsistente)
              ? r.equipoAsistente.filter((m): m is string => typeof m === 'string' && m.trim().length > 0)
              : [],
            participantesPresentesIds: Array.isArray(r.participantesPresentesIds)
              ? r.participantesPresentesIds.filter((id): id is string => typeof id === 'string')
              : [],
            nota: typeof r.nota === 'string' ? r.nota : '',
          }))
        : [],
      creadoEn: typeof p.creadoEn === 'string' ? p.creadoEn : new Date().toISOString(),
    }));
}

export function saveRefamPuntos(puntos: RefamPunto[]): void {
  safeWrite(STORAGE_KEYS.REFAM_PUNTOS, puntos);
  broadcastPantallaSync({ type: 'REFAM_PUNTOS_ACTUALIZADOS', payload: puntos });
}

export function loadRefamPersonas(): RefamPersona[] {
  const saved = safeRead<unknown>(STORAGE_KEYS.REFAM_PERSONAS, []);
  if (!Array.isArray(saved)) return [];
  return (saved as Partial<RefamPersona>[])
    .filter((p) => p && typeof p.nombre === 'string' && p.nombre.trim().length > 0)
    .map((p, idx) => ({
      id: typeof p.id === 'string' && p.id.trim() ? p.id : generateId(`refam_per_${idx}`),
      puntoRefamId: typeof p.puntoRefamId === 'string' ? p.puntoRefamId : '',
      nombre: p.nombre!.trim(),
      telefono: typeof p.telefono === 'string' ? p.telefono.trim() : '',
      direccion: typeof p.direccion === 'string' ? p.direccion.trim() : '',
      zonaBarrio: typeof p.zonaBarrio === 'string' ? p.zonaBarrio.trim() : '',
      nota: typeof p.nota === 'string' ? p.nota : '',
      historialVisitas: Array.isArray(p.historialVisitas)
        ? p.historialVisitas.map((v, vIdx) => ({
            id: typeof v.id === 'string' && v.id.trim() ? v.id : generateId(`refam_v_${vIdx}`),
            fecha: typeof v.fecha === 'string' ? v.fecha : getTodayMadridISO(),
            equipo: Array.isArray(v.equipo)
              ? v.equipo.filter((m): m is string => typeof m === 'string' && m.trim().length > 0)
              : [],
            origen: v.origen === 'individual' ? 'individual' : 'grupal',
            reunionId: typeof v.reunionId === 'string' ? v.reunionId : undefined,
            nota: typeof v.nota === 'string' ? v.nota : '',
          }))
        : [],
      creadoEn: typeof p.creadoEn === 'string' ? p.creadoEn : new Date().toISOString(),
    }));
}

export function saveRefamPersonas(personas: RefamPersona[]): void {
  safeWrite(STORAGE_KEYS.REFAM_PERSONAS, personas);
  broadcastPantallaSync({ type: 'REFAM_PERSONAS_ACTUALIZADAS', payload: personas });
}

export function loadRefamEquipo(): MiembroEvangelismo[] {
  const saved = safeRead<unknown>(STORAGE_KEYS.REFAM_EQUIPO, []);
  if (!Array.isArray(saved)) return [];
  return (saved as Partial<MiembroEvangelismo>[])
    .filter((m) => m && typeof m.nombre === 'string' && m.nombre.trim().length > 0)
    .map((m, idx) => ({
      id: typeof m.id === 'string' && m.id.trim() ? m.id : generateId(`ev_m_${idx}`),
      nombre: m.nombre!.trim(),
      telefono: typeof m.telefono === 'string' ? m.telefono.trim() : '',
      nota: typeof m.nota === 'string' ? m.nota.trim() : '',
      activo: typeof m.activo === 'boolean' ? m.activo : true,
    }));
}

export function saveRefamEquipo(equipo: MiembroEvangelismo[]): void {
  safeWrite(STORAGE_KEYS.REFAM_EQUIPO, equipo);
  broadcastPantallaSync({ type: 'REFAM_EQUIPO_ACTUALIZADO', payload: equipo });
}

export type PantallaSyncMessage =
  | { type: 'PANTALLA_REGISTRO'; payload: RegistroAsistencia | null }
  | { type: 'PANTALLA_AJUSTES'; payload: AjustesPantalla }
  | { type: 'PANTALLA_RULETA'; payload: PantallaRuletaState | null }
  | { type: 'TARJETAS_ACTUALIZADAS'; payload: TarjetaPendiente[] }
  | { type: 'SIMPATIZANTES_ACTUALIZADOS'; payload: Simpatizante[] }
  | { type: 'ZONAS_ACTUALIZADAS'; payload: ZonaVizcaya[] }
  | { type: 'REGLAS_COMITE_ACTUALIZADAS'; payload: ReglaComiteEdad[] }
  | { type: 'REFAM_PUNTOS_ACTUALIZADOS'; payload: RefamPunto[] }
  | { type: 'REFAM_PERSONAS_ACTUALIZADAS'; payload: RefamPersona[] }
  | { type: 'REFAM_EQUIPO_ACTUALIZADO'; payload: MiembroEvangelismo[] }
  | { type: 'REGISTROS_ACTUALIZADOS'; payload: RegistroAsistencia[] }
  | { type: 'PERFIL_ACTUALIZADO'; payload: PerfilIglesia }
  | { type: 'CONEXIONES_CONFIG'; payload: ConfigConexiones }
  | { type: 'CONEXIONES_DISPOSITIVOS'; payload: DispositivoConectado[] };

export function broadcastPantallaSync(message: PantallaSyncMessage): void {
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(PANTALLA_CHANNEL_NAME);
      ch.postMessage(message);
      ch.close();
    }
  } catch {
    // BroadcastChannel unavailable in restricted contexts
  }
}

export function buildCopiaJSON(): string {
  const data = loadAllData();
  const backup: CopiaSeguridad = {
    version: 1,
    exportadoEn: new Date().toISOString(),
    registros: data.registros,
    tiposCulto: data.tiposCulto,
    rotulosGrupos: data.rotulosGrupos,
    simpatizantes: data.simpatizantes,
    tarjetasPendientes: data.tarjetasPendientes,
    miembrosComite: data.miembrosComite,
    turnosComite: data.turnosComite,
    puestosComite: data.puestosComite,
    ruleta: data.ruleta,
    perfilIglesia: data.perfilIglesia,
    zonasVizcaya: data.zonasVizcaya,
    reglasComiteEdad: data.reglasComiteEdad,
    refamPuntos: data.refamPuntos,
    refamPersonas: data.refamPersonas,
    refamEquipo: data.refamEquipo,
  };
  return JSON.stringify(backup, null, 2);
}

export function validateAndImportCopia(rawJson: string): CopiaSeguridad {
  const parsed = JSON.parse(rawJson) as Partial<CopiaSeguridad>;
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('El archivo no tiene un formato JSON válido.');
  }
  if (!Array.isArray(parsed.registros) && !Array.isArray(parsed.simpatizantes) && !Array.isArray(parsed.turnosComite)) {
    throw new Error('El archivo no parece ser una copia válida de la iglesia.');
  }

  const importedRuleta =
    parsed.ruleta && Array.isArray(parsed.ruleta.listas) && parsed.ruleta.listas.length > 0
      ? {
          ...DEFAULT_CONFIG_RULETA,
          ...parsed.ruleta,
        }
      : loadRuletaConfig();

  const importedPerfil: PerfilIglesia =
    parsed.perfilIglesia && typeof parsed.perfilIglesia === 'object'
      ? {
          ...DEFAULT_PERFIL_IGLESIA,
          ...parsed.perfilIglesia,
        }
      : loadPerfilIglesia();

  const importedZonas: ZonaVizcaya[] =
    Array.isArray(parsed.zonasVizcaya) && parsed.zonasVizcaya.length > 0
      ? parsed.zonasVizcaya
      : loadZonasVizcaya();

  const importedReglasComite: ReglaComiteEdad[] =
    Array.isArray(parsed.reglasComiteEdad)
      ? parsed.reglasComiteEdad
      : loadReglasComiteEdad();

  const importedRefamPuntos: RefamPunto[] =
    Array.isArray(parsed.refamPuntos) ? parsed.refamPuntos : loadRefamPuntos();

  const importedRefamPersonas: RefamPersona[] =
    Array.isArray(parsed.refamPersonas) ? parsed.refamPersonas : loadRefamPersonas();

  const importedRefamEquipo: MiembroEvangelismo[] =
    Array.isArray(parsed.refamEquipo) ? parsed.refamEquipo : loadRefamEquipo();

  const next: CopiaSeguridad = {
    version: 1,
    exportadoEn: parsed.exportadoEn || new Date().toISOString(),
    registros: Array.isArray(parsed.registros) ? parsed.registros : [],
    tiposCulto: Array.isArray(parsed.tiposCulto) && parsed.tiposCulto.length > 0 ? parsed.tiposCulto : DEFAULT_TIPOS_CULTO,
    rotulosGrupos: Array.isArray(parsed.rotulosGrupos) && parsed.rotulosGrupos.length > 0 ? parsed.rotulosGrupos : DEFAULT_ROTULOS_GRUPOS,
    simpatizantes: Array.isArray(parsed.simpatizantes) ? parsed.simpatizantes : [],
    tarjetasPendientes: Array.isArray(parsed.tarjetasPendientes) ? parsed.tarjetasPendientes : [],
    miembrosComite: Array.isArray(parsed.miembrosComite) ? parsed.miembrosComite : [],
    turnosComite: Array.isArray(parsed.turnosComite) ? parsed.turnosComite : [],
    puestosComite: Array.isArray(parsed.puestosComite) && parsed.puestosComite.length > 0 ? parsed.puestosComite : DEFAULT_PUESTOS_COMITE,
    ruleta: importedRuleta,
    perfilIglesia: importedPerfil,
    zonasVizcaya: importedZonas,
    reglasComiteEdad: importedReglasComite,
    refamPuntos: importedRefamPuntos,
    refamPersonas: importedRefamPersonas,
    refamEquipo: importedRefamEquipo,
  };

  safeWrite(STORAGE_KEYS.REGISTROS, next.registros);
  safeWrite(STORAGE_KEYS.TIPOS_CULTO, next.tiposCulto);
  safeWrite(STORAGE_KEYS.ROTULOS_GRUPOS, next.rotulosGrupos);
  safeWrite(STORAGE_KEYS.SIMPATIZANTES, next.simpatizantes);
  safeWrite(STORAGE_KEYS.TARJETAS_PENDIENTES, next.tarjetasPendientes);
  safeWrite(STORAGE_KEYS.MIEMBROS_COMITE, next.miembrosComite);
  safeWrite(STORAGE_KEYS.TURNOS_COMITE, next.turnosComite);
  safeWrite(STORAGE_KEYS.PUESTOS_COMITE, next.puestosComite);
  safeWrite(STORAGE_KEYS.RULETA, importedRuleta);
  safeWrite(STORAGE_KEYS.PERFIL_IGLESIA, importedPerfil);
  safeWrite(STORAGE_KEYS.ZONAS_VIZCAYA, importedZonas);
  safeWrite(STORAGE_KEYS.REGLAS_COMITE_EDAD, importedReglasComite);
  safeWrite(STORAGE_KEYS.REFAM_PUNTOS, importedRefamPuntos);
  safeWrite(STORAGE_KEYS.REFAM_PERSONAS, importedRefamPersonas);
  safeWrite(STORAGE_KEYS.REFAM_EQUIPO, importedRefamEquipo);
  safeWrite(STORAGE_KEYS.EJEMPLO_CARGADO, false);

  return next;
}

interface SaveFilePickerHandle {
  createWritable: () => Promise<{
    write: (data: Blob | string) => Promise<void>;
    close: () => Promise<void>;
  }>;
}

interface OpenFilePickerHandle {
  getFile: () => Promise<File>;
}

interface WindowWithFilePickers extends Window {
  showSaveFilePicker?: (options?: {
    suggestedName?: string;
    types?: Array<{
      description?: string;
      accept: Record<string, string[]>;
    }>;
  }) => Promise<SaveFilePickerHandle>;
  showOpenFilePicker?: (options?: {
    multiple?: boolean;
    types?: Array<{
      description?: string;
      accept: Record<string, string[]>;
    }>;
  }) => Promise<OpenFilePickerHandle[]>;
}

export async function saveJsonWithPicker(
  json: string,
  suggestedName: string
): Promise<'saved' | 'cancelled'> {
  const win = window as WindowWithFilePickers;
  if (typeof win.showSaveFilePicker === 'function') {
    try {
      const handle = await win.showSaveFilePicker({
        suggestedName,
        types: [
          {
            description: 'Archivo JSON',
            accept: { 'application/json': ['.json'] },
          },
        ],
      });
      const writable = await handle.createWritable();
      await writable.write(new Blob([json], { type: 'application/json' }));
      await writable.close();
      return 'saved';
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return 'cancelled';
      }
      // Fall back to standard download if picker is blocked by iframe/permissions
    }
  }

  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = suggestedName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'saved';
}

export async function openJsonWithPicker(): Promise<{ name: string; content: string } | null> {
  const win = window as WindowWithFilePickers;
  if (typeof win.showOpenFilePicker === 'function') {
    try {
      const handles = await win.showOpenFilePicker({
        multiple: false,
        types: [
          {
            description: 'Archivo JSON',
            accept: { 'application/json': ['.json'] },
          },
        ],
      });
      const first = handles[0];
      if (!first) return null;
      const file = await first.getFile();
      const content = await file.text();
      return { name: file.name, content };
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return null;
      }
      // Fall back to hidden <input type="file">
    }
  }

  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.style.display = 'none';
    let settled = false;

    const cleanup = () => {
      if (input.parentNode) {
        input.parentNode.removeChild(input);
      }
    };

    input.addEventListener('change', async () => {
      if (settled) return;
      settled = true;
      const file = input.files?.[0];
      cleanup();
      if (!file) {
        resolve(null);
        return;
      }
      try {
        const content = await file.text();
        resolve({ name: file.name, content });
      } catch {
        resolve(null);
      }
    });

    input.addEventListener('cancel', () => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(null);
    });

    document.body.appendChild(input);
    input.click();
  });
}
