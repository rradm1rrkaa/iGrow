/** Витрина: всё это украшения, на тренировки и расчёты они не влияют. */
export type Slot = "title" | "icon" | "effect";
export type ShopItem = { id: string; slot: Slot; name: string; about: string; price: number };
export const SHOP: ShopItem[] = [
  { id: "icon-dumbbell", slot: "icon", name: "Гантель", about: "Значок профиля в шапке", price: 50 },
  { id: "icon-flame", slot: "icon", name: "Пламя", about: "Значок профиля в шапке", price: 100 },
  { id: "icon-snowflake", slot: "icon", name: "Снежинка", about: "Значок профиля в шапке", price: 150 },
  { id: "icon-trophy", slot: "icon", name: "Кубок", about: "Значок профиля в шапке", price: 300 },
  { id: "icon-crown", slot: "icon", name: "Корона", about: "Значок профиля в шапке", price: 700 },
  { id: "title-start", slot: "title", name: "Железный новичок", about: "Титул под именем", price: 50 },
  { id: "title-santa", slot: "title", name: "Дед Мороз в зале", about: "Титул под именем", price: 120 },
  { id: "title-machine", slot: "title", name: "Машина", about: "Титул под именем", price: 250 },
  { id: "title-legend", slot: "title", name: "Легенда зала", about: "Титул под именем", price: 1000 },
  { id: "effect-snow", slot: "effect", name: "Снегопад", about: "Снег идёт в любой теме", price: 200 },
  { id: "effect-gold", slot: "effect", name: "Золотой дождь", about: "Золотые искры вместо снега", price: 500 },
];
export const SLOTS: Record<Slot, string> = { icon: "Значки", title: "Титулы", effect: "Эффекты" };
export type Equipped = Partial<Record<Slot, string>>;
export const itemOf = (id?: string) => SHOP.find((i) => i.id === id);
