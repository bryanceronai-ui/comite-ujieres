import { AppLanguage } from './i18n';

export interface SimpatizantesExtendedStrings {
  birthdayLabel: string;
  birthdayCol: string;
  yearsOldWord: string;
  noBirthdayDash: string;
  sexLabel: string;
  sexAllLabel: string;
  sexFemaleLabel: string;
  sexMaleLabel: string;
  sexRequiredErr: string;
  nameRequiredErr: string;
  streetAddressLabel: string;
  streetAddressPlaceholder: string;
  floorLabel: string;
  floorPlaceholder: string;
  floorSelectPrompt: string;
  doorLabel: string;
  doorPlaceholder: string;
  doorSelectPrompt: string;
  referenceLabel: string;
  referencePlaceholder: string;
  optionalSelectLabel: string;
  manualCommitteeLabel: string;
  autoByRangeOption: string;
  manualOverrideBadge: string;
  autoPreviewAgePrefix: string;
  autoPreviewCommitteePrefix: string;
  unassignedCommitteeLabel: string;
  unassignedMissingSexHint: string;
  unassignedOutOfRangeHint: string;
  birthdayTodayBadge: string;
  birthdayTomorrowBadge: string;
  birthdaySoonPrefix: string;
  birthdaySoonDaysSuffix: string;
  upcomingBirthdaysTitle: string;
  upcomingBirthdaysTab: string;
  generalViewTab: string;
  configureCommitteesBtn: string;
  exportPdfScopeBtn: string;
  exportPdfGeneralBtn: string;
  pdfDownloadedMsg: string;
  committeeCol: string;
  contactCol: string;
  rulesModalTitle: string;
  rulesModalSub: string;
  rulesAddTitle: string;
  rulesEditTitle: string;
  ruleNameLabel: string;
  ruleNamePlaceholder: string;
  ruleMinAgeLabel: string;
  ruleMaxAgeLabel: string;
  ruleSexLabel: string;
  ruleColorLabel: string;
  ruleCustomColorLabel: string;
  ruleAddBtn: string;
  ruleSaveBtn: string;
  ruleCancelEditBtn: string;
  ruleEmptyList: string;
  ruleInvalidNameErr: string;
  ruleInvalidRangeErr: string;
  ruleCloseBtn: string;
  pdfTitlePrefix: string;
  pdfScopePrefix: string;
  pdfGeneralScopeName: string;
  pdfRangeLabel: string;
  pdfDateLabel: string;
  pdfTotalLabel: string;
  pdfPeopleUnit: string;
  pdfSummaryHeading: string;
  pdfColCommittee: string;
  pdfColRuleRange: string;
  pdfColCount: string;
  pdfListHeading: string;
  pdfColName: string;
  pdfColAge: string;
  pdfColBirthday: string;
  pdfColContact: string;
  pdfColCommitteeShort: string;
  pdfColVisits: string;
  pdfEmptyList: string;
  pdfPageWord: string;
  pdfOfWord: string;
  visitsChartActionAria: string;
  attendanceHistoryTitle: string;
  totalVisitsLabel: string;
  visitSingular: string;
  visitPlural: string;
  byDayLabel: string;
  byMonthLabel: string;
  byYearLabel: string;
  rangeAllLabel: string;
  visitDatesHeading: string;
  noVisitDatesTitle: string;
  noVisitDatesDesc: string;
  untrackedVisitsHint: string;
  cultAllOption: string;
}

