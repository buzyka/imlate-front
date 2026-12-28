// Client-side paging for the Visitors table: the endpoint returns every visitor, the table shows
// one page. Column filter and sort run on the whole filtered list before the page is cut, so they
// match what Element Plus did on the full list before paging.

export const VISITORS_PAGE_SIZE = 20

const formGroupOf = (row) => (row.form_group || '').trim().toLowerCase()

/** Rows whose form group is one of the picked filter values (case-insensitive); all rows if none. */
export function filterByFormGroups(rows, values) {
  if (!values?.length) return rows
  const wanted = new Set(values.map((value) => value.toLowerCase()))
  return rows.filter((row) => wanted.has(formGroupOf(row)))
}

/**
 * Sorts by one column the way Element Plus's default sortable does (plain `<` on the value), so
 * the order does not change now that the table sorts on `sortable="custom"`. Stable; `order` null
 * keeps the original order.
 */
export function sortRows(rows, { prop, order } = {}) {
  if (!prop || !order) return rows
  const sign = order === 'descending' ? -1 : 1
  return rows
    .map((row, index) => ({ row, index }))
    .sort((a, b) => {
      const x = a.row[prop] ?? ''
      const y = b.row[prop] ?? ''
      if (x < y) return -sign
      if (x > y) return sign
      return a.index - b.index
    })
    .map(({ row }) => row)
}

/** The last page that has rows (1 for an empty list). */
export function lastPage(total, size = VISITORS_PAGE_SIZE) {
  return Math.max(1, Math.ceil(total / size))
}

/** The rows of a 1-based page. */
export function pageRows(rows, page, size = VISITORS_PAGE_SIZE) {
  const start = (page - 1) * size
  return rows.slice(start, start + size)
}
