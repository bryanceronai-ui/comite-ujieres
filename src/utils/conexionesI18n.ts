import { AppLanguage } from './i18n';

export interface ConexionesDictionary {
  pageTitle: string;
  pageSubtitle: string;
  // Top local server panel
  serverStatusActive: string;
  serverStatusPaused: string;
  serverToggleAria: string;
  serverPortLabel: string;
  serverLocalNameLabel: string;
  serverWifiIpLabel: string;
  serverPrimaryTag: string;
  serverRefreshIpBtn: string;
  serverIpUpdatedNotice: string;
  serverIpManualHint: string;
  serverElectronNotice: string;
  serverEditBtn: string;
  serverCopyBtn: string;
  serverCopiedBtn: string;
  serverOpenClientBtn: string;
  serverOpenPastorBtn: string;
  // Edit server inline form
  editHostLabel: string;
  editIpLabel: string;
  editPortLabel: string;
  editSaveBtn: string;
  editRestoreBtn: string;
  editCancelBtn: string;
  editValidationHostIp: string;
  editValidationPort: string;
  // Left modular block: QR & PIN Access
  qrCardTitle: string;
  qrCardSubtitle: string;
  qrTargetLabel: string;
  requirePinLabel: string;
  changePinBtn: string;
  pinHint: string;
  // Right top modular block: Committee Permissions & Pastor Real-Time
  committeeCardTitle: string;
  committeeCardSubtitle: string;
  ushersRoleTitle: string;
  ushersRoleDesc: string;
  evangelismRoleTitle: string;
  evangelismRoleDesc: string;
  protectRefamToggle: string;
  evangelismPinLabel: string;
  changeEvangelismPinBtn: string;
  pastorRoleTitle: string;
  pastorRoleDesc: string;
  pastorRealtimeToggle: string;
  // Right bottom modular block: Connected Devices
  devicesCardTitle: string;
  devicesCardSubtitle: string;
  devicesPendingCount: string;
  devicesOnlineCount: string;
  waitApprovalToggle: string;
  waitApprovalHint: string;
  noDevicesTitle: string;
  noDevicesDesc: string;
  roleUjier: string;
  roleEvangelismo: string;
  rolePastor: string;
  typeMovil: string;
  typeTablet: string;
  typePc: string;
  statusAllowed: string;
  statusPending: string;
  statusBlocked: string;
  allowBtn: string;
  blockBtn: string;
  removeBtn: string;
  modRegistro: string;
  modSimpatizantes: string;
  modRefam: string;
  modGraficos: string;
  modUbicacion: string;
  modTurnos: string;
  modRuleta: string;
  modUsuario: string;
  defaultPermsTitle: string;
  defaultPermsHint: string;
  permsAllLabel: string;
  permsNoneLabel: string;
  permsCountPrefix: string;
  securityFootnote: string;
}

