import { GardenWidget } from "./garden";
import { useEffect, useState } from "react";
import { CalendarPlus, GraduationCap, BookOpen, Check } from "lucide-react";
import { academicStats, fmt, wd, add, seq, minOf, type Item } from "./core";
import { s, today, go, change } from "./store";
import { Card, Heading, Tabs, Blank } from "./ui";
import { openItem, List } from "./records";
import { editTask } from "./agenda";

function Resource({
  file,
  name,
  title,
}: {
  file: string;
  name?: string;
  title?: string;
}) {
  const [url, set] = useState("");
  useEffect(() => {
    const [type, base] = file.split(",");
    const data = Uint8Array.from(atob(base), (c) => c.charCodeAt(0));
    const href = URL.createObjectURL(
      new Blob([data], { type: type.slice(5).split(";")[0] }),
    );
    set(href);
    return () => URL.revokeObjectURL(href);
  }, [file]);
  return url ? (
    <a className={title ? "subcard" : "pill"} href={url} download={name}>
      {title ? (
        <>
          <img className="docImage" src={url} alt={title} />
          {title} ↓
        </>
      ) : (
        "Descargar PDF"
      )}
    </a>
  ) : null;
}
const rubric = [
  "Temario revisado",
  "Ejercicios sin ayuda",
  "Simulacro completo",
  "Errores corregidos",
];
const num = (n: number | null) =>
  n == null
    ? "—"
    : n.toLocaleString("es-ES", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
function Exam({ x }: { x: Item }) {
  const checks = x.preparation || [],
    passed = x.status === "Calificada";
  const left =
    x.day && x.status !== "Sin fecha"
      ? Math.round((Date.parse(x.day) - Date.parse(today)) / 86400000)
      : null;
  return (
    <Card cls="exam">
      <div className="row spread wrap">
        <small>
          {x.day && x.status !== "Sin fecha"
            ? fmt(x.day, { day: "numeric", month: "long", year: "numeric" }) +
              " · "
            : ""}
          {x.status}
          {!passed && left != null && left > 0 && " · " + left + " días"}
        </small>
        <strong>{x.value ? +x.value.toFixed(2) + " %" : "Sin peso"}</strong>
      </div>
      <button className="left full" onClick={() => openItem("exam", x)}>
        <h3>{x.title} ↗</h3>
        <p>{x.body}</p>
      </button>
      {passed ? (
        <h2>{x.n}/20</h2>
      ) : (
        <>
          <div className="row spread">
            <b>Preparación</b>
            <small>
              {checks.length} / {rubric.length} pasos
            </small>
          </div>
          <progress value={checks.length} max={rubric.length} />
          <div className="row wrap">
            {rubric.map((label) => (
              <button
                key={label}
                aria-pressed={checks.includes(label)}
                className={"prep " + (checks.includes(label) ? "active" : "")}
                onClick={() =>
                  change((d) => {
                    const entry = d.items.find((i) => i.id === x.id)!;
                    entry.preparation = checks.includes(label)
                      ? checks.filter((a) => a !== label)
                      : [...checks, label];
                  }, "Preparación actualizada")
                }
              >
                {checks.includes(label) && <Check size={13} />}
                {label}
              </button>
            ))}
          </div>
        </>
      )}
      <div className="row wrap">
        <button className="pill" onClick={() => openItem("exam", x)}>
          Editar evaluación
        </button>
        {!passed && (
          <button
            className="light"
            onClick={() =>
              editTask({
                title: "Estudiar · " + x.title,
                note: x.id,
                goal: 2,
                branch: 1,
                until: x.day >= today ? x.day : undefined,
              })
            }
          >
            <CalendarPlus size={16} /> Estudiar
          </button>
        )}
      </div>
    </Card>
  );
}
export function University() {
  const [view, V] = useState("Resumen"),
    [filter, F] = useState(""),
    [goal, G] = useState(14);
  const options = [
    "Resumen",
    "Evaluaciones",
    "Horario",
    "Pénsum",
    "Materiales",
  ];
  const { campus } = s,
    all = s.items
      .filter((x) => x.kind === "course")
      .sort((a, b) => (a.semester || 99) - (b.semester || 99)),
    current = all.filter((x) => x.status === "En curso");
  const exams = s.items
    .filter((x) => x.kind === "exam")
    .sort((a, b) => (a.day || "9999").localeCompare(b.day || "9999"));
  const stats = academicStats(all),
    upcoming = exams.filter(
      (x) =>
        x.status !== "Calificada" && x.day >= today && x.status !== "Sin fecha",
    );
  const semesters = Array.from(
    new Set([
      ...(campus?.semesters.map((x) => x.number) || []),
      ...all.map((x) => x.semester || 0),
    ]),
  ).sort((a, b) => a - b);
  const block = (x: Item) => {
    const graded = exams.filter(
      (i) => i.ref === x.id && i.status === "Calificada",
    );
    const total = graded.reduce((a, i) => a + (i.n * i.value) / 100, 0),
      weight = graded.reduce((a, i) => a + i.value, 0);
    const need = ((goal - total) * 100) / (100 - weight);
    return (
      <button
        className="subcard left"
        key={x.id}
        onClick={() => openItem("course", x)}
      >
        <b>{x.title} ↗</b>
        <small>
          {x.code} · {x.value} créditos
        </small>
        <progress max={20} value={total} />
        <small>
          {weight
            ? num(total) + "/20 · " + num(weight) + " % calificado"
            : "Sin notas registradas"}
        </small>
        <small>
          {total >= goal
            ? "Objetivo alcanzado"
            : weight >= 99.99 || need > 20
              ? "Revisar opciones de recuperación"
              : weight
                ? "Necesitas " + num(need) + "/20 de media en lo restante"
                : "Objetivo · " + goal + "/20"}
        </small>
      </button>
    );
  };
  return (
    <div className="stack campus">
      <div className="row spread wrap">
        <span className="inline">
          <GraduationCap size={20} />
          {campus?.title || "Mi carrera"}
        </span>
        <button className="light" onClick={() => go("Estrellas", 2)}>
          Estrella universitaria ↗
        </button>
      </div>
      {view === "Resumen" && <GardenWidget goal={2} />}
      <div className="stats">
        {[
          ["Promedio / 20", num(stats.avg)],
          ["GPA lineal / 4", num(stats.gpa)],
          ["Créditos aprobados", stats.passed],
          [
            "Materias aprobadas",
            all.filter((x) => x.status === "Aprobada").length +
              " / " +
              all.length,
          ],
        ].map(([label, v]) => (
          <Card key={label}>
            <small>{label}</small>
            <h2>{v}</h2>
          </Card>
        ))}
      </div>
      <small>
        Promedio ponderado por créditos con nota final. El GPA es una referencia
        lineal, equivalente al promedio dividido entre cinco.
      </small>
      <Tabs options={options} on={V} selected={view} />
      <div key={view} className="appear stack">
        {view === "Resumen" ? (
          <>
            <div className="row spread wrap">
              <h2>Próximas evaluaciones</h2>
              <button className="pill" onClick={() => V("Evaluaciones")}>
                Ver las {exams.length} evaluaciones ↗
              </button>
            </div>
            {upcoming.length ? (
              <div className="two">
                {upcoming.slice(0, 2).map((x) => (
                  <Exam key={x.id} x={x} />
                ))}
              </div>
            ) : (
              <Card>
                <Blank>Sin evaluaciones próximas con fecha</Blank>
              </Card>
            )}
            <Card>
              <Heading title="Materias en curso">
                <button
                  className="pill"
                  onClick={() => openItem("course", { n: 10 })}
                >
                  + Materia
                </button>
              </Heading>
              <label className="row">
                Simular objetivo · {goal}/20
                <input
                  type="range"
                  min={1}
                  max={20}
                  value={goal}
                  onChange={(e) => G(+e.target.value)}
                />
              </label>
              <div className="two">{current.map(block)}</div>
              <small>
                La simulación usa los pesos de las notas calificadas y supone
                que el resto completa el 100 %.
              </small>
            </Card>
            <List
              title="Apuntes universitarios"
              kind="note"
              goal={2}
              stage="Apunte"
            />
          </>
        ) : view === "Evaluaciones" ? (
          <>
            <div className="row spread wrap">
              <select
                className="pick"
                aria-label="Filtrar por materia"
                value={filter}
                onChange={(e) => F(e.target.value)}
              >
                <option value="">Todas las materias</option>
                {all
                  .filter(
                    (x) =>
                      x.status === "En curso" ||
                      exams.some((e) => e.ref === x.id),
                  )
                  .map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.title}
                    </option>
                  ))}
              </select>
              <button
                className="pill"
                onClick={() => openItem("exam", { ref: filter })}
              >
                + Evaluación
              </button>
            </div>
            <small>
              Solo las fechas confirmadas entran en tu agenda. Para confirmar,
              cambia el estado a Pendiente y elige el día.
            </small>
            <div className="two">
              {exams
                .filter((x) => !filter || x.ref === filter)
                .map((x) => (
                  <Exam key={x.id} x={x} />
                ))}
            </div>
          </>
        ) : view === "Horario" ? (
          <>
            <div className="row spread wrap">
              <h2>Semana de clases</h2>
              <button
                className="pill"
                onClick={() =>
                  editTask({
                    goal: 2,
                    title: "Clase de ",
                    fixed: true,
                    min: 90,
                  })
                }
              >
                + Clase
              </button>
            </div>
            <div className="schoolWeek">
              {seq(7).map((i) => {
                const blocks = (campus?.schedule || [])
                  .filter((a) => a.weekday === i)
                  .sort((a, b) => a.start.localeCompare(b.start));
                if (!blocks.length) return null;
                return (
                  <Card key={i}>
                    <h3>
                      {
                        [
                          "Lunes",
                          "Martes",
                          "Miércoles",
                          "Jueves",
                          "Viernes",
                          "Sábado",
                          "Domingo",
                        ][i]
                      }
                    </h3>
                    {blocks.map((b, j) => {
                      const course = all.find((c) => c.id === b.course);
                      return (
                        <button
                          key={j}
                          className="left classSlot"
                          onClick={() =>
                            editTask({
                              title: "Clase de " + course?.title,
                              day: add(today, (i - wd(today) + 7) % 7),
                              time: b.start,
                              min: minOf(b.end) - minOf(b.start),
                              goal: 2,
                              fixed: true,
                              note: b.course,
                            })
                          }
                        >
                          <small>
                            {b.start} — {b.end}
                          </small>
                          <b>{course?.title}</b>
                          <small>
                            {b.teacher} {b.room}
                          </small>
                          <span>Agendar ↗</span>
                        </button>
                      );
                    })}
                  </Card>
                );
              })}
            </div>
            <small>
              Elige un bloque y el número de semanas para llevarlo a la agenda.
              Puedes ajustar la primera fecha antes de guardar.
            </small>
            {s.tasks
              .filter((t) => t.goal === 2 && t.fixed && t.day >= today)
              .sort((a, b) => a.day.localeCompare(b.day))
              .slice(0, 12)
              .map((t) => (
                <button className="pill" key={t.id} onClick={() => editTask(t)}>
                  {fmt(t.day)} {t.time} · {t.title}
                </button>
              ))}
          </>
        ) : view === "Pénsum" ? (
          <>
            <div className="row spread">
              <h2>Plan de estudios</h2>
              <button className="pill" onClick={() => openItem("course")}>
                + Materia
              </button>
            </div>
            <div className="two">
              {semesters.map((n) => {
                const cs = all.filter((x) => (x.semester || 0) === n),
                  sem = campus?.semesters.find((x) => x.number === n),
                  a = academicStats(cs);
                return (
                  <Card key={n}>
                    <Heading
                      title={
                        sem?.name || (n ? "Semestre " + n : "Sin semestre")
                      }
                    >
                      <small>{sem?.status}</small>
                    </Heading>
                    {a.avg != null && (
                      <p>
                        {num(a.avg)}/20 · {num(a.gpa)}/4
                      </p>
                    )}
                    {cs.map((x) => (
                      <button
                        className="row spread full classLine"
                        key={x.id}
                        onClick={() => openItem("course", x)}
                      >
                        <span className="left">
                          {x.title}
                          <small>
                            {x.code} · {x.value} créditos · {x.status}
                          </small>
                          {x.extra && <small>Requiere {x.extra}</small>}
                        </span>
                        <b>{x.final != null ? x.final + "/20" : "↗"}</b>
                      </button>
                    ))}
                  </Card>
                );
              })}
            </div>
          </>
        ) : (
          <>
            <Card>
              <Heading title="Documentos de referencia">
                {campus?.url && (
                  <a href={campus.url} target="_blank" rel="noreferrer">
                    Notion ↗
                  </a>
                )}
              </Heading>
              <div className="two">
                {campus?.sources.map((x) => (
                  <Resource
                    key={x.title}
                    name={x.filename}
                    title={x.title}
                    file={x.attachment}
                  />
                ))}
              </div>
            </Card>
            <Card>
              <Heading title="Clases y materiales">
                <BookOpen />
              </Heading>
              {s.items
                .filter((x) => x.kind === "lesson")
                .map((x) => (
                  <div className="classLine stack" key={x.id}>
                    <b>{x.title}</b>
                    <small>
                      {fmt(x.day)} · {all.find((a) => a.id === x.ref)?.title}
                    </small>
                    <div className="row wrap">
                      {x.attachment && (
                        <Resource file={x.attachment} name={x.filename} />
                      )}
                      <button
                        className="pill"
                        onClick={() =>
                          change((d) => {
                            d.items.find((t) => t.id === x.id)!.reviewed =
                              !x.reviewed;
                          }, "Clase actualizada")
                        }
                      >
                        {x.reviewed ? "✓ Repasada" : "Marcar repasada"}
                      </button>
                      <a href={x.url} target="_blank" rel="noreferrer">
                        Original ↗
                      </a>
                    </div>
                  </div>
                ))}
            </Card>
            <List kind="note" goal={2} title="Notas y enlaces" />
          </>
        )}
      </div>
    </div>
  );
}
