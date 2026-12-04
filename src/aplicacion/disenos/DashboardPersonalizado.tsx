/**
 * Dashboard personalizado con widgets configurables.
 */

import { useState, useEffect } from 'react';
import { useAuth } from '../proveedores/ContextoAutenticacion';
import { 
  Activity, 
  Package, 
  Wrench, 
  Car, 
  Ticket, 
  Users, 
  FileText, 
  AlertTriangle,
  Clock,
  Calendar,
  MapPin,
  TrendingUp
} from 'lucide-react';

// Tipos para los widgets
interface Widget {
  id: string;
  title: string;
  icon: React.ElementType;
  color: string;
  value: number | string;
  description: string;
  type: 'stats' | 'alerts' | 'recent' | 'summary';
  path?: string;
}

interface DashboardConfig {
  widgets: string[];
}

const DashboardPersonalizado = () => {
  const { user } = useAuth();
  const [widgets, setWidgets] = useState<Widget[]>([]);
  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState<DashboardConfig>({ widgets: [] });

  // Widgets predefinidos
  const defaultWidgets: Widget[] = [
    {
      id: 'tickets-pendientes',
      title: 'Tickets Pendientes',
      icon: Ticket,
      color: 'bg-blue-500',
      value: 12,
      description: 'Tickets abiertos en espera de atención',
      type: 'stats',
      path: '/tickets'
    },
    {
      id: 'activos-mantenimiento',
      title: 'Activos en Mantenimiento',
      icon: Wrench,
      color: 'bg-yellow-500',
      value: 8,
      description: 'Activos con mantenimientos programados',
      type: 'stats',
      path: '/maintenance'
    },
    {
      id: 'vehiculos-disponibles',
      title: 'Vehículos Disponibles',
      icon: Car,
      color: 'bg-green-500',
      value: 15,
      description: 'Vehículos disponibles para uso',
      type: 'stats',
      path: '/flota-vehicular'
    },
    {
      id: 'inventario-bajo-stock',
      title: 'Bajo Stock',
      icon: AlertTriangle,
      color: 'bg-red-500',
      value: 3,
      description: 'Artículos con stock bajo',
      type: 'alerts',
      path: '/inventory/stock'
    },
    {
      id: 'ultimos-tickets',
      title: 'Últimos Tickets',
      icon: Clock,
      color: 'bg-purple-500',
      value: 5,
      description: 'Tickets creados recientemente',
      type: 'recent',
      path: '/tickets/history'
    },
    {
      id: 'activos-por-categoria',
      title: 'Activos por Categoría',
      icon: Package,
      color: 'bg-indigo-500',
      value: 42,
      description: 'Total de activos registrados',
      type: 'summary',
      path: '/inventory'
    },
    {
      id: 'usuarios-registrados',
      title: 'Usuarios Registrados',
      icon: Users,
      color: 'bg-orange-500',
      value: 24,
      description: 'Total de usuarios del sistema',
      type: 'stats',
      path: '/users'
    },
    {
      id: 'visitas-sutran',
      title: 'Visitas SUTRAN',
      icon: FileText,
      color: 'bg-teal-500',
      value: 7,
      description: 'Próximas visitas programadas',
      type: 'summary',
      path: '/sutran'
    }
  ];

  // Cargar configuración guardada del dashboard
  useEffect(() => {
    const savedConfig = localStorage.getItem('gsc-dashboard-config');
    if (savedConfig) {
      try {
        setConfig(JSON.parse(savedConfig));
      } catch {
        setConfig({ widgets: [] });
      }
    }
    
    // Simular carga de datos
    setTimeout(() => {
      setLoading(false);
    }, 500);
  }, []);

  // Guardar configuración del dashboard
  const saveConfig = (newWidgets: string[]) => {
    const newConfig = { ...config, widgets: newWidgets };
    setConfig(newConfig);
    localStorage.setItem('gsc-dashboard-config', JSON.stringify(newConfig));
  };

  // Manejar cambio de widget
  const handleWidgetChange = (widgetId: string) => {
    if (config.widgets.includes(widgetId)) {
      // Eliminar widget
      saveConfig(config.widgets.filter(id => id !== widgetId));
    } else {
      // Agregar widget
      saveConfig([...config.widgets, widgetId]);
    }
  };

  // Obtener widgets visibles
  useEffect(() => {
    if (config.widgets.length > 0) {
      const visibleWidgets = defaultWidgets.filter(widget => 
        config.widgets.includes(widget.id)
      );
      setWidgets(visibleWidgets);
    } else {
      // Mostrar widgets por defecto para usuarios nuevos
      setWidgets(defaultWidgets.slice(0, 4));
    }
  }, [config]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-100">Dashboard</h1>
          <p className="text-stone-400 mt-1">
            {user?.full_name ? `Bienvenido, ${user.full_name}` : 'Panel de Control'}
          </p>
        </div>
        
        {/* Configuración del dashboard */}
        <div className="flex items-center gap-2">
          <span className="text-sm text-stone-400">Personalizar</span>
          <button 
            onClick={() => {
              // Abrir modal de configuración
              alert('Funcionalidad de personalización en desarrollo');
            }}
            className="px-3 py-1.5 bg-white/5 border border-white/10 rounded-lg text-sm text-stone-300 hover:bg-white/10 transition-colors"
          >
            Configurar
          </button>
        </div>
      </div>

      {/* Widgets */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {widgets.map(widget => (
          <div 
            key={widget.id}
            className="bg-zinc-900/50 border border-white/5 rounded-xl p-4 hover:border-orange-500/30 transition-all duration-200 group"
          >
            <div className="flex items-start justify-between">
              <div>
                <div className={`w-10 h-10 rounded-lg ${widget.color} flex items-center justify-center mb-3`}>
                  <widget.icon size={20} className="text-white" />
                </div>
                <h3 className="font-semibold text-stone-100 text-sm">{widget.title}</h3>
                <p className="text-2xl font-bold text-stone-100 mt-1">{widget.value}</p>
                <p className="text-xs text-stone-400 mt-2">{widget.description}</p>
              </div>
              <button 
                onClick={() => widget.path && window.location.hash = widget.path}
                className="opacity-0 group-hover:opacity-100 text-orange-400 hover:text-orange-300 transition-opacity"
              >
                <TrendingUp size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Acciones rápidas */}
      <div className="bg-zinc-900/50 border border-white/5 rounded-xl p-4">
        <h2 className="font-semibold text-stone-100 mb-3">Acciones Rápidas</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <button 
            onClick={() => window.location.hash = '/tickets/create'}
            className="flex flex-col items-center justify-center p-3 bg-white/5 border border-white/10 rounded-lg hover:bg-orange-500/10 hover:border-orange-500/20 transition-all duration-200"
          >
            <Ticket size={24} className="text-orange-400 mb-2" />
            <span className="text-sm text-stone-300">Crear Ticket</span>
          </button>
          
          <button 
            onClick={() => window.location.hash = '/inventory/create'}
            className="flex flex-col items-center justify-center p-3 bg-white/5 border border-white/10 rounded-lg hover:bg-orange-500/10 hover:border-orange-500/20 transition-all duration-200"
          >
            <Package size={24} className="text-orange-400 mb-2" />
            <span className="text-sm text-stone-300">Nuevo Activo</span>
          </button>
          
          <button 
            onClick={() => window.location.hash = '/maintenance/create'}
            className="flex flex-col items-center justify-center p-3 bg-white/5 border border-white/10 rounded-lg hover:bg-orange-500/10 hover:border-orange-500/20 transition-all duration-200"
          >
            <Wrench size={24} className="text-orange-400 mb-2" />
            <span className="text-sm text-stone-300">Nuevo Mantenimiento</span>
          </button>
          
          <button 
            onClick={() => window.location.hash = '/flota-vehicular/create'}
            className="flex flex-col items-center justify-center p-3 bg-white/5 border border-white/10 rounded-lg hover:bg-orange-500/10 hover:border-orange-500/20 transition-all duration-200"
          >
            <Car size={24} className="text-orange-400 mb-2" />
            <span className="text-sm text-stone-300">Nuevo Vehículo</span>
          </button>
        </div>
      </div>

      {/* Alertas importantes */}
      <div className="bg-zinc-900/50 border border-white/5 rounded-xl p-4">
        <h2 className="font-semibold text-stone-100 mb-3">Alertas Importantes</h2>
        <div className="space-y-3">
          <div className="flex items-start gap-3 p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
            <AlertTriangle size={20} className="text-red-400 mt-0.5 flex-shrink-0" />
            <div>
              <h4 className="font-medium text-stone-100">Mantenimiento de cámaras</h4>
              <p className="text-sm text-stone-300 mt-1">3 cámaras requieren revisión técnica</p>
            </div>
          </div>
          
          <div className="flex items-start gap-3 p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
            <AlertTriangle size={20} className="text-yellow-400 mt-0.5 flex-shrink-0" />
            <div>
              <h4 className="font-medium text-stone-100">Documentos por renovar</h4>
              <p className="text-sm text-stone-300 mt-1">2 documentos de seguridad vencen en 7 días</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardPersonalizado;