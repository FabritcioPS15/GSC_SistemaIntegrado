/**
 * Componente de estadísticas de tickets para el dashboard.
 * Muestra métricas clave sobre los tickets del sistema.
 */

import { useState, useEffect } from 'react';
import { 
  TrendingUp, 
  AlertTriangle, 
  CheckCircle, 
  Clock,
  Users,
  BarChart3,
  Calendar
} from 'lucide-react';

interface TicketStats {
  total: number;
  pending: number;
  inProgress: number;
  resolved: number;
  closed: number;
  urgent: number;
  averageResponseTime: string;
  openTickets: number;
}

const EstadisticasTickets = () => {
  const [stats, setStats] = useState<TicketStats | null>(null);
  const [loading, setLoading] = useState(true);

  // Simular carga de datos
  useEffect(() => {
    const loadStats = () => {
      // Datos simulados
      const sampleStats: TicketStats = {
        total: 42,
        pending: 8,
        inProgress: 12,
        resolved: 15,
        closed: 7,
        urgent: 3,
        averageResponseTime: '2.5 horas',
        openTickets: 20
      };
      
      setStats(sampleStats);
      setLoading(false);
    };

    // Simular demora en carga
    const timer = setTimeout(loadStats, 800);
    return () => clearTimeout(timer);
  }, []);

  if (loading) {
    return (
      <div className="bg-zinc-900/50 border border-white/5 rounded-xl p-6">
        <div className="flex items-center justify-center h-32">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div>
        </div>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="bg-zinc-900/50 border border-white/5 rounded-xl p-6">
        <div className="text-center text-stone-400">No hay datos disponibles</div>
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-500/10 text-yellow-400';
      case 'in-progress': return 'bg-blue-500/10 text-blue-400';
      case 'resolved': return 'bg-green-500/10 text-green-400';
      case 'closed': return 'bg-gray-500/10 text-gray-400';
      default: return 'bg-gray-500/10 text-gray-400';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'bg-red-500/10 text-red-400';
      case 'high': return 'bg-orange-500/10 text-orange-400';
      case 'medium': return 'bg-yellow-500/10 text-yellow-400';
      case 'low': return 'bg-green-500/10 text-green-400';
      default: return 'bg-gray-500/10 text-gray-400';
    }
  };

  return (
    <div className="bg-zinc-900/50 border border-white/5 rounded-xl overflow-hidden">
      <div className="p-6 border-b border-white/5 bg-zinc-900/30">
        <h2 className="font-semibold text-stone-100">Estadísticas de Tickets</h2>
        <p className="text-sm text-stone-400 mt-1">Resumen de actividad del sistema de soporte</p>
      </div>
      
      <div className="p-6">
        {/* Métricas principales */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-zinc-800/30 rounded-lg p-4 text-center">
            <div className="flex items-center justify-center w-10 h-10 rounded-full bg-orange-500/10 mb-2 mx-auto">
              <BarChart3 size={20} className="text-orange-400" />
            </div>
            <div className="text-2xl font-bold text-stone-100">{stats.total}</div>
            <div className="text-sm text-stone-400">Total Tickets</div>
          </div>
          
          <div className="bg-zinc-800/30 rounded-lg p-4 text-center">
            <div className="flex items-center justify-center w-10 h-10 rounded-full bg-yellow-500/10 mb-2 mx-auto">
              <AlertTriangle size={20} className="text-yellow-400" />
            </div>
            <div className="text-2xl font-bold text-stone-100">{stats.pending}</div>
            <div className="text-sm text-stone-400">Pendientes</div>
          </div>
          
          <div className="bg-zinc-800/30 rounded-lg p-4 text-center">
            <div className="flex items-center justify-center w-10 h-10 rounded-full bg-blue-500/10 mb-2 mx-auto">
              <Clock size={20} className="text-blue-400" />
            </div>
            <div className="text-2xl font-bold text-stone-100">{stats.inProgress}</div>
            <div className="text-sm text-stone-400">En Progreso</div>
          </div>
          
          <div className="bg-zinc-800/30 rounded-lg p-4 text-center">
            <div className="flex items-center justify-center w-10 h-10 rounded-full bg-green-500/10 mb-2 mx-auto">
              <CheckCircle size={20} className="text-green-400" />
            </div>
            <div className="text-2xl font-bold text-stone-100">{stats.resolved}</div>
            <div className="text-sm text-stone-400">Resueltos</div>
          </div>
        </div>

        {/* Detalles */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h3 className="font-medium text-stone-100 mb-4">Estado de Tickets</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-zinc-800/30 rounded-lg">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
                  <span className="text-stone-300">Pendientes</span>
                </div>
                <span className="font-medium text-stone-100">{stats.pending}</span>
              </div>
              
              <div className="flex items-center justify-between p-3 bg-zinc-800/30 rounded-lg">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-blue-500"></div>
                  <span className="text-stone-300">En Progreso</span>
                </div>
                <span className="font-medium text-stone-100">{stats.inProgress}</span>
              </div>
              
              <div className="flex items-center justify-between p-3 bg-zinc-800/30 rounded-lg">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-green-500"></div>
                  <span className="text-stone-300">Resueltos</span>
                </div>
                <span className="font-medium text-stone-100">{stats.resolved}</span>
              </div>
              
              <div className="flex items-center justify-between p-3 bg-zinc-800/30 rounded-lg">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-gray-500"></div>
                  <span className="text-stone-300">Cerrados</span>
                </div>
                <span className="font-medium text-stone-100">{stats.closed}</span>
              </div>
            </div>
          </div>

          <div>
            <h3 className="font-medium text-stone-100 mb-4">Prioridades</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-zinc-800/30 rounded-lg">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-red-500"></div>
                  <span className="text-stone-300">Urgentes</span>
                </div>
                <span className="font-medium text-stone-100">{stats.urgent}</span>
              </div>
              
              <div className="flex items-center justify-between p-3 bg-zinc-800/30 rounded-lg">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-orange-500"></div>
                  <span className="text-stone-300">Altas</span>
                </div>
                <span className="font-medium text-stone-100">8</span>
              </div>
              
              <div className="flex items-center justify-between p-3 bg-zinc-800/30 rounded-lg">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
                  <span className="text-stone-300">Medias</span>
                </div>
                <span className="font-medium text-stone-100">12</span>
              </div>
              
              <div className="flex items-center justify-between p-3 bg-zinc-800/30 rounded-lg">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-green-500"></div>
                  <span className="text-stone-300">Bajas</span>
                </div>
                <span className="font-medium text-stone-100">18</span>
              </div>
            </div>
          </div>
        </div>

        {/* Información adicional */}
        <div className="mt-6 pt-6 border-t border-white/5 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-zinc-800/30 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <Clock size={16} className="text-stone-400" />
              <span className="text-sm font-medium text-stone-300">Tiempo Promedio</span>
            </div>
            <div className="text-xl font-bold text-stone-100">{stats.averageResponseTime}</div>
          </div>
          
          <div className="bg-zinc-800/30 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <Users size={16} className="text-stone-400" />
              <span className="text-sm font-medium text-stone-300">Tickets Abiertos</span>
            </div>
            <div className="text-xl font-bold text-stone-100">{stats.openTickets}</div>
          </div>
          
          <div className="bg-zinc-800/30 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <Calendar size={16} className="text-stone-400" />
              <span className="text-sm font-medium text-stone-300">Este Mes</span>
            </div>
            <div className="text-xl font-bold text-stone-100">32 tickets</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EstadisticasTickets;