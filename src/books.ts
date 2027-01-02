import { due, fold, START, type State, type Habit } from "./core.ts";
export type BookStatus = "want" | "reading" | "read";
export type Book = {
  id: string;
  title: string;
  author: string;
  status: BookStatus;
  page: number;
  initialPage?: number;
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
    (book.initialPage === undefined ||
      (Number.isSafeInteger(book.initialPage) && book.initialPage >= 0)) &&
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
    // Adding a book already in progress is a baseline, not a day's work.
    if (!previous && next.page > 0) next.initialPage = next.page;
    if (previous && !previous.marks?.length && previous.page > 0)
      next.initialPage = previous.page;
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

export const readingHabit = (h: Habit) => fold(h.title.trim()) === "leer";

export function dailyPages(books: Book[] = []) {
  const totals = new Map<string, number>();
  for (const book of books) {
    let last = book.initialPage ?? 0;
    for (const mark of [...(book.marks ?? [])].sort((a, b) =>
      a.day.localeCompare(b.day),
    )) {
      // Keep the previous page even when it falls outside the visible period.
      if (mark.day >= START)
        totals.set(
          mark.day,
          (totals.get(mark.day) ?? 0) + Math.max(0, mark.page - last),
        );
      last = mark.page;
    }
  }
  return totals;
}

export function saveReading(state: State, book: Book, date: string) {
  const previous = state.books?.find((b) => b.id === book.id);
  const books = recordBook(state.books ?? [], book, date);
  state.books = books;
  const next = books.find((b) => b.id === book.id)!;
  const finished = next.status === "read" && previous?.status !== "read";
  const message = finished ? "Libro añadido a la torre" : "Lectura guardada";
  if (
    !previous ||
    previous.page === next.page ||
    date < START ||
    next.status === "want"
  )
    return message;
  const day = state.days[date];
  const pages = dailyPages(books).get(date) ?? 0;
  if (!pages && day?.readingCheck) {
    day.checks = day.checks?.filter((id) => id !== day.readingCheck);
    delete day.readingCheck;
  } else if (
    pages > 0 &&
    next.page > previous.page &&
    previous.status !== "read"
  ) {
    const habit = due(state, date).find(readingHabit);
    if (habit && !day?.checks?.includes(habit.id)) {
      const rec = (state.days[date] ??= {});
      (rec.checks ??= []).push(habit.id);
      rec.readingCheck = habit.id;
      return message + " · Leer completado";
    }
  }
  return message;
}
