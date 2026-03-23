import { useState, useCallback, useMemo, useRef, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import type { OnChangeFn, PaginationState } from "@tanstack/react-table";

// ── Types ──

type ParseType = "string" | "number" | "boolean" | "array";

export interface FilterDef {
  default: string;
  parse?: ParseType;
  label?: string;
}

type FilterFields = Record<string, FilterDef>;

interface UseFiltersOptions<F extends FilterFields> {
  fields: F;
  pagination?: {
    page?: { default: string };
    limit?: { default: string };
  };
  mode?: "immediate" | "manual";
}

type FilterValues<F extends FilterFields> = { [K in keyof F]: string };

type ParsedValue = string | number | boolean | string[];

// ── Parse helpers ──

function parseValue(value: string, type: ParseType): ParsedValue | null {
  if (value === "") return null;

  switch (type) {
    case "number": {
      const n = Number(value);
      return Number.isNaN(n) ? null : n;
    }
    case "boolean":
      return value === "true";
    case "array":
      return value
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    case "string":
    default:
      return value;
  }
}

function isEmpty(value: string, type: ParseType): boolean {
  if (value === "") return true;
  if (type === "number") return Number.isNaN(Number(value));
  if (type === "array")
    return (
      value
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean).length === 0
    );
  return false;
}

// ── Hook ──

