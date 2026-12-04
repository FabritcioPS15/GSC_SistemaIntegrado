import { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
// Forzar importación para evitar caché
import { Home, Settings, HelpCircle, Menu, Image as ImageIcon, Check, User as UserIcon, LogOut, ChevronRight, Calendar, AlertTriangle, MapPin, RefreshCw, Search, Bell, ScanLine } from 'lucide-react';
import { supabase, SutranVisit } from '../../compartido/servicios/supabase';
import { useAuth } from '../proveedores/ContextoAutenticacion';
import { useRoles } from '../proveedores/ContextoRoles';
import NotificationsFinal from '../../compartido/componentes/NotificacionesFinales';
import { RoleIcon, getRoleSolidStyle } from '../../compartido/componentes/interfaz/RolVisual';
import Loader from '../../compartido/componentes/interfaz/Cargador';
import NavbarDropdown from '../../compartido/componentes/interfaz/DesplegableNavbar';
import PanelNotificaciones from './PanelNotificaciones';
import EscanerQR from '../../compartido/componentes/interfaz/EscanerQR';

const ROUTE_LABELS: Record<string, string> = {
    // Módulos principales
    'dashboard': 'Dashboard',
    'inventory': 'Inventario',
    'cameras': 'Cámaras',
    'camara': 'Cámaras',
    'maintenance': 'Mantenimiento',
    'sent': 'Enviados',
    'checklist': 'Checklist',
    'vacations': 'Vacaciones',
    'cvs': 'Recursos Humanos',
    'sutran': 'Sutran',
    'cartas': 'Cartas SUTRAN',
    'presentados': 'Presentados en Inspecciones',
    'settings': 'Configuración',
    'locations': 'Sedes',
    'companies': 'Empresas',
    'mtc': 'MTC Accesos',
    'users': 'Usuarios',
    'servers': 'Servidores',
    'flota-vehicular': 'Flota Vehicular',
    'requests': 'Requerimientos',
    'spare-parts': 'Repuestos',
    'titulos-habilitantes': 'Títulos Habilitantes',
    'planos-defensa-civil': 'Planos Defensa Civil',
    'audit': 'Auditoría',
    'integrity': 'Integridad',
    'diagnostic': 'Diagnóstico',
    'connection-test': 'Prueba de Conexión',
    'quick-diagnostic': 'Diagnóstico Rápido',
    'tickets': 'Mesa de Ayuda',

    // Sub-rutas específicas
    'activo': 'Activo',
    'asset': 'Activo',
    'mine': 'Mis Tickets',
    'reports': 'Reportes',
    'painpoint': 'Puntos Críticos',
    'comentarios': 'Observaciones',
    'observaciones': 'Observaciones',
    'future-visits': 'Próximas Visitas',
    'all': 'Ver Todo',

    // Tipos de Negocio
    'escon': 'ESCON',
    'ecsal': 'ECSAL',
    'citv': 'CITV',
    'policlinico': 'ECSAL',
    'escuela_conductores': 'ESCON',
    'revision': 'CITV',
    'lima': 'Lima',
    'provincias': 'Provincias',

    // Estados
    'pending': 'Pendientes',
    'in-progress': 'En Progreso',
    'completed': 'Completados',

    // Categorías de Inventario / Mantenimiento
    'tecnologia': 'Tecnología',
    'muebles': 'Muebles y Enseres',
    'herramientas': 'Herramientas e Instalaciones',
    'infraestructura': 'Infraestructura',
    'vehiculos': 'Vehículos',
    'equipos_de_linea': 'Equipos de Línea',
    'equipos-de-linea': 'Equipos de Línea',
    'pc': 'Equipos de Línea',
    'servidores': 'Servidores',
    'impresoras': 'Impresoras',
    'laptops': 'Laptops',
    'pcs': 'PCs',
    'monitores': 'Monitores',
    'switches': 'Switches',
    'routers': 'Routers',
    'access-points': 'Access Points',
    'radios': 'Radios',
    'nvr': 'NVRs',
    'dvr': 'DVRs',
    'antenas': 'Antenas',
    'herramientas-manuales': 'Herramientas Manuales',
    'herramientas-electricas': 'Herramientas Eléctricas',
    'equipos-medicion': 'Equipos de Medición',
    'mobiliario': 'Mobiliario',
    'sillas': 'Sillas y Sillones',
    'escritorios': 'Escritorios',
    'estantes': 'Archivadores y Estantes',
    'linea-blanca': 'Línea Blanca',
    'aire-acondicionado': 'Aire Acondicionado',
    'generadores': 'Grupos Electrógenos',
    'pozo-tierra': 'Pozos a Tierra',
    'extintores': 'Extintores',
    'luces-emergencia': 'Luces de Emergencia',
    'tableros-electricos': 'Tableros Eléctricos',
    'disks': 'Discos Duros',
    'cameras-disks': 'Discos Duros',
    'ssh': 'Terminal SSH',
    'ftp': 'Servidores FTP',
};


type TopHeaderProps = {
    onMobileMenuClick?: () => void;
    sidebarCollapsed?: boolean;
};



export default function TopHeader({ onMobileMenuClick, sidebarCollapsed }: TopHeaderProps) {
    const { user, updateProfile, logout } = useAuth();
    const { getRoleDefinition, getRoleLabel } = useRoles();
    const navigate = useNavigate();
    const location = useLocation();
    const showBreadcrumbs = location.pathname !== '/login'; // Mostrar breadcrumb siempre excepto en login
    const currentPath = location.pathname;

    // Helper para formatear o buscar la etiqueta de cada segmento del breadcrumb
    const getSegmentLabel = (segment: string): string => {
        const lower = segment.toLowerCase();
        if (ROUTE_LABELS[lower]) return ROUTE_LABELS[lower];

        // Detectar si es un UUID o un ID numérico para mostrar 'Detalle'
        if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(segment) || /^\d+$/.test(segment)) {
            return 'Detalle';
        }

        // Formato por defecto: convertir guiones y subguiones a espacios y Capitalizar
        return segment
            .replace(/[-_]/g, ' ')
            .replace(/\b\w/g, l => l.toUpperCase());
    };

    // Etiqueta dinámica para la ficha de un activo (/inventory/activo/:id o /asset/:id)
    const [assetCrumbLabel, setAssetCrumbLabel] = useState<string | null>(null);
    useEffect(() => {
        const match = location.pathname.match(/\/inventory\/(?:activo|asset)\/([^/?#]+)/);
        if (!match) {
            setAssetCrumbLabel(null);
            return;
        }
        const assetId = match[1];
        let cancelled = false;
        supabase
            .from('assets')
            .select('codigo_patrimonial, codigo_unico, nombre, item')
            .eq('id', assetId)
            .maybeSingle()
            .then(({ data }) => {
                if (cancelled) return;
                const label = data?.codigo_patrimonial || data?.codigo_unico || data?.nombre || data?.item;
                setAssetCrumbLabel(label ? String(label) : null);
            });
        return () => { cancelled = true; };
    }, [location.pathname]);

    const breadcrumbItems = useMemo(() => {
        const pathnames = location.pathname.split('/').filter(Boolean);
        return pathnames.map((name, index) => {
            const isLast = index === pathnames.length - 1;
            const fullPath = `/${pathnames.slice(0, index + 1).join('/')}`;
            const label = isLast && assetCrumbLabel ? assetCrumbLabel : getSegmentLabel(name);
            return {
                name,
                label,
                path: fullPath,
                isLast,
            };
        });
    }, [location.pathname, assetCrumbLabel]);



    const [showUserSettings, setShowUserSettings] = useState(false);

    const [showNotifications, setShowNotifications] = useState(false);

    const [showSutranPopup, setShowSutranPopup] = useState(false);

    const [showHelpModal, setShowHelpModal] = useState(false);

    const [showScanner, setShowScanner] = useState(false);

    const [sutranNotifications, setSutranNotifications] = useState<SutranVisit[]>([]);

    const [sutranLoading, setSutranLoading] = useState(true);

    const [sutranError, setSutranError] = useState(false);

    const [sutranRefreshKey, setSutranRefreshKey] = useState(0);

    const [userLocation, setUserLocation] = useState<string>('');


    const settingsRef = useRef<HTMLDivElement>(null);

    const sutranPopupRef = useRef<HTMLDivElement>(null);

    const helpRef = useRef<HTMLDivElement>(null);













    // Temp state for editing user profile

    const [editName, setEditName] = useState(user?.full_name || '');

    const [editAvatar, setEditAvatar] = useState(user?.avatar_url || '');

    const [isSaving, setIsSaving] = useState(false);



    useEffect(() => {

        if (user) {

            setEditName(user.full_name);

            setEditAvatar(user.avatar_url || '');

        }

    }, [user]);



    // Fetch user's location name with Realtime updates

    useEffect(() => {

        const fetchUserLocation = async () => {

            if (user?.location_id) {

                const { data } = await supabase

                    .from('locations')

                    .select('name')

                    .eq('id', user.location_id)

                    .single();



                if (data) {

                    setUserLocation(data.name);

                }

            } else {

                setUserLocation('');

            }

        };



        fetchUserLocation();



        // Subscribe to location changes

        const locationSubscription = supabase

            .channel('location-changes')

            .on('postgres_changes', {

                event: 'UPDATE',

                schema: 'public',

                table: 'locations',

                filter: `id=eq.${user?.location_id}`

            }, (payload) => {

                if (payload.new && 'name' in payload.new) {

                    setUserLocation(payload.new.name as string);

                }

            })

            .subscribe();



        return () => {

            supabase.removeChannel(locationSubscription);

        };

    }, [user?.location_id]);



    useEffect(() => {
        const toLocalDateStr = (d: Date) =>
            `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

        setSutranLoading(true);
        setSutranError(false);

        const fetchSutranNotifications = async () => {
            try {
                const today = new Date();
                const thirtyDaysAgo = new Date();
                thirtyDaysAgo.setDate(today.getDate() - 30);
                const thirtyDaysFromNow = new Date();
                thirtyDaysFromNow.setDate(today.getDate() + 30);

                const { data, error } = await supabase
                    .from('sutran_visits')
                    .select('*')
                    .in('status', ['pending', 'in_progress'])
                    .gte('visit_date', toLocalDateStr(thirtyDaysAgo))
                    .lte('visit_date', toLocalDateStr(thirtyDaysFromNow))
                    .order('visit_date', { ascending: true });

                if (error) throw error;
                setSutranNotifications((data ?? []) as SutranVisit[]);
                setSutranError(false);
            } catch (error) {
                console.error('Error al cargar las visitas SUTRAN:', error);
                setSutranError(true);
            } finally {
                setSutranLoading(false);
            }
        };

        fetchSutranNotifications();

        const channel = supabase
            .channel('sutran-visits-changes')
            .on('postgres_changes', {
                event: '*',
                schema: 'public',
                table: 'sutran_visits'
            }, () => {
                fetchSutranNotifications();
            })
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [sutranRefreshKey]);



    // Close dropdowns on click outside

    useEffect(() => {

        const handleClickOutside = (event: MouseEvent) => {


            if (settingsRef.current && !settingsRef.current.contains(event.target as Node)) {

                setShowUserSettings(false);

            }

            if (sutranPopupRef.current && !sutranPopupRef.current.contains(event.target as Node)) {

                setShowSutranPopup(false);

            }

            if (helpRef.current && !helpRef.current.contains(event.target as Node)) {

                setShowHelpModal(false);

            }

        };

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key !== 'Escape') return;
            setShowUserSettings(false);
            setShowNotifications(false);
            setShowSutranPopup(false);
            setShowHelpModal(false);
        };

        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('keydown', handleKeyDown);

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleKeyDown);
        };

    }, []);






    const handleSaveProfile = async () => {

        try {

            setIsSaving(true);

            await updateProfile({

                full_name: editName,

                avatar_url: editAvatar || undefined

            });

            setShowUserSettings(false);

        } catch (error) {

            console.error('Error saving profile:', error);

            alert('Error al guardar el perfil');

        } finally {

            setIsSaving(false);

        }

    };



    const getDaysRemaining = (dateString: string) => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const targetDate = new Date(dateString);
        targetDate.setHours(0, 0, 0, 0);

        const diffDays = Math.ceil((targetDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

        if (diffDays === 0) return 'Hoy';
        if (diffDays === 1) return 'Mañana';
        if (diffDays > 1) return `en ${diffDays} días`;
        return `Vencida (hace ${Math.abs(diffDays)} días)`;
    };

    const formatVisitDate = (dateString: string) => {
        const normalizedDate = dateString.includes('T') ? dateString : `${dateString}T12:00:00`;
        return new Date(normalizedDate).toLocaleDateString('es-PE', {
            day: '2-digit',
            month: 'short',
        });
    };

    const handleNotificationsOpenChange = (open: boolean) => {
        setShowNotifications(open);
        if (open) {
            setShowUserSettings(false);
            setShowSutranPopup(false);
        }
    };

    // Procesar resultado del escáner QR: URL de ficha o código/ID de activo
    const handleScanResult = async (texto: string) => {
        setShowScanner(false);
        const raw = texto.trim();
        if (!raw) return;

        // Si el QR contiene una URL del sistema, extraer el ID del activo
        const urlMatch = raw.match(/\/(?:activo|asset)\/([^/?#]+)/);
        if (urlMatch) {
            navigate(`/inventory/activo/${urlMatch[1]}`);
            return;
        }

        // Si es un código/ID suelto, buscar el activo en la BD
        try {
            const { data } = await supabase
                .from('assets')
                .select('id')
                .or(`id.eq.${raw},codigo_patrimonial.eq.${raw},codigo_unico.eq.${raw}`)
                .maybeSingle();

            if (data) {
                navigate(`/inventory/activo/${data.id}`);
            } else {
                alert('No se encontró un activo con ese código QR.');
            }
        } catch {
            alert('Error al buscar el activo escaneado.');
        }
    };

    return (

        <header className={`h-14 bg-white text-gray-800 font-sans flex items-center justify-between sticky top-0 z-[100] shadow-lg border-b border-gray-200 transition-all duration-300 ${sidebarCollapsed ? 'lg:px-6 px-6' : 'lg:px-6 px-6'}`}>

            <div className="flex items-center gap-4 lg:gap-8 overflow-hidden">

                <button

                    className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors lg:hidden shrink-0 text-gray-700"

                    onClick={onMobileMenuClick}

                >

                    <Menu size={20} />

                </button>



                {/* Clean, Modern Breadcrumbs */}
                {showBreadcrumbs && (
                    <nav
                        className="hidden md:flex items-center gap-1.5 min-w-0 overflow-x-auto no-scrollbar py-1"
                        aria-label="Navegación de migajas de pan"
                    >
                        {/* Inicio / Root */}
                        <button
                            type="button"
                            onClick={() => navigate('/')}
                            className={`flex items-center gap-1.5 text-xs transition-colors shrink-0 select-none ${breadcrumbItems.length === 0
                                    ? 'font-medium text-[#002855]'
                                    : 'font-medium text-slate-500 hover:text-[#002855]'
                                }`}
                            title="Ir al Inicio"
                        >
                            <Home size={13} className={breadcrumbItems.length === 0 ? 'text-[#002855]' : 'text-slate-400'} />
                            <span>Inicio</span>
                            {breadcrumbItems.length === 0 && (
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0 animate-pulse" />
                            )}
                        </button>

                        {/* Migajas dinámicas */}
                        {breadcrumbItems.map((item) => (
                            <div key={item.path} className="flex items-center gap-1.5 shrink-0 min-w-0">
                                <ChevronRight size={13} className="text-slate-300 shrink-0" aria-hidden="true" />
                                {item.isLast ? (
                                    <div
                                        className="flex items-center gap-1.5 text-xs font-medium text-[#002855] max-w-[220px] truncate select-none"
                                        title={item.label}
                                    >
                                        <span className="truncate">{item.label}</span>
                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0 animate-pulse" />
                                    </div>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => navigate(item.path)}
                                        className="text-xs font-medium text-slate-500 hover:text-[#002855] transition-colors max-w-[150px] truncate select-none"
                                        title={`Navegar a ${item.label}`}
                                    >
                                        <span className="truncate">{item.label}</span>
                                    </button>
                                )}
                            </div>
                        ))}
                    </nav>
                )}
            </div>



            <div className="flex items-center gap-2">

                <div className="flex items-center gap-1">
                    <button
                        type="button"
                        onClick={() => setShowScanner(true)}
                        className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#002855] shadow-sm transition-all duration-300 hover:border-[#002855] hover:bg-[#002855]/5"
                        title="Escanear código QR"
                        aria-label="Escanear código QR"
                    >
                        <ScanLine size={18} />
                    </button>

                    <NotificationsFinal open={showNotifications} onOpenChange={handleNotificationsOpenChange} />

                    <div className="relative" ref={sutranPopupRef}>
                        <button
                            type="button"
                            onClick={() => {
                                setShowNotifications(false);
                                setShowUserSettings(false);
                                setShowSutranPopup(!showSutranPopup);
                            }}
                            className={`
                              relative flex h-10 w-10 items-center justify-center rounded-xl border transition-all duration-300
                              ${showSutranPopup
                                    ? 'border-orange-600 bg-orange-600 text-white shadow-lg shadow-orange-200'
                                    : 'border-orange-500 bg-orange-500 text-white shadow-sm shadow-orange-200 hover:border-orange-600 hover:bg-orange-600'}
                            `}
                            title="Visitas SUTRAN"
                            aria-label={`Visitas SUTRAN${sutranNotifications.length > 0 ? `, ${sutranNotifications.length} pendientes` : ''}`}
                            aria-expanded={showSutranPopup}
                            aria-haspopup="dialog"
                            aria-controls="sutran-navbar-dropdown"
                        >
                            <AlertTriangle size={18} />
                            {sutranNotifications.length > 0 && (
                                <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-white bg-rose-600 px-1 text-[9px] font-bold text-white shadow-sm">
                                    {sutranNotifications.length}
                                </span>
                            )}
                        </button>

                        {showSutranPopup && (
                            <NavbarDropdown
                                id="sutran-navbar-dropdown"
                                ariaLabel="Visitas SUTRAN"
                                title="Visitas SUTRAN"
                                subtitle={
                                    sutranLoading
                                        ? 'Cargando visitas...'
                                        : sutranError
                                            ? 'No se pudieron cargar las visitas'
                                            : sutranNotifications.length > 0
                                                ? `${sutranNotifications.length} visitas en seguimiento`
                                                : 'Sin visitas pendientes'
                                }
                                icon={<AlertTriangle size={18} />}
                                actions={sutranNotifications.length > 0 ? (
                                    <span className="rounded-full bg-white/15 px-2 py-1 text-[10px] font-bold">
                                        {sutranNotifications.length}
                                    </span>
                                ) : undefined}
                            >

                                <div className="min-h-0 flex-1 overflow-y-auto">
                                    {sutranLoading ? (
                                        <div className="flex flex-col items-center gap-3 p-8 text-center">
                                            <Loader size={24} color1="rgba(0,40,85,0.15)" color2="#002855" />
                                            <p className="text-xs font-medium text-slate-500">Cargando visitas...</p>
                                        </div>
                                    ) : sutranError ? (
                                        <div className="flex flex-col items-center p-8 text-center">
                                            <AlertTriangle size={30} className="mb-3 text-rose-300" />
                                            <p className="text-sm font-semibold text-slate-700">No se pudieron cargar las visitas</p>
                                            <button
                                                type="button"
                                                onClick={() => setSutranRefreshKey(current => current + 1)}
                                                className="mt-4 inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 transition-colors hover:bg-slate-50"
                                            >
                                                <RefreshCw size={13} /> Reintentar
                                            </button>
                                        </div>
                                    ) : sutranNotifications.length === 0 ? (
                                        <div className="p-8 text-center">
                                            <AlertTriangle size={30} className="mx-auto mb-3 text-slate-300" />
                                            <p className="text-sm font-semibold text-slate-600">No hay visitas próximas</p>
                                            <p className="mt-1 text-xs text-slate-400">No hay visitas pendientes en los próximos 30 días.</p>
                                        </div>
                                    ) : (
                                        sutranNotifications.map(visit => (
                                            <button
                                                key={visit.id}
                                                type="button"
                                                onClick={() => {
                                                    navigate('/sutran');
                                                    setShowSutranPopup(false);
                                                }}
                                                className="w-full border-b border-gray-100 p-4 text-left transition-colors last:border-b-0 hover:bg-slate-50 focus:bg-slate-50 focus:outline-none"
                                            >
                                                <div className="flex items-start gap-3">
                                                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-orange-100 bg-orange-50 text-orange-600">
                                                        <Calendar size={16} />
                                                    </div>
                                                    <div className="min-w-0 flex-1">
                                                        <div className="flex items-start justify-between gap-2">
                                                            <p className="truncate text-sm font-bold text-slate-900">{visit.location_name}</p>
                                                            <span className={`shrink-0 rounded-full px-2 py-0.5 text-[9px] font-bold ${visit.status === 'in_progress' ? 'bg-blue-50 text-blue-700' : 'bg-amber-50 text-amber-700'}`}>
                                                                {visit.status === 'in_progress' ? 'En progreso' : 'Pendiente'}
                                                            </span>
                                                        </div>
                                                        <p className="mt-1 flex items-center gap-1 truncate text-[11px] text-slate-500">
                                                            <UserIcon size={12} className="shrink-0" />
                                                            {visit.inspector_name || 'Por asignar'}
                                                        </p>
                                                        <div className="mt-2 flex items-center justify-between gap-2">
                                                            <span className="flex items-center gap-1 text-[11px] font-semibold text-slate-600">
                                                                <MapPin size={12} className="text-orange-500" />
                                                                {formatVisitDate(visit.visit_date)}
                                                            </span>
                                                            <span className="flex items-center gap-1 text-[11px] font-bold text-orange-600">
                                                                {getDaysRemaining(visit.visit_date)}
                                                                <ChevronRight size={12} />
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>
                                            </button>
                                        ))
                                    )}
                                </div>

                                <div className="shrink-0 border-t border-gray-100 bg-gray-50 p-3">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            navigate('/sutran');
                                            setShowSutranPopup(false);
                                        }}
                                        className="flex w-full items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold text-orange-600 transition-colors hover:bg-orange-50"
                                    >
                                        Ver todas las visitas <ChevronRight size={13} />
                                    </button>
                                </div>
                            </NavbarDropdown>
                        )}
                    </div>



                    {/* Help Button - Solo visible en cámaras */}

                    {currentPath.startsWith('/cameras') && (

                        <div className="relative" ref={helpRef}>

                            <button

                                onClick={() => setShowHelpModal(!showHelpModal)}

                                className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-700"

                                title="Ayuda Cámaras"

                            >

                                <HelpCircle size={18} />

                            </button>

                            {showHelpModal && (

                                <div className="absolute right-0 mt-2 w-96 bg-white rounded-xl shadow-2xl border border-gray-100 overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-200 origin-top-right">

                                    <div className="shrink-0 p-4 border-b border-gray-100 bg-[#001529] text-white">

                                        <div className="flex items-center gap-3">

                                            <div className="p-2 bg-white/20 rounded-lg">

                                                <HelpCircle size={20} />

                                            </div>

                                            <div>

                                                <h4 className="font-bold text-sm">Tutorial Cámaras</h4>

                                                <p className="text-[10px] opacity-80">Guía de uso del sistema de cámaras</p>

                                            </div>

                                        </div>

                                    </div>

                                    <div className="p-4">

                                        <div className="aspect-video bg-gray-900 rounded-lg mb-4 overflow-hidden">

                                            <video

                                                controls

                                                className="w-full h-full object-cover"

                                            >

                                                <source src="/tutorial-camaras.mp4" type="video/mp4" />

                                                Tu navegador no soporta el elemento de video.

                                            </video>

                                        </div>

                                        <div className="space-y-2">

                                            <h5 className="font-bold text-xs text-gray-700 tracking-widest">Temas cubiertos:</h5>

                                            <ul className="text-xs text-gray-600 space-y-1 list-disc list-inside">

                                                <li>Configuración de cámaras</li>

                                                <li>Acceso por URL</li>

                                                <li>Códigos de autenticación</li>

                                                <li>Visualización en tiempo real</li>

                                            </ul>

                                        </div>

                                    </div>

                                </div>

                            )}

                        </div>

                    )}



                    <div className="h-8 w-[1px] bg-gray-300 mx-1" />



                    {/* User Info - Estilo Moderno */}
                    <div className="hidden lg:flex min-w-0 max-w-[220px] flex-col items-end gap-1 mr-4 font-sans leading-tight">
                        <span className="w-full truncate text-[13px] font-bold text-slate-900" title={user?.full_name}>
                            {user?.full_name}
                        </span>
                        {userLocation && (
                            <span className="flex w-full items-center justify-end gap-1 text-[11px] font-semibold text-slate-600" title={userLocation}>
                                <MapPin size={11} className="shrink-0 text-blue-600" />
                                <span className="truncate">{userLocation}</span>
                            </span>
                        )}
                    </div>



                    {/* User Profile Settings - Premium Trigger */}
                    <div className="relative" ref={settingsRef}>
                        <button
                            type="button"
                            onClick={() => {
                                setShowNotifications(false);
                                setShowSutranPopup(false);
                                setShowUserSettings(!showUserSettings);
                            }}
                            className={`
                              group flex h-10 items-center gap-2 rounded-xl border px-1.5 transition-all duration-300
                              ${showUserSettings
                                    ? 'border-orange-500 bg-orange-500 text-white shadow-lg shadow-orange-200'
                                    : 'border-transparent bg-slate-100/80 text-slate-600 hover:border-orange-200 hover:bg-orange-50 hover:text-orange-600'}
                            `}
                            title="Mi perfil"
                            aria-label="Mi perfil"
                            aria-expanded={showUserSettings}
                            aria-haspopup="dialog"
                            aria-controls="profile-navbar-dropdown"
                        >
                            <div className="relative">
                                <div className="w-8 h-8 bg-gradient-to-br from-slate-800 to-slate-900 rounded-lg flex items-center justify-center text-[11px] font-black text-white shadow-md border border-white/10 uppercase overflow-hidden">
                                    {user?.avatar_url ? (
                                        <img src={user.avatar_url} alt="Profile" className="w-full h-full object-cover" />
                                    ) : (
                                        user?.full_name?.charAt(0)
                                    )}
                                </div>
                                <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-500 border-2 border-white rounded-full shadow-sm" />
                            </div>
                            <Settings size={18} className={`transition-transform duration-500 ${showUserSettings ? 'rotate-180 text-white' : 'text-slate-400 group-hover:text-orange-600'}`} />
                        </button>



                        {showUserSettings && (

                            <div
                                id="profile-navbar-dropdown"
                                role="dialog"
                                aria-label="Mi perfil"
                                className="fixed inset-x-4 top-14 z-50 flex max-h-[calc(100dvh-4.5rem)] flex-col overflow-hidden rounded-xl border border-gray-100 bg-white font-sans text-gray-800 shadow-2xl animate-in fade-in zoom-in-95 duration-200 sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-96"
                            >

                                <div className="shrink-0 p-4 border-b border-gray-100 bg-[#001529] text-white">

                                    <div className="flex items-center gap-3">

                                        <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center text-lg font-bold uppercase overflow-hidden border border-white/20">

                                            {user?.avatar_url ? (

                                                <img src={user.avatar_url} alt="Profile" className="w-full h-full object-cover" />

                                            ) : (

                                                user?.full_name?.charAt(0)

                                            )}

                                        </div>

                                        <div className="overflow-hidden">

                                            <h4 className="font-bold text-sm truncate">{user?.full_name}</h4>

                                            <div className="flex items-center gap-1.5 min-w-0">
                                                {user && (
                                                    <span
                                                        className="w-5 h-5 shrink-0 flex items-center justify-center rounded text-white"
                                                        style={getRoleSolidStyle(getRoleDefinition(user.role).color)}
                                                    >
                                                        <RoleIcon icon={getRoleDefinition(user.role).icon} size={12} />
                                                    </span>
                                                )}
                                                <p className="text-[10px] uppercase opacity-80 truncate tracking-widest">
                                                    Rol: {user ? getRoleLabel(user.role) : ''}
                                                </p>
                                            </div>

                                        </div>

                                    </div>

                                </div>



                                <div className="min-h-0 flex-1 overflow-y-auto p-4 space-y-4">

                                    <h3 className="text-[12px] font-black text-[#002855] tracking-widest">Mi Perfil</h3>



                                    <div className="space-y-3">

                                        <div>

                                            <label className="text-[12px] font-bold text-gray-400 tracking-wider mb-1 block">Nombre Completo</label>

                                            <div className="relative">

                                                <UserIcon className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" size={12} />

                                                <input

                                                    type="text"

                                                    value={editName}

                                                    onChange={(e) => setEditName(e.target.value)}

                                                    className="w-full pl-8 pr-3 py-2 bg-gray-50 border border-gray-100 rounded-lg text-xs focus:ring-1 focus:ring-[#002855] focus:bg-white outline-none transition-all font-bold"

                                                    placeholder="Nombre"

                                                />

                                            </div>

                                        </div>



                                        <div>

                                            <label className="text-[10px] font-bold text-gray-400 tracking-wider mb-1 block">URL Foto de Perfil</label>

                                            <div className="relative">

                                                <ImageIcon className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" size={12} />

                                                <input

                                                    type="text"

                                                    value={editAvatar}

                                                    onChange={(e) => setEditAvatar(e.target.value)}

                                                    className="w-full pl-8 pr-3 py-2 bg-gray-50 border border-gray-100 rounded-lg text-xs focus:ring-1 focus:ring-[#002855] focus:bg-white outline-none transition-all font-medium"

                                                    placeholder="https://..."

                                                />

                                            </div>

                                        </div>



                                        <button

                                            onClick={handleSaveProfile}

                                            disabled={isSaving}

                                            className="w-full bg-[#002855] text-white py-2.5 rounded-lg text-xs font-black tracking-widest hover:bg-[#003d80] transition-all flex items-center justify-center gap-2 shadow-blue-900/10 disabled:opacity-50"
                                        >
                                            {isSaving ? (
                                                <Loader size={16} color1="rgba(255,255,255,0.3)" color2="#ffffff" />
                                            ) : (
                                                <>
                                                    <Check size={14} />
                                                    Actualizar Perfil
                                                </>
                                            )}
                                        </button>
                                    </div>
                                </div>



                                <div className="shrink-0 p-2 bg-gray-50 border-t border-gray-100">

                                    <button

                                        onClick={logout}

                                        className="w-full py-2 text-[10px] font-bold text-rose-500 hover:bg-rose-50 rounded-lg transition-colors flex items-center justify-center gap-2"

                                    >

                                        <LogOut size={12} />

                                        Cerrar Sesión

                                    </button>

                                </div>

                                <div className="shrink-0 py-2 text-center bg-gray-50 border-t border-gray-100">

                                    <p className="text-[7px] font-bold text-gray-300 uppercase tracking-[2px]">

                                        SISTEMA GSC • DESARROLLADO POR FABRITCIO PEÑA

                                    </p>

                                </div>

                            </div>

                        )}

                    </div>

                </div>

            </div>

            {showScanner && (
                <EscanerQR
                    onClose={() => setShowScanner(false)}
                    onScan={handleScanResult}
                />
            )}

        </header>

    );

}







