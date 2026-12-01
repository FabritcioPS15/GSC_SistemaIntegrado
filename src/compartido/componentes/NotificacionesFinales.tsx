import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Clock, Plus, Check, CheckCircle, Archive, User, MapPin, Calendar, CalendarDays, CheckSquare, Trash2, X, Volume2, VolumeX, RefreshCw } from 'lucide-react';
import { useAuth } from '../../aplicacion/proveedores/ContextoAutenticacion';
import { supabase } from '../servicios/supabase';
import { useNotify } from '../ganchos/useNotificar';
import NavbarDropdown from './interfaz/DesplegableNavbar';

const NOTIFICATION_ROLES = ['super_admin', 'gerencia', 'sistemas', 'supervisores', 'administradores', 'area_legal', 'area_contable', 'personalizado'];

type NotificationsFinalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

// ─── Audio global compartido ───────────────────────────────────────────────
// Mantenemos un único AudioContext reutilizable para evitar que el navegador
// lo bloquee por crear demasiados contextos.
let _audioCtx: AudioContext | null = null;

const getAudioContext = (): AudioContext => {
  if (!_audioCtx) {
    const AudioContextConstructor = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextConstructor) throw new Error('AudioContext no disponible');
    _audioCtx = new AudioContextConstructor();
  }
  return _audioCtx;
};

/**
 * Desbloquea el AudioContext con la primera interacción del usuario.
 * Los navegadores modernos requieren un gesto del usuario antes de
 * permitir la reproducción de audio.
 */
const unlockAudioContext = () => {
  try {
    const ctx = getAudioContext();
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {/* silencioso */ });
    }
    // Reproducir un buffer silencioso para activar el contexto en iOS/Safari
    const buf = ctx.createBuffer(1, 1, 22050);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(ctx.destination);
    src.start(0);
  } catch { /* ignorar */ }
};

/** Alerta de nuevo ticket — 3 dings ascendentes, fuerte y escandaloso. */
const playNotificationSound = () => {
  try {
    const ctx = getAudioContext();

    const fire = () => {
      // Compresor para empujar el volumen al techo
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.setValueAtTime(-10, ctx.currentTime);
      comp.ratio.setValueAtTime(12, ctx.currentTime);
      comp.attack.setValueAtTime(0.001, ctx.currentTime);
      comp.release.setValueAtTime(0.15, ctx.currentTime);
      comp.connect(ctx.destination);

      // 3 dings con tono ascendente: Do5 → Mi5 → La5
      const notes = [
        { freq: 523, offset: 0.0 },  // Do5
        { freq: 659, offset: 0.45 }, // Mi5
        { freq: 880, offset: 0.9 }, // La5
      ];

      notes.forEach(({ freq, offset }) => {
        const t = ctx.currentTime + offset;

        // Mezcla sine + square para un tono más rico y escandaloso
        ['sine', 'square'].forEach((type) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();

          osc.type = type as OscillatorType;
          osc.frequency.setValueAtTime(freq, t);

          // Square más bajo para no distorsionar
          const vol = type === 'sine' ? 1.2 : 0.35;
          gain.gain.setValueAtTime(0, t);
          gain.gain.linearRampToValueAtTime(vol, t + 0.008);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.38);

          osc.connect(gain);
          gain.connect(comp);
          osc.start(t);
          osc.stop(t + 0.40);
        });
      });
    };

    if (ctx.state === 'suspended') {
      ctx.resume().then(fire).catch(() => { });
    } else {
      fire();
    }
  } catch (err) {
    console.warn('⚠️ No se pudo reproducir el sonido de notificación:', err);
  }
};

/**
 * Secuencia de tonos simple y suave, usada para los cambios de estado.
 * Volumen bajo para diferenciarla claramente de la alerta de ticket nuevo.
 */
const playSoftTones = (
  notes: Array<{ freq: number; offset: number; duration: number; type?: OscillatorType }>
) => {
  try {
    const ctx = getAudioContext();

    const fire = () => {
      notes.forEach(({ freq, offset, duration, type = 'sine' }) => {
        const t = ctx.currentTime + offset;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = type;
        osc.frequency.setValueAtTime(freq, t);

        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.12, t + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + duration + 0.02);
      });
    };

    if (ctx.state === 'suspended') {
      ctx.resume().then(fire).catch(() => { });
    } else {
      fire();
    }
  } catch (err) {
    console.warn('⚠️ No se pudo reproducir el sonido de estado:', err);
  }
};

