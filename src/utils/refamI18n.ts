import { AppLanguage } from './i18n';

export interface RefamDictionary {
  moduleTitle: string;
  moduleSubtitle: string;
  exportPdf: string;
  pdfExportedNotice: string;
  // KPIs
  kpiActivePoints: string;
  kpiOfTotal: string;
  kpiMonthMeetings: string;
  kpiInHousesPrefix: string;
  houseWordSingular: string;
  houseWordPlural: string;
  kpiLinkedPeople: string;
  kpiVisitedVsPending: string;
  kpiVisitedLabel: string;
  kpiPendingLabel: string;
  kpiMonthActivity: string;
  kpiGroupMeetingsShort: string;
  kpiIndividualVisitsShort: string;
  // Tabs
  tabPoints: string;
  tabPeople: string;
  // Tab A - Points
  newPointBtn: string;
  editPointTitle: string;
  newPointTitle: string;
  searchPointPlaceholder: string;
  filterStatusAll: string;
  filterStatusActive: string;
  filterStatusPaused: string;
  statusActive: string;
  statusPaused: string;
  participantsCountSingular: string;
  participantsCountPlural: string;
  meetingsCountSingular: string;
  meetingsCountPlural: string;
  lastMeetingLabel: string;
  noMeetingsYet: string;
  evangelismTeamLabel: string;
  noTeamAssigned: string;
  registerGroupMeetingBtn: string;
  viewPointPeopleBtn: string;
  addPointPeopleBtn: string;
  viewAddPointPeopleBtn: string;
  backToPointsBtn: string;
  houseDedicatedSubtitle: string;
  kpiHouseParticipants: string;
  kpiHouseMeetings: string;
  kpiHouseLastMeeting: string;
  housePeopleHeading: string;
  viewPointMeetingsBtn: string;
  emptyPointsTitle: string;
  emptyPointsDesc: string;
  // Point Modal fields
  pointNameLabel: string;
  pointNamePlaceholder: string;
  pointAddressLabel: string;
  pointAddressPlaceholder: string;
  pointZoneLabel: string;
  pointZonePlaceholder: string;
  pointDayTimeLabel: string;
  pointDayTimePlaceholder: string;
  pointStatusLabel: string;
  pointTeamLabel: string;
  pointTeamPlaceholder: string;
  pointTeamAddBtn: string;
  pointTeamSuggestions: string;
  pointTeamHint: string;
  noEvangelismSuggestionsHint: string;
  manageEvangelismCommitteeLink: string;
  pointNotesLabel: string;
  pointNotesPlaceholder: string;
  pointNameRequired: string;
  pointAddressRequired: string;
  deletePointTitle: string;
  deletePointMsg: string;
  // Evangelism Committee Modal (separate from Ushers)
  evangelismCommitteeBtn: string;
  evangelismCommitteeTitle: string;
  evangelismCommitteeSubtitle: string;
  evangelismMemberNameLabel: string;
  evangelismMemberNamePlaceholder: string;
  evangelismMemberPhoneLabel: string;
  evangelismMemberPhonePlaceholder: string;
  evangelismMemberNoteLabel: string;
  evangelismMemberNotePlaceholder: string;
  evangelismMemberActiveLabel: string;
  evangelismMemberAddBtn: string;
  evangelismMemberSaveBtn: string;
  evangelismMemberNameRequired: string;
  evangelismMemberDuplicateError: string;
  evangelismMemberEmptyTitle: string;
  evangelismMemberEmptyDesc: string;
  evangelismActiveBadge: string;
  evangelismInactiveBadge: string;
  // Group Meeting Modal
  groupMeetingTitle: string;
  groupMeetingDateLabel: string;
  groupMeetingTeamLabel: string;
  groupMeetingExtraMemberPlaceholder: string;
  groupMeetingParticipantsLabel: string;
  selectAll: string;
  selectNone: string;
  noParticipantsInPoint: string;
  addParticipantNowBtn: string;
  groupMeetingNoteLabel: string;
  groupMeetingNotePlaceholder: string;
  saveGroupMeetingBtn: string;
  groupMeetingSavedNotice: string;
  pointMeetingsHistoryTitle: string;
  deleteMeetingBtn: string;
  meetingGroupBadge: string;
  visitIndividualBadge: string;
  // Tab B - People
  addPersonBtn: string;
  editPersonTitle: string;
  newPersonTitle: string;
  filterAll: string;
  filterUnvisited: string;
  filterVisited: string;
  filterByPoint: string;
  allPointsOption: string;
  filterByZone: string;
  allZonesOption: string;
  searchPersonPlaceholder: string;
  colNameContact: string;
  colPointTeam: string;
  colVisits: string;
  colActions: string;
  badgeUnvisited: string;
  badgeVisitedPrefix: string;
  lastVisitShort: string;
  quickAddVisitTitle: string;
  openVisitHistoryTitle: string;
  emptyPeopleTitle: string;
  emptyPeopleDesc: string;
  activeHouseFilterPrefix: string;
  viewAllHousesBtn: string;
  emptyHousePeoplePrefix: string;
  emptyHousePeopleSuffix: string;
  emptyHousePeopleDesc: string;
  addPersonDirectBtn: string;
  clearFiltersBtn: string;
  // Person Modal fields
  personPointLabel: string;
  personPointRequired: string;
  personNameLabel: string;
  personNamePlaceholder: string;
  personNameRequired: string;
  personPhoneLabel: string;
  personPhonePlaceholder: string;
  personAddressLabel: string;
  personAddressPlaceholder: string;
  personZoneLabel: string;
  personZonePlaceholder: string;
  personNoteLabel: string;
  personNotePlaceholder: string;
  saveAndAddAnotherBtn: string;
  savedAddAnotherNotice: string;
  deletePersonTitle: string;
  deletePersonMsg: string;
  // Visit History Modal
  visitHistoryTitle: string;
  visitHistoryTotalLabel: string;
  addManualVisitHeading: string;
  editVisitHeading: string;
  visitDateLabel: string;
  visitTeamLabel: string;
  visitNoteLabel: string;
  visitNotePlaceholder: string;
  saveVisitBtn: string;
  addVisitBtn: string;
  noVisitsRecordedYet: string;
  deleteVisitConfirmTitle: string;
  deleteVisitConfirmMsg: string;
  // PDF strings
  pdfTitlePrefix: string;
  pdfSubtitle: string;
  pdfDateLabel: string;
  pdfPointsSection: string;
  pdfPeopleSection: string;
  pdfColPoint: string;
  pdfColAddressZone: string;
  pdfColDayTime: string;
  pdfColTeam: string;
  pdfColParticipants: string;
  pdfColMeetings: string;
  pdfColStatus: string;
  pdfColPerson: string;
  pdfColPhone: string;
  pdfColVisits: string;
  pdfColLastVisit: string;
  pdfPageWord: string;
  pdfOfWord: string;
}

