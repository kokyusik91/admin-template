import type { FilterDef } from "@/hooks/use-filters";

export const postFilters = {
  search: {
    default: "",
    parse: "string",
    label: "Search",
  },
  status: {
    default: "",
    parse: "string",
    label: "Status",
  },
} satisfies Record<string, FilterDef>;
