function parsePositiveInt(value, fallback, max = 100) {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) return fallback;
  return Math.min(parsed, max);
}

function parseListingParams(query = {}) {
  return {
    paginated: query.paginated === "true",
    page: parsePositiveInt(query.page, 1, 100000),
    pageSize: parsePositiveInt(query.pageSize, 10, 100),
    q: String(query.q || "").trim(),
    sortBy: String(query.sortBy || "").trim(),
    sortDir: String(query.sortDir || "asc").toLowerCase() === "desc" ? "desc" : "asc"
  };
}

function compareValues(left, right, direction = "asc") {
  const a = String(left ?? "").toLowerCase();
  const b = String(right ?? "").toLowerCase();
  const result = a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
  return direction === "desc" ? -result : result;
}

function paginateItems(items, page, pageSize) {
  const total = items.length;
  const totalPages = Math.max(Math.ceil(total / pageSize), 1);
  const safePage = Math.min(Math.max(page, 1), totalPages);
  const start = (safePage - 1) * pageSize;

  return {
    items: items.slice(start, start + pageSize),
    pagination: {
      page: safePage,
      pageSize,
      total,
      totalPages
    }
  };
}

module.exports = {
  compareValues,
  paginateItems,
  parseListingParams
};
