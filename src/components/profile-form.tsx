"use client";
import { useActionState, useSyncExternalStore } from "react";
import { saveProfile } from "@/actions/profile";
import { ACTIVITY, GOALS } from "@/lib/profile";

type Initial = Partial<Record<"name" | "sex" | "age" | "height" | "weight" | "activity" | "goal", string>>;
const noop = () => () => {};

export function ProfileForm({ initial = {}, submit }: { initial?: Initial; submit: string }) {
  const [state, run, pending] = useActionState(saveProfile, {});
  const timezone = useSyncExternalStore(noop, () => Intl.DateTimeFormat().resolvedOptions().timeZone, () => "");
  const v: Initial = state.values ?? initial;
  return (
    <form action={run} className="space-y-5" key={JSON.stringify(v)}>
      <input type="hidden" name="timezone" value={timezone} />
      <div>
        <label className="label" htmlFor="name">Имя</label>
        <input className="input" id="name" name="name" required maxLength={40} autoComplete="given-name" defaultValue={v.name} />
      </div>
      <Choice legend="Пол" name="sex" value={v.sex} options={[["male", "Мужской"], ["female", "Женский"]]} />
      <div className="grid grid-cols-3 gap-3">
        <Num name="age" label="Возраст" value={v.age} />
        <Num name="height" label="Рост, см" value={v.height} />
        <Num name="weight" label="Вес, кг" value={v.weight} />
      </div>
      <div>
        <label className="label" htmlFor="activity">Активность</label>
        <select className="input" id="activity" name="activity" required defaultValue={v.activity ?? ""}>
          <option value="" disabled>Выберите</option>
          {Object.entries(ACTIVITY).map(([id, a]) => <option key={id} value={id}>{a.label}: {a.hint}</option>)}
        </select>
      </div>
      <Choice legend="Цель" name="goal" value={v.goal} options={Object.entries(GOALS).map(([id, g]) => [id, g.label])} />
      {state.error && <p role="alert" className="text-danger">{state.error}</p>}
      {state.ok && <p role="status" className="text-up">{state.ok}</p>}
      <button className="btn btn-main w-full text-lg" disabled={pending}>{pending ? "Сохраняем" : submit}</button>
    </form>
  );
}

function Num({ name, label, value }: { name: string; label: string; value?: string }) {
  return (
    <div>
      <label className="label" htmlFor={name}>{label}</label>
      <input className="input num !text-2xl" id={name} name={name} inputMode="decimal" maxLength={5} required autoComplete="off" defaultValue={value} />
    </div>
  );
}

function Choice({ legend, name, value, options }: { legend: string; name: string; value?: string; options: string[][] }) {
  return (
    <fieldset>
      <legend className="label">{legend}</legend>
      <div className="flex gap-2">
        {options.map(([id, label]) => (
          <label key={id} className="btn relative flex-auto !px-2 text-[.9375rem] has-checked:bg-accent has-checked:text-on-accent has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent-ink">
            <input type="radio" name={name} value={id} required defaultChecked={value === id} className="absolute inset-0 cursor-pointer opacity-0" />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
