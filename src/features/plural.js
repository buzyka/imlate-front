// "1 day", "2 days", "1 working day": the counted word gets an "s" unless the count is exactly one.
export const countOf = (count, word) => `${count} ${count === 1 ? word : `${word}s`}`
