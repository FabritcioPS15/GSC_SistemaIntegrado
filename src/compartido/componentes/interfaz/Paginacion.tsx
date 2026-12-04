import React, { useState, useRef, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Trash2, Settings2, X } from 'lucide-react';

interface PaginationProps {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    itemsPerPage: number;
    onPageChange: (page: number) => void;
    onItemsPerPageChange: (itemsPerPage: number) => void;
    children?: React.ReactNode;
    selectedCount?: number;
    onDeleteSelected?: () => void;
}

export default function Pagination({
    currentPage,
    totalPages,
    totalItems,
    itemsPerPage,
    onPageChange,
    onItemsPerPageChange,
    children,
    selectedCount = 0,
    onDeleteSelected,
}: PaginationProps) {
    const getPageNumbers = () => {
        const pages: (number | string)[] = [];
        const maxVisible = 5;

        if (totalPages <= maxVisible) {
            for (let i = 1; i <= totalPages; i++) {
                pages.push(i);
            }
        } else {
            if (currentPage <= 3) {
                for (let i = 1; i <= 4; i++) pages.push(i);
                pages.push('...');
                pages.push(totalPages);
            } else if (currentPage >= totalPages - 2) {
                pages.push(1);
                pages.push('...');
                for (let i = totalPages - 3; i <= totalPages; i++) pages.push(i);
            } else {
                pages.push(1);
                pages.push('...');
                for (let i = currentPage - 1; i <= currentPage + 1; i++) pages.push(i);
                pages.push('...');
                pages.push(totalPages);
            }
        }

        return pages;
    };

    const [isOpen, setIsOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        }
        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isOpen]);

    if (totalItems === 0) return null;

    return (
        <div className="bg-[#002855] px-4 sm:px-6 py-3 border-t border-white/10 relative sticky bottom-0 z-20">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 lg:gap-4 relative z-10">
                {/* Left Section: Info & Items Per Page */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 w-full lg:w-auto relative" ref={menuRef}>
                    <div className="flex w-full sm:w-auto items-center gap-2">
                        <div className="hidden sm:flex items-center gap-2 bg-white h-10 px-4 border border-blue-900/50 shadow-sm">
                            <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-[0.1em] whitespace-nowrap leading-none">
                                Total: <span className="text-[#002855] text-[11px] font-semibold">{totalItems}</span>
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={() => setIsOpen(!isOpen)}
                            className="sm:hidden flex-shrink-0 h-10 w-10 bg-white text-[#002855] border border-blue-900/50 shadow-sm flex items-center justify-center transition-all"
                            aria-label="Opciones de paginación"
                        >
                            {isOpen ? <X size={16} /> : <Settings2 size={16} />}
                        </button>
                    </div>

                    <div className={`sm:flex items-center gap-3 ${isOpen ? 'flex flex-col absolute top-full left-0 right-0 bg-white border border-slate-200 shadow-xl p-4 mt-2 z-50' : 'hidden'}`}>
                        <div className="flex items-center gap-3 w-full sm:w-auto">
                            <label htmlFor="itemsPerPage" className="text-[10px] font-semibold text-[#002855] sm:text-white/60 uppercase tracking-widest whitespace-nowrap leading-none">
                                Por página:
                            </label>
                            <select
                                id="itemsPerPage"
                                value={itemsPerPage}
                                onChange={(e) => {
                                    onItemsPerPageChange(Number(e.target.value));
                                    setIsOpen(false);
                                }}
                                className="bg-slate-50 sm:bg-white border sm:border-transparent border-slate-200 text-[11px] font-semibold text-[#002855] h-10 px-3 hover:bg-slate-100 sm:hover:bg-slate-50 transition-all outline-none cursor-pointer shadow-sm w-full sm:w-auto min-w-[88px]"
                            >
                                <option value={10}>10</option>
                                <option value={20}>20</option>
                                <option value={50}>50</option>
                                <option value={100}>100</option>
                            </select>
                        </div>
                        {selectedCount > 0 && onDeleteSelected && (
                            <button
                                onClick={onDeleteSelected}
                                className="flex items-center justify-center gap-2 h-10 px-4 bg-rose-600 text-white text-[11px] font-semibold uppercase tracking-widest hover:bg-rose-700 transition-all rounded-lg shadow-sm active:scale-95 w-full sm:w-auto"
                            >
                                <Trash2 size={14} />
                                Eliminar {selectedCount} {selectedCount === 1 ? 'seleccionado' : 'seleccionados'}
                            </button>
                        )}
                    </div>
                </div>

                {/* Right Section: Pagination Controls */}
                <div className="flex flex-wrap items-center justify-between sm:justify-center lg:justify-end gap-2 w-full lg:w-auto">
                    {children && (
                        <div className="flex items-center gap-2">
                            {children}
                        </div>
                    )}

                    <div className="flex items-center gap-2 ml-auto sm:ml-0">
                        <button
                            onClick={() => onPageChange(currentPage - 1)}
                            disabled={currentPage === 1}
                            className="flex items-center gap-2 h-10 px-3 sm:px-4 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#002855] bg-white hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed transition-all active:scale-95 group shadow-sm whitespace-nowrap"
                            title="Página anterior"
                            aria-label="Página anterior"
                        >
                            <ChevronLeft size={14} className="group-hover:-translate-x-1 transition-transform shrink-0" />
                            <span className="hidden sm:inline">Anterior</span>
                        </button>

                        <div className="hidden md:flex items-center gap-1.5">
                            {getPageNumbers().map((page, index) => (
                                <button
                                    key={index}
                                    onClick={() => typeof page === 'number' && onPageChange(page)}
                                    disabled={page === '...'}
                                    className={`min-w-10 h-10 px-2 flex items-center justify-center text-[11px] font-semibold transition-all shadow-sm leading-none ${page === currentPage
                                        ? 'bg-white text-[#002855] ring-2 ring-white/30'
                                        : page === '...'
                                            ? 'text-white/30 cursor-default bg-transparent shadow-none'
                                            : 'text-[#002855] bg-white hover:bg-blue-50'
                                        }`}
                                >
                                    {page}
                                </button>
                            ))}
                        </div>

                        <div className="md:hidden h-10 px-3 flex items-center bg-white shadow-sm text-[10px] font-semibold text-[#002855] uppercase tracking-widest whitespace-nowrap leading-none">
                            {currentPage} <span className="opacity-30 mx-1">/</span> {totalPages}
                        </div>

                        <button
                            onClick={() => onPageChange(currentPage + 1)}
                            disabled={currentPage === totalPages}
                            className="flex items-center gap-2 h-10 px-3 sm:px-4 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#002855] bg-white hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed transition-all active:scale-95 group shadow-sm whitespace-nowrap"
                            title="Página siguiente"
                            aria-label="Página siguiente"
                        >
                            <span className="hidden sm:inline">Siguiente</span>
                            <ChevronRight size={14} className="group-hover:translate-x-1 transition-transform shrink-0" />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
