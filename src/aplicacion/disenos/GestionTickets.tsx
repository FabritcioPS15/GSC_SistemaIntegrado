/**
 * Componente de gestión de tickets para el sistema GSC.
 * Permite crear, visualizar y gestionar tickets de soporte.
 */

import { useState, useEffect } from 'react';
import { 
  Ticket, 
  User, 
  Calendar, 
  Clock, 
  AlertTriangle, 
  CheckCircle, 
  XCircle,
  Plus, 
  Search, 
  Filter,
  ChevronDown,
  MessageSquare,
  Tag,
  FileText
} from 'lucide-react';

// Tipos para los tickets
interface Ticket {
  id: string;
  title: string;
  description: string;
  status: 'pending' | 'in-progress' | 'resolved' | 'closed';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  category: string;
  assignedTo?: string;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
  comments?: Comment[];
}

interface Comment {
  id: string;
  ticketId: string;
  author: string;
  content: string;
  createdAt: Date;
}

interface TicketFilter {
  status: string | null;
  priority: string | null;
  category: string | null;
  search: string;
}

const GestionTickets = () => {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [filteredTickets, setFilteredTickets] = useState<Ticket[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [filters, setFilters] = useState<TicketFilter>({
    status: null,
    priority: null,
    category: null,
    search: ''
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Datos de ejemplo para tickets
  useEffect(() => {
    const sampleTickets: Ticket[] = [
      {
        id: 'TK-001',
        title: 'Problema con conexión a internet',
        description: 'El usuario reporta que no puede acceder a internet en el área de recepción.',
        status: 'in-progress',
        priority: 'high',
        category: 'Redes',
        assignedTo: 'Carlos Pérez',
        createdBy: 'María González',
        createdAt: new Date('2026-12-01T09:30:00'),
        updatedAt: new Date('2026-12-01T10:15:00'),
        comments: [
          {
            id: 'C-001',
            ticketId: 'TK-001',
            author: 'Carlos Pérez',
            content: 'Revisando la conexión física del router.',
            createdAt: new Date('2026-12-01T10:15:00')
          }
        ]
      },
      {
        id: 'TK-002',
        title: 'Error en sistema de cámaras',
        description: 'Las cámaras en el área de almacén no están transmitiendo video.',
        status: 'pending',
        priority: 'urgent',
        category: 'Cámaras',
        createdBy: 'Juan Rodríguez',
        createdAt: new Date('2026-12-01T11:00:00'),
        updatedAt: new Date('2026-12-01T11:00:00')
      },
      {
        id: 'TK-003',
        title: 'Actualización de software',
        description: 'Se requiere actualizar el sistema operativo en las PCs del área de desarrollo.',
        status: 'resolved',
        priority: 'medium',
        category: 'Sistemas',
        assignedTo: 'Ana Martínez',
        createdBy: 'Luis Fernández',
        createdAt: new Date('2026-11-30T14:20:00'),
        updatedAt: new Date('2026-12-01T09:00:00')
      }
    ];

    setTickets(sampleTickets);
    setFilteredTickets(sampleTickets);
    setLoading(false);
  }, []);

  // Filtrar tickets
  useEffect(() => {
    let result = [...tickets];

    if (filters.status) {
      result = result.filter(ticket => ticket.status === filters.status);
    }

    if (filters.priority) {
      result = result.filter(ticket => ticket.priority === filters.priority);
    }

    if (filters.category) {
      result = result.filter(ticket => ticket.category === filters.category);
    }

    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      result = result.filter(ticket => 
        ticket.title.toLowerCase().includes(searchLower) ||
        ticket.description.toLowerCase().includes(searchLower) ||
        ticket.createdBy.toLowerCase().includes(searchLower)
      );
    }

    setFilteredTickets(result);
  }, [filters, tickets]);

  // Manejar cambio en filtros
  const handleFilterChange = (filterType: keyof TicketFilter, value: string | null) => {
    setFilters(prev => ({
      ...prev,
      [filterType]: value
    }));
  };

  // Crear nuevo ticket
  const handleCreateTicket = (ticketData: Partial<Ticket>) => {
    const newTicket: Ticket = {
      id: `TK-${String(tickets.length + 1).padStart(3, '0')}`,
      title: ticketData.title || '',
      description: ticketData.description || '',
      status: 'pending',
      priority: ticketData.priority || 'medium',
      category: ticketData.category || 'General',
      createdBy: 'Usuario Actual',
      createdAt: new Date(),
      updatedAt: new Date(),
      ...ticketData
    };

    setTickets(prev => [newTicket, ...prev]);
    setShowCreateForm(false);
  };

  // Obtener estado del ticket
  const getTicketStatus = (status: Ticket['status']) => {
    switch (status) {
      case 'pending': return { label: 'Pendiente', color: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20' };
      case 'in-progress': return { label: 'En Progreso', color: 'bg-blue-500/10 text-blue-400 border-blue-500/20' };
      case 'resolved': return { label: 'Resuelto', color: 'bg-green-500/10 text-green-400 border-green-500/20' };
      case 'closed': return { label: 'Cerrado', color: 'bg-gray-500/10 text-gray-400 border-gray-500/20' };
      default: return { label: 'Desconocido', color: 'bg-gray-500/10 text-gray-400 border-gray-500/20' };
    }
  };

  // Obtener prioridad del ticket
  const getTicketPriority = (priority: Ticket['priority']) => {
    switch (priority) {
      case 'low': return { label: 'Baja', color: 'bg-green-500/10 text-green-400' };
      case 'medium': return { label: 'Media', color: 'bg-yellow-500/10 text-yellow-400' };
      case 'high': return { label: 'Alta', color: 'bg-orange-500/10 text-orange-400' };
      case 'urgent': return { label: 'Urgente', color: 'bg-red-500/10 text-red-400' };
      default: return { label: 'Desconocida', color: 'bg-gray-500/10 text-gray-400' };
    }
  };

  // Formatear fecha
  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString('es-PE', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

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
          <h1 className="text-2xl font-bold text-stone-100">Gestión de Tickets</h1>
          <p className="text-stone-400 mt-1">Sistema de soporte y gestión de incidencias</p>
        </div>
        
        <button
          onClick={() => setShowCreateForm(true)}
          className="flex items-center gap-2 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg transition-colors"
        >
          <Plus size={18} />
          Nuevo Ticket
        </button>
      </div>

      {/* Filtros */}
      <div className="bg-zinc-900/50 border border-white/5 rounded-xl p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-500" />
            <input
              type="text"
              placeholder="Buscar tickets..."
              value={filters.search}
              onChange={(e) => handleFilterChange('search', e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-zinc-800/50 border border-white/10 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>
          
          <select
            value={filters.status || ''}
            onChange={(e) => handleFilterChange('status', e.target.value || null)}
            className="px-3 py-2 bg-zinc-800/50 border border-white/10 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
          >
            <option value="">Todos los estados</option>
            <option value="pending">Pendiente</option>
            <option value="in-progress">En Progreso</option>
            <option value="resolved">Resuelto</option>
            <option value="closed">Cerrado</option>
          </select>
          
          <select
            value={filters.priority || ''}
            onChange={(e) => handleFilterChange('priority', e.target.value || null)}
            className="px-3 py-2 bg-zinc-800/50 border border-white/10 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
          >
            <option value="">Todas las prioridades</option>
            <option value="low">Baja</option>
            <option value="medium">Media</option>
            <option value="high">Alta</option>
            <option value="urgent">Urgente</option>
          </select>
          
          <select
            value={filters.category || ''}
            onChange={(e) => handleFilterChange('category', e.target.value || null)}
            className="px-3 py-2 bg-zinc-800/50 border border-white/10 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
          >
            <option value="">Todas las categorías</option>
            <option value="Redes">Redes</option>
            <option value="Cámaras">Cámaras</option>
            <option value="Sistemas">Sistemas</option>
            <option value="Hardware">Hardware</option>
            <option value="General">General</option>
          </select>
          
          <button
            onClick={() => setFilters({ status: null, priority: null, category: null, search: '' })}
            className="px-3 py-2 bg-zinc-800/50 border border-white/10 rounded-lg text-sm hover:bg-zinc-700 transition-colors"
          >
            Limpiar
          </button>
        </div>
      </div>

      {/* Contenido principal */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Lista de tickets */}
        <div className="lg:col-span-2">
          <div className="bg-zinc-900/50 border border-white/5 rounded-xl overflow-hidden">
            <div className="p-4 border-b border-white/5 bg-zinc-900/30">
              <h2 className="font-semibold text-stone-100">Tickets Recientes</h2>
              <p className="text-sm text-stone-400 mt-1">{filteredTickets.length} tickets encontrados</p>
            </div>
            
            <div className="divide-y divide-white/5">
              {filteredTickets.length === 0 ? (
                <div className="p-8 text-center">
                  <Ticket size={48} className="mx-auto text-stone-500 mb-3" />
                  <p className="text-stone-400">No se encontraron tickets</p>
                </div>
              ) : (
                filteredTickets.map(ticket => {
                  const status = getTicketStatus(ticket.status);
                  const priority = getTicketPriority(ticket.priority);
                  
                  return (
                    <div 
                      key={ticket.id}
                      className="p-4 hover:bg-white/5 transition-colors cursor-pointer"
                      onClick={() => setSelectedTicket(ticket)}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-2">
                            <span className="font-medium text-stone-100 truncate">{ticket.title}</span>
                            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${priority.color}`}>
                              {priority.label}
                            </span>
                          </div>
                          
                          <p className="text-sm text-stone-300 mb-2 line-clamp-2">{ticket.description}</p>
                          
                          <div className="flex items-center gap-4 text-xs text-stone-500">
                            <div className="flex items-center gap-1">
                              <Calendar size={12} />
                              {formatDate(ticket.createdAt)}
                            </div>
                            <div className="flex items-center gap-1">
                              <User size={12} />
                              {ticket.createdBy}
                            </div>
                            <div className={`px-2 py-0.5 rounded-full text-xs font-medium ${status.color}`}>
                              {status.label}
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex flex-col items-end gap-1">
                          <span className="text-xs text-stone-500">{ticket.id}</span>
                          <div className="flex items-center gap-1">
                            {ticket.comments && ticket.comments.length > 0 && (
                              <MessageSquare size={14} className="text-stone-500" />
                            )}
                            <span className="text-xs text-stone-500">{ticket.comments?.length || 0}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Detalle del ticket */}
        <div className="lg:col-span-1">
          {selectedTicket ? (
            <div className="bg-zinc-900/50 border border-white/5 rounded-xl overflow-hidden">
              <div className="p-4 border-b border-white/5 bg-zinc-900/30">
                <h2 className="font-semibold text-stone-100">Detalle del Ticket</h2>
                <p className="text-sm text-stone-400">{selectedTicket.id}</p>
              </div>
              
              <div className="p-4 space-y-4">
                <div>
                  <h3 className="font-medium text-stone-100 mb-1">Título</h3>
                  <p className="text-sm text-stone-300">{selectedTicket.title}</p>
                </div>
                
                <div>
                  <h3 className="font-medium text-stone-100 mb-1">Descripción</h3>
                  <p className="text-sm text-stone-300">{selectedTicket.description}</p>
                </div>
                
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <h4 className="font-medium text-stone-100 text-sm mb-1">Estado</h4>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getTicketStatus(selectedTicket.status).color}`}>
                      {getTicketStatus(selectedTicket.status).label}
                    </span>
                  </div>
                  
                  <div>
                    <h4 className="font-medium text-stone-100 text-sm mb-1">Prioridad</h4>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getTicketPriority(selectedTicket.priority).color}`}>
                      {getTicketPriority(selectedTicket.priority).label}
                    </span>
                  </div>
                  
                  <div>
                    <h4 className="font-medium text-stone-100 text-sm mb-1">Categoría</h4>
                    <p className="text-sm text-stone-300">{selectedTicket.category}</p>
                  </div>
                  
                  <div>
                    <h4 className="font-medium text-stone-100 text-sm mb-1">Asignado a</h4>
                    <p className="text-sm text-stone-300">{selectedTicket.assignedTo || 'No asignado'}</p>
                  </div>
                </div>
                
                <div className="pt-2 border-t border-white/5">
                  <h4 className="font-medium text-stone-100 mb-2">Información</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center gap-2">
                      <User size={14} className="text-stone-500" />
                      <span className="text-stone-300">Creado por: {selectedTicket.createdBy}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar size={14} className="text-stone-500" />
                      <span className="text-stone-300">Creado: {formatDate(selectedTicket.createdAt)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock size={14} className="text-stone-500" />
                      <span className="text-stone-300">Actualizado: {formatDate(selectedTicket.updatedAt)}</span>
                    </div>
                  </div>
                </div>
                
                {selectedTicket.comments && selectedTicket.comments.length > 0 && (
                  <div className="pt-2 border-t border-white/5">
                    <h4 className="font-medium text-stone-100 mb-2">Comentarios ({selectedTicket.comments.length})</h4>
                    <div className="space-y-3">
                      {selectedTicket.comments.map(comment => (
                        <div key={comment.id} className="bg-zinc-800/30 rounded-lg p-3">
                          <div className="flex items-center gap-2 mb-1">
                            <User size={12} className="text-stone-500" />
                            <span className="text-xs font-medium text-stone-300">{comment.author}</span>
                            <span className="text-xs text-stone-500">{formatDate(comment.createdAt)}</span>
                          </div>
                          <p className="text-sm text-stone-300">{comment.content}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                
                <div className="pt-2 border-t border-white/5 flex gap-2">
                  <button className="flex-1 px-3 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg transition-colors text-sm">
                    Editar
                  </button>
                  <button className="flex-1 px-3 py-2 bg-zinc-800 hover:bg-zinc-700 border border-white/10 rounded-lg transition-colors text-sm">
                    Comentar
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-zinc-900/50 border border-white/5 rounded-xl p-8 text-center">
              <Ticket size={48} className="mx-auto text-stone-500 mb-3" />
              <h3 className="font-medium text-stone-100 mb-1">Selecciona un ticket</h3>
              <p className="text-sm text-stone-400">Haz clic en un ticket para ver los detalles</p>
            </div>
          )}
        </div>
      </div>

      {/* Formulario de creación */}
      {showCreateForm && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-zinc-900 border border-white/10 rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-white/5 bg-zinc-900/30">
              <h2 className="font-semibold text-stone-100">Crear Nuevo Ticket</h2>
              <p className="text-sm text-stone-400 mt-1">Reporta un problema o solicitud de soporte</p>
            </div>
            
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-stone-300 mb-1">Título</label>
                <input
                  type="text"
                  placeholder="Breve descripción del problema"
                  className="w-full px-3 py-2 bg-zinc-800/50 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-stone-300 mb-1">Descripción</label>
                <textarea
                  placeholder="Detalla el problema o solicitud..."
                  rows={4}
                  className="w-full px-3 py-2 bg-zinc-800/50 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                ></textarea>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-stone-300 mb-1">Categoría</label>
                  <select className="w-full px-3 py-2 bg-zinc-800/50 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500">
                    <option>General</option>
                    <option>Redes</option>
                    <option>Cámaras</option>
                    <option>Sistemas</option>
                    <option>Hardware</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-stone-300 mb-1">Prioridad</label>
                  <select className="w-full px-3 py-2 bg-zinc-800/50 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500">
                    <option value="low">Baja</option>
                    <option value="medium" selected>Media</option>
                    <option value="high">Alta</option>
                    <option value="urgent">Urgente</option>
                  </select>
                </div>
              </div>
              
              <div className="flex gap-3 pt-4">
                <button
                  onClick={() => setShowCreateForm(false)}
                  className="flex-1 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 border border-white/10 rounded-lg transition-colors"
                >
                  Cancelar
                </button>
                <button
                  onClick={() => handleCreateTicket({})}
                  className="flex-1 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg transition-colors"
                >
                  Crear Ticket
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GestionTickets;