const ES_SIMP: SimpatizantesExtendedStrings = {
  birthdayLabel: 'Fecha de cumpleaños',
  birthdayCol: 'Edad y cumpleaños',
  yearsOldWord: 'años',
  noBirthdayDash: 'Sin fecha',
  sexLabel: 'Sexo *',
  sexAllLabel: 'Todos',
  sexFemaleLabel: 'Femenino',
  sexMaleLabel: 'Masculino',
  sexRequiredErr: 'Selecciona el sexo (Femenino o Masculino) para guardar.',
  nameRequiredErr: 'El nombre es obligatorio.',
  streetAddressLabel: 'Dirección (calle y número)',
  streetAddressPlaceholder: 'Ej. Av. Libertad 14',
  floorLabel: 'Piso',
  floorPlaceholder: 'Ej. 3º, Bajo...',
  floorSelectPrompt: 'Elegir piso...',
  doorLabel: 'Puerta',
  doorPlaceholder: 'Ej. Izq., B...',
  doorSelectPrompt: 'Elegir puerta...',
  referenceLabel: 'Referencia (opcional)',
  referencePlaceholder: 'Ej. Cerca de la estación, frente al parque...',
  optionalSelectLabel: 'Opcional',
  manualCommitteeLabel: 'Asignación de comité',
  autoByRangeOption: 'Automático por rango de edad (recomendado)',
  manualOverrideBadge: 'Excepción manual',
  autoPreviewAgePrefix: 'Edad calculada:',
  autoPreviewCommitteePrefix: 'Comité asignado:',
  unassignedCommitteeLabel: 'Sin comité asignado por rango',
  unassignedMissingSexHint: 'Falta indicar sexo',
  unassignedOutOfRangeHint: 'Fuera de rangos',
  birthdayTodayBadge: '¡Cumple hoy!',
  birthdayTomorrowBadge: 'Cumple mañana',
  birthdaySoonPrefix: 'Cumple en',
  birthdaySoonDaysSuffix: 'd',
  upcomingBirthdaysTitle: 'Cumpleaños hoy o en los próximos 14 días',
  upcomingBirthdaysTab: 'Cumpleaños próximos',
  generalViewTab: 'Vista general',
  configureCommitteesBtn: 'Rangos y comités',
  exportPdfScopeBtn: 'Exportar PDF',
  exportPdfGeneralBtn: 'PDF General',
  pdfDownloadedMsg: 'PDF multipágina descargado',
  committeeCol: 'Comité',
  contactCol: 'Contacto y zona',
  rulesModalTitle: 'Configurar comités y rangos de edad',
  rulesModalSub:
    'La aplicación asigna automáticamente a cada amigo cuyo cumpleaños y sexo coincidan con un rango. Quien quede fuera aparecerá como «Sin comité asignado por rango».',
  rulesAddTitle: 'Añadir comité y rango',
  rulesEditTitle: 'Editar regla de comité',
  ruleNameLabel: 'Nombre del comité',
  ruleNamePlaceholder: 'Ej. Comité de Jóvenes, Mujeres del Bien...',
  ruleMinAgeLabel: 'Edad mínima',
  ruleMaxAgeLabel: 'Edad máxima',
  ruleSexLabel: 'Aplica a sexo',
  ruleColorLabel: 'Color',
  ruleCustomColorLabel: 'Color libre',
  ruleAddBtn: 'Añadir comité',
  ruleSaveBtn: 'Guardar regla',
  ruleCancelEditBtn: 'Cancelar',
  ruleEmptyList: 'No hay comités configurados todavía. Añade uno arriba.',
  ruleInvalidNameErr: 'Escribe el nombre del comité.',
  ruleInvalidRangeErr: 'La edad mínima debe ser menor o igual a la máxima (entre 0 y 120).',
  ruleCloseBtn: 'Cerrar',
  pdfTitlePrefix: 'Listado de Simpatizantes y Amigos —',
  pdfScopePrefix: 'Comité / Vista:',
  pdfGeneralScopeName: 'Vista general',
  pdfRangeLabel: 'Rango configurado:',
  pdfDateLabel: 'Fecha',
  pdfTotalLabel: 'Total',
  pdfPeopleUnit: 'personas',
  pdfSummaryHeading: 'Resumen por comité',
  pdfColCommittee: 'Comité',
  pdfColRuleRange: 'Rango configurado',
  pdfColCount: 'Personas',
  pdfListHeading: 'Listado completo',
  pdfColName: 'Nombre',
  pdfColAge: 'Edad',
  pdfColBirthday: 'Cumpleaños',
  pdfColContact: 'Teléfono y dirección',
  pdfColCommitteeShort: 'Comité asignado',
  pdfColVisits: 'Visitas',
  pdfEmptyList: 'No hay registros en esta vista.',
  pdfPageWord: 'Página',
  pdfOfWord: 'de',
  visitsChartActionAria: 'Ver gráfico de asistencia de',
  attendanceHistoryTitle: 'Asistencia individual',
  totalVisitsLabel: 'Total de visitas',
  visitSingular: 'visita',
  visitPlural: 'visitas',
  byDayLabel: 'Día',
  byMonthLabel: 'Mes',
  byYearLabel: 'Año',
  rangeAllLabel: 'Todo',
  visitDatesHeading: 'Fechas de visita registradas',
  noVisitDatesTitle: 'Sin visitas en este rango',
  noVisitDatesDesc: 'No hay fechas registradas en el período o filtro seleccionado.',
  untrackedVisitsHint: 'Las visitas anteriores sin fecha detallada no se inventan en el gráfico.',
  cultAllOption: 'Todos los cultos',
};

