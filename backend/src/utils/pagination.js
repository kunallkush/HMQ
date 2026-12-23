export function getPagination(query = {}) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(
    100,
    Math.max(1, Number.parseInt(query.limit, 10) || 10),
  );
  return { page, limit, skip: (page - 1) * limit };
}

export function getMeta(page, limit, totalRecords) {
  return {
    page,
    limit,
    totalRecords,
    totalPages: Math.max(1, Math.ceil(totalRecords / limit)),
  };
}

export function getSort(query = {}, allowedFields = [], defaultSort = { createdAt: -1 }) {
  const sortBy = typeof query.sortBy === "string" ? query.sortBy.trim() : "";
  const sortOrder = String(query.sortOrder || "desc").toLowerCase() === "asc" ? 1 : -1;
  if (sortBy && allowedFields.includes(sortBy)) {
    return { [sortBy]: sortOrder };
  }
  return defaultSort;
}