const ES_REFAM: RefamDictionary = {
  moduleTitle: 'REFAM · Reuniones Familiares de Amistad',
  moduleSubtitle:
    'Control operativo de hogares anfitriones, equipos de evangelismo, participantes y registro acumulable de reuniones y visitas.',
  exportPdf: 'Exportar PDF',
  pdfExportedNotice: 'Reporte PDF operativo REFAM descargado',

  kpiActivePoints: 'Casas activas',
  kpiOfTotal: 'de',
  kpiMonthMeetings: 'Reuniones del mes',
  kpiInHousesPrefix: 'en',
  houseWordSingular: 'casa',
  houseWordPlural: 'casas',
  kpiLinkedPeople: 'Personas vinculadas',
  kpiVisitedVsPending: 'Visitados vs. pendientes',
  kpiVisitedLabel: 'visitadas',
  kpiPendingLabel: 'pendientes',
  kpiMonthActivity: 'Reuniones / visitas del mes',
  kpiGroupMeetingsShort: 'grupales',
  kpiIndividualVisitsShort: 'individuales',

  tabPoints: 'Casas / Puntos REFAM',
  tabPeople: 'Personas y Control de Visitas REFAM',

  newPointBtn: 'Nueva casa / punto REFAM',
  editPointTitle: 'Editar casa / punto REFAM',
  newPointTitle: 'Nueva casa / punto REFAM',
  searchPointPlaceholder: 'Buscar casa, dirección, zona o hermano del equipo...',
  filterStatusAll: 'Todas',
  filterStatusActive: 'Activas',
  filterStatusPaused: 'Pausadas',
  statusActive: 'Activa',
  statusPaused: 'Pausada',
  participantsCountSingular: 'participante',
  participantsCountPlural: 'participantes',
  meetingsCountSingular: 'reunión',
  meetingsCountPlural: 'reuniones',
  lastMeetingLabel: 'Última reunión:',
  noMeetingsYet: 'Sin reuniones registradas',
  evangelismTeamLabel: 'Equipo de evangelismo',
  noTeamAssigned: 'Sin equipo asignado',
  registerGroupMeetingBtn: 'Registrar reunión / visita grupal',
  viewPointPeopleBtn: 'Ver personas',
  addPointPeopleBtn: '+ Agregar personas',
  viewAddPointPeopleBtn: 'Ver / agregar personas',
  backToPointsBtn: 'Volver a Casas REFAM',
  houseDedicatedSubtitle: 'Vista exclusiva de esta casa REFAM y sus participantes vinculados.',
  kpiHouseParticipants: 'Participantes de la casa',
  kpiHouseMeetings: 'Reuniones del hogar',
  kpiHouseLastMeeting: 'Última reunión',
  housePeopleHeading: 'Participantes vinculados a esta casa',
  viewPointMeetingsBtn: 'Historial reuniones',
  emptyPointsTitle: 'No hay casas o puntos REFAM registrados',
  emptyPointsDesc:
    'Registra la primera casa anfitriona con su equipo de evangelismo para comenzar a vincular participantes y reuniones.',

  pointNameLabel: 'Nombre de la familia anfitriona / punto',
  pointNamePlaceholder: 'Ej. Casa Familia Pérez',
  pointAddressLabel: 'Dirección exacta',
  pointAddressPlaceholder: 'Calle, número, piso / portal',
  pointZoneLabel: 'Zona / Barrio',
  pointZonePlaceholder: 'Ej. Barakaldo Centro, Cruces...',
  pointDayTimeLabel: 'Día y hora habitual de reunión',
  pointDayTimePlaceholder: 'Ej. Martes · 7:30 PM',
  pointStatusLabel: 'Estado del punto',
  pointTeamLabel: 'Equipo de evangelismo asignado',
  pointTeamPlaceholder: 'Escribe nombre del hermano/a y pulsa Añadir',
  pointTeamAddBtn: 'Añadir',
  pointTeamSuggestions: 'Sugerencias rápidas del comité de evangelismo:',
  pointTeamHint:
    'Habitualmente 2 a 3 servidores del comité de evangelismo que acompañan este hogar.',
  noEvangelismSuggestionsHint:
    'Aún no hay integrantes registrados en el comité de evangelismo. Agrégalos desde «Comité de Evangelismo» o escríbelos arriba manualmente.',
  manageEvangelismCommitteeLink: 'Gestionar comité de evangelismo',
  pointNotesLabel: 'Notas breves (opcional)',
  pointNotesPlaceholder: 'Indicaciones de acceso, referencias, horario flexible...',
  pointNameRequired: 'Escribe el nombre de la familia anfitriona o del punto REFAM.',
  pointAddressRequired: 'Escribe la dirección exacta de la casa o punto.',
  deletePointTitle: 'Eliminar casa / punto REFAM',
  deletePointMsg:
    '¿Seguro que deseas eliminar este punto REFAM? También se desvincularán o eliminarán sus personas asociadas si confirmas.',
  evangelismCommitteeBtn: 'Comité de Evangelismo',
  evangelismCommitteeTitle: 'Comité de Evangelismo (REFAM)',
  evangelismCommitteeSubtitle:
    'Lista exclusiva de hermanos y servidores que atienden hogares REFAM y visitas (independiente de los turnos de ujieres).',
  evangelismMemberNameLabel: 'Nombre completo',
  evangelismMemberNamePlaceholder: 'Ej. Hno. Mateo Roldán',
  evangelismMemberPhoneLabel: 'Teléfono (opcional)',
  evangelismMemberPhonePlaceholder: 'Ej. 612 345 678',
  evangelismMemberNoteLabel: 'Rol o nota (opcional)',
  evangelismMemberNotePlaceholder: 'Ej. Líder de zona, acompañante...',
  evangelismMemberActiveLabel: 'Disponible para sugerencias rápidas en REFAM',
  evangelismMemberAddBtn: 'Añadir integrante',
  evangelismMemberSaveBtn: 'Guardar integrante',
  evangelismMemberNameRequired: 'Escribe el nombre del integrante de evangelismo.',
  evangelismMemberDuplicateError: 'Ya existe un integrante con ese nombre en el comité de evangelismo.',
  evangelismMemberEmptyTitle: 'Sin integrantes de evangelismo registrados',
  evangelismMemberEmptyDesc:
    'Agrega aquí a los hermanos del comité de evangelismo para que aparezcan como sugerencias rápidas al crear o editar casas REFAM.',
  evangelismActiveBadge: 'Activo',
  evangelismInactiveBadge: 'Inactivo',

  groupMeetingTitle: 'Registrar reunión / visita grupal',
  groupMeetingDateLabel: 'Fecha de la reunión',
  groupMeetingTeamLabel: 'Equipo de evangelismo que asistió',
  groupMeetingExtraMemberPlaceholder: 'Añadir otro hermano que acompañó...',
  groupMeetingParticipantsLabel: 'Participantes del hogar presentes',
  selectAll: 'Marcar todos',
  selectNone: 'Ninguno',
  noParticipantsInPoint:
    'Aún no hay participantes vinculados a este hogar. Puedes guardar la reunión o añadir participantes ahora.',
  addParticipantNowBtn: '+ Agregar participante ahora',
  groupMeetingNoteLabel: 'Nota de la reunión (opcional)',
  groupMeetingNotePlaceholder: 'Resumen breve, oración, nuevos invitados...',
  saveGroupMeetingBtn: 'Guardar reunión grupal',
  groupMeetingSavedNotice: 'Reunión grupal registrada correctamente',
  pointMeetingsHistoryTitle: 'Historial de reuniones del punto',
  deleteMeetingBtn: 'Quitar reunión',
  meetingGroupBadge: 'Reunión grupal',
  visitIndividualBadge: 'Visita individual',

  addPersonBtn: 'Añadir persona',
  editPersonTitle: 'Editar participante REFAM',
  newPersonTitle: 'Añadir persona a REFAM',
  filterAll: 'Todos',
  filterUnvisited: 'Sin visitar',
  filterVisited: 'Visitados',
  filterByPoint: 'Casa / Punto REFAM',
  allPointsOption: 'Todas las casas / puntos',
  filterByZone: 'Zona / Barrio',
  allZonesOption: 'Todas las zonas',
  searchPersonPlaceholder: 'Buscar por nombre, dirección, teléfono o miembro del equipo...',
  colNameContact: 'NOMBRE Y CONTACTO',
  colPointTeam: 'PUNTO REFAM Y EQUIPO',
  colVisits: 'VISITAS / REUNIONES',
  colActions: 'ACCIONES',
  badgeUnvisited: 'Sin visitar',
  badgeVisitedPrefix: 'Visitado',
  lastVisitShort: 'Última:',
  quickAddVisitTitle: 'Sumar +1 visita hoy',
  openVisitHistoryTitle: 'Ver, editar o borrar historial de visitas',
  emptyPeopleTitle: 'No hay participantes con este filtro',
  emptyPeopleDesc:
    'Añade personas vinculadas a una casa REFAM o ajusta los filtros de búsqueda.',
  activeHouseFilterPrefix: 'Casa REFAM seleccionada:',
  viewAllHousesBtn: 'Ver todas las casas',
  emptyHousePeoplePrefix: 'La casa',
  emptyHousePeopleSuffix: 'todavía no tiene personas vinculadas',
  emptyHousePeopleDesc:
    'Agrega la primera persona vinculada a esta casa REFAM para comenzar a registrar sus visitas y reuniones.',
  addPersonDirectBtn: '+ Agregar persona',
  clearFiltersBtn: 'Limpiar filtros',

  personPointLabel: 'Casa / Punto REFAM',
  personPointRequired: 'Selecciona una casa / punto REFAM primero.',
  personNameLabel: 'Nombre completo',
  personNamePlaceholder: 'Ej. María Teresa León',
  personNameRequired: 'Escribe el nombre de la persona.',
  personPhoneLabel: 'Teléfono',
  personPhonePlaceholder: 'Ej. 645 128 390',
  personAddressLabel: 'Dirección',
  personAddressPlaceholder: 'Por defecto la del punto si vive allí, o su dirección propia',
  personZoneLabel: 'Zona / Barrio',
  personZonePlaceholder: 'Ej. Barakaldo Centro',
  personNoteLabel: 'Nota (opcional)',
  personNotePlaceholder: 'Parentesco, vecino, petición de oración...',
  saveAndAddAnotherBtn: 'Guardar y añadir otra persona',
  savedAddAnotherNotice: 'Persona guardada · Listo para añadir la siguiente',
  deletePersonTitle: 'Eliminar participante REFAM',
  deletePersonMsg: '¿Seguro que deseas eliminar a esta persona y su historial de visitas REFAM?',

  visitHistoryTitle: 'Historial de visitas / reuniones',
  visitHistoryTotalLabel: 'visitas registradas',
  addManualVisitHeading: 'Registrar nueva visita manual',
  editVisitHeading: 'Editar registro de visita',
  visitDateLabel: 'Fecha de la visita',
  visitTeamLabel: 'Miembros del equipo que visitaron',
  visitNoteLabel: 'Nota (opcional)',
  visitNotePlaceholder: 'Observación de la visita o reunión...',
  saveVisitBtn: 'Guardar cambios',
  addVisitBtn: 'Añadir visita',
  noVisitsRecordedYet: 'Esta persona figura como «Sin visitar» (0 visitas registradas).',
  deleteVisitConfirmTitle: 'Eliminar registro de visita',
  deleteVisitConfirmMsg:
    '¿Seguro que quieres borrar esta visita? Si queda con 0 visitas volverá automáticamente a «Sin visitar».',

  pdfTitlePrefix: 'Reporte Operativo REFAM ·',
  pdfSubtitle: 'Casas de amistad, equipos de evangelismo, participantes y seguimiento de visitas',
  pdfDateLabel: 'Fecha',
  pdfPointsSection: 'Casas / Puntos REFAM',
  pdfPeopleSection: 'Participantes vinculados y control de visitas',
  pdfColPoint: 'Casa / Punto REFAM',
  pdfColAddressZone: 'Dirección y zona',
  pdfColDayTime: 'Día y hora',
  pdfColTeam: 'Equipo de evangelismo',
  pdfColParticipants: 'Pers.',
  pdfColMeetings: 'Reun.',
  pdfColStatus: 'Estado',
  pdfColPerson: 'Participante',
  pdfColPhone: 'Teléfono',
  pdfColVisits: 'Visitas',
  pdfColLastVisit: 'Última visita',
  pdfPageWord: 'Página',
  pdfOfWord: 'de',
};