const EN_SIMP: SimpatizantesExtendedStrings = {
  birthdayLabel: 'Birthday',
  birthdayCol: 'Age & birthday',
  yearsOldWord: 'yrs',
  noBirthdayDash: 'No date',
  sexLabel: 'Gender *',
  sexAllLabel: 'All',
  sexFemaleLabel: 'Female',
  sexMaleLabel: 'Male',
  sexRequiredErr: 'Please select Female or Male before saving.',
  nameRequiredErr: 'Name is required.',
  streetAddressLabel: 'Street address & number',
  streetAddressPlaceholder: 'E.g. 14 Liberty Ave',
  floorLabel: 'Floor',
  floorPlaceholder: 'E.g. 3rd, Ground...',
  floorSelectPrompt: 'Select floor...',
  doorLabel: 'Door / Apt',
  doorPlaceholder: 'E.g. Left, 2B...',
  doorSelectPrompt: 'Select door...',
  referenceLabel: 'Reference (optional)',
  referencePlaceholder: 'E.g. Near the station, across from the park...',
  optionalSelectLabel: 'Optional',
  manualCommitteeLabel: 'Committee assignment',
  autoByRangeOption: 'Automatic by age range (recommended)',
  manualOverrideBadge: 'Manual exception',
  autoPreviewAgePrefix: 'Calculated age:',
  autoPreviewCommitteePrefix: 'Assigned committee:',
  unassignedCommitteeLabel: 'Unassigned by age range',
  unassignedMissingSexHint: 'Gender needed',
  unassignedOutOfRangeHint: 'Out of ranges',
  birthdayTodayBadge: 'Birthday today!',
  birthdayTomorrowBadge: 'Tomorrow',
  birthdaySoonPrefix: 'In',
  birthdaySoonDaysSuffix: 'd',
  upcomingBirthdaysTitle: 'Birthdays today or within the next 14 days',
  upcomingBirthdaysTab: 'Upcoming birthdays',
  generalViewTab: 'General view',
  configureCommitteesBtn: 'Age ranges',
  exportPdfScopeBtn: 'Export PDF',
  exportPdfGeneralBtn: 'General PDF',
  pdfDownloadedMsg: 'Multi-page PDF downloaded',
  committeeCol: 'Committee',
  contactCol: 'Contact & zone',
  rulesModalTitle: 'Configure committees & age ranges',
  rulesModalSub:
    'People are automatically assigned when their birthday and gender match a configured range. Anyone outside all ranges stays marked as unassigned.',
  rulesAddTitle: 'Add committee range',
  rulesEditTitle: 'Edit committee rule',
  ruleNameLabel: 'Committee name',
  ruleNamePlaceholder: 'E.g. Youth Committee, Women of Faith...',
  ruleMinAgeLabel: 'Min age',
  ruleMaxAgeLabel: 'Max age',
  ruleSexLabel: 'Gender filter',
  ruleColorLabel: 'Color',
  ruleCustomColorLabel: 'Custom color',
  ruleAddBtn: 'Add committee',
  ruleSaveBtn: 'Save rule',
  ruleCancelEditBtn: 'Cancel',
  ruleEmptyList: 'No committees configured yet. Add one above.',
  ruleInvalidNameErr: 'Committee name is required.',
  ruleInvalidRangeErr: 'Min age must be less than or equal to max age (0–120).',
  ruleCloseBtn: 'Done',
  pdfTitlePrefix: 'Friends & Visitors Directory —',
  pdfScopePrefix: 'Committee / Scope:',
  pdfGeneralScopeName: 'General view',
  pdfRangeLabel: 'Configured range:',
  pdfDateLabel: 'Date',
  pdfTotalLabel: 'Total',
  pdfPeopleUnit: 'people',
  pdfSummaryHeading: 'Summary by committee',
  pdfColCommittee: 'Committee',
  pdfColRuleRange: 'Configured range',
  pdfColCount: 'People',
  pdfListHeading: 'Complete listing',
  pdfColName: 'Name',
  pdfColAge: 'Age',
  pdfColBirthday: 'Birthday',
  pdfColContact: 'Phone & address',
  pdfColCommitteeShort: 'Assigned committee',
  pdfColVisits: 'Visits',
  pdfEmptyList: 'No records in this view.',
  pdfPageWord: 'Page',
  pdfOfWord: 'of',
  visitsChartActionAria: 'View attendance chart for',
  attendanceHistoryTitle: 'Individual attendance',
  totalVisitsLabel: 'Total visits',
  visitSingular: 'visit',
  visitPlural: 'visits',
  byDayLabel: 'Day',
  byMonthLabel: 'Month',
  byYearLabel: 'Year',
  rangeAllLabel: 'All',
  visitDatesHeading: 'Recorded visit dates',
  noVisitDatesTitle: 'No visits in this range',
  noVisitDatesDesc: 'No recorded visit dates match the selected period or filter.',
  untrackedVisitsHint: 'Older visits without a recorded date are not fabricated on the chart.',
  cultAllOption: 'All services',
};

