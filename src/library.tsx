import { useEffect, useState, type CSSProperties } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  BookOpen,
  Check,
  PencilLine,
  Plus,
  ExternalLink,
  Bookmark,
  LibraryBig,
} from "lucide-react";
import { s, change, pop, close, today } from "./store";
import {
  type Book,
  type BookStatus,
  progress,
  recordBook,
  shelves,
} from "./books";
import { fmt, uid } from "./core";
import { Card, Field, Delete, Heading } from "./ui";
import "./library.css";
const tones = [
  "#80364b",
  "#385774",
  "#51446e",
  "#914831",
  "#385465",
  "#73465e",
  "#4a4664",
];
function style(b: Book) {
  const key = Array.from(b.title).reduce((n, c) => n + c.charCodeAt(0), 0);
  return {
    "--binding": tones[key % tones.length],
    "--offset": (key % 15) - 7 + "px",
    "--length": 87 + (key % 11) + "%",
    "--thickness": 46 + Math.min(20, Math.round((b.pages ?? 250) / 32)) + "px",
  } as CSSProperties;
}
function save(b: Book) {
  const next = recordBook(s.books ?? [], b, today);
  const finished =
    next.find((x) => x.id === b.id)?.status === "read" &&
    !s.books?.some((x) => x.id === b.id && x.status === "read");
  change(
    (d) => {
      d.books = next;
    },
    finished ? "Libro añadido a la torre" : "Lectura guardada",
  );
}
export function editBook(b?: Book, title = "") {
  pop(
    b ? "Editar libro" : "Nuevo libro",
    <BookForm
      book={b ?? { title, author: "", id: uid(), page: 0, status: "want" }}
      existing={!!b}
    />,
  );
}
function BookForm({ book, existing }: { book: Book; existing: boolean }) {
  const [status, set] = useState<BookStatus>(book.status);
  const [page, P] = useState(String(book.page)),
    [total, T] = useState(book.pages ? String(book.pages) : "");
  const [error, E] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        const title = String(data.get("title")).trim();
        if (!title) return E("Escribe el título.");
        const pages = total ? +total : undefined;
        if (status === "reading" && pages && +page > pages)
          return E("La página no puede superar el total.");
        save({
          ...book,
          title,
          author: String(data.get("author")),
          status,
          page:
            status === "reading"
              ? +page
              : status === "read"
                ? (pages ?? book.page)
                : 0,
          pages,
        });
        close();
      }}
    >
      <Field label="Título">
        <input
          autoFocus
          required
          name="title"
          maxLength={180}
          defaultValue={book.title}
        />
      </Field>
      <Field label="Autor">
        <input name="author" maxLength={120} defaultValue={book.author} />
      </Field>
      <Field label="Estado">
        <select
          value={status}
          onChange={(e) => {
            const value = e.target.value as BookStatus;
            set(value);
            if (value === "reading" && total && +page >= +total) P("0");
          }}
        >
          <option value="want">Quiero leer</option>
          <option value="reading">Leyendo</option>
          <option value="read">Leído</option>
        </select>
      </Field>
      <div className="two">
        <Field label="Total de páginas">
          <input
            type="number"
            inputMode="numeric"
            min="1"
            max="999999"
            placeholder="Opcional"
            value={total}
            onChange={(e) => T(e.target.value)}
          />
        </Field>
        {status === "reading" && (
          <Field label="Página actual">
            <input
              required
              type="number"
              inputMode="numeric"
              min="0"
              max={total || 999999}
              value={page}
              onChange={(e) => P(e.target.value)}
            />
          </Field>
        )}
      </div>
      {book.url && (
        <a href={book.url} target="_blank" rel="noreferrer">
          Ficha de Notion <ExternalLink size={14} />
        </a>
      )}
      {error && <small role="alert">{error}</small>}
      <div className="row spread wrap">
        {existing && (
          <Delete
            run={() =>
              change((d) => {
                d.books = d.books?.filter((x) => x.id !== book.id);
              }, "Libro eliminado")
            }
          />
        )}
        <button className="solid">Guardar libro</button>
      </div>
    </form>
  );
}
function Cover({ book }: { book: Book }) {
  return (
    <span className="bookCover" style={style(book)} aria-hidden="true">
      <svg
        viewBox="0 0 96 136"
        fill="none"
        stroke="currentColor"
        strokeWidth=".9"
      >
        <rect x="12" y="5" width="78" height="126" rx="2" />
        <path d="M16 26V9h16M70 9h16v17M16 110v17h16M70 127h16v-17" />
        <ellipse cx="51" cy="63" rx="28" ry="41" />
        <ellipse cx="51" cy="63" rx="25" ry="38" opacity=".45" />
        <path
          d="M59 36a12 12 0 1 0 10 17 15 15 0 0 1-10-17"
          fill="currentColor"
        />
        <path d="m26 81 13-17 8 7 12-13 18 24M31 89l14-14 10 5 11-11 9 11M36 97l16-12 12 12M33 50h6m-3-3v6M51 17v-7m-4 3h8M45 115h14" />
        <circle cx="43" cy="56" r="1" />
        <circle cx="67" cy="48" r="1" />
      </svg>
    </span>
  );
}
function CurrentBook({ book: b }: { book: Book }) {
  const [input, set] = useState(String(b.page));
  useEffect(() => set(String(b.page)), [b.page]);
  const pct = progress(b);
  const finish = () => save({ ...b, status: "read" });
  return (
    <motion.article
      className="nowReading"
      layout="position"
      exit={{ opacity: 0, y: -10 }}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div className="bookLine">
        <Cover book={b} />
        <div className="grow">
          <button className="bookTitle" onClick={() => editBook(b)}>
            {b.title} <PencilLine size={16} />
          </button>
          {b.author && <small>{b.author}</small>}
          <div className="row spread bookmarkLine">
            <span>
              <Bookmark size={15} /> Pág. {b.page}
              {b.pages ? " de " + b.pages : ""}
            </span>
            {pct != null && (
              <b>
                {pct.toLocaleString("es-VE", { maximumFractionDigits: 1 })} %
              </b>
            )}
          </div>
          {pct == null ? (
            <button className="light" onClick={() => editBook(b)}>
              Añadir total de páginas ↗
            </button>
          ) : (
            <div
              role="progressbar"
              aria-label={"Progreso de " + b.title}
              aria-valuenow={pct}
              aria-valuemin={0}
              aria-valuemax={100}
              className="bookTrack"
            >
              <motion.span
                initial={false}
                animate={{ width: pct + "%" }}
                transition={{ type: "spring", stiffness: 120, damping: 20 }}
              />
            </div>
          )}
        </div>
      </div>
      <form
        className="pageForm"
        onSubmit={(e) => {
          e.preventDefault();
          save({ ...b, page: +input });
        }}
      >
        <label>
          Página{" "}
          <input
            type="number"
            aria-label={"Página actual de " + b.title}
            inputMode="numeric"
            min="0"
            max={b.pages ?? 999999}
            required
            value={input}
            onChange={(e) => set(e.target.value)}
          />
        </label>
        <button className="solid" disabled={input === "" || +input === b.page}>
          {b.pages && +input === b.pages ? "Terminar" : "Actualizar"}
        </button>
        <button className="light" type="button" onClick={finish}>
          <Check size={16} /> Ya lo leí
        </button>
      </form>
      {!!b.marks?.length && (
        <details className="bookHistory">
          <summary>Historial de lectura</summary>
          {b.marks
            .slice()
            .reverse()
            .map((m, i) => (
              <div className="row spread" key={i}>
                <small>
                  {fmt(m.day, {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </small>
                <small>Página {m.page}</small>
              </div>
            ))}
        </details>
      )}
    </motion.article>
  );
}
export function Library() {
  const { reading, want, read } = shelves(s.books ?? []);
  return (
    <div className="library">
      <div className="stack">
        <Card cls="currentShelf">
          <Heading title="Leyendo">
            <button className="pill" onClick={() => editBook()}>
              <Plus size={16} />
              Nuevo libro
            </button>
          </Heading>
          <AnimatePresence initial={false}>
            {reading.map((b) => (
              <CurrentBook key={b.id} book={b} />
            ))}
          </AnimatePresence>
          {!reading.length && (
            <p>Elige tu próxima lectura o añade un libro que ya empezaste.</p>
          )}
        </Card>
        <Card cls="wishShelf">
          <Heading title="Quiero leer">
            <small>{want.length}</small>
          </Heading>
          {!want.length && (
            <button className="light" onClick={() => editBook()}>
              <Plus size={17} /> Añadir a mi lista
            </button>
          )}
          {want.map((b) => (
            <div className="row spread wishBook" key={b.id}>
              <button className="left grow" onClick={() => editBook(b)}>
                <BookOpen size={17} /> {b.title}
                <small>{b.author}</small>
              </button>
              <button
                className="pill"
                onClick={() => save({ ...b, status: "reading" })}
              >
                Empezar
              </button>
            </div>
          ))}
        </Card>
      </div>
      <Card cls="towerCard">
        <Heading title="Mi torre">
          <small>
            {read.length} {read.length === 1 ? "libro leído" : "libros leídos"}
          </small>
        </Heading>
        <div className="tower">
          {!read.length && (
            <div className="emptyTower">
              <LibraryBig size={34} />
              <p>Tu primer libro terminado será la base de la torre.</p>
            </div>
          )}
          {read.map((b) => (
            <motion.button
              layout="position"
              key={b.id}
              initial={{ opacity: 0, y: -22, rotate: -3 }}
              animate={{ opacity: 1, y: 0, rotate: 0 }}
              transition={{ type: "spring", damping: 17, stiffness: 165 }}
              className="bookSpine"
              style={style(b)}
              title={[b.title, b.author].filter(Boolean).join(" · ")}
              onClick={() => editBook(b)}
            >
              <span>{b.title}</span>
              {b.author && <small>{b.author}</small>}
            </motion.button>
          ))}
        </div>
        <div className="woodShelf" aria-hidden="true" />
      </Card>
    </div>
  );
}
