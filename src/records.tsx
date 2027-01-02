import { isExamBlock } from "./calendar";
import { lazy, Suspense, useState, useRef, useEffect } from "react";
const Markdown = lazy(() => import("react-markdown"));
import { Plus, CalendarPlus, Paperclip, Search, Mic } from "lucide-react";
import { firstDay, change, close, s, pop, say } from "./store";
import { fmt, type Item, names, fold, cash, uid } from "./core";
import { item, branches } from "./seed";
import {
  Heading,
  Card,
  Field,
  Delete,
  GoalSelect,
  Blank,
  link,
  Tabs,
} from "./ui";
import { editTask } from "./agenda";
export const schema: Record<
  string,
  {
    name: string;
    states?: string[];
    value?: string;
    n?: string;
    ref?: string;
    extra?: string;
    tip?: string;
  }
> = {
  money: {
    name: "Movimiento",
    states: [
      "Cobrado",
      "Gasto",
      "Facturado",
      "Acordado",
      "Mensualidad",
      "Renovación",
    ],
    value: "Importe · US$",
    n: "Horas dedicadas",
    ref: "lead",
    tip: "Mensualidad y Renovación registran cobros de la agencia. Un pago pendiente se edita al cobrarlo.",
  },
  job: {
    name: "Candidatura",
    states: [
      "Guardada",
      "Postulado",
      "Entrevista",
      "Oferta",
      "Contratado",
      "Descartada",
    ],
    value: "Salario · US$",
    extra: "Contacto y próximo paso",
  },
  lead: {
    name: "Cliente",
    states: [
      "Prospecto",
      "Contactado",
      "Interesado",
      "Reunión",
      "Propuesta",
      "Cliente",
      "Renovación",
      "Inactivo",
    ],
    value: "Mensualidad acordada · US$",
    extra: "Sector y contacto",
  },
  experiment: {
    name: "Experimento",
    states: ["Hipótesis", "Validando", "Continuar", "Modificar", "Descartar"],
    value: "Coste · US$",
    n: "Horas",
    extra: "Resultado observado",
    tip: "Anota problema, conversaciones, pruebas y próximos pasos.",
  },
  lesson: { name: "Clase", ref: "course" },
  course: {
    name: "Materia",
    states: ["En curso", "Aprobada", "Pendiente", "Retirada", "Reprobada"],
    value: "Créditos",
    n: "Objetivo sobre 20",
    extra: "Prelaciones",
  },
  exam: {
    name: "Evaluación",
    states: ["Pendiente", "Calificada", "Fecha tentativa", "Sin fecha"],
    value: "Peso · %",
    n: "Nota sobre 20",
    ref: "course",
  },
  training: {
    name: "Formación",
    states: ["Pendiente", "En curso", "Completada", "Acreditada", "Pausada"],
    value: "Coste · US$",
    extra: "Tipo de credencial y vencimiento",
  },
  benefit: {
    name: "Beneficio",
    states: ["Por verificar", "Solicitado", "Activo", "Vencido"],
    extra: "Requisitos y vencimiento",
  },
  session: {
    name: "Sesión",
    value: "Duración · min",
    tip: "Anota el tiempo real. El gráfico de dedicación reúne Universidad, Formación y Emprendimiento.",
  },
  note: {
    name: "Nota",
    states: [
      "Bandeja",
      "Idea",
      "Apunte",
      "Mejora",
      "Diario",
      "Recuerdo",
      "Archivo",
    ],
    extra: "Etiquetas",
  },
  review: {
    name: "Revisión",
    states: ["Diaria", "Semanal", "Mensual", "Trimestral"],
    n: "Satisfacción · 1 a 10",
    extra: "Próximo ajuste",
  },
  micro: {
    name: "Micrometa",
    states: ["Pendiente", "Activa", "Pausada", "Completada"],
    value: "Progreso · %",
    extra: "Cómo sabré que terminé",
  },
  workout: {
    name: "Rutina",
    states: [
      "Cuerpo completo",
      "Piernas",
      "Espalda",
      "Pecho",
      "Brazos",
      "Core",
      "Movilidad",
    ],
    n: "Series",
    value: "Repeticiones",
    extra: "Ejercicios",
  },
};
export function openItem(kind: string, v: Partial<Item> = {}) {
  const spec = schema[kind];
  const g =
    (
      {
        money: 0,
        job: 0,
        lead: 1,
        experiment: 1,
        session: 2,
        course: 2,
        exam: 2,
        training: 3,
        benefit: 3,
      } as Record<string, number>
    )[kind] ?? -1;
  const rec = { ...item(kind, "", g, spec.states?.[0]), ...v };
  if (kind === "review" && !v.id)
    rec.body =
      "## ¿Qué resultado obtuve?\n\n\n## ¿Qué obstáculo encontré?\n\n\n## ¿Qué voy a cambiar?\n";
  pop(spec.name, <Editor base={rec} />);
}
function Editor({ base }: { base: Item }) {
  const [r, set] = useState(base),
    [preview, P] = useState(false),
    [loading, L] = useState(false);
  const patch = (v: Partial<Item>) => set((old) => ({ ...old, ...v }));
  const { kind } = r,
    spec = schema[kind],
    exists = s.items.some((x) => x.id === r.id);
  const [recording, R] = useState(false),
    [grade, gradeSet] = useState(
      base.status === "Calificada" ? String(base.n) : "",
    );
  const recorder = useRef<MediaRecorder | null>(null);
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
      const m = recorder.current;
      if (m) {
        m.ondataavailable = m.onstop = null;
        if (m.state === "recording") m.stop();
        m.stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);
  function file(data: Blob, filename: string) {
    if (data.size > 2000000) return say("Máximo 2 MB por archivo");
    L(true);
    const reader = new FileReader();
    reader.onload = () => {
      patch({ attachment: String(reader.result), filename });
      L(false);
    };
    reader.onerror = () => L(false);
    reader.readAsDataURL(data);
  }
  async function audio() {
    if (recording) {
      recorder.current?.stop();
      return;
    }
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!active.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const m = new MediaRecorder(stream);
      recorder.current = m;
      m.ondataavailable = (e) =>
        file(e.data, m.mimeType.includes("mp4") ? "voz.m4a" : "voz.webm");
      m.onstop = () => {
        m.stream.getTracks().forEach((t) => t.stop());
        R(false);
      };
      m.start();
      R(true);
      setTimeout(() => {
        if (m.state === "recording") m.stop();
      }, 60000);
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      say("No se pudo usar el micrófono");
    }
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!r.title.trim() || loading || recording) return;
        if (kind === "exam" && r.status !== "Sin fecha" && !r.day)
          return say("Elige una fecha");
        if (kind === "exam" && !r.ref) return say("Elige la materia");
        if (
          kind === "exam" &&
          s.items
            .filter(
              (i) => i.kind === "exam" && i.ref === r.ref && i.id !== r.id,
            )
            .reduce((n, i) => n + i.value, 0) +
            r.value >
            100.01
        )
          return say("Las ponderaciones superan el 100 %");
        change((d) => {
          const idx = d.items.findIndex((x) => x.id === r.id);
          const entry =
            r.kind === "exam" && r.status === "Sin fecha"
              ? { ...r, day: "" }
              : r;
          if (idx < 0) d.items.unshift(entry);
          else d.items[idx] = entry;
          if (kind === "exam") {
            const t = d.tasks.find((t) => isExamBlock(t, base));
            if (r.status === "Pendiente") {
              const linked = {
                day: r.day,
                title: r.title,
                fixed: true,
                examBlock: true,
                goal: 2,
                note: r.id,
              };
              if (t) Object.assign(t, linked, { done: false });
              else
                d.tasks.push({
                  ...linked,
                  id: uid(),
                  min: 60,
                  implicit: true,
                  time: "",
                  done: false,
                });
            } else if (t && r.status === "Calificada")
              Object.assign(t, {
                done: true,
                examBlock: true,
                day: r.day,
                title: r.title,
              });
            else if (t) d.tasks = d.tasks.filter((x) => x.id !== t.id);
          }
        }, "Registro guardado");
        close();
      }}
    >
      <Field
        label={["lead", "job"].includes(kind) ? "Empresa o contacto" : "Título"}
      >
        <input
          autoFocus
          required
          value={r.title}
          onChange={(e) => patch({ title: e.target.value })}
        />
      </Field>
      <div className="two">
        <Field label={kind === "course" ? "Fecha de registro" : "Fecha"}>
          <input
            type="date"
            required={r.status !== "Sin fecha"}
            min={kind === "session" ? firstDay : undefined}
            max={
              kind === "session"
                ? new Date().toLocaleDateString("sv-SE")
                : undefined
            }
            value={r.status === "Sin fecha" ? "" : r.day}
            onChange={(e) =>
              patch({
                day: e.target.value,
                ...(kind === "exam" &&
                r.status === "Sin fecha" &&
                e.target.value
                  ? { status: "Pendiente" }
                  : {}),
              })
            }
          />
        </Field>
        {spec.states && (
          <Field label="Estado o tipo">
            <select
              value={r.status}
              onChange={(e) =>
                patch({
                  status: e.target.value,
                  ...(kind === "exam" && e.target.value === "Sin fecha"
                    ? { day: "" }
                    : {}),
                })
              }
            >
              {spec.states.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </Field>
        )}
      </div>
      {kind === "course" && (
        <div className="two">
          <Field label="Nota final sobre 20">
            <input
              type="number"
              step="any"
              min={0}
              max={20}
              value={r.final ?? ""}
              onChange={(e) =>
                patch({
                  final: e.target.value === "" ? undefined : +e.target.value,
                })
              }
            />
          </Field>
          <Field label="Semestre">
            <input
              type="number"
              min={1}
              max={30}
              value={r.semester ?? ""}
              onChange={(e) =>
                patch({ semester: +e.target.value || undefined })
              }
            />
          </Field>
        </div>
      )}
      {spec.ref && (
        <Field label={spec.ref === "course" ? "Materia" : "Cliente · opcional"}>
          <select
            value={r.ref}
            required={kind === "exam"}
            onChange={(e) =>
              patch({
                ref: e.target.value,
                ...(kind === "money" && e.target.value ? { goal: 1 } : {}),
              })
            }
          >
            <option value="">Elegir</option>
            {s.items
              .filter((x) => x.kind === spec.ref)
              .map((x) => (
                <option key={x.id} value={x.id}>
                  {x.title}
                </option>
              ))}
          </select>
        </Field>
      )}
      {(spec.value || spec.n) && (
        <div className="two">
          {(["value", "n"] as const).map(
            (k) =>
              spec[k] && (
                <Field label={spec[k]} key={k}>
                  <input
                    type="number"
                    step="any"
                    required={
                      (k === "value" && ["money", "session"].includes(kind)) ||
                      (kind === "exam" &&
                        k === "n" &&
                        r.status === "Calificada")
                    }
                    min={
                      k === "value" && ["money", "session"].includes(kind)
                        ? 0.01
                        : 0
                    }
                    max={
                      k === "n" && ["exam", "course"].includes(kind)
                        ? 20
                        : k === "value" && ["micro", "exam"].includes(kind)
                          ? 100
                          : kind === "review"
                            ? 10
                            : undefined
                    }
                    value={
                      kind === "exam" && k === "n"
                        ? grade
                        : r[k] === 0
                          ? ""
                          : kind === "exam" && k === "value"
                            ? +r[k].toFixed(2)
                            : r[k]
                    }
                    placeholder="0"
                    onChange={(e) => {
                      if (kind === "exam" && k === "n")
                        gradeSet(e.target.value);
                      patch({ [k]: +e.target.value });
                    }}
                  />
                </Field>
              ),
          )}
        </div>
      )}
      {spec.extra && (
        <Field label={spec.extra}>
          <input
            value={r.extra}
            onChange={(e) => patch({ extra: e.target.value })}
          />
        </Field>
      )}
      {["note", "review", "session", "money"].includes(kind) && (
        <GoalSelect
          extra
          value={r.goal}
          b={r.branch}
          on={(goal, branch) => patch({ goal, branch })}
        />
      )}
      {spec.tip && <small>{spec.tip}</small>}
      <div className="row spread">
        <small>Notas · Markdown</small>
        <button type="button" className="light" onClick={() => P(!preview)}>
          {preview ? "Editar" : "Vista previa"}
        </button>
      </div>
      {preview ? (
        <div className="markdown">
          <Suspense fallback="Abriendo…">
            <Markdown
              skipHtml
              allowedElements={[
                "p",
                "h1",
                "h2",
                "h3",
                "strong",
                "ul",
                "ol",
                "li",
                "em",
                "code",
                "pre",
                "blockquote",
                "a",
              ]}
            >
              {r.body}
            </Markdown>
          </Suspense>
        </div>
      ) : (
        <textarea
          rows={kind === "note" || kind === "review" ? 7 : 3}
          value={r.body}
          placeholder="Ideas, evidencia o próximos pasos…"
          onChange={(e) => patch({ body: e.target.value })}
        />
      )}
      {["note", "review"].includes(kind) && (
        <Field label="Relacionar con otro registro">
          <select
            value={r.ref}
            onChange={(e) => patch({ ref: e.target.value })}
          >
            <option value="">Sin enlace</option>
            {s.items
              .filter((x) => x.id !== r.id)
              .map((x) => (
                <option key={x.id} value={x.id}>
                  {x.title}
                </option>
              ))}
          </select>
        </Field>
      )}
      <Field label="Enlace">
        <input
          type="url"
          placeholder="https://"
          value={r.url}
          onChange={(e) => patch({ url: e.target.value })}
        />
      </Field>
      <div className="row wrap">
        {link(r.url)}
        <label className="pill">
          <Paperclip size={15} />
          Adjuntar · 2 MB
          <input
            type="file"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) file(f, f.name);
            }}
          />
        </label>
        {kind === "micro" && (
          <button type="button" className="pill" onClick={audio}>
            <Mic size={15} />
            {recording ? "Terminar" : "Grabar 1 min"}
          </button>
        )}
        {r.attachment && (
          <>
            <a download={r.filename} href={r.attachment}>
              {r.filename}
            </a>
            <button
              type="button"
              onClick={() => patch({ attachment: "", filename: "" })}
            >
              Quitar
            </button>
          </>
        )}
      </div>
      <div className="row spread">
        {exists && (
          <Delete
            run={() =>
              change((d) => {
                d.items = d.items.filter((x) => x.id !== r.id);
                if (kind === "exam")
                  d.tasks = d.tasks.filter((t) => !isExamBlock(t, base));
              }, "Registro eliminado")
            }
          />
        )}
        <button className="solid" disabled={loading || recording}>
          Guardar
        </button>
      </div>
    </form>
  );
}
export function List({
  kind,
  title,
  goal,
  refId,
  initial = "",
  query = "",
  stage = "",
  hideAdd = false,
}: {
  kind: string;
  title: string;
  goal?: number;
  refId?: string;
  initial?: string;
  query?: string;
  stage?: string;
  hideAdd?: boolean;
}) {
  const spec = schema[kind];
  const rows = s.items
    .filter(
      (x) =>
        x.kind === kind &&
        (goal == null || x.goal === goal) &&
        (!stage || stage.split("|").includes(x.status)) &&
        (!refId || x.ref === refId) &&
        fold([x.title, x.extra, x.body].join(" ")).includes(fold(query)),
    )
    .sort((a, b) => b.day.localeCompare(a.day));
  return (
    <Card>
      <Heading title={title}>
        {!hideAdd && (
          <button
            className="pill"
            onClick={() =>
              openItem(kind, {
                ...(goal != null ? { goal } : {}),
                ...(refId ? { ref: refId } : {}),
                title: initial,
                ...(stage ? { status: stage.split("|")[0] } : {}),
              })
            }
          >
            <Plus size={16} /> {spec.name}
          </button>
        )}
      </Heading>
      {!rows.length && (
        <Blank>{query ? "Sin coincidencias" : "Aún no hay registros"}</Blank>
      )}
      <div className="list">
        {rows.map((x) => {
          const parent = s.items.find((i) => i.id === x.ref);
          return (
            <div key={x.id} className="entry">
              <button className="left" onClick={() => openItem(kind, x)}>
                <strong>{x.title}</strong>
                <small>
                  {[
                    x.status,
                    x.day ? fmt(x.day) : "Sin fecha",
                    names[x.goal],
                    branches[x.goal]?.[x.branch],
                    x.extra,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </small>
                {x.body && <p className="clamp">{x.body}</p>}
              </button>
              <div className="row wrap">
                {x.value !== 0 && (
                  <span>
                    {[
                      "money",
                      "job",
                      "lead",
                      "experiment",
                      "training",
                    ].includes(kind)
                      ? s.settings.private
                        ? "••••"
                        : cash(x.value)
                      : (kind === "session"
                          ? +(x.value / 60).toFixed(2)
                          : x.value) +
                        (["exam", "micro"].includes(kind)
                          ? " %"
                          : kind === "session"
                            ? " h"
                            : "")}
                  </span>
                )}
                {x.kind === "exam" && x.status === "Calificada" && (
                  <b>{x.n}/20</b>
                )}
                {parent && (
                  <button
                    className="light"
                    onClick={() => openItem(parent.kind, parent)}
                  >
                    {parent.title} ↗
                  </button>
                )}
                {link(x.url)}
                {kind !== "exam" && (
                  <button
                    className="round"
                    aria-label={"Agendar " + x.title}
                    onClick={() =>
                      editTask({
                        title: x.title,
                        note: x.id,
                        goal: x.goal,
                        branch: x.branch,
                      })
                    }
                  >
                    <CalendarPlus />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
export function Pipeline({ kind }: { kind: "lead" | "job" }) {
  const states = schema[kind].states!;
  return (
    <Card>
      <Heading title={kind === "job" ? "Candidaturas" : "Clientes"}>
        <button className="pill" onClick={() => openItem(kind)}>
          <Plus size={16} /> Añadir
        </button>
      </Heading>
      <div className="kanban">
        {states.map((status) => {
          const items = s.items.filter(
            (i) => i.kind === kind && i.status === status,
          );
          return (
            <div
              key={status}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                const id = e.dataTransfer.getData("text/plain");
                change((d) => {
                  const x = d.items.find((i) => i.id === id && i.kind === kind);
                  if (x) x.status = status;
                }, "Etapa actualizada");
              }}
            >
              <small>
                {status} · {items.length}
              </small>
              {items.map((x) => (
                <button
                  draggable
                  key={x.id}
                  onDragStart={(e) =>
                    e.dataTransfer.setData("text/plain", x.id)
                  }
                  onClick={() => openItem(kind, x)}
                >
                  {x.title}
                  <small>{x.extra}</small>
                </button>
              ))}
              <button onClick={() => openItem(kind, { status })}>
                + Añadir
              </button>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
export function Mind() {
  const shelves = [
    ["Bandeja", "Bandeja", "Capturas pendientes de organizar"],
    ["Ideas", "Idea", "Propuestas y proyectos"],
    [
      "Cuaderno",
      "Diario|Recuerdo|Apunte|Mejora",
      "Diario, recuerdos, apuntes y mejoras",
    ],
    ["Archivo", "Archivo", "Material de consulta"],
  ];
  const [section, S] = useState(2),
    [q, Q] = useState(""),
    [type, T] = useState("Todo");
  const [name, stages] = shelves[section];
  const selected = section === 2 && type !== "Todo" ? type : stages;
  return (
    <div className="stack">
      <div className="shelves">
        {shelves.map(([title, types, desc], i) => (
          <button
            key={title}
            className={"glass left " + (section === i ? "chosen" : "")}
            onClick={() => {
              S(i);
              T("Todo");
              Q("");
            }}
          >
            <small>
              {
                s.items.filter(
                  (x) =>
                    x.kind === "note" && types.split("|").includes(x.status),
                ).length
              }{" "}
              entradas
            </small>
            <h2>{title}</h2>
            <small>{desc}</small>
          </button>
        ))}
      </div>
      <div className="glass capture">
        <Search />
        <input
          placeholder={"Buscar en " + name.toLowerCase()}
          value={q}
          onChange={(e) => Q(e.target.value)}
        />
        <button
          className="send"
          aria-label="Crear nota"
          onClick={() =>
            openItem("note", { title: q, status: selected.split("|")[0] })
          }
        >
          <Plus />
        </button>
      </div>
      {section === 2 && (
        <Tabs
          options={["Todo", "Diario", "Recuerdo", "Apunte", "Mejora"]}
          selected={type}
          on={T}
        />
      )}
      <div className="appear" key={selected}>
        <List title={name} kind="note" stage={selected} query={q} initial={q} />
      </div>
    </div>
  );
}