const FR_SIMP: SimpatizantesExtendedStrings = {
  ...EN_SIMP,
  birthdayLabel: 'Date de naissance',
  birthdayCol: 'Âge & naissance',
  yearsOldWord: 'ans',
  noBirthdayDash: 'Sans date',
  sexLabel: 'Sexe *',
  sexAllLabel: 'Tous',
  sexFemaleLabel: 'Féminin',
  sexMaleLabel: 'Masculin',
  sexRequiredErr: 'Veuillez sélectionner Féminin ou Masculin.',
  nameRequiredErr: 'Le nom est obligatoire.',
  streetAddressLabel: 'Adresse (rue et numéro)',
  floorLabel: 'Étage',
  floorSelectPrompt: 'Choisir l’étage...',
  doorLabel: 'Porte',
  doorSelectPrompt: 'Choisir la porte...',
  referenceLabel: 'Référence (optionnel)',
  optionalSelectLabel: 'Optionnel',
  manualCommitteeLabel: 'Attribution au comité',
  autoByRangeOption: 'Automatique par tranche d’âge',
  manualOverrideBadge: 'Exception manuelle',
  autoPreviewAgePrefix: 'Âge calculé :',
  autoPreviewCommitteePrefix: 'Comité attribué :',
  unassignedCommitteeLabel: 'Hors tranches configurées',
  birthdayTodayBadge: 'Anniversaire aujourd’hui !',
  birthdayTomorrowBadge: 'Demain',
  birthdaySoonPrefix: 'Dans',
  birthdaySoonDaysSuffix: 'j',
  upcomingBirthdaysTitle: 'Anniversaires aujourd’hui ou sous 14 jours',
  upcomingBirthdaysTab: 'Anniversaires proches',
  generalViewTab: 'Vue générale',
  configureCommitteesBtn: 'Tranches d’âge',
  exportPdfScopeBtn: 'Exporter PDF',
  exportPdfGeneralBtn: 'PDF Général',
  pdfDownloadedMsg: 'PDF multipage téléchargé',
  committeeCol: 'Comité',
  contactCol: 'Contact & zone',
  rulesModalTitle: 'Configurer les comités et tranches d’âge',
  ruleCustomColorLabel: 'Couleur libre',
  ruleCloseBtn: 'Fermer',
  pdfTitlePrefix: 'Liste des Amis et Sympathisants —',
  pdfScopePrefix: 'Comité / Vue :',
  pdfGeneralScopeName: 'Vue générale',
  pdfSummaryHeading: 'Résumé par comité',
  pdfListHeading: 'Liste complète',
  pdfColName: 'Nom',
  pdfColAge: 'Âge',
  pdfColBirthday: 'Naissance',
  pdfColContact: 'Téléphone & adresse',
  pdfColCommitteeShort: 'Comité',
  pdfColVisits: 'Visites',
  pdfPageWord: 'Page',
  pdfOfWord: 'sur',
  visitsChartActionAria: 'Voir le graphique de présence de',
  attendanceHistoryTitle: 'Présence individuelle',
  totalVisitsLabel: 'Total des visites',
  visitSingular: 'visite',
  visitPlural: 'visites',
  byDayLabel: 'Jour',
  byMonthLabel: 'Mois',
  byYearLabel: 'Année',
  rangeAllLabel: 'Tout',
  visitDatesHeading: 'Dates de visite enregistrées',
  noVisitDatesTitle: 'Aucune visite sur cette période',
  noVisitDatesDesc: 'Aucune date enregistrée ne correspond aux filtres sélectionnés.',
  untrackedVisitsHint: 'Les visites sans date enregistrée ne sont pas inventées.',
  cultAllOption: 'Tous les cultes',
};

