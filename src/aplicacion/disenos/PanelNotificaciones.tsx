/**
 * Panel de notificaciones mejorado con estado y acciones.
 */

import { useState, useEffect } from 'react';
import { 
  Bell, 
  AlertTriangle, 
  CheckCircle, 
  XCircle, 
  Clock,
  ExternalLink,
  ChevronDown,
  ChevronUp
} from 'lucide-react';

interface Notification {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  title: string;
  message: string;
  timestamp: Date;
  read: boolean;
  actions?: {
    label: string;
    onClick: () => void;
    variant?: 'primary' | 'secondary';
  }[];
  link?: string;
}

const PanelNotificaciones = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  // Simular carga de notificaciones
  useEffect(() => {
    // Datos de ejemplo
    const sampleNotifications: Notification[] = [
      {
        id: '1',
        type: 'warning',
        title: 'Mantenimiento programado',
        message: 'El sistema de cámaras en la sede de Lima requiere mantenimiento preventivo.',
        timestamp: new Date(Date.now() - 3600000),
        read: false,
        link: '/maintenance'
      },
      {
        id: '2',
        type: 'info',
        title: 'Nuevo ticket creado',
        message: 'El ticket #1234 ha sido creado por el usuario Carlos Pérez.',
        timestamp: new Date(Date.now() - 7200000),
        read: false,
        link: '/tickets/1234'
      },
      {
        id: '3',
        type: 'success',
        title: 'Revisión completada',
        message: 'La revisión de inventario para el área de tecnología ha sido completada.',
        timestamp: new Date(Date.now() - 86400000),
        read: true,
        link: '/inventory/auditorias'
      },
      {
        id: '4',
        type: 'error',
        title: 'Documento vencido',
        message: 'El documento de seguridad para el vehículo ABC-123 vence en 3 días.',
        timestamp: new Date(Date.now() - 172800000),
        read: false,
        link: '/flota-vehicular/ABC-123'
      }
    ];

    setNotifications(sampleNotifications);
    setUnreadCount(sampleNotifications.filter(n => !n.read).length);
  }, []);

  const markAsRead = (id: string) => {
    setNotifications(prev => 
      prev.map(n => n.id === id ? { ...n, read: true } : n)
    );
    setUnreadCount(prev => prev > 0 ? prev - 1 : 0);
  };

  const markAllAsRead = () => {
    setNotifications(prev => 
      prev.map(n => ({ ...n, read: true }))
    );
    setUnreadCount(0);
  };

  const getTypeIcon = (type: Notification['type']) => {
    switch (type) {
      case 'info': return <Bell size={16} className="text-blue-400" />;
      case 'success': return <CheckCircle size={16} className="text-green-400" />;
      case 'warning': return <AlertTriangle size={16} className="text-yellow-400" />;
      case 'error': return <XCircle size={16} className="text-red-400" />;
      default: return <Bell size={16} className="text-blue-400" />;
    }
  };

  const getTypeColor = (type: Notification['type']) => {
    switch (type) {
      case 'info': return 'bg-blue-500/10 border-blue-500/20 text-blue-200';
      case 'success': return 'bg-green-500/10 border-green-500/20 text-green-200';
      case 'warning': return 'bg-yellow-500/10 border-yellow-500/20 text-yellow-200';
      case 'error': return 'bg-red-500/10 border-red-500/20 text-red-200';
      default: return 'bg-blue-500/10 border-blue-500/20 text-blue-200';
    }
  };

  const formatTimeAgo = (date: Date) => {
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return 'Hace unos minutos';
    if (diffInHours < 24) return `Hace ${diffInHours} horas`;
    return `Hace ${Math.floor(diffInHours / 24)} días`;
  };

  return (
    <div className="relative">
      {/* Botón de notificaciones */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 transition-colors"
        aria-label="Notificaciones"
      >
        <Bell size={20} className="text-stone-300" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-xs rounded-full h-4 w-4 flex items-center justify-center">
            {unreadCount}
          </span>
        )}
      </button>

      {/* Panel de notificaciones */}
      {isOpen && (
        <div className="fixed right-4 top-16 z-50 w-80 bg-zinc-900/95 backdrop-blur-sm border border-white/10 rounded-xl shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-white/5">
            <h3 className="font-semibold text-stone-100">Notificaciones</h3>
            {unreadCount > 0 && (
              <button
                onClick={markAllAsRead}
                className="text-sm text-orange-400 hover:text-orange-300 transition-colors"
              >
                Marcar todas como leídas
              </button>
            )}
          </div>

          {/* Lista de notificaciones */}
          <div className="max-h-96 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="p-4 text-center text-stone-400">
                No hay notificaciones
              </div>
            ) : (
              notifications.map(notification => (
                <div 
                  key={notification.id}
                  className={`p-4 border-b border-white/5 last:border-b-0 transition-colors ${
                    !notification.read ? 'bg-white/5' : ''
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {getTypeIcon(notification.type)}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between">
                        <h4 className="font-medium text-stone-100 truncate">{notification.title}</h4>
                        {!notification.read && (
                          <span className="h-2 w-2 rounded-full bg-orange-400 ml-2 mt-2 flex-shrink-0" />
                        )}
                      </div>
                      <p className="text-sm text-stone-300 mt-1">{notification.message}</p>
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-xs text-stone-500">{formatTimeAgo(notification.timestamp)}</span>
                        {notification.link && (
                          <button
                            onClick={() => {
                              if (notification.link) window.location.hash = notification.link;
                              markAsRead(notification.id);
                            }}
                            className="flex items-center gap-1 text-xs text-orange-400 hover:text-orange-300 transition-colors"
                          >
                            Ver detalles
                            <ExternalLink size={12} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer */}
          <div className="p-3 border-t border-white/5 text-center">
            <button
              onClick={() => setIsOpen(false)}
              className="text-sm text-stone-400 hover:text-stone-300 transition-colors"
            >
              Cerrar
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default PanelNotificaciones;