export function useFilters<F extends FilterFields>(options: UseFiltersOptions<F>) {
  const { fields, pagination: paginationConfig, mode = "manual" } = options;
  const [searchParams, setSearchParams] = useSearchParams();
  const isInitialized = useRef(false);
  const isInternalUpdate = useRef(false);

  // Stable references
  const fieldsRef = useRef(fields);
  const paginationConfigRef = useRef(paginationConfig);

  // ── Read initial values from URL or defaults ──

  function readFromUrl(): FilterValues<F> {
    const result = {} as FilterValues<F>;
    for (const [key, def] of Object.entries(fieldsRef.current)) {
      const urlValue = searchParams.get(key);
      (result as Record<string, string>)[key] = urlValue ?? def.default;
    }
    return result;
  }

  function readPaginationFromUrl() {
    const pageDef = paginationConfigRef.current?.page;
    const limitDef = paginationConfigRef.current?.limit;
    return {
      page: searchParams.get("page") ?? pageDef?.default ?? "1",
      limit: searchParams.get("limit") ?? limitDef?.default ?? "20",
    };
  }

  // ── Local state (for manual mode, changes stay here until apply) ──

  const [localValues, setLocalValues] = useState<FilterValues<F>>(readFromUrl);
  const [localPagination, setLocalPagination] = useState(readPaginationFromUrl);

  // ── Set defaults on initial mount (replace, no history) ──

  useEffect(() => {
    if (isInitialized.current) return;
    isInitialized.current = true;

    const params = new URLSearchParams(searchParams);
    let needsUpdate = false;

    for (const [key, def] of Object.entries(fieldsRef.current)) {
      if (!params.has(key) && def.default !== "") {
        params.set(key, def.default);
        needsUpdate = true;
      }
    }

    if (paginationConfigRef.current) {
      const { page, limit } = paginationConfigRef.current;
      if (page && !params.has("page")) {
        params.set("page", page.default);
        needsUpdate = true;
      }
      if (limit && !params.has("limit")) {
        params.set("limit", limit.default);
        needsUpdate = true;
      }
    }

    if (needsUpdate) {
      setSearchParams(params, { replace: true });
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Sync from URL → local state (e.g. browser back/forward) ──

  useEffect(() => {
    if (!isInitialized.current) return;
    if (isInternalUpdate.current) {
      // Internal update (pagination, immediate mode) — only sync pagination
      setLocalPagination(readPaginationFromUrl());
      isInternalUpdate.current = false;
      return;
    }
    // External navigation (browser back/forward, apply, reset) — sync everything
    setLocalValues(readFromUrl());
    setLocalPagination(readPaginationFromUrl());
  }, [searchParams]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Build URLSearchParams preserving unmanaged keys ──

  const buildParams = useCallback(
    (
      filterVals: FilterValues<F>,
      pag: { page: string; limit: string },
    ) => {
      const params = new URLSearchParams(searchParams);

      // Set filter fields
      for (const key of Object.keys(fieldsRef.current)) {
        const val = (filterVals as Record<string, string>)[key];
        if (val !== "") {
          params.set(key, val);
        } else {
          params.delete(key);
        }
      }

      // Set pagination
      if (paginationConfigRef.current) {
        params.set("page", pag.page);
        params.set("limit", pag.limit);
      }

      return params;
    },
    [searchParams],
  );

  // ── Actions ──

  const set = useCallback(
    <K extends keyof F & string>(key: K, value: string) => {
      if (mode === "immediate") {
        isInternalUpdate.current = true;
        setLocalValues((prev) => {
          const next = { ...prev, [key]: value };
          const pag = {
            ...localPagination,
            page: paginationConfigRef.current?.page?.default ?? "1",
          };
          const params = buildParams(next, pag);
          setSearchParams(params, { replace: true });
          return next;
        });
        if (paginationConfigRef.current) {
          setLocalPagination((prev) => ({
            ...prev,
            page: paginationConfigRef.current?.page?.default ?? "1",
          }));
        }
      } else {
        setLocalValues((prev) => ({ ...prev, [key]: value }));
      }
    },
    [mode, buildParams, localPagination, setSearchParams],
  );

  const setMany = useCallback(
    (updates: Partial<FilterValues<F>>) => {
      if (mode === "immediate") {
        isInternalUpdate.current = true;
        setLocalValues((prev) => {
          const next = { ...prev, ...updates };
          const pag = {
            ...localPagination,
            page: paginationConfigRef.current?.page?.default ?? "1",
          };
          const params = buildParams(next, pag);
          setSearchParams(params, { replace: true });
          return next;
        });
        if (paginationConfigRef.current) {
          setLocalPagination((prev) => ({
            ...prev,
            page: paginationConfigRef.current?.page?.default ?? "1",
          }));
        }
      } else {
        setLocalValues((prev) => ({ ...prev, ...updates }));
      }
    },
    [mode, buildParams, localPagination, setSearchParams],
  );

  const apply = useCallback(() => {
    const pag = {
      ...localPagination,
      page: paginationConfigRef.current?.page?.default ?? "1",
    };
    const params = buildParams(localValues, pag);
    setLocalPagination(pag);
    setSearchParams(params); // push
  }, [localValues, localPagination, buildParams, setSearchParams]);

  const reset = useCallback(() => {
    const defaults = {} as FilterValues<F>;
    for (const [key, def] of Object.entries(fieldsRef.current)) {
      (defaults as Record<string, string>)[key] = def.default;
    }
    const pag = {
      page: paginationConfigRef.current?.page?.default ?? "1",
      limit: paginationConfigRef.current?.limit?.default ?? "20",
    };
    setLocalValues(defaults);
    setLocalPagination(pag);
    const params = buildParams(defaults, pag);
    setSearchParams(params); // push
  }, [buildParams, setSearchParams]);

  // ── isDirty ──

  const isDirty = useMemo(() => {
    for (const key of Object.keys(fieldsRef.current)) {
      const urlValue = searchParams.get(key) ?? fieldsRef.current[key].default;
      if ((localValues as Record<string, string>)[key] !== urlValue) return true;
    }
    return false;
  }, [localValues, searchParams]);

  // ── serverParams — parsed, empty values excluded ──

  const serverParams = useMemo(() => {
    // In manual mode, read from URL (applied state), not local state
    const source = mode === "manual" ? readFromUrl() : localValues;
    const sourcePag = mode === "manual" ? readPaginationFromUrl() : localPagination;

    const result: Record<string, ParsedValue> = {};

    for (const [key, def] of Object.entries(fieldsRef.current)) {
      const val = (source as Record<string, string>)[key];
      const type = def.parse ?? "string";
      if (!isEmpty(val, type)) {
        const parsed = parseValue(val, type);
        if (parsed !== null) {
          result[key] = parsed;
        }
      }
    }

    if (paginationConfigRef.current) {
      const pageNum = Number(sourcePag.page);
      const limitNum = Number(sourcePag.limit);
      if (!Number.isNaN(pageNum)) result.page = pageNum;
      if (!Number.isNaN(limitNum)) result.limit = limitNum;
    }

    return result;
  }, [mode, localValues, localPagination, searchParams]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── TanStack Table pagination integration ──

  const pagination: PaginationState = useMemo(
    () => ({
      pageIndex: Math.max(0, Number(localPagination.page) - 1),
      pageSize: Number(localPagination.limit) || 20,
    }),
    [localPagination],
  );

  const onPaginationChange: OnChangeFn<PaginationState> = useCallback(
    (updaterOrValue: PaginationState | ((old: PaginationState) => PaginationState)) => {
      const next =
        typeof updaterOrValue === "function"
          ? updaterOrValue(pagination)
          : updaterOrValue;

      const newPag = {
        page: String(next.pageIndex + 1),
        limit: String(next.pageSize),
      };

      setLocalPagination(newPag);

      // Pagination always updates URL immediately (replace, no history stack)
      isInternalUpdate.current = true;
      const source = mode === "manual" ? readFromUrl() : localValues;
      const params = buildParams(source as FilterValues<F>, newPag);
      setSearchParams(params, { replace: true });
    },
    [pagination, mode, localValues, buildParams, setSearchParams], // eslint-disable-line react-hooks/exhaustive-deps
  );

  return {
    values: localValues,
    set,
    setMany,
    apply,
    reset,
    isDirty,
    serverParams,
    pagination,
    onPaginationChange,
  };
}