const PT_SIMP: SimpatizantesExtendedStrings = {
  ...EN_SIMP,
  birthdayLabel: 'Data de aniversário',
  birthdayCol: 'Idade e aniversário',
  yearsOldWord: 'anos',
  noBirthdayDash: 'Sem data',
  sexLabel: 'Sexo *',
  sexAllLabel: 'Todos',
  sexFemaleLabel: 'Feminino',
  sexMaleLabel: 'Masculino',
  sexRequiredErr: 'Selecione Feminino ou Masculino antes de salvar.',
  nameRequiredErr: 'O nome é obrigatório.',
  streetAddressLabel: 'Endereço (rua e número)',
  floorLabel: 'Andar',
  floorSelectPrompt: 'Selecionar andar...',
  doorLabel: 'Porta',
  doorSelectPrompt: 'Selecionar porta...',
  referenceLabel: 'Referência (opcional)',
  optionalSelectLabel: 'Opcional',
  manualCommitteeLabel: 'Atribuição de comitê',
  autoByRangeOption: 'Automático por faixa etária (recomendado)',
  manualOverrideBadge: 'Exceção manual',
  autoPreviewAgePrefix: 'Idade calculada:',
  autoPreviewCommitteePrefix: 'Comitê atribuído:',
  unassignedCommitteeLabel: 'Sem comitê por faixa',
  birthdayTodayBadge: 'Aniversário hoje!',
  birthdayTomorrowBadge: 'Amanhã',
  birthdaySoonPrefix: 'Em',
  birthdaySoonDaysSuffix: 'd',
  upcomingBirthdaysTitle: 'Aniversariantes hoje ou nos próximos 14 dias',
  upcomingBirthdaysTab: 'Próximos aniversários',
  generalViewTab: 'Visão geral',
  configureCommitteesBtn: 'Faixas e comitês',
  exportPdfScopeBtn: 'Exportar PDF',
  exportPdfGeneralBtn: 'PDF Geral',
  pdfDownloadedMsg: 'PDF multipágina baixado',
  committeeCol: 'Comitê',
  contactCol: 'Contato e zona',
  rulesModalTitle: 'Configurar comitês e faixas etárias',
  ruleCustomColorLabel: 'Cor livre',
  ruleCloseBtn: 'Fechar',
  pdfTitlePrefix: 'Lista de Amigos e Visitantes —',
  pdfScopePrefix: 'Comitê / Visão:',
  pdfGeneralScopeName: 'Visão geral',
  pdfSummaryHeading: 'Resumo por comitê',
  pdfListHeading: 'Lista completa',
  pdfColName: 'Nome',
  pdfColAge: 'Idade',
  pdfColBirthday: 'Aniversário',
  pdfColContact: 'Telefone e endereço',
  pdfColCommitteeShort: 'Comitê atribuído',
  pdfColVisits: 'Visitas',
  pdfPageWord: 'Página',
  pdfOfWord: 'de',
  visitsChartActionAria: 'Ver gráfico de frequência de',
  attendanceHistoryTitle: 'Frequência individual',
  totalVisitsLabel: 'Total de visitas',
  visitSingular: 'visita',
  visitPlural: 'visitas',
  byDayLabel: 'Dia',
  byMonthLabel: 'Mês',
  byYearLabel: 'Ano',
  rangeAllLabel: 'Tudo',
  visitDatesHeading: 'Datas de visita registradas',
  noVisitDatesTitle: 'Sem visitas neste período',
  noVisitDatesDesc: 'Nenhuma data registrada corresponde ao período selecionado.',
  untrackedVisitsHint: 'Visitas anteriores sem data registrada não são inventadas no gráfico.',
  cultAllOption: 'Todos os cultos',
};