const EN_REFAM: RefamDictionary = {
  moduleTitle: 'REFAM · Family Friendship Meetings',
  moduleSubtitle:
    'Operational tracking of host homes, evangelism teams, linked participants, and cumulative meeting/visit history.',
  exportPdf: 'Export PDF',
  pdfExportedNotice: 'REFAM operational PDF report downloaded',

  kpiActivePoints: 'Active homes',
  kpiOfTotal: 'of',
  kpiMonthMeetings: 'Meetings this month',
  kpiInHousesPrefix: 'across',
  houseWordSingular: 'home',
  houseWordPlural: 'homes',
  kpiLinkedPeople: 'Linked participants',
  kpiVisitedVsPending: 'Visited vs. pending',
  kpiVisitedLabel: 'visited',
  kpiPendingLabel: 'pending',
  kpiMonthActivity: 'Meetings / visits this month',
  kpiGroupMeetingsShort: 'group',
  kpiIndividualVisitsShort: 'individual',

  tabPoints: 'REFAM Homes / Points',
  tabPeople: 'REFAM People & Visit Control',

  newPointBtn: 'New REFAM home / point',
  editPointTitle: 'Edit REFAM home / point',
  newPointTitle: 'New REFAM home / point',
  searchPointPlaceholder: 'Search home, address, zone or team member...',
  filterStatusAll: 'All',
  filterStatusActive: 'Active',
  filterStatusPaused: 'Paused',
  statusActive: 'Active',
  statusPaused: 'Paused',
  participantsCountSingular: 'participant',
  participantsCountPlural: 'participants',
  meetingsCountSingular: 'meeting',
  meetingsCountPlural: 'meetings',
  lastMeetingLabel: 'Last meeting:',
  noMeetingsYet: 'No meetings logged yet',
  evangelismTeamLabel: 'Evangelism team',
  noTeamAssigned: 'No team assigned',
  registerGroupMeetingBtn: 'Log group meeting / visit',
  viewPointPeopleBtn: 'View people',
  addPointPeopleBtn: '+ Add people',
  viewAddPointPeopleBtn: 'View / add people',
  backToPointsBtn: 'Back to REFAM Homes',
  houseDedicatedSubtitle: 'Dedicated view for this REFAM home and its linked participants.',
  kpiHouseParticipants: 'Home participants',
  kpiHouseMeetings: 'Home meetings',
  kpiHouseLastMeeting: 'Last meeting',
  housePeopleHeading: 'Participants linked to this home',
  viewPointMeetingsBtn: 'Meeting history',
  emptyPointsTitle: 'No REFAM homes or points yet',
  emptyPointsDesc:
    'Register your first host home and evangelism team to start linking participants and logging meetings.',

  pointNameLabel: 'Host family / point name',
  pointNamePlaceholder: 'E.g. Pérez Family Home',
  pointAddressLabel: 'Exact address',
  pointAddressPlaceholder: 'Street, number, floor / unit',
  pointZoneLabel: 'Zone / Neighborhood',
  pointZonePlaceholder: 'E.g. Downtown, North Sector...',
  pointDayTimeLabel: 'Usual meeting day & time',
  pointDayTimePlaceholder: 'E.g. Tuesdays · 7:30 PM',
  pointStatusLabel: 'Point status',
  pointTeamLabel: 'Assigned evangelism team',
  pointTeamPlaceholder: 'Type server name and press Add',
  pointTeamAddBtn: 'Add',
  pointTeamSuggestions: 'Quick evangelism committee suggestions:',
  pointTeamHint:
    'Typically 2–3 evangelism committee servers accompanying this host home.',
  noEvangelismSuggestionsHint:
    'No evangelism committee members registered yet. Add them in "Evangelism Committee" or type names manually above.',
  manageEvangelismCommitteeLink: 'Manage evangelism committee',
  pointNotesLabel: 'Brief notes (optional)',
  pointNotesPlaceholder: 'Access notes, landmarks, schedule details...',
  pointNameRequired: 'Please enter the host family or REFAM point name.',
  pointAddressRequired: 'Please enter the exact address.',
  deletePointTitle: 'Delete REFAM home / point',
  deletePointMsg:
    'Are you sure you want to delete this REFAM point? Linked participants under this point will also be removed.',
  evangelismCommitteeBtn: 'Evangelism Committee',
  evangelismCommitteeTitle: 'Evangelism Committee (REFAM)',
  evangelismCommitteeSubtitle:
    'Dedicated list of members serving REFAM homes and visits (independent from usher shifts).',
  evangelismMemberNameLabel: 'Full name',
  evangelismMemberNamePlaceholder: 'E.g. Mateo Roldán',
  evangelismMemberPhoneLabel: 'Phone (optional)',
  evangelismMemberPhonePlaceholder: 'E.g. 612 345 678',
  evangelismMemberNoteLabel: 'Role or note (optional)',
  evangelismMemberNotePlaceholder: 'E.g. Zone leader, visitor...',
  evangelismMemberActiveLabel: 'Available for quick suggestions in REFAM',
  evangelismMemberAddBtn: 'Add member',
  evangelismMemberSaveBtn: 'Save member',
  evangelismMemberNameRequired: 'Please enter the evangelism member name.',
  evangelismMemberDuplicateError: 'An evangelism committee member with this name already exists.',
  evangelismMemberEmptyTitle: 'No evangelism committee members yet',
  evangelismMemberEmptyDesc:
    'Add evangelism committee members here so they appear as quick suggestions when creating or editing REFAM homes.',
  evangelismActiveBadge: 'Active',
  evangelismInactiveBadge: 'Inactive',

  groupMeetingTitle: 'Log group meeting / visit',
  groupMeetingDateLabel: 'Meeting date',
  groupMeetingTeamLabel: 'Evangelism team present',
  groupMeetingExtraMemberPlaceholder: 'Add another attending team member...',
  groupMeetingParticipantsLabel: 'Host home participants present',
  selectAll: 'Select all',
  selectNone: 'None',
  noParticipantsInPoint:
    'No participants linked to this home yet. You can still save the meeting or add participants now.',
  addParticipantNowBtn: '+ Add participant now',
  groupMeetingNoteLabel: 'Meeting note (optional)',
  groupMeetingNotePlaceholder: 'Brief summary, prayer request, new guest...',
  saveGroupMeetingBtn: 'Save group meeting',
  groupMeetingSavedNotice: 'Group meeting recorded successfully',
  pointMeetingsHistoryTitle: 'Point meeting history',
  deleteMeetingBtn: 'Remove meeting',
  meetingGroupBadge: 'Group meeting',
  visitIndividualBadge: 'Individual visit',

  addPersonBtn: 'Add person',
  editPersonTitle: 'Edit REFAM participant',
  newPersonTitle: 'Add person to REFAM',
  filterAll: 'All',
  filterUnvisited: 'Unvisited',
  filterVisited: 'Visited',
  filterByPoint: 'REFAM Home / Point',
  allPointsOption: 'All homes / points',
  filterByZone: 'Zone / Neighborhood',
  allZonesOption: 'All zones',
  searchPersonPlaceholder: 'Search by name, address, phone or team member...',
  colNameContact: 'NAME & CONTACT',
  colPointTeam: 'REFAM POINT & TEAM',
  colVisits: 'VISITS / MEETINGS',
  colActions: 'ACTIONS',
  badgeUnvisited: 'Unvisited',
  badgeVisitedPrefix: 'Visited',
  lastVisitShort: 'Last:',
  quickAddVisitTitle: 'Add +1 visit today',
  openVisitHistoryTitle: 'View, edit or delete visit history',
  emptyPeopleTitle: 'No participants match this filter',
  emptyPeopleDesc: 'Add people linked to a REFAM home or adjust your search filters.',
  activeHouseFilterPrefix: 'Selected REFAM home:',
  viewAllHousesBtn: 'View all homes',
  emptyHousePeoplePrefix: 'The home',
  emptyHousePeopleSuffix: 'has no linked people yet',
  emptyHousePeopleDesc:
    'Add the first person linked to this REFAM home to start tracking their visits and meetings.',
  addPersonDirectBtn: '+ Add person',
  clearFiltersBtn: 'Clear filters',

  personPointLabel: 'REFAM Home / Point',
  personPointRequired: 'Please select a REFAM home / point first.',
  personNameLabel: 'Full name',
  personNamePlaceholder: 'E.g. Maria Teresa Leon',
  personNameRequired: 'Please enter the person name.',
  personPhoneLabel: 'Phone',
  personPhonePlaceholder: 'E.g. 645 128 390',
  personAddressLabel: 'Address',
  personAddressPlaceholder: 'Defaults to host home address or personal address',
  personZoneLabel: 'Zone / Neighborhood',
  personZonePlaceholder: 'E.g. Downtown',
  personNoteLabel: 'Note (optional)',
  personNotePlaceholder: 'Relationship, neighbor, prayer request...',
  saveAndAddAnotherBtn: 'Save & add another person',
  savedAddAnotherNotice: 'Saved · Ready to add the next person',
  deletePersonTitle: 'Delete REFAM participant',
  deletePersonMsg: 'Are you sure you want to delete this participant and their REFAM visit history?',

  visitHistoryTitle: 'Visit / meeting history',
  visitHistoryTotalLabel: 'recorded visits',
  addManualVisitHeading: 'Add manual visit',
  editVisitHeading: 'Edit visit record',
  visitDateLabel: 'Visit date',
  visitTeamLabel: 'Team members who visited',
  visitNoteLabel: 'Note (optional)',
  visitNotePlaceholder: 'Visit or meeting note...',
  saveVisitBtn: 'Save changes',
  addVisitBtn: 'Add visit',
  noVisitsRecordedYet: 'This person is currently marked as "Unvisited" (0 recorded visits).',
  deleteVisitConfirmTitle: 'Delete visit record',
  deleteVisitConfirmMsg:
    'Are you sure you want to delete this visit? If 0 visits remain, the status automatically returns to "Unvisited".',

  pdfTitlePrefix: 'REFAM Operational Report ·',
  pdfSubtitle: 'Friendship homes, evangelism teams, linked participants and visit tracking',
  pdfDateLabel: 'Date',
  pdfPointsSection: 'REFAM Homes / Points',
  pdfPeopleSection: 'Linked participants & visit control',
  pdfColPoint: 'REFAM Home / Point',
  pdfColAddressZone: 'Address & Zone',
  pdfColDayTime: 'Day & Time',
  pdfColTeam: 'Evangelism Team',
  pdfColParticipants: 'People',
  pdfColMeetings: 'Mtgs',
  pdfColStatus: 'Status',
  pdfColPerson: 'Participant',
  pdfColPhone: 'Phone',
  pdfColVisits: 'Visits',
  pdfColLastVisit: 'Last visit',
  pdfPageWord: 'Page',
  pdfOfWord: 'of',
};

export const REFAM_I18N: Partial<Record<AppLanguage, RefamDictionary>> & {
  es: RefamDictionary;
  en: RefamDictionary;
} = {
  es: ES_REFAM,
  en: EN_REFAM,
};

export function getRefamDict(lang: AppLanguage): RefamDictionary {
  return REFAM_I18N[lang] ?? ES_REFAM;
}
