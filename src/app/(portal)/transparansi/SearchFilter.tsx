"use client";

import { Search, RotateCcw } from "lucide-react";
import { Input } from "@/components/ui/input";
import { StatusTiket } from "@/lib/enums";
import { LABEL_STATUS } from "@/lib/state-machine";

interface SearchFilterProps {
  search: string;
  setSearch: (val: string) => void;
  unit: string;
  setUnit: (val: string) => void;
  status: string;
  setStatus: (val: string) => void;
  units: string[];
}

export default function SearchFilter({
  search,
  setSearch,
  unit,
  setUnit,
  status,
  setStatus,
  units,
}: SearchFilterProps) {
  const hasActiveFilters = search || unit || status;

  const handleReset = () => {
    setSearch("");
    setUnit("");
    setStatus("");
  };

  return (
    <div className="w-full bg-white dark:bg-slate-900 border border-slate-100/80 dark:border-slate-800/80 rounded-2xl p-5 shadow-sm space-y-4 md:space-y-0 md:flex md:items-center md:gap-4">
      {/* Input Pencarian */}
      <div className="relative flex-1">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 h-4.5 w-4.5 pointer-events-none" />
        <Input
          type="text"
          placeholder="Cari nomor tiket atau nama layanan..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-11 h-12 bg-slate-50 dark:bg-slate-950/40 border-slate-200 dark:border-slate-800 rounded-xl focus-visible:ring-brand-500 font-semibold text-sm"
        />
      </div>

      {/* Filter Dropdown Unit Kerja */}
      <div className="w-full md:w-56">
        <select
          value={unit}
          onChange={(e) => setUnit(e.target.value)}
          className="w-full h-12 px-4 bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 font-bold text-sm text-slate-700 dark:text-slate-350 cursor-pointer appearance-none bg-[url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%2364748B%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.5-12.8z%22/%3E%3C/svg%3E')] bg-[length:10px_10px] bg-[position:right_16px_center] bg-no-repeat pr-10"
        >
          <option value="">Semua Unit Kerja</option>
          {units.map((u) => (
            <option key={u} value={u}>
              {u}
            </option>
          ))}
        </select>
      </div>

      {/* Filter Dropdown Status Tiket */}
      <div className="w-full md:w-56">
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="w-full h-12 px-4 bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 font-bold text-sm text-slate-700 dark:text-slate-350 cursor-pointer appearance-none bg-[url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%2364748B%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.5-12.8z%22/%3E%3C/svg%3E')] bg-[length:10px_10px] bg-[position:right_16px_center] bg-no-repeat pr-10"
        >
          <option value="">Semua Status</option>
          {Object.values(StatusTiket).map((st) => (
            <option key={st} value={st}>
              {LABEL_STATUS[st as StatusTiket]}
            </option>
          ))}
        </select>
      </div>

      {/* Tombol Reset Filter */}
      {hasActiveFilters && (
        <button
          onClick={handleReset}
          className="w-full md:w-auto h-12 px-5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer text-sm shadow-sm"
        >
          <RotateCcw className="h-4 w-4" /> Reset
        </button>
      )}
    </div>
  );
}