const DE_SIMP: SimpatizantesExtendedStrings = {
  ...EN_SIMP,
  birthdayLabel: 'Geburtsdatum',
  birthdayCol: 'Alter & Geburtstag',
  yearsOldWord: 'Jahre',
  noBirthdayDash: 'Kein Datum',
  sexLabel: 'Geschlecht *',
  sexAllLabel: 'Alle',
  sexFemaleLabel: 'Weiblich',
  sexMaleLabel: 'Männlich',
  sexRequiredErr: 'Bitte wählen Sie Weiblich oder Männlich aus.',
  nameRequiredErr: 'Der Name ist erforderlich.',
  streetAddressLabel: 'Adresse (Straße und Hausnummer)',
  floorLabel: 'Etage',
  floorSelectPrompt: 'Etage wählen...',
  doorLabel: 'Tür / Whg.',
  doorSelectPrompt: 'Tür wählen...',
  referenceLabel: 'Hinweis / Referenz (optional)',
  optionalSelectLabel: 'Optional',
  manualCommitteeLabel: 'Komitee-Zuweisung',
  autoByRangeOption: 'Automatisch nach Altersbereich',
  manualOverrideBadge: 'Manuelle Ausnahme',
  autoPreviewAgePrefix: 'Berechnetes Alter:',
  autoPreviewCommitteePrefix: 'Zugewiesenes Komitee:',
  unassignedCommitteeLabel: 'Kein passender Altersbereich',
  birthdayTodayBadge: 'Heute Geburtstag!',
  birthdayTomorrowBadge: 'Morgen',
  birthdaySoonPrefix: 'In',
  birthdaySoonDaysSuffix: 'T',
  upcomingBirthdaysTitle: 'Geburtstage heute oder in den nächsten 14 Tagen',
  upcomingBirthdaysTab: 'Nächste Geburtstage',
  generalViewTab: 'Gesamtansicht',
  configureCommitteesBtn: 'Altersbereiche',
  exportPdfScopeBtn: 'PDF exportieren',
  exportPdfGeneralBtn: 'Gesamt-PDF',
  pdfDownloadedMsg: 'Mehrseitiges PDF heruntergeladen',
  committeeCol: 'Komitee',
  contactCol: 'Kontakt & Zone',
  rulesModalTitle: 'Komitees und Altersbereiche festlegen',
  ruleCustomColorLabel: 'Freie Farbe',
  ruleNameLabel: 'Komiteename',
  ruleMinAgeLabel: 'Mindestalter',
  ruleMaxAgeLabel: 'Höchstalter',
  ruleSexLabel: 'Geschlecht',
  ruleAddBtn: 'Komitee hinzufügen',
  ruleSaveBtn: 'Regel speichern',
  ruleCancelEditBtn: 'Abbrechen',
  ruleCloseBtn: 'Schließen',
  pdfTitlePrefix: 'Freunde- & Besucherliste —',
  pdfScopePrefix: 'Komitee / Ansicht:',
  pdfGeneralScopeName: 'Gesamtansicht',
  pdfDateLabel: 'Datum',
  pdfTotalLabel: 'Gesamt',
  pdfPeopleUnit: 'Personen',
  pdfSummaryHeading: 'Übersicht nach Komitee',
  pdfListHeading: 'Vollständige Liste',
  pdfColName: 'Name',
  pdfColAge: 'Alter',
  pdfColBirthday: 'Geburtstag',
  pdfColContact: 'Telefon & Adresse',
  pdfColCommitteeShort: 'Komitee',
  pdfColVisits: 'Besuche',
  pdfPageWord: 'Seite',
  pdfOfWord: 'von',
  visitsChartActionAria: 'Anwesenheitsdiagramm anzeigen für',
  attendanceHistoryTitle: 'Individuelle Anwesenheit',
  totalVisitsLabel: 'Besuche gesamt',
  visitSingular: 'Besuch',
  visitPlural: 'Besuche',
  byDayLabel: 'Tag',
  byMonthLabel: 'Monat',
  byYearLabel: 'Jahr',
  rangeAllLabel: 'Alle',
  visitDatesHeading: 'Erfasste Besuchsdaten',
  noVisitDatesTitle: 'Keine Besuche in diesem Zeitraum',
  noVisitDatesDesc: 'Keine erfassten Daten für den gewählten Filter.',
  untrackedVisitsHint: 'Frühere Besuche ohne Datum werden im Diagramm nicht erfunden.',
  cultAllOption: 'Alle Gottesdienste',
};

