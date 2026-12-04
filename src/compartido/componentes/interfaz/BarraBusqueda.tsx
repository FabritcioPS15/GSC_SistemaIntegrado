import { Search, X, Clock, History } from 'lucide-react';
import { useState, useEffect, useRef, useCallback } from 'react';

interface SearchBarProps {
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  onClear?: () => void;
  debounceMs?: number;
  className?: string;
  /** Historial de búsquedas recientes para acceso rápido */
  recentSearches?: string[];
  onSelectRecent?: (searchTerm: string) => void;
}

interface SearchSuggestion {
  label: string;
  type: 'asset' | 'category' | 'brand';
  value: string;
}

export default function SearchBar({
  placeholder = 'Buscar activos...',
  value,
  onChange,
  onClear,
  debounceMs = 300,
  className = '',
  recentSearches = [],
  onSelectRecent,
}: SearchBarProps) {
  const [localValue, setLocalValue] = useState(value);
  const [isFocused, setIsFocused] = useState(false);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  // Debounce para evitar llamadas excesivas
  useEffect(() => {
    if (localValue === value) return;

    const timer = setTimeout(() => {
      onChangeRef.current(localValue);
    }, debounceMs);

    return () => clearTimeout(timer);
  }, [localValue, debounceMs, value]);

  // Sincronizar localValue con value prop
  useEffect(() => {
    if (value !== localValue) {
      setLocalValue(value);
    }
  }, [value]);

  const handleClear = () => {
    setLocalValue('');
    onChangeRef.current('');
    onClear?.();
  };

  // Generar sugerencias de búsqueda en tiempo real
  const generateSuggestions = useCallback((input: string): SearchSuggestion[] => {
    if (!input.trim()) return [];
    
    const lowerInput = input.toLowerCase().trim();
    const suggestions: SearchSuggestion[] = [];

    // Simulación de sugerencias (en producción, esto vendría de la API/BD)
    // Aquí generamos ejemplos basados en el input
    
    // Sugerencias por coincidencia parcial
    if (lowerInput.length > 2) {
      suggestions.push({
        label: `Buscar activos con "${input}"`,
        type: 'asset',
        value: input,
      });
      
      // Ejemplos de sugerencias comunes
      const commonTerms = ['laptop', 'monitor', 'impresora', 'silla', 'escritorio', 'proyector'];
      const matchingCommon = commonTerms.filter(term => 
        term.toLowerCase().includes(lowerInput) || lowerInput.includes(term.toLowerCase())
      );
      
      if (matchingCommon.length > 0) {
        suggestions.push({
          label: `Activos tipo "${input}"`,
          type: 'asset',
          value: input,
        });
      }
    }

    return suggestions;
  }, []);

  const handleSelectRecent = (searchTerm: string) => {
    onSelectRecent?.(searchTerm);
  };

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    // Atajo de teclado para buscar rápido
    if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
      e.preventDefault();
      setIsFocused(true);
    }
  }, []);

  return (
    <div className={`flex-1 relative group/search ${className}`}>
      {/* Icono de búsqueda */}
      <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within/search:text-[#002855] transition-colors" size={16} />
      
      {/* Input principal */}
      <input
        type="text"
        placeholder={placeholder}
        value={localValue}
        onChange={(e) => setLocalValue(e.target.value)}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setTimeout(() => setIsFocused(false), 200)}
        onKeyDown={handleKeyDown}
        className={`w-full h-10 pl-12 pr-4 text-[12px] text-[#002855] bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#002855]/30 focus:ring-4 focus:ring-[#002855]/5 outline-none transition-all placeholder:text-slate-300 uppercase tracking-[0.1em] ${isFocused ? 'font-semibold' : ''}`}
      />

      {/* Botón de limpiar */}
      {(localValue || isFocused) && (
        <button
          onClick={handleClear}
          className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
          title="Limpiar búsqueda"
        >
          ✕
        </button>
      )}

      {/* Historial de búsquedas recientes */}
      {recentSearches.length > 0 && (
        <div className={`absolute top-full left-0 right-0 mt-2 bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden transition-all duration-200 ${isFocused ? 'opacity-100 scale-100' : 'opacity-0 scale-95 pointer-events-none'}`}>
          <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 flex items-center gap-2">
            <Clock size={14} className="text-slate-500" />
            <span className="text-[10px] font-semibold text-slate-600 uppercase tracking-wider">Recientes</span>
          </div>
          <div className="max-h-48 overflow-y-auto p-2 space-y-1">
            {recentSearches.map((search, index) => (
              <button
                key={index}
                onClick={() => handleSelectRecent(search)}
                className="w-full text-left px-3 py-2 text-[10px] text-slate-700 hover:bg-blue-50 hover:text-blue-700 rounded transition-colors flex items-center gap-2 group/recent"
              >
                <Search size={12} className="text-slate-400 group-hover/recent:text-blue-500 shrink-0" />
                <span className="truncate">{search}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Icono de atajo de teclado */}
      {isFocused && recentSearches.length === 0 && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-blue-50 border border-blue-200 rounded-lg shadow-lg overflow-hidden">
          <div className="px-3 py-2 text-center">
            <span className="text-[10px] font-semibold text-blue-800 uppercase tracking-wider flex items-center justify-center gap-2">
              <History size={14} />
              Presiona <kbd className="bg-white px-1.5 py-0.5 rounded border border-blue-300 text-[9px] font-mono">⌘K</kbd> o <kbd className="bg-white px-1.5 py-0.5 rounded border border-blue-300 text-[9px] font-mono">Ctrl+K</kbd> para buscar rápido
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
