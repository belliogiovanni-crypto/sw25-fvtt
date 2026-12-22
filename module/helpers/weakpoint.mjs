/**
 * Weak points (CR I p.383 and p.390).
 *
 * When the "Weak Point" box of a monster is ticked, its weak point is applied
 * automatically instead of being added by hand:
 *  - "Accuracy +1": added to melee/ranged accuracy checks made against it;
 *  - "Physical damage +2" / "Magic damage +2": added to physical / magic damage
 *    applied to it;
 *  - "<element> damage +3": added to physical or magic damage of that element;
 *  - "HP Recovery Damage +3": not automated (healing that hurts undead is
 *    resolved by hand).
 * Ticking the box on one token ticks it on every token of the same monster in
 * the scene and on the world actor, since a discovered weak point is known for
 * that kind of monster for the rest of the session.
 */

// Weak point text -> element keys used by the damage tags (SW25.elementProps).
const ELEMENT_WORDS = [
  [/fire|炎|fuoco/i, "fire"],
  [/water|ice|水|氷|acqua|ghiaccio/i, "ice"],
  [/wind|風|vento/i, "wind"],
  [/earth|土|terra/i, "earth"],
  [/lightning|thunder|雷|fulmin|tuono|elettric/i, "thunder"],
  [/energy|純エネルギー|energia/i, "energy"],
  [/slashing|\bcut\b|断空|taglio|tagliente/i, "cut"],
  [/bludgeoning|impact|衝撃|impatto|urto/i, "impact"],
  [/poison|毒|veleno/i, "poison"],
  [/disease|病気|malattia/i, "disease"],
  [/curse|呪い|maledizion/i, "curse"],
  [/psychic|mental|精神|psichic/i, "mental"],
];

/**
 * Parse a monster's weak point text.
 * @returns {{kind: "accuracy"|"physical"|"magic"|"element"|"healing", value: number, element?: string, text: string}|null}
 */
export function parseWeakPoint(text) {
  if (!text || typeof text !== "string") return null;
  // Accept the label copied with the value ("Weak Point: Physical damage +2 points").
  const t = text.trim().replace(/^(weak\s*point|weakness|punto\s+debole|弱点)\s*[:：]\s*/i, "");
  const num = t.match(/[+＋]\s*(\d+)/);
  const value = num ? Number(num[1]) : 0;
  if (!value) return null;
  if (/recovery|回復|recupero|guarigion|\bcure?\b/i.test(t)) return { kind: "healing", value, text: t };
  if (/accuracy|命中|precisione/i.test(t)) return { kind: "accuracy", value, text: t };
  if (/physical|物理|fisic/i.test(t)) return { kind: "physical", value, text: t };
  if (/(^|[^a-z])magic(al)?\s+damage|^\s*魔法ダメージ|dann[oi]\s+magic/i.test(t)) return { kind: "magic", value, text: t };
  for (const [re, key] of ELEMENT_WORDS) {
    if (re.test(t)) return { kind: "element", value, element: key, text: t };
  }
  return null;
}

/** The parsed weak point of an actor, only if its box is ticked. */
export function activeWeakPoint(actor) {
  if (!actor || !["monster", "npc"].includes(actor.type)) return null;
  if (!actor.system?.weakapply) return null;
  return parseWeakPoint(actor.system.weakness);
}

/**
 * Accuracy bonus against the targets: given only if every target has a
 * ticked "Accuracy +X" weak point (with several targets and a single roll).
 */
export function weakAccuracyBonus(targetTokens) {
  const tokens = Array.from(targetTokens ?? []);
  if (!tokens.length) return 0;
  const values = tokens.map((t) => {
    const w = activeWeakPoint(t.actor);
    return w?.kind === "accuracy" ? w.value : 0;
  });
  return Math.min(...values);
}

/** Is this item roll an accuracy check of an attack? */
export function isAccuracyRoll(item, buttonType) {
  if (!item) return false;
  if (item.type === "weapon") return buttonType === "buttoncheck" || buttonType === "dice";
  if (item.type === "monsterability") {
    const hit = game.i18n.localize("SW25.Config.MonHit");
    const n = String(buttonType).replace(/^(buttoncheck|dice)/, "");
    const label = n ? item.system[`label${n}`] : null;
    return label === hit;
  }
  return false;
}

/**
 * Damage bonus from the target's weak point.
 * @param {Actor} actor       the target
 * @param {string} buttonType buttonpd / buttonmd / ...
 * @param {object} tags       damage tags of the roll (DamageSupporter.createChatTag)
 */
export function weakDamageBonus(actor, buttonType, tags) {
  const w = activeWeakPoint(actor);
  if (!w) return null;
  const type = buttonType.replace("button", "");
  if (w.kind === "physical" && type === "pd") return w;
  if (w.kind === "magic" && type === "md") return w;
  if (w.kind === "element" && (type === "pd" || type === "md")) {
    const keys = [...(tags?.elements?.magic ?? []), ...(tags?.elements?.physical ?? [])].map((e) => e.key);
    if (keys.includes(w.element)) return w;
  }
  return null;
}

/** Tick/untick the weak point on every token of the same monster. */
export function registerWeakPointSync() {
  Hooks.on("updateActor", async (actor, changes, options, userId) => {
    if (userId !== game.user.id || options.sw25WeakSync) return;
    const value = foundry.utils.getProperty(changes, "system.weakapply");
    if (value === undefined) return;

    // Say what will be applied, so an unreadable weak point text is noticed at once.
    if (value) {
      const w = parseWeakPoint(actor.system.weakness);
      if (!w) ui.notifications.warn(game.i18n.format("SW25.WeakPoint.Unknown", { name: actor.name, text: actor.system.weakness || "-" }));
      else if (w.kind === "healing") ui.notifications.info(game.i18n.format("SW25.WeakPoint.Manual", { name: actor.name, text: w.text }));
      else {
        // Show the element with the system's own name ("Bludgeoning" in the book = "Impact" here).
        const LABEL = { fire: "Fire", ice: "Ice", wind: "Wind", earth: "Earth", thunder: "Thunder", energy: "Energy", cut: "Cut", impact: "Impact", poison: "Poison", disease: "Disease", curse: "Curse", mental: "Mental" };
        const el = w.kind === "element" && LABEL[w.element] ? ` → ${game.i18n.localize(`SW25.Item.${LABEL[w.element]}`)} +${w.value}` : "";
        ui.notifications.info(game.i18n.format("SW25.WeakPoint.Active", { name: actor.name, text: w.text + el }));
      }
    }

    const baseId = actor.isToken ? actor.token?.actorId : actor.id;
    if (!baseId) return;
    const opts = { sw25WeakSync: true };
    const world = game.actors.get(baseId);
    if (world && world !== actor && world.system.weakapply !== value && world.isOwner) {
      await world.update({ "system.weakapply": value }, opts);
    }
    for (const tokenDoc of canvas.scene?.tokens ?? []) {
      if (tokenDoc.actorId !== baseId || tokenDoc.actorLink) continue;
      const tActor = tokenDoc.actor;
      if (!tActor || tActor === actor || !tActor.isOwner) continue;
      if (tActor.system.weakapply !== value) await tActor.update({ "system.weakapply": value }, opts);
    }
  });
}