/** Cambio de estado (en atención / resuelto): dos notas cortas ascendentes y suaves. */
const playStatusNotificationSound = () => {
  playSoftTones([
    { freq: 660, offset: 0, duration: 0.12 },
    { freq: 880, offset: 0.13, duration: 0.12 },
  ]);
};

/** Ticket finalizado / cerrado: dos notas descendentes y graves, distintas del cambio de estado. */
const playClosedNotificationSound = () => {
  playSoftTones([
    { freq: 523, offset: 0, duration: 0.16, type: 'triangle' },
    { freq: 349, offset: 0.18, duration: 0.24, type: 'triangle' },
  ]);
};

/** Elige el sonido según el tipo de notificación. */
const playNotificationSoundForType = (type: string) => {
  switch (type) {
    case 'ticket_created':
    case 'sutran_visit_scheduled':
      // Alerta fuerte solo para eventos nuevos
      playNotificationSound();
      break;
    case 'ticket_closed':
    case 'sutran_visit_completed':
      // Finalizado / cerrado
      playClosedNotificationSound();
      break;
    case 'ticket_attended':
    case 'ticket_resolved':
      // Cambio de estado
      playStatusNotificationSound();
      break;
    default:
      break;
  }
};

type Notification = {
  id: string;
  type: 'ticket_created' | 'ticket_attended' | 'ticket_resolved' | 'ticket_closed' | 'sutran_visit_scheduled' | 'sutran_visit_completed';
  title: string;
  message: string;
  ticket_id?: string;
  user_name: string;
  location_name?: string;
  target_role: string;
  read: boolean;
  created_at: string;
};

