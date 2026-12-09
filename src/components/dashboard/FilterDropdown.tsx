"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { FilterOption } from "@/types/dashboard";

interface FilterDropdownProps<T extends string> {
  label: string;
  prefix?: string;
  icon?: string;
  value: T;
  options: FilterOption<T>[];
  onChange: (value: T) => void;
  variant?: "default" | "violet" | "inline";
  searchable?: boolean;
  searchPlaceholder?: string;
  align?: "left" | "right";
  menuWidthClass?: string;
  maxTriggerWidthClass?: string;
}

export function FilterDropdown<T extends string>({
  label,
  prefix,
  icon,
  value,
  options,
  onChange,
  variant = "default",
  searchable = false,
  searchPlaceholder = "Buscar...",
  align = "left",
  menuWidthClass = "w-72",
  maxTriggerWidthClass = "max-w-[260px]",
}: FilterDropdownProps<T>) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value) ?? options[0],
    [options, value]
  );

  // Focus search bar on open
  useEffect(() => {
    if (open && searchable) {
      const t = setTimeout(() => searchInputRef.current?.focus(), 20);
      return () => clearTimeout(t);
    }
    if (!open) {
      setQuery("");
    }
  }, [open, searchable]);

  // Outside click & Escape handler
  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        (opt.subtitle?.toLowerCase().includes(q) ?? false) ||
        (opt.group?.toLowerCase().includes(q) ?? false)
    );
  }, [options, query]);

  // Preserve visual grouping order
  const groupedOptions = useMemo(() => {
    const groups: { name: string | null; items: FilterOption<T>[] }[] = [];
    for (const opt of filteredOptions) {
      const gName = opt.group ?? null;
      const existing = groups.find((g) => g.name === gName);
      if (existing) {
        existing.items.push(opt);
      } else {
        groups.push({ name: gName, items: [opt] });
      }
    }
    return groups;
  }, [filteredOptions]);

  const isFiltered = value !== "all";

  const triggerClasses =
    variant === "violet"
      ? open
        ? "bg-noa-violet text-white border-noa-violet shadow-[0_6px_20px_rgba(124,58,237,0.22)]"
        : "bg-noa-soft text-noa-violet border-noa-violet/15 hover:border-noa-violet/35"
      : variant === "inline"
      ? open
        ? "bg-card text-navy-exec border-navy-exec/25 shadow-sm"
        : "bg-transparent text-indigo-deep border-transparent hover:bg-card/80"
      : open
      ? "bg-navy-exec text-white border-navy-exec shadow-[0_6px_20px_rgba(15,41,74,0.14)]"
      : isFiltered
      ? "bg-navy-exec/[0.06] text-navy-exec border-navy-exec/20 hover:bg-navy-exec/10"
      : "bg-canvas text-indigo-deep border-transparent hover:border-navy-exec/20 hover:bg-surface-soft/80";

  const iconColorClass =
    variant === "violet"
      ? open
        ? "text-white"
        : "text-noa-violet"
      : variant === "inline"
      ? "text-slate-muted"
      : open
      ? "text-white"
      : isFiltered
      ? "text-navy-exec"
      : "text-slate-muted";

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => setOpen((prev) => !prev)}
        className={`inline-flex items-center gap-1.5 rounded-full border transition cursor-pointer ${
          variant === "inline" ? "px-2.5 py-1 text-xs" : "px-3.5 py-2 text-xs"
        } ${
          variant === "violet" || isFiltered ? "font-semibold" : "font-medium"
        } ${triggerClasses}`}
      >
        {icon && (
          <span
            className={`material-symbols-outlined text-[15px] shrink-0 ${iconColorClass}`}
            aria-hidden="true"
          >
            {icon}
          </span>
        )}
        <span className={`truncate ${maxTriggerWidthClass}`}>
          {prefix && (
            <span
              className={`mr-1 ${
                open && variant !== "inline"
                  ? "text-white/75 font-normal"
                  : variant === "violet"
                  ? "text-noa-violet/75 font-medium"
                  : "text-slate-muted font-normal"
              }`}
            >
              {prefix}:
            </span>
          )}
          {selectedOption?.label ?? label}
        </span>
        {variant === "violet" && selectedOption?.badge && (
          <span
            className={`hidden sm:inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
              open
                ? "bg-white/20 text-white"
                : "bg-card text-noa-violet shadow-xs"
            }`}
          >
            {selectedOption.badge}
          </span>
        )}
        <span
          className={`material-symbols-outlined text-[15px] shrink-0 transition-transform duration-200 ${
            open ? "rotate-180" : ""
          } ${iconColorClass}`}
          aria-hidden="true"
        >
          expand_more
        </span>
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={label}
          className={`absolute top-full mt-2 z-50 ${
            align === "right" ? "right-0" : "left-0"
          } ${menuWidthClass} max-w-[90vw] rounded-2xl bg-card border border-surface-soft shadow-[0_18px_46px_rgba(15,41,74,0.13)] overflow-hidden`}
        >
          {/* Optional Internal Search Bar */}
          {searchable && (
            <div className="p-2.5 border-b border-surface-soft bg-canvas/50">
              <div className="relative flex items-center">
                <span
                  className="material-symbols-outlined text-[16px] text-slate-muted absolute left-2.5 pointer-events-none"
                  aria-hidden="true"
                >
                  search
                </span>
                <input
                  ref={searchInputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="w-full rounded-xl bg-card border border-surface-soft pl-8 pr-7 py-1.5 text-xs text-indigo-deep placeholder:text-slate-muted/70 focus:outline-none focus:border-noa-violet/50"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    aria-label="Limpiar búsqueda"
                    className="absolute right-2 text-slate-muted hover:text-indigo-deep cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[14px]">
                      close
                    </span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Options List */}
          <div className="max-h-72 overflow-y-auto p-1.5 flex flex-col gap-1">
            {filteredOptions.length === 0 ? (
              <div className="px-3 py-6 text-center text-xs text-slate-muted">
                Sin coincidencias para &ldquo;{query}&rdquo;
              </div>
            ) : (
              groupedOptions.map((group, gIdx) => (
                <div key={group.name ?? `g-${gIdx}`} className="flex flex-col">
                  {group.name && (
                    <span className="px-3 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-muted">
                      {group.name}
                    </span>
                  )}
                  {group.items.map((opt) => {
                    const isSelected = opt.value === value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          onChange(opt.value);
                          setOpen(false);
                        }}
                        className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-left transition cursor-pointer ${
                          isSelected
                            ? variant === "violet"
                              ? "bg-noa-soft text-noa-violet"
                              : "bg-canvas text-navy-exec"
                            : "text-indigo-deep hover:bg-canvas/80"
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`text-xs truncate ${
                                isSelected ? "font-bold" : "font-medium"
                              }`}
                            >
                              {opt.label}
                            </span>
                            {opt.badge && (
                              <span
                                className={`px-1.5 py-0.5 rounded-full text-[10px] font-semibold shrink-0 ${
                                  opt.badge === "Saturado"
                                    ? "bg-coral-soft text-coral-text"
                                    : opt.badge === "Disponible"
                                    ? "bg-cold-soft text-cold-text"
                                    : isSelected
                                    ? "bg-card text-noa-violet"
                                    : "bg-canvas text-slate-sub"
                                }`}
                              >
                                {opt.badge}
                              </span>
                            )}
                          </div>
                          {opt.subtitle && (
                            <p className="text-[10px] text-slate-muted truncate mt-0.5">
                              {opt.subtitle}
                            </p>
                          )}
                        </div>
                        <span
                          className={`material-symbols-outlined text-[16px] shrink-0 transition-opacity ${
                            isSelected
                              ? variant === "violet"
                                ? "text-noa-violet opacity-100"
                                : "text-emerald-win opacity-100"
                              : "opacity-0"
                          }`}
                          aria-hidden="true"
                        >
                          check
                        </span>
                      </button>
                    );
                  })}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