const NL_SIMP: SimpatizantesExtendedStrings = {
  ...EN_SIMP,
  birthdayLabel: 'Geboortedatum',
  birthdayCol: 'Leeftijd & verjaardag',
  yearsOldWord: 'jr',
  sexLabel: 'Geslacht *',
  sexFemaleLabel: 'Vrouw',
  sexMaleLabel: 'Man',
  sexRequiredErr: 'Selecteer Vrouw of Man om op te slaan.',
  floorLabel: 'Verdieping',
  floorSelectPrompt: 'Kies verdieping...',
  doorLabel: 'Deur',
  doorSelectPrompt: 'Kies deur...',
  referenceLabel: 'Referentie (optioneel)',
  optionalSelectLabel: 'Optioneel',
  generalViewTab: 'Algemeen overzicht',
  upcomingBirthdaysTab: 'Binnenkort jarig',
  configureCommitteesBtn: 'Leeftijdsgroepen',
  unassignedCommitteeLabel: 'Buiten leeftijdsbereik',
  pdfPageWord: 'Pagina',
  pdfOfWord: 'van',
};

const IT_SIMP: SimpatizantesExtendedStrings = {
  ...EN_SIMP,
  birthdayLabel: 'Data di nascita',
  birthdayCol: 'Età e compleanno',
  yearsOldWord: 'anni',
  sexLabel: 'Sesso *',
  sexFemaleLabel: 'Femminile',
  sexMaleLabel: 'Maschile',
  sexRequiredErr: 'Seleziona Femminile o Maschile per salvare.',
  floorLabel: 'Piano',
  floorSelectPrompt: 'Seleziona piano...',
  doorLabel: 'Interno / Porta',
  doorSelectPrompt: 'Seleziona porta...',
  referenceLabel: 'Riferimento (opzionale)',
  optionalSelectLabel: 'Opzionale',
  generalViewTab: 'Vista generale',
  upcomingBirthdaysTab: 'Prossimi compleanni',
  configureCommitteesBtn: 'Fasce d’età',
  unassignedCommitteeLabel: 'Senza comitato per fascia',
  pdfPageWord: 'Pagina',
  pdfOfWord: 'di',
};

const DA_SIMP: SimpatizantesExtendedStrings = {
  ...EN_SIMP,
  birthdayLabel: 'Fødselsdag',
  birthdayCol: 'Alder & fødselsdag',
  yearsOldWord: 'år',
  sexLabel: 'Køn *',
  sexFemaleLabel: 'Kvinde',
  sexMaleLabel: 'Mand',
  generalViewTab: 'Generel visning',
  upcomingBirthdaysTab: 'Kommende fødselsdage',
  configureCommitteesBtn: 'Aldersgrupper',
  pdfPageWord: 'Side',
  pdfOfWord: 'af',
};