const ES_DICT: ConexionesDictionary = {
  pageTitle: 'Conexiones en red local',
  pageSubtitle:
    'Servidor Wi-Fi de esta iglesia para conectar móviles, tablets y PC de ujieres, evangelismo y Pastor en tiempo real.',
  serverStatusActive: 'Servidor local activo',
  serverStatusPaused: 'Servidor local en pausa',
  serverToggleAria: 'Activar o pausar servidor local',
  serverPortLabel: 'Puerto',
  serverLocalNameLabel: 'Nombre local',
  serverWifiIpLabel: 'IP Wi-Fi del equipo',
  serverPrimaryTag: 'En QR',
  serverRefreshIpBtn: 'Actualizar IP',
  serverIpUpdatedNotice: 'IP Wi-Fi detectada y QR actualizado',
  serverIpManualHint: 'Si tu red oculta la IP automática, puedes editarla manualmente en «Editar servidor».',
  serverElectronNotice: 'Listo para servidor local integrado en el instalador .exe de cada iglesia.',
  serverEditBtn: 'Editar servidor',
  serverCopyBtn: 'Copiar dirección',
  serverCopiedBtn: 'Dirección copiada',
  serverOpenClientBtn: 'Abrir vista móvil / tablet',
  serverOpenPastorBtn: 'Abrir vista Pastor',
  editHostLabel: 'Nombre local en red (ej. iglesia.local)',
  editIpLabel: 'IP Wi-Fi local (ej. 192.168.1.21)',
  editPortLabel: 'Puerto',
  editSaveBtn: 'Guardar servidor',
  editRestoreBtn: 'Restaurar valores base',
  editCancelBtn: 'Cancelar',
  editValidationHostIp: 'Indica un nombre local y una dirección IP válidos.',
  editValidationPort: 'El puerto debe ser un número entero entre 1 y 65535.',
  qrCardTitle: 'Acceso por QR y clave',
  qrCardSubtitle: 'Escanea desde el mismo Wi-Fi de la iglesia. El QR se actualiza al instante si cambia la IP o el puerto.',
  qrTargetLabel: 'Destino del QR activo',
  requirePinLabel: 'Pedir clave para entrar',
  changePinBtn: 'Cambiar clave',
  pinHint:
    'Quien escanea el QR entra directo con la clave incluida; quien escribe la URL manualmente deberá introducir estos 4 dígitos.',
  committeeCardTitle: 'Permisos por comité y acceso pastoral',
  committeeCardSubtitle: 'Separa el alcance de ujieres y protege el módulo REFAM de Evangelismo.',
  ushersRoleTitle: 'Comité de Ujieres',
  ushersRoleDesc: 'Acceso a conteo de asistencia, fichas de visitas y turnos asignados.',
  evangelismRoleTitle: 'Comité de Evangelismo · REFAM',
  evangelismRoleDesc: 'Casas REFAM, participantes y reportes de reuniones de amistad.',
  protectRefamToggle: 'Proteger REFAM con clave propia de Evangelismo',
  evangelismPinLabel: 'Clave REFAM',
  changeEvangelismPinBtn: 'Cambiar clave REFAM',
  pastorRoleTitle: 'Vista en tiempo real para el Pastor',
  pastorRoleDesc:
    'Permite al Pastor consultar asistencia en vivo, visitas, turnos de hoy y resumen REFAM desde móvil, tablet o PC en el mismo Wi-Fi.',
  pastorRealtimeToggle: 'Habilitar acceso en tiempo real para el Pastor',
  devicesCardTitle: 'Dispositivos en red Wi-Fi',
  devicesCardSubtitle: 'Móviles, tablets y PC vinculados, su rol de comité y los módulos habilitados.',
  devicesPendingCount: 'en espera',
  devicesOnlineCount: 'conectados',
  waitApprovalToggle: 'Los dispositivos nuevos esperan mi permiso',
  waitApprovalHint:
    'Activado, cualquier móvil, tablet o PC nuevo queda en espera hasta que pulses «Permitir».',
  noDevicesTitle: 'Sin dispositivos vinculados todavía',
  noDevicesDesc:
    'Cuando un ujier, miembro de evangelismo o el Pastor abra la dirección local o escanee el QR, aparecerá aquí para autorizarlo.',
  roleUjier: 'Ujier',
  roleEvangelismo: 'Evangelismo',
  rolePastor: 'Pastor',
  typeMovil: 'Móvil',
  typeTablet: 'Tablet',
  typePc: 'PC',
  statusAllowed: 'Permitido',
  statusPending: 'En espera',
  statusBlocked: 'Bloqueado',
  allowBtn: 'Permitir',
  blockBtn: 'Bloquear',
  removeBtn: 'Quitar',
  modRegistro: 'Registro por reunión',
  modSimpatizantes: 'Simpatizantes',
  modRefam: 'REFAM',
  modGraficos: 'Gráficos',
  modUbicacion: 'Ubicación y zonas',
  modTurnos: 'Turnos del comité',
  modRuleta: 'Ruleta',
  modUsuario: 'Usuario',
  defaultPermsTitle: 'Permisos al conectar un dispositivo nuevo',
  defaultPermsHint:
    'Elige a qué módulos de la aplicación podrá ingresar por defecto cada persona que se conecte; luego puedes ajustarlos en cada dispositivo antes o después de pulsar «Permitir».',
  permsAllLabel: 'Permisos: todos',
  permsNoneLabel: 'Sin módulos',
  permsCountPrefix: 'Permisos',
  securityFootnote:
    'Cada equipo guarda su sesión local en la red de la iglesia. Si cambias la clave de acceso o activas «Los dispositivos nuevos esperan mi permiso», revocas entradas no autorizadas.',
};

