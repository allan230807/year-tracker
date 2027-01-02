import { PencilLine, Sparkle, Circle, CircleCheck } from "lucide-react";
import { motion } from "motion/react";
import { toggleGoal, updateGoal, weekEnd } from "./weeks";
import { fmt, weekKey } from "./core";
import { s, change, pop, close, today } from "./store";
import { Field } from "./ui";

function editGoal(key: string, last: string, text: string) {
  pop(
    "Meta de la semana",
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const value = String(
          new FormData(e.currentTarget).get("goal") || "",
        ).trim();
        change(
          (d) => {
            updateGoal(d, key, value);
          },
          value ? "Meta semanal actualizada" : "Meta semanal eliminada",
        );
        close();
      }}
    >
      <Field label={fmt(key) + " – " + fmt(last)}>
        <textarea
          aria-label="Meta de la semana"
          name="goal"
          rows={3}
          maxLength={120}
          autoFocus
          defaultValue={text}
          placeholder="¿Qué quieres lograr esta semana?"
        />
      </Field>
      <button className="solid">Guardar meta</button>
    </form>,
  );
}

export function WeeklyGoal({ d }: { d: string }) {
  const start = s.settings.week;
  const key = weekKey(d, start);
  const end = weekEnd(key, start);
  const complete = !!s.completedWeeks?.[key];
  const text = s.weeklyGoals?.[key] ?? "";
  return (
    <section className="glass weeklyGoal">
      <button className="editWeekly" onClick={() => editGoal(key, end, text)}>
        <span className="goalLabel">
          <Sparkle size={15} fill="currentColor" />
          Meta de la semana
          <PencilLine size={16} />
        </span>
        <motion.strong
          key={text}
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {text || "Definir mi meta"}
        </motion.strong>
      </button>
      {text && key <= today && (
        <motion.button
          className="weeklyCheck"
          aria-pressed={complete}
          aria-label={
            complete ? "Reabrir meta semanal" : "Completar meta semanal"
          }
          whileTap={{ scale: 0.96 }}
          onClick={() =>
            change(
              (d) => toggleGoal(d, key, today),
              complete ? "Meta semanal reabierta" : "Meta semanal completada",
            )
          }
        >
          <motion.span
            key={String(complete)}
            initial={{ scale: 0.6 }}
            animate={{ scale: 1 }}
          >
            {complete ? <CircleCheck size={19} /> : <Circle size={19} />}
          </motion.span>
          {complete ? "Completada · Reabrir" : "Marcar como completada"}
        </motion.button>
      )}
    </section>
  );
}
