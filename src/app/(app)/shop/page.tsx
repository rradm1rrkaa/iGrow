import type { Metadata } from "next";
import { Check, Dumbbell } from "lucide-react";
import { buyItem, claimQuest, equipItem } from "@/actions/coins";
import { CoinButton } from "@/components/coin-button";
import { ProfileIcon } from "@/components/shop-icon";
import { SHOP, SLOTS, type Slot } from "@/data/shop";
import { getBalance, getOwned, getQuests } from "@/lib/coins";
import { requireProfile } from "@/lib/session";

export const metadata: Metadata = { title: "Гирьки" };
const GROUPS = { day: "Задания дня", week: "Задание недели", goal: "Достижения" } as const;

export default async function Page() {
  const p = await requireProfile();
  const [balance, owned, quests] = await Promise.all([getBalance(p.userId), getOwned(p.userId), getQuests(p)]);
  return (
    <div className="space-y-8">
      <header>
        <h1 className="h1">Гирьки</h1>
        <p className="num mt-4 flex items-center gap-3 text-7xl"><Dumbbell size={52} className="text-accent-ink" aria-hidden />{balance}</p>
        <p className="mt-3 text-muted">Больше всего гирек дают тренировки, остальные задания добавляют понемногу. Тратьте их на украшения профиля.</p>
      </header>
      {(["day", "week", "goal"] as const).map((g) => (
        <section key={g}>
          <h2 className="h2 mb-3">{GROUPS[g]}</h2>
          <ul className="card divide-y divide-line !py-2">
            {quests.filter((q) => q.group === g).map((q) => (
              <li key={q.key} className="flex min-h-16 items-center justify-between gap-3 py-2.5">
                <span className="min-w-0"><b className="block">{q.name}</b><span className="text-sm text-muted">{q.claimed ? "Награда получена" : `${q.have} из ${q.need}`}</span></span>
                {q.claimed ? <span className="grid size-8 flex-none place-items-center rounded-full bg-up text-surface"><Check size={20} strokeWidth={3} aria-hidden /></span>
                  : q.done ? <CoinButton action={claimQuest.bind(null, q.key)} className="btn-main" label={`Забрать ${q.amount} гирек: ${q.name}`}>Забрать {q.amount}</CoinButton>
                  : <span className="num flex flex-none items-center gap-1.5 text-2xl text-muted"><Dumbbell size={18} aria-hidden />{q.amount}</span>}
              </li>
            ))}
          </ul>
        </section>
      ))}
      <section>
        <h2 className="h1 mb-4">Магазин</h2>
        {(Object.keys(SLOTS) as Slot[]).map((slot) => (
          <div key={slot} className="mb-6">
            <h3 className="h2 mb-3">{SLOTS[slot]}</h3>
            <ul className="card divide-y divide-line !py-2">
              {SHOP.filter((i) => i.slot === slot).map((i) => {
                const on = p.equipped[slot] === i.id;
                return (
                  <li key={i.id} className="flex min-h-16 items-center justify-between gap-3 py-2.5">
                    <span className="flex min-w-0 items-center gap-3">{slot !== "title" && <ProfileIcon id={i.id} />}<span className="min-w-0"><b className="block">{i.name}</b><span className="text-sm text-muted">{i.about}</span></span></span>
                    {owned.includes(i.id) ? <CoinButton action={equipItem.bind(null, i.id, !on)} label={`${on ? "Снять" : "Надеть"}: ${i.name}`}>{on ? "Снять" : "Надеть"}</CoinButton>
                      : <CoinButton action={buyItem.bind(null, i.id)} className="btn-main" disabled={balance < i.price} label={`Купить за ${i.price} гирек: ${i.name}`}><Dumbbell size={18} aria-hidden />{i.price}</CoinButton>}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </section>
    </div>
  );
}