const EN_DICT: ConexionesDictionary = {
  pageTitle: 'Local Network Connections',
  pageSubtitle:
    'Church Wi-Fi local server to connect phones, tablets, and PCs for ushers, evangelism, and the Pastor in real time.',
  serverStatusActive: 'Local server active',
  serverStatusPaused: 'Local server paused',
  serverToggleAria: 'Toggle local server state',
  serverPortLabel: 'Port',
  serverLocalNameLabel: 'Local hostname',
  serverWifiIpLabel: 'Team Wi-Fi IP',
  serverPrimaryTag: 'Active QR',
  serverRefreshIpBtn: 'Refresh IP',
  serverIpUpdatedNotice: 'Wi-Fi IP detected and QR updated',
  serverIpManualHint: 'If your browser masks the LAN IP automatically, set it manually in "Edit server".',
  serverElectronNotice: 'Ready to bind directly with the church desktop .exe local server.',
  serverEditBtn: 'Edit server',
  serverCopyBtn: 'Copy address',
  serverCopiedBtn: 'Address copied',
  serverOpenClientBtn: 'Open mobile / tablet view',
  serverOpenPastorBtn: 'Open Pastor view',
  editHostLabel: 'Local hostname (e.g. iglesia.local)',
  editIpLabel: 'Local Wi-Fi IP (e.g. 192.168.1.21)',
  editPortLabel: 'Port',
  editSaveBtn: 'Save server',
  editRestoreBtn: 'Restore defaults',
  editCancelBtn: 'Cancel',
  editValidationHostIp: 'Provide both a valid local hostname and IP address.',
  editValidationPort: 'Port must be an integer between 1 and 65535.',
  qrCardTitle: 'QR & PIN Access',
  qrCardSubtitle: 'Scan on the same church Wi-Fi. QR updates immediately when IP or port changes.',
  qrTargetLabel: 'Active QR target',
  requirePinLabel: 'Require PIN to enter',
  changePinBtn: 'Change PIN',
  pinHint:
    'Scanning the QR enters with the PIN pre-filled; typing the URL manually requires these 4 digits.',
  committeeCardTitle: 'Committee Permissions & Pastoral Access',
  committeeCardSubtitle: 'Separate usher duties and protect Evangelism REFAM data with its own PIN.',
  ushersRoleTitle: 'Ushers Committee',
  ushersRoleDesc: 'Access to attendance counting, visitor cards, and assigned shifts.',
  evangelismRoleTitle: 'Evangelism Committee · REFAM',
  evangelismRoleDesc: 'REFAM host homes, participants, and friendship meeting logs.',
  protectRefamToggle: 'Protect REFAM with dedicated Evangelism PIN',
  evangelismPinLabel: 'REFAM PIN',
  changeEvangelismPinBtn: 'Change REFAM PIN',
  pastorRoleTitle: 'Real-Time Pastor View',
  pastorRoleDesc:
    'Allows the Pastor to view live attendance, visitors, today’s shifts, and REFAM summary from mobile, tablet, or PC.',
  pastorRealtimeToggle: 'Enable real-time Pastor access',
  devicesCardTitle: 'Devices on Church Wi-Fi',
  devicesCardSubtitle: 'Connected phones, tablets, and PCs, their committee role, and module toggles.',
  devicesPendingCount: 'pending',
  devicesOnlineCount: 'online',
  waitApprovalToggle: 'New devices wait for my approval',
  waitApprovalHint:
    'When enabled, any new phone, tablet, or PC waits until you click "Allow".',
  noDevicesTitle: 'No linked devices yet',
  noDevicesDesc:
    'Once an usher, evangelism member, or the Pastor opens the local URL or scans the QR, they will appear here.',
  roleUjier: 'Usher',
  roleEvangelismo: 'Evangelism',
  rolePastor: 'Pastor',
  typeMovil: 'Phone',
  typeTablet: 'Tablet',
  typePc: 'PC',
  statusAllowed: 'Allowed',
  statusPending: 'Pending',
  statusBlocked: 'Blocked',
  allowBtn: 'Allow',
  blockBtn: 'Block',
  removeBtn: 'Remove',
  modRegistro: 'Meeting attendance',
  modSimpatizantes: 'Visitors & Friends',
  modRefam: 'REFAM',
  modGraficos: 'Charts',
  modUbicacion: 'Location & Zones',
  modTurnos: 'Committee Shifts',
  modRuleta: 'Prize Wheel',
  modUsuario: 'Church Profile',
  defaultPermsTitle: 'Permissions when a new device connects',
  defaultPermsHint:
    'Choose which app modules each newly connected device can enter by default; you can customize them per device before or after clicking "Allow".',
  permsAllLabel: 'Permissions: all',
  permsNoneLabel: 'No modules',
  permsCountPrefix: 'Permissions',
  securityFootnote:
    'Devices stay authenticated per church local network. Changing the PIN or requiring approval revokes untrusted entries.',
};