export default function NotificationsFinal({ open, onOpenChange }: NotificationsFinalProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { success: notifySuccess, error: notifyError } = useNotify();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'unread' | 'read'>('unread');
  const [clearing, setClearing] = useState(false);
  const [audioUnlocked, setAudioUnlocked] = useState(false);
  const knownIdsRef = useRef<Set<string> | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const refreshIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const wasOpenRef = useRef(false);

  // Solicitar permisos de notificación del navegador
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  /**
   * Desbloquea el AudioContext. DEBE llamarse desde un handler de clic
   * (gesto del usuario), no desde un callback asíncrono.
   */
  const handleUnlockAndPlay = () => {
    try {
      unlockAudioContext();
      setAudioUnlocked(true);
      playNotificationSound();
    } catch { /* ignorar */ }
  };

  const fetchNotifications = useCallback(async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('target_role', user.role)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) {
        setError(`Error: ${error.message}`);
        setLoading(false);
        return;
      }

      const incoming = (data ?? []) as Notification[];

      if (knownIdsRef.current === null) {
        knownIdsRef.current = new Set(incoming.map(n => n.id));
      } else {
        const newOnes = incoming.filter(n => !knownIdsRef.current!.has(n.id));
        newOnes.forEach(n => knownIdsRef.current!.add(n.id));

        if (newOnes.some(n => n.type === 'ticket_created' || n.type === 'sutran_visit_scheduled')) {
          playNotificationSound();
        } else if (newOnes.some(n => n.type === 'ticket_closed' || n.type === 'sutran_visit_completed')) {
          playClosedNotificationSound();
        } else if (newOnes.length > 0) {
          playStatusNotificationSound();
        }
      }

      setNotifications(incoming);
      setUnreadCount(incoming.filter(n => !n.read).length);
      setError(null);
      setLoading(false);
    } catch {
      setError('Error al cargar notificaciones');
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user || !NOTIFICATION_ROLES.includes(user.role)) {
      return;
    }

    let isActive = true;
    const channel = supabase
      .channel('notifications')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `target_role=eq.${user.role}`
        },
        (payload) => {
          if (!isActive) return;
          const newNotification = payload.new as Notification;

          setNotifications(prev => [newNotification, ...prev].slice(0, 50));
          if (!newNotification.read) {
            setUnreadCount(prev => prev + 1);
          }

          if (knownIdsRef.current) {
            knownIdsRef.current.add(newNotification.id);
          }

          try {
            playNotificationSoundForType(newNotification.type);
          } catch (error) {
            console.error('Error al reproducir el sonido:', error);
          }

          try {
            if ('Notification' in window && Notification.permission === 'granted') {
              new Notification(newNotification.title, {
                body: newNotification.message,
                icon: '/favicon.ico'
              });
            }
          } catch (error) {
            console.error('Error al mostrar la notificación del navegador:', error);
          }
        }
      )
      .subscribe((status) => {
        if (!isActive) return;
        if (status === 'SUBSCRIBED') {
          if (refreshIntervalRef.current) {
            clearInterval(refreshIntervalRef.current);
            refreshIntervalRef.current = null;
          }
          fetchNotifications();
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          if (refreshIntervalRef.current) {
            clearInterval(refreshIntervalRef.current);
          }
          refreshIntervalRef.current = setInterval(fetchNotifications, 5000);
        }
      });

    fetchNotifications();

    return () => {
      isActive = false;
      supabase.removeChannel(channel);
      if (refreshIntervalRef.current) {
        clearInterval(refreshIntervalRef.current);
        refreshIntervalRef.current = null;
      }
    };
  }, [fetchNotifications, user]);

  const markAsRead = async (notificationId: string) => {
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ read: true })
        .eq('id', notificationId);

      if (error) {
        return;
      }

      // Actualizar estado local inmediatamente
      setNotifications(prev =>
        prev.map(n => n.id === notificationId ? { ...n, read: true } : n)
      );

      // Actualizar contador de no leídas
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch {
      return;
    }
  };

  const markAllAsRead = useCallback(async () => {
    const unreadNotifications = notifications.filter(n => !n.read);

    if (unreadNotifications.length === 0) return;

    try {
      const { error } = await supabase
        .from('notifications')
        .update({ read: true })
        .in('id', unreadNotifications.map(n => n.id));

      if (error) {
        return;
      }

      // Actualizar estado local
      setNotifications(prev =>
        prev.map(n => ({ ...n, read: true }))
      );

      setUnreadCount(0);
    } catch {
      return;
    }
  }, [notifications]);

  const deleteNotification = async (notificationId: string) => {
    try {
      const { error } = await supabase
        .from('notifications')
        .delete()
        .eq('id', notificationId);

      if (!error) {
        setNotifications(prev => prev.filter(n => n.id !== notificationId));
        const deletedNotification = notifications.find(n => n.id === notificationId);
        if (deletedNotification && !deletedNotification.read) {
          setUnreadCount(prev => Math.max(0, prev - 1));
        }
      } else {
        console.error('Error al eliminar la notificación:', error);
      }
    } catch {
      console.error('Error al eliminar la notificación.');
    }
  };

  const clearAllNotifications = async () => {
    if (!user) return;

    setClearing(true);
    try {
      const { data, error } = await supabase
        .from('notifications')
        .delete()
        .eq('target_role', user.role)
        .select('id');

      if (error) {
        console.error('Error al limpiar las notificaciones:', error);
        notifyError('No se pudieron eliminar las notificaciones. Intenta nuevamente.');
        return;
      }

      // Si RLS bloquea el DELETE, Supabase devuelve 0 filas sin error.
      if (!data || data.length === 0) {
        await fetchNotifications();
        notifyError('No se pudieron eliminar las notificaciones. Verifica los permisos de la tabla.');
        return;
      }

      setNotifications([]);
      setUnreadCount(0);
      setActiveTab('unread');
      notifySuccess('Notificaciones eliminadas correctamente.', 'Limpiar notificaciones');
    } catch (error) {
      console.error('Error al limpiar las notificaciones:', error);
      notifyError('Ocurrió un error al limpiar las notificaciones.');
    } finally {
      setClearing(false);
    }
  };

  useEffect(() => {
    if (open) {
      setActiveTab('unread');
    }
  }, [open]);

  useEffect(() => {
    if (!open && wasOpenRef.current && unreadCount > 0) {
      void markAllAsRead();
    }
    wasOpenRef.current = open;
  }, [open, markAllAsRead, unreadCount]);

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        onOpenChange(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open, onOpenChange]);

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'ticket_created':
        return (
          <div className="relative">
            <div className="w-5 h-5 bg-blue-500 rounded-full"></div>
            <div className="absolute inset-0 flex items-center justify-center">
              <Plus className="w-3 h-3 text-white" />
            </div>
          </div>
        );
      case 'ticket_attended':
        return <Clock className="w-5 h-5 text-orange-500" />;
      case 'ticket_resolved':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'ticket_closed':
        return <Archive className="w-5 h-5 text-gray-500" />;
      case 'sutran_visit_scheduled':
        return <CalendarDays className="w-5 h-5 text-purple-500" />;
      case 'sutran_visit_completed':
        return <CheckSquare className="w-5 h-5 text-green-600" />;
      default:
        return <div className="w-4 h-4 bg-slate-500 rounded-full"></div>;
    }
  };

  const getNotificationColor = (type: string) => {
    switch (type) {
      case 'ticket_created':
        return 'bg-blue-50 border-blue-200';
      case 'ticket_attended':
        return 'bg-orange-50 border-orange-200';
      case 'ticket_resolved':
        return 'bg-green-50 border-green-200';
      case 'ticket_closed':
        return 'bg-gray-50 border-gray-200';
      case 'sutran_visit_scheduled':
        return 'bg-purple-50 border-purple-200';
      case 'sutran_visit_completed':
        return 'bg-indigo-50 border-indigo-200';
      default:
        return 'bg-slate-50 border-slate-200';
    }
  };

  const getFilteredNotifications = () => {
    switch (activeTab) {
      case 'unread':
        return notifications.filter(n => !n.read);
      case 'read':
        return notifications.filter(n => n.read);
      default:
        return notifications;
    }
  };

  const filteredNotifications = getFilteredNotifications();

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'Ahora';
    if (diffMins < 60) return `Hace ${diffMins} min`;
    if (diffHours < 24) return `Hace ${diffHours} h`;
    if (diffDays < 7) return `Hace ${diffDays} días`;
    return date.toLocaleDateString('es-PE');
  };

  if (!user || !NOTIFICATION_ROLES.includes(user.role)) {
    return null;
  }

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => {
          if (!audioUnlocked) {
            unlockAudioContext();
            setAudioUnlocked(true);
          }
          onOpenChange(!open);
        }}
        className={`
          relative flex h-10 w-10 items-center justify-center rounded-xl border transition-all duration-300
          ${open
            ? 'border-orange-600 bg-orange-600 text-white shadow-lg shadow-orange-200'
            : 'border-orange-500 bg-orange-500 text-white shadow-sm shadow-orange-200 hover:border-orange-600 hover:bg-orange-600'}
        `}
        title="Notificaciones"
        aria-label={`Notificaciones${unreadCount > 0 ? `, ${unreadCount} sin leer` : ''}`}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-controls="notifications-navbar-dropdown"
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-white bg-rose-600 px-1 text-[9px] font-bold text-white shadow-sm">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <NavbarDropdown
          id="notifications-navbar-dropdown"
          ariaLabel="Notificaciones"
          title="Notificaciones"
          subtitle={loading ? 'Cargando notificaciones...' : unreadCount > 0 ? `${unreadCount} sin leer` : 'Todo al día'}
          icon={<Bell size={18} />}
          actions={
            <>
              <button
                type="button"
                onClick={handleUnlockAndPlay}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-white transition-colors hover:bg-white/20"
                title={audioUnlocked ? 'Probar sonido de alerta' : 'Activar y probar sonido'}
                aria-label={audioUnlocked ? 'Probar sonido de alerta' : 'Activar y probar sonido'}
              >
                {audioUnlocked ? <Volume2 size={15} /> : <VolumeX size={15} />}
              </button>
              {notifications.length > 0 && (
                <button
                  type="button"
                  onClick={clearAllNotifications}
                  disabled={clearing}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-white transition-colors hover:bg-rose-500/80 disabled:cursor-not-allowed disabled:opacity-50"
                  title="Limpiar todas las notificaciones"
                  aria-label="Limpiar todas las notificaciones"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </>
          }
        >

          <div className="flex shrink-0 gap-1 border-b border-gray-100 bg-white px-3" role="tablist" aria-label="Filtrar notificaciones">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'unread'}
              onClick={() => setActiveTab('unread')}
              className={`border-b-2 px-3 py-2.5 text-xs font-bold transition-colors ${activeTab === 'unread' ? 'border-orange-500 text-orange-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
            >
              Nuevas ({unreadCount})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'read'}
              onClick={() => setActiveTab('read')}
              className={`border-b-2 px-3 py-2.5 text-xs font-bold transition-colors ${activeTab === 'read' ? 'border-orange-500 text-orange-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
            >
              Leídas ({notifications.length - unreadCount})
            </button>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            {loading ? (
              <div className="flex flex-col items-center gap-3 p-8 text-center">
                <Bell size={30} className="text-slate-300" />
                <p className="text-xs font-medium text-slate-500">Cargando notificaciones...</p>
              </div>
            ) : error ? (
              <div className="flex flex-col items-center p-8 text-center">
                <Bell size={30} className="mb-3 text-rose-300" />
                <p className="text-sm font-semibold text-slate-700">No se pudieron cargar las notificaciones</p>
                <button
                  type="button"
                  onClick={fetchNotifications}
                  className="mt-4 inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 transition-colors hover:bg-slate-50"
                >
                  <RefreshCw size={13} /> Reintentar
                </button>
              </div>
            ) : filteredNotifications.length === 0 ? (
              <div className="p-8 text-center">
                <Bell size={30} className="mx-auto mb-3 text-slate-300" />
                <p className="text-sm font-semibold text-slate-600">
                  {activeTab === 'unread' ? 'No tienes notificaciones nuevas' : 'No tienes notificaciones leídas'}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  {activeTab === 'unread'
                    ? 'Aquí aparecerán los avisos de tickets y visitas SUTRAN.'
                    : 'Las notificaciones que marques como leídas se mostrarán aquí.'}
                </p>
              </div>
            ) : (
              filteredNotifications.map(notification => (
                <div
                  key={notification.id}
                  className={`flex items-start gap-2 border-b border-gray-100 p-3 transition-colors last:border-b-0 hover:bg-slate-50 sm:gap-3 sm:p-4 ${!notification.read ? 'bg-orange-50/40' : ''}`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      void markAsRead(notification.id);
                      onOpenChange(false);
                      if (notification.type.startsWith('ticket_') && notification.ticket_id) {
                        navigate(`/ticket/${notification.ticket_id}`);
                      } else if (notification.type.startsWith('sutran_visit_')) {
                        navigate('/sutran/future-visits');
                      }
                    }}
                    className="flex min-w-0 flex-1 items-start gap-3 rounded-lg text-left focus:outline-none"
                  >
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border shadow-sm ${getNotificationColor(notification.type)}`}>
                      {getNotificationIcon(notification.type)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate text-sm font-bold text-slate-900">{notification.title}</span>
                        {!notification.read && <span className="h-2 w-2 shrink-0 rounded-full bg-orange-500" />}
                      </span>
                      <span className="mt-1 line-clamp-2 block text-xs leading-relaxed text-slate-600">{notification.message}</span>
                      <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                        <span className="flex min-w-0 items-center gap-1">
                          <User size={12} className="shrink-0" />
                          <span className="truncate">{notification.user_name}</span>
                        </span>
                        {notification.location_name && (
                          <span className="flex min-w-0 items-center gap-1">
                            <MapPin size={12} className="shrink-0" />
                            <span className="truncate">{notification.location_name}</span>
                          </span>
                        )}
                        <span className="flex items-center gap-1">
                          <Calendar size={12} />
                          {formatTime(notification.created_at)}
                        </span>
                      </span>
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => deleteNotification(notification.id)}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-rose-100 bg-rose-50 text-rose-500 transition-colors hover:bg-rose-100 hover:text-rose-700"
                    title="Eliminar notificación"
                    aria-label="Eliminar notificación"
                  >
                    <X size={14} />
                  </button>
                </div>
              ))
            )}
          </div>

          {notifications.length > 0 && (
            <div className="flex shrink-0 items-center justify-between gap-2 border-t border-gray-100 bg-gray-50 p-3">
              {unreadCount > 0 ? (
                <button
                  type="button"
                  onClick={markAllAsRead}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-bold text-orange-600 transition-colors hover:bg-orange-50"
                >
                  <Check size={13} /> Marcar todas como leídas
                </button>
              ) : <span />}
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="rounded-lg px-2 py-1.5 text-[11px] font-bold text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
              >
                Cerrar
              </button>
            </div>
          )}
        </NavbarDropdown>
      )}
    </div>
  );
}
