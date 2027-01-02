import { PencilLine, Sparkle } from "lucide-react";
import { motion } from "motion/react";
import { add, fmt, wd, weekKey } from "./core";
import { s, change, pop, close } from "./store";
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
            if (value) (d.weeklyGoals ??= {})[key] = value;
            else if (d.weeklyGoals) delete d.weeklyGoals[key];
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
  const end = add(d, 6 - ((wd(d) + 7 - start) % 7));
  const text = s.weeklyGoals?.[key] ?? "";
  return (
    <button
      className="glass weeklyGoal"
      onClick={() => editGoal(key, end, text)}
    >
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
  );
}