const FR_DICT: ConexionesDictionary = {
  ...EN_DICT,
  pageTitle: 'Connexions réseau local',
  serverStatusActive: 'Serveur local actif',
  serverStatusPaused: 'Serveur local en pause',
  serverPortLabel: 'Port',
  serverLocalNameLabel: 'Nom local',
  serverWifiIpLabel: 'IP Wi-Fi locale',
  serverRefreshIpBtn: 'Actualiser IP',
  serverEditBtn: 'Modifier serveur',
  serverCopyBtn: 'Copier adresse',
  serverCopiedBtn: 'Adresse copiée',
  serverOpenClientBtn: 'Vue mobile / tablette',
  serverOpenPastorBtn: 'Vue Pasteur',
  requirePinLabel: 'Exiger le code PIN',
  changePinBtn: 'Changer le PIN',
  protectRefamToggle: 'Protéger REFAM avec un code propre',
  pastorRealtimeToggle: 'Activer l’accès temps réel du Pasteur',
  waitApprovalToggle: 'Les nouveaux appareils attendent mon accord',
  allowBtn: 'Autoriser',
  blockBtn: 'Bloquer',
  removeBtn: 'Retirer',
  modRegistro: 'Présences',
  modSimpatizantes: 'Visiteurs',
  modRefam: 'REFAM',
  modGraficos: 'Graphiques',
  modUbicacion: 'Zones & Lieux',
  modTurnos: 'Tours du comité',
  modRuleta: 'Roue',
  modUsuario: 'Profil église',
};

const PT_DICT: ConexionesDictionary = {
  ...EN_DICT,
  pageTitle: 'Conexões em rede local',
  serverStatusActive: 'Servidor local ativo',
  serverStatusPaused: 'Servidor local em pausa',
  serverPortLabel: 'Porta',
  serverLocalNameLabel: 'Nome local',
  serverWifiIpLabel: 'IP Wi-Fi local',
  serverRefreshIpBtn: 'Atualizar IP',
  serverEditBtn: 'Editar servidor',
  serverCopyBtn: 'Copiar endereço',
  serverCopiedBtn: 'Endereço copiado',
  serverOpenClientBtn: 'Abrir vista celular / tablet',
  serverOpenPastorBtn: 'Abrir vista Pastor',
  requirePinLabel: 'Exigir senha para entrar',
  changePinBtn: 'Mudar senha',
  protectRefamToggle: 'Proteger REFAM com senha própria',
  pastorRealtimeToggle: 'Ativar acesso em tempo real do Pastor',
  waitApprovalToggle: 'Novos dispositivos aguardam permissão',
  allowBtn: 'Permitir',
  blockBtn: 'Bloquear',
  removeBtn: 'Remover',
  modRegistro: 'Registro de culto',
  modSimpatizantes: 'Visitantes',
  modRefam: 'REFAM',
  modGraficos: 'Gráficos',
  modUbicacion: 'Locais e zonas',
  modTurnos: 'Escalas',
  modRuleta: 'Roleta',
  modUsuario: 'Perfil da igreja',
  defaultPermsTitle: 'Permissões ao conectar novo dispositivo',
  permsAllLabel: 'Permissões: todas',
};

export function getConexionesDict(lang: AppLanguage): ConexionesDictionary {
  switch (lang) {
    case 'en':
      return EN_DICT;
    case 'fr':
      return FR_DICT;
    case 'pt':
      return PT_DICT;
    case 'es':
    default:
      return ES_DICT;
  }
}
