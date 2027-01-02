import { Library, editBook } from "./library";
import { ChevronLeft, ChevronRight, Trees, LibraryBig } from "lucide-react";
import { preview, firstDay, focus, setFocus } from "./store";
import { add } from "./core";
import { GardenWidget, Garden } from "./garden";
import { useSwipe } from "./swipe";
import { createRoot } from "react-dom/client";
import { useEffect, useState, useRef, type ReactNode } from "react";
import { motion, MotionConfig, useReducedMotion } from "motion/react";
import {
  House,
  GraduationCap,
  ChartSpline,
  CalendarDays,
  Star,
  ChartNoAxesColumn,
  Brain,
  Ellipsis,
  Plus,
  X,
  Activity,
  Target,
  Settings,
  History,
  CheckCircle2,
  ArrowUpRight,
  Download,
  FileUp,
} from "lucide-react";
import "@fontsource-variable/inter";
import "@fontsource-variable/newsreader";
import "./styles.css";
import "./mobile.css";
import { WeeklyGoal } from "./weekly";
import { useGlass } from "./glass";
import "./interface.css";
import {
  useTick,
  locked,
  cloud,
  unlock,
  logout,
  jump,
  s,
  problem,
  ready,
  page,
  modal,
  saving,
  undo,
  message,
  today,
  change,
  go,
  close,
  pop,
  say,
  load,
  flush,
  download,
  valid,
  api,
  star,
} from "./store";
import { useMemo } from "react";
import { forecast, fmt, cap, names, fold, parse, type State } from "./core";
import { StarsMini, Field, Card, Heading, Tabs } from "./ui";
import { Agenda, Capture, Week, editTask } from "./agenda";
import { HabitsToday, Energy, Health, Habits, vitals } from "./daily";
import { Heat } from "./charts";
import { lazy, Suspense } from "react";
const Balance = lazy(() =>
  import("./plots").then((m) => ({ default: m.Balance })),
);
import { Stars } from "./stars";
import { Mind, List, openItem } from "./records";
import { University } from "./campus";
import { Focus } from "./focus";
const panels = [
  "Hoy",
  "Semana",
  "Estrellas",
  "Universidad",
  "Gráficos",
  "Mente",
  "Más",
];
const glyphs = [
  House,
  CalendarDays,
  Star,
  GraduationCap,
  ChartSpline,
  Brain,
  Ellipsis,
];
const extra = [
  "Lecturas",
  "Hábitos",
  "Bienestar",
  "Micrometas",
  "Revisión",
  "Ajustes",
  "Mi jardín",
];
function Dock() {
  return (
    <nav
      className={
        "glass" + (["Estrellas", "Mente"].includes(page) ? " inMore" : "")
      }
    >
      {panels.map((x, i) => {
        const Icon = glyphs[i],
          active =
            x === page ||
            (x === "Más" && extra.includes(page)) ||
            (x === "Gráficos" && page === "Año");
        return (
          <button
            key={x}
            className={
              ["Estrellas", "Mente"].includes(x)
                ? "wideNav"
                : x === "Más"
                  ? "moreNav"
                  : ""
            }
            aria-label={x === "Semana" ? "Agenda · Semana y mes" : x}
            aria-current={active ? "page" : undefined}
            onClick={() =>
              x === "Semana" && page === "Hoy" ? jump(focus) : go(x)
            }
          >
            {active && (
              <motion.span
                className="lens"
                layoutId="act"
                transition={{ type: "spring", bounce: 0.18, duration: 0.36 }}
              />
            )}
            <Icon />
            <span>
              {x === "Universidad" ? "Uni" : x === "Semana" ? "Agenda" : x}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
function DateStrip() {
  const shift = (n: number) =>
    setFocus(add(focus, n) < firstDay ? firstDay : add(focus, n));
  const swipe = useSwipe(shift);
  return (
    <div className="dateStrip" {...swipe}>
      <button
        className="dayArrow"
        aria-label="Día anterior"
        disabled={focus <= firstDay}
        onClick={() => shift(-1)}
      >
        <ChevronLeft />
      </button>
      <button
        className="date"
        onClick={() => jump(focus)}
        aria-label={"Abrir calendario · " + fmt(focus)}
      >
        <motion.span
          initial={{ opacity: 0.3, y: 3 }}
          animate={{ opacity: 1, y: 0 }}
          key={focus}
        >
          {cap(fmt(focus, { weekday: "long", day: "numeric", month: "long" }))}
        </motion.span>
      </button>
      <button
        className="dayArrow"
        aria-label="Día siguiente"
        onClick={() => shift(1)}
      >
        <ChevronRight />
      </button>
    </div>
  );
}
function Home() {
  const [level, set] = useState<number | null>(null);
  const band = level;
  const moves = useMemo(
    () => (focus === today ? forecast(s, today, band) : []),
    [s, today, focus, band],
  );
  const swipe = useSwipe((n) =>
    setFocus(add(focus, n) < firstDay ? firstDay : add(focus, n)),
  );
  // Keep the annual map and charts out of the slider's frame-by-frame updates.
  const reports = useMemo(
    () =>
      focus === today ? (
        <>
          <StarsMini />
          <Focus />
          <Heat />
        </>
      ) : null,
    [s, today, focus],
  );
  const diary = useMemo(
    () => (
      <>
        {focus <= today ? (
          <Health d={focus} grouped />
        ) : (
          <HabitsToday d={focus} />
        )}
      </>
    ),
    [s, today, focus],
  );
  const clock = new Date().toTimeString().slice(0, 5);
  const plan = useMemo(
    () => <Agenda d={focus} moves={moves} clock={clock} />,
    [s, focus, today, moves, clock],
  );

  return (
    <div className="stack home">
      <Capture base={focus} />
      {focus === today ? (
        <div className="hero">
          <Energy level={level} set={set} moves={moves} />
          <GardenWidget />
        </div>
      ) : (
        <div className="row spread">
          <button className="pill" onClick={() => setFocus(today)}>
            Volver a hoy
          </button>
          <button className="pill" onClick={() => jump(focus)}>
            Abrir calendario
          </button>
        </div>
      )}
      <div className="dayContent" key={focus} {...swipe}>
        {plan}
        <WeeklyGoal d={focus} />
      </div>
      {diary}
      {focus === today && (
        <>
          {reports}
          <div className="row spread wrap">
            <button
              className="pill"
              onClick={() =>
                openItem("review", { title: "Cierre · " + fmt(today) })
              }
            >
              Cerrar el día <ArrowUpRight size={15} />
            </button>
            <button className="pill" onClick={() => go("Gráficos")}>
              Gráficos y balance <ChartNoAxesColumn size={17} />
            </button>
          </div>
        </>
      )}
    </div>
  );
}
function More() {
  const symbols = [
    LibraryBig,
    CheckCircle2,
    Activity,
    Target,
    History,
    Settings,
    Trees,
  ];
  const detail = [
    "Mi biblioteca y torre de libros",
    "Días, frecuencia y seguimiento",
    "Energía, sueño y ejercicio",
    "Proyectos e intereses personales",
    "Cierres y ajustes de estrategia",
    "Apariencia, copias y datos",
    "Los cuatro bonsáis de tus metas",
  ];
  return (
    <div className="two">
      <button
        className="glass feature mobileOnly mobileLink"
        onClick={() => go("Estrellas")}
      >
        <Star />
        <span>
          Estrellas<small>Metas y submetas</small>
        </span>
        <ArrowUpRight />
      </button>
      <button
        className="glass feature mobileOnly mobileLink"
        onClick={() => go("Mente")}
      >
        <Brain />
        <span>
          Mente<small>Cuaderno e ideas</small>
        </span>
        <ArrowUpRight />
      </button>
      {extra.map((x, i) => {
        const Icon = symbols[i];
        return (
          <button key={x} className="glass feature" onClick={() => go(x)}>
            <Icon />
            <span>
              {x}
              <small>{detail[i]}</small>
            </span>
            <ArrowUpRight />
          </button>
        );
      })}
      <button className="glass feature" onClick={() => go("Año")}>
        <ChartNoAxesColumn />
        <span>
          Gráficos<small>Actividad, hábitos y tendencias</small>
        </span>
        <ArrowUpRight />
      </button>
    </div>
  );
}
function Quick() {
  const [q, Q] = useState("");
  const hits = s.items
    .filter((i) => q && fold(i.title + " " + i.body).includes(fold(q)))
    .slice(0, 8);
  return (
    <div className="stack">
      <input
        autoFocus
        value={q}
        onChange={(e) => Q(e.target.value)}
        placeholder="Buscar o escribir una actividad…"
        onKeyDown={(e) => {
          if (e.key === "Enter" && q)
            try {
              editTask(parse(q, today));
            } catch {
              say("Revisa la actividad");
            }
        }}
      />
      {s.books
        ?.filter((b) => q && fold(b.title + " " + b.author).includes(fold(q)))
        .slice(0, 4)
        .map((b) => (
          <button className="pill" key={b.id} onClick={() => editBook(b)}>
            {b.title} · Lecturas ↗
          </button>
        ))}
      {hits.map((x) => (
        <button className="pill" key={x.id} onClick={() => openItem(x.kind, x)}>
          {x.title} ↗
        </button>
      ))}
      {s.tasks
        .filter((t) => q && fold(t.title).includes(fold(q)))
        .slice(0, 4)
        .map((t) => (
          <button className="pill" key={t.id} onClick={() => editTask(t)}>
            {t.title} · {fmt(t.day)}
          </button>
        ))}
      <div className="two">
        <button
          className="pill"
          onClick={() => {
            try {
              editTask(q ? parse(q, today) : {});
            } catch {
              say("Revisa la fecha u hora");
            }
          }}
        >
          Actividad
        </button>
        <button className="pill" onClick={() => vitals()}>
          Bienestar
        </button>
        <button className="pill" onClick={() => editBook(undefined, q)}>
          Libro
        </button>
        {Object.entries({
          note: "Nota",
          session: "Sesión",
          money: "Movimiento",
          lead: "Cliente",
          exam: "Evaluación",
          micro: "Micrometa",
          training: "Curso",
          review: "Revisión",
        }).map(([kind, name]) => (
          <button
            key={kind}
            className="pill"
            onClick={() => openItem(kind, { title: q })}
          >
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}
function SettingsPage() {
  const [backups, B] = useState<{ version: number; saved: string }[]>([]);
  const a = s.settings;
  function restore(v: State) {
    if (!valid(v)) {
      say("Archivo no válido");
      return;
    }
    pop(
      "Restaurar una copia",
      <div className="stack">
        <p>
          Vas a reemplazar el contenido actual por una copia con{" "}
          {v.tasks.length} actividades y {v.items.length} registros.
        </p>
        <button className="pill" onClick={download}>
          Exportar antes
        </button>
        <button
          className="solid"
          onClick={() => {
            change((d) => {
              Object.assign(d, v);
            }, "Copia restaurada");
            close();
          }}
        >
          Restaurar
        </button>
      </div>,
    );
  }
  return (
    <div className="two">
      <Card>
        <Heading title="Preferencias" />
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const values = new FormData(e.currentTarget);
            change((d) => {
              d.settings.name = String(values.get("name")).trim() || "Norte";
              d.settings.water = Number(values.get("water"));
              d.settings.glass = Number(values.get("glass"));
            }, "Preferencias guardadas");
          }}
        >
          <Field label="Nombre">
            <input name="name" defaultValue={a.name} maxLength={30} />
          </Field>
          <div className="two">
            <Field label="Agua al día · ml">
              <input
                required
                type="number"
                name="water"
                min={50}
                max={15000}
                defaultValue={a.water}
              />
            </Field>
            <Field label="Vaso · ml">
              <input
                name="glass"
                required
                type="number"
                min={10}
                max={2000}
                defaultValue={a.glass}
              />
            </Field>
          </div>
          <button className="solid">Guardar</button>
        </form>
        <h3>Luz ambiental</h3>
        <Tabs
          options={["Ciclo", "Rojo", "Azul", "Neutro"]}
          selected={a.color}
          on={(v) =>
            change((d) => {
              d.settings.color = v;
            })
          }
        />
        {(
          [
            ["auto", "Mover pendientes al bajar energía"],
            ["reduce", "Reducir movimiento"],
            ["contrast", "Alto contraste"],
            ["private", "Ocultar importes en el resumen"],
            [
              "exam",
              "Modo parciales · pausar hábitos de formación y micrometas",
            ],
          ] as const
        ).map(([k, l]) => (
          <label className="row setting" key={k}>
            <input
              type="checkbox"
              checked={a[k]}
              onChange={() =>
                change((d) => {
                  d.settings[k] = !a[k];
                })
              }
            />
            {l}
          </label>
        ))}
        <small>
          Hasta 20 % se mueve todo lo flexible. Del 21 al 40 % se conserva la
          prioridad principal. El resto se reparte entre mañana y pasado mañana.
        </small>
        <label className="row setting">
          <input
            type="checkbox"
            checked={a.week === 6}
            onChange={() =>
              change((d) => {
                d.settings.week = a.week === 6 ? 0 : 6;
              })
            }
          />
          Empezar la semana en domingo
        </label>
      </Card>
      <div className="stack">
        <Card>
          <Heading title="Tus datos">
            {cloud && (
              <button className="pill" onClick={logout}>
                Cerrar sesión
              </button>
            )}
          </Heading>
          <p>
            {cloud
              ? "Tus registros están en la nube privada. Límite de 4 MiB por copia completa."
              : "Tus registros se guardan localmente, por separado de la versión en la nube."}{" "}
            Las copias exportadas contienen tus datos privados y adjuntos.
          </p>
          <div className="row wrap">
            <button className="pill" onClick={download}>
              <Download size={16} />
              Exportar JSON
            </button>
            <label className="pill">
              <FileUp size={16} />
              Importar
              <input
                type="file"
                accept="application/json"
                hidden
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (f)
                    try {
                      restore(JSON.parse(await f.text()));
                    } catch {
                      say("No se pudo leer la copia");
                    }
                  e.target.value = "";
                }}
              />
            </label>
          </div>
          <button
            className="light full"
            onClick={async () => {
              try {
                B(await api("backups"));
              } catch {
                say("No se pudieron cargar las copias");
              }
            }}
          >
            Historial de copias ↗
          </button>
          <div className="backupList">
            {backups.map((x) => (
              <button
                key={x.version}
                className="light full"
                onClick={async () => {
                  try {
                    restore(await api("backup/" + x.version));
                  } catch {
                    say("Copia no disponible");
                  }
                }}
              >
                {new Date(x.saved).toLocaleString("es")} · v{x.version}
              </button>
            ))}
          </div>
        </Card>
        <Card>
          <h2>Captura rápida</h2>
          <p>
            «Leer libro mañana 3 pm», «el viernes a las 16:00 enviar CV 45 min»,
            «mañana 9 am estudiar #prioridad».
          </p>
          <p>
            Usa !fijo para proteger un bloque. Clases, citas, entrevistas y
            parciales se protegen al empezar la frase con su tipo. Toca una
            tarea para editarla.
          </p>
        </Card>
      </div>
    </div>
  );
}
function Dialog({ title, node }: { title: string; node: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="dialogBody">
        <Heading title={title}>
          <button className="round" aria-label="Cerrar" onClick={close}>
            <X />
          </button>
        </Heading>
        {node}
        {message && !undo && (
          <div className="inlineMessage" role="status">
            {message}
          </div>
        )}
      </div>
    </dialog>
  );
}
function Login() {
  const [error, set] = useState(""),
    [pending, P] = useState(false);
  return (
    <div className="loading login">
      <div className="ambient">
        <i />
        <i />
        <i />
      </div>
      <Card>
        <div className="brand">NORTE / 2027</div>
        <h1>Tu espacio</h1>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const key = String(new FormData(e.currentTarget).get("key"));
            P(true);
            try {
              if (!(await unlock(key))) set("Revisa tu clave de acceso.");
            } catch {
              set("No se pudo conectar. Vuelve a intentarlo.");
            } finally {
              P(false);
            }
          }}
        >
          <input
            type="text"
            autoComplete="username"
            name="user"
            value="Norte"
            readOnly
            hidden
          />
          <Field label="Clave de acceso">
            <input
              type="password"
              name="key"
              required
              autoComplete="current-password"
              autoCapitalize="none"
            />
          </Field>
          {error && <small role="alert">{error}</small>}
          <button disabled={pending} className="solid">
            {pending ? "Abriendo…" : "Entrar"}
          </button>
        </form>
      </Card>
    </div>
  );
}
function App() {
  useTick();
  const reduced = useReducedMotion() || s.settings.reduce;
  useGlass(ready && !locked && !reduced && !s.settings.contrast);
  useEffect(() => {
    function keyboard(e: KeyboardEvent) {
      if (locked || !ready) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (!modal) {
          const el = document.querySelector<HTMLInputElement>("#capture");
          if (el) el.focus();
          else pop("Acceso rápido", <Quick />);
        }
      }
    }
    window.addEventListener("keydown", keyboard);
    return () => window.removeEventListener("keydown", keyboard);
  }, []);
  if (locked) return <Login />;
  if (!ready)
    return (
      <div className="loading">
        {problem ? (
          <button className="pill" onClick={load}>
            {problem} · Reintentar
          </button>
        ) : (
          "N O R T E"
        )}
      </div>
    );
  const h = new Date().getHours();
  const title =
    page === "Hoy"
      ? focus !== today
        ? focus === add(today, 1)
          ? "Mañana"
          : focus === add(today, -1)
            ? "Ayer"
            : cap(
                fmt(focus, {
                  weekday: "long",
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                }),
              )
        : (h < 5
            ? "Buenas noches"
            : h < 12
              ? "Buenos días"
              : h < 19
                ? "Buenas tardes"
                : "Buenas noches") +
          ", " +
          s.settings.name
      : page === "Estrellas"
        ? names[star]
        : page === "Año"
          ? "Tu año"
          : page === "Semana"
            ? "Calendario"
            : page;
  const settings = s.settings;

  return (
    <MotionConfig reducedMotion={reduced ? "always" : "user"}>
      <div
        className={
          "app " +
          settings.color +
          (reduced ? " reduced" : "") +
          (settings.contrast ? " contrast" : "")
        }
      >
        <div className="ambient" aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
        <div className="layout">
          <Dock />
          <main>
            <header className={page === "Hoy" ? "homeHeader" : ""}>
              <div>
                <button className="brand" onClick={() => go("Hoy")}>
                  NORTE <span>/</span> 2027
                </button>
                <h1>{title}</h1>
              </div>
              {page === "Hoy" && <DateStrip />}
              <div className="row">
                {page !== "Hoy" && page !== "Semana" && (
                  <button className="date" onClick={() => jump(today)}>
                    {cap(
                      fmt(today, {
                        weekday: "long",
                        day: "numeric",
                        month: "long",
                      }),
                    )}
                  </button>
                )}
                <button
                  className="round big"
                  aria-label="Captura rápida y búsqueda"
                  onClick={() => pop("Acceso rápido", <Quick />)}
                >
                  <Plus />
                </button>
              </div>
            </header>
            {preview && (
              <div className="previewNote" role="note">
                Vista previa · Nada se guarda hasta el 1 de enero
              </div>
            )}
            {problem && (
              <div className="glass row wrap problem">
                {problem}
                <button onClick={download}>Exportar</button>
                <button onClick={() => void flush()}>Reintentar</button>
              </div>
            )}
            {settings.exam && (
              <button className="pill" onClick={() => go("Ajustes")}>
                Modo parciales activo · Ajustes
              </button>
            )}
            <motion.div
              initial={
                reduced
                  ? false
                  : { opacity: 0, y: 20, scale: 0.984, filter: "blur(6px)" }
              }
              animate={{ opacity: 1, y: 0, scale: 1, filter: "none" }}
              transition={{ duration: 0.44, ease: [0.16, 1, 0.3, 1] }}
              key={page + star}
            >
              <Suspense fallback={<Card>Preparando gráficos…</Card>}>
                {page === "Hoy" ? (
                  <Home key={focus} />
                ) : page === "Lecturas" ? (
                  <Library />
                ) : page === "Mi jardín" ? (
                  <Garden />
                ) : page === "Semana" ? (
                  <Week />
                ) : page === "Estrellas" ? (
                  <Stars />
                ) : page === "Universidad" ? (
                  <University />
                ) : page === "Gráficos" ? (
                  <Balance />
                ) : page === "Año" ? (
                  <div className="stack">
                    <Heat full />
                    <button className="pill" onClick={() => go("Gráficos")}>
                      Ver gráficos
                    </button>
                  </div>
                ) : page === "Mente" ? (
                  <Mind />
                ) : page === "Más" ? (
                  <More />
                ) : page === "Hábitos" ? (
                  <Habits />
                ) : page === "Bienestar" ? (
                  <div className="stack">
                    <Balance health />
                    <List kind="workout" title="Rutinas y grupos musculares" />
                  </div>
                ) : page === "Micrometas" ? (
                  <List title="Intereses y proyectos" kind="micro" />
                ) : page === "Revisión" ? (
                  <List title="Aprendizajes y ajustes" kind="review" />
                ) : (
                  <SettingsPage />
                )}
              </Suspense>
            </motion.div>
            <footer>
              {cloud ? "Nube · " : "Local · "}
              {preview
                ? "Vista previa sin guardado"
                : problem
                  ? "Pendiente de guardar"
                  : saving
                    ? "Guardando…"
                    : "Guardado"}{" "}
              · {Intl.DateTimeFormat().resolvedOptions().timeZone}
            </footer>
          </main>
        </div>
        {modal && <Dialog key={modal.title} {...modal} />}
        {message && !modal && (
          <aside role="status">
            {message}
            {undo && <button onClick={undo}>Deshacer</button>}
            <button aria-label="Descartar" onClick={() => say()}>
              <X size={15} />
            </button>
          </aside>
        )}
      </div>
    </MotionConfig>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
void load();
