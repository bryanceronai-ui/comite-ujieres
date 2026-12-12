export type VistaActiva =
  | 'inicio'
  | 'registro'
  | 'graficos'
  | 'simpatizantes'
  | 'turnos'
  | 'ruleta'
  | 'conexiones'
  | 'ubicacion'
  | 'refam'
  | 'movil'
  | 'usuario'
  | 'ajustes';

export type ModoRegistro = 'simple' | 'grupos';

export interface RegistroAsistencia {
  id: string;
  fecha: string; // YYYY-MM-DD
  modo: ModoRegistro;
  total: number;
  grupos?: Record<string, number>;
  tipoCulto: string;
  nota?: string;
  creadoEn: string;
}

export type ModoPantallaGrupos = 'cada-grupo' | 'solo-total';
export type AcompanarCulto = 'ninguno' | 'linea-superior' | 'guiones' | 'marco-sutil';

export interface AjustesPantalla {
  modoGrupos: ModoPantallaGrupos;
  tamanoTexto: number; // 50 - 110 (%)
  colorTotal: string;
  colorCulto: string;
  letraCulto: string;
  cursivaCulto: boolean;
  acompanarCon: AcompanarCulto;
  distanciaInferior: number; // px
}

export type CategoriaPersona = 'hermanos' | 'amigos' | 'visitas';
export type SexoPersona = 'masculino' | 'femenino';

export interface ReglaComiteEdad {
  id: string;
  nombre: string;
  edadMin: number;
  edadMax: number;
  sexo?: SexoPersona | 'todos';
  color?: string;
}

export interface ZonaVizcaya {
  id: string;
  nombre: string;
  municipios: string[];
  color?: string;
}

export type ZonaSector = ZonaVizcaya;

export interface VisitaAmigoRegistro {
  fecha: string; // YYYY-MM-DD
  tipoCulto?: string;
}

export interface Simpatizante {
  id: string;
  nombre: string;
  direccion: string;
  piso?: string;
  puerta?: string;
  telefono: string;
  nota?: string;
  visitas: number;
  ultimaVisita: string; // YYYY-MM-DD
  historialVisitas?: VisitaAmigoRegistro[];
  fechaCumpleanos?: string; // YYYY-MM-DD
  sexo?: SexoPersona;
  comiteManualId?: string;
  categoria?: CategoriaPersona;
  zonaId?: string;
  municipio?: string;
  referencia?: string;
  lat?: number;
  lng?: number;
}

export interface TarjetaPendiente {
  id: string;
  nombre: string;
  direccion: string;
  piso?: string;
  puerta?: string;
  telefono: string;
  nota?: string;
  fecha: string; // YYYY-MM-DD
  creadoEn: string;
  fechaCumpleanos?: string; // YYYY-MM-DD
  sexo?: SexoPersona;
  categoria?: CategoriaPersona;
  zonaId?: string;
  municipio?: string;
  referencia?: string;
  lat?: number;
  lng?: number;
}

export interface MiembroComite {
  id: string;
  nombre: string;
  telefono?: string;
  nota?: string;
  activo: boolean;
}

export type PuestoComite = 'Puerta principal' | 'Salón';

export interface TurnoComite {
  id: string;
  fecha: string; // YYYY-MM-DD
  tipoCulto: string;
  ujierIds: string[];
  puesto?: string;
  puestosPorUjier?: Record<string, string>;
  nota?: string;
}

export type FondoRuleta = 'fiesta' | 'feria' | 'estrellas' | 'globos' | 'personalizado';
export type SonidoRuleta = 'clasico' | 'campana' | 'suave' | 'silencio';

export interface FondoRuletaPersonalizado {
  tipo: 'color' | 'imagen';
  valor: string; // hex color or data URL
}

export interface ListaRuleta {
  id: string;
  nombre: string;
  nombresTexto: string;
  excluidos: string[];
}

export interface ConfigRuleta {
  listas: ListaRuleta[];
  listaActivaId: string;
  tituloPantalla: string;
  fondo: FondoRuleta;
  fondoPersonalizado?: FondoRuletaPersonalizado;
  sonido: SonidoRuleta;
  confeti: boolean;
  sinRepetir: boolean;
}