const FI_SIMP: SimpatizantesExtendedStrings = {
  ...EN_SIMP,
  birthdayLabel: 'Syntymäpäivä',
  birthdayCol: 'Ikä ja syntymäpäivä',
  yearsOldWord: 'v',
  sexLabel: 'Sukupuoli *',
  sexFemaleLabel: 'Nainen',
  sexMaleLabel: 'Mies',
  generalViewTab: 'Yleisnäkymä',
  upcomingBirthdaysTab: 'Tulevat syntymäpäivät',
  configureCommitteesBtn: 'Ikärajat',
  pdfPageWord: 'Sivu',
  pdfOfWord: '/',
};

const NB_SIMP: SimpatizantesExtendedStrings = {
  ...EN_SIMP,
  birthdayLabel: 'Fødselsdag',
  birthdayCol: 'Alder og bursdag',
  yearsOldWord: 'år',
  sexLabel: 'Kjønn *',
  sexFemaleLabel: 'Kvinne',
  sexMaleLabel: 'Mann',
  generalViewTab: 'Generell visning',
  upcomingBirthdaysTab: 'Kommende bursdager',
  configureCommitteesBtn: 'Aldersgrenser',
  pdfPageWord: 'Side',
  pdfOfWord: 'av',
};

const PL_SIMP: SimpatizantesExtendedStrings = {
  ...EN_SIMP,
  birthdayLabel: 'Data urodzenia',
  birthdayCol: 'Wiek i urodziny',
  yearsOldWord: 'lat',
  sexLabel: 'Płeć *',
  sexFemaleLabel: 'Kobieta',
  sexMaleLabel: 'Mężczyzna',
  generalViewTab: 'Widok ogólny',
  upcomingBirthdaysTab: 'Nadchodzące urodziny',
  configureCommitteesBtn: 'Przedziały wiekowe',
  unassignedCommitteeLabel: 'Poza przedziałami',
  pdfPageWord: 'Strona',
  pdfOfWord: 'z',
};

const CS_SIMP: SimpatizantesExtendedStrings = {
  ...EN_SIMP,
  birthdayLabel: 'Datum narození',
  birthdayCol: 'Věk a narozeniny',
  yearsOldWord: 'let',
  sexLabel: 'Pohlaví *',
  sexFemaleLabel: 'Žena',
  sexMaleLabel: 'Muž',
  generalViewTab: 'Celkový přehled',
  upcomingBirthdaysTab: 'Blížící se narozeniny',
  configureCommitteesBtn: 'Věkové kategorie',
  unassignedCommitteeLabel: 'Mimo věková rozmezí',
  pdfPageWord: 'Strana',
  pdfOfWord: 'z',
};

const RO_SIMP: SimpatizantesExtendedStrings = {
  ...EN_SIMP,
  birthdayLabel: 'Data nașterii',
  birthdayCol: 'Vârstă și zi de naștere',
  yearsOldWord: 'ani',
  sexLabel: 'Sex *',
  sexFemaleLabel: 'Feminin',
  sexMaleLabel: 'Masculin',
  generalViewTab: 'Vedere generală',
  upcomingBirthdaysTab: 'Zile de naștere apropiate',
  configureCommitteesBtn: 'Intervale de vârstă',
  unassignedCommitteeLabel: 'Fără comitet după interval',
  pdfPageWord: 'Pagină',
  pdfOfWord: 'din',
};

export const SIMPATIZANTES_EXT_I18N: Record<AppLanguage, SimpatizantesExtendedStrings> = {
  es: ES_SIMP,
  en: EN_SIMP,
  fr: FR_SIMP,
  pt: PT_SIMP,
  de: DE_SIMP,
  nl: NL_SIMP,
  it: IT_SIMP,
  'de-AT': DE_SIMP,
  da: DA_SIMP,
  fi: FI_SIMP,
  nb: NB_SIMP,
  pl: PL_SIMP,
  cs: CS_SIMP,
  ro: RO_SIMP,
};
