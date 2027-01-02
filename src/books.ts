export type BookStatus = "want" | "reading" | "read";
export type Book = {
  id: string;
  title: string;
  author: string;
  status: BookStatus;
  page: number;
  pages?: number;
  url?: string;
  marks?: { day: string; page: number }[];
};
export function validBook(book: Book) {
  return (
    !!book &&
    typeof book.id === "string" &&
    !!book.id &&
    typeof book.title === "string" &&
    !!book.title.trim() &&
    typeof book.author === "string" &&
    ["want", "reading", "read"].includes(book.status) &&
    Number.isSafeInteger(book.page) &&
    book.page >= 0 &&
    (book.pages == null ||
      (Number.isSafeInteger(book.pages) &&
        book.pages > 0 &&
        book.page <= book.pages)) &&
    (book.url == null ||
      (typeof book.url === "string" && /^https:\/\//i.test(book.url))) &&
    (book.marks == null ||
      (Array.isArray(book.marks) &&
        book.marks.every(
          (m) =>
            m &&
            typeof m.day === "string" &&
            /^\d{4}-\d{2}-\d{2}$/.test(m.day) &&
            Number.isSafeInteger(m.page) &&
            m.page >= 0,
        )))
  );
}
export function progress(b: Book) {
  if (b.status === "read") return 100;
  if (!b.pages) return undefined;
  return Math.min(99.9, Math.round((1000 * b.page) / b.pages) / 10);
}
export function recordBook(books: Book[], book: Book, date: string): Book[] {
  const i = books.findIndex((b) => b.id === book.id);
  const previous = books[i];
  const next = {
    ...book,
    title: book.title.trim(),
    author: book.author.trim(),
  };
  if (next.status === "want") next.page = 0;
  if (next.status === "read" && next.pages) next.page = next.pages;
  if (!validBook(next))
    throw new Error("Revisa la página y el total del libro.");
  if (next.pages && next.page === next.pages) next.status = "read";
  if (
    next.page !== previous?.page &&
    next.status !== "want" &&
    (next.page > 0 || previous?.page)
  ) {
    next.marks = [
      ...(next.marks ?? []).filter((m) => m.day !== date),
      { day: date, page: next.page },
    ];
  }
  if (!previous || previous.status !== next.status)
    return [next, ...books.filter((b) => b.id !== book.id)];
  return books.map((b, j) => (j === i ? next : b));
}
export function shelves(books: Book[]) {
  return {
    reading: books.filter((b) => b.status === "reading"),
    want: books.filter((b) => b.status === "want"),
    read: books.filter((b) => b.status === "read"),
  };
}