export interface SpinRuletaPayload {
  id: string;
  startAngle: number;
  targetAngle: number;
  winner: string;
  durationMs: number;
}

export interface PantallaRuletaState {
  activa: boolean;
  titulo: string;
  nombres: string[];
  fondo: FondoRuleta;
  fondoPersonalizado?: FondoRuletaPersonalizado;
  sonido: SonidoRuleta;
  confeti: boolean;
  anguloActual: number;
  ultimoGanador?: string | null;
  spin?: SpinRuletaPayload | null;
}

export type AppFontId =
  | 'inter'
  | 'roboto'
  | 'poppins'
  | 'open-sans'
  | 'montserrat'
  | 'lato';

export interface AparienciaConfig {
  fontId: AppFontId;
  fontScale: number; // 90, 100, 110, 120
}

export interface CopiaSeguridad {
  version: number;
  exportadoEn: string;
  registros: RegistroAsistencia[];
  tiposCulto: string[];
  rotulosGrupos: string[];
  ajustesPantalla?: AjustesPantalla;
  simpatizantes: Simpatizante[];
  tarjetasPendientes: TarjetaPendiente[];
  miembrosComite: MiembroComite[];
  turnosComite: TurnoComite[];
  puestosComite?: string[];
  ruleta?: ConfigRuleta;
  perfilIglesia?: PerfilIglesia;
  zonasVizcaya?: ZonaVizcaya[];
  reglasComiteEdad?: ReglaComiteEdad[];
  refamPuntos?: RefamPunto[];
  refamPersonas?: RefamPersona[];
  refamEquipo?: MiembroEvangelismo[];
}

export type RefamEstadoPunto = 'activa' | 'pausada';

export interface RefamReunionPunto {
  id: string;
  fecha: string; // YYYY-MM-DD
  equipoAsistente: string[];
  participantesPresentesIds: string[];
  nota?: string;
}

export interface RefamPunto {
  id: string;
  nombre: string;
  direccion: string;
  zonaBarrio: string;
  equipoEvangelismo: string[];
  diaHora: string;
  estado: RefamEstadoPunto;
  notas?: string;
  reuniones: RefamReunionPunto[];
  creadoEn: string;
}

export interface RefamVisitaRegistro {
  id: string;
  fecha: string; // YYYY-MM-DD
  equipo: string[];
  origen: 'grupal' | 'individual';
  reunionId?: string;
  nota?: string;
}

export interface MiembroEvangelismo {
  id: string;
  nombre: string;
  telefono?: string;
  nota?: string;
  activo: boolean;
}

export interface RefamPersona {
  id: string;
  puntoRefamId: string;
  nombre: string;
  telefono: string;
  direccion?: string;
  zonaBarrio?: string;
  nota?: string;
  historialVisitas: RefamVisitaRegistro[];
  creadoEn: string;
}

export interface PerfilIglesia {
  esIpue: boolean;
  distrito: string;
  distritoPersonalizado?: string;
  congregacion: string;
  ciudad: string;
  pastor: string;
  logoDataUrl: string;
}

export type ModuloRemoto =
  | 'registro'
  | 'simpatizantes'
  | 'refam'
  | 'graficos'
  | 'ubicacion'
  | 'turnos'
  | 'ruleta'
  | 'usuario';

export type RolDispositivoRemoto = 'ujier' | 'evangelismo' | 'pastor';

export interface DispositivoConectado {
  id: string;
  nombre: string;
  tipo: 'movil' | 'tablet' | 'pc';
  rol?: RolDispositivoRemoto;
  estado: 'pendiente' | 'permitido' | 'bloqueado';
  conectado: boolean;
  modulos: Record<ModuloRemoto, boolean>;
  ultimaActividad: string;
}

export interface ConfigConexiones {
  servidorActivo?: boolean;
  nombreLocal?: string;
  direccionFija: string;
  direccionIp: string;
  puerto: number;
  usarDireccionEnQr: 'fija' | 'ip';
  pedirClave: boolean;
  clave: string;
  esperarPermiso: boolean;
  permisosPorDefecto?: Record<ModuloRemoto, boolean>;
  protegerRefamConClave?: boolean;
  claveEvangelismo?: string;
  accesoPastorTiempoReal?: boolean;
  ultimaIpActualizacion?: string;
}
