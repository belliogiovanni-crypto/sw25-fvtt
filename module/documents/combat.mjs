import { effectInitPC } from "../sw25.mjs";

/**
 * Faction of a combatant: player characters (and friendly tokens) against everyone else.
 * @param {Combatant} c
 * @returns {"pc"|"enemy"}
 */
export function factionOf(c) {
  if (c.actor?.type === "character") return "pc";
  if (c.token?.disposition === CONST.TOKEN_DISPOSITIONS.FRIENDLY) return "pc";
  return "enemy";
}

export function factionMode() {
  try {
    return game.settings.get("sw25", "factionInitiative");
  } catch (e) {
    return false;
  }
}

/**
 * Turn order. With faction initiative (Core Rulebook I p. 121-123) the whole faction that won the
 * Initiative check acts before the other one; inside each faction combatants keep their own value.
 * Written without `this` because Foundry may call the comparator unbound.
 */
function sortCombatants(a, b) {
  if (factionMode()) {
    const pcFirst = a.parent?.getFlag?.("sw25", "pcFirst");
    if (pcFirst === true || pcFirst === false) {
      const rank = (c) => ((factionOf(c) === "pc") === pcFirst ? 0 : 1);
      const d = rank(a) - rank(b);
      if (d) return d;
    }
  }
  const ia = Number.isNumeric(a.initiative) ? a.initiative : -Infinity;
  const ib = Number.isNumeric(b.initiative) ? b.initiative : -Infinity;
  return ib - ia || (a.name > b.name ? 1 : a.name < b.name ? -1 : 0) || (a.id > b.id ? 1 : -1);
}

/**
 * Extend the basic Combat with some very simple modifications.
 * @extends {Combat}
 */
export class SW25Combat extends Combat {
  /** @override */
  static _sortCombatants(a, b) {
    return sortCombatants(a, b);
  }

  /** @override */
  _sortCombatants(a, b) {
    return sortCombatants(a, b);
  }

  /**
   * @override
   * Make sure the faction order is applied even if the core turn setup does not use _sortCombatants.
   */
  setupTurns() {
    const turns = super.setupTurns();
    if (!factionMode() || !Array.isArray(turns)) return turns;
    const sorted = [...turns].sort(sortCombatants);
    if (sorted.every((c, i) => c === turns[i])) return turns;
    this.turns = sorted;
    return sorted;
  }

  /**
   * Override rollInitiative to customize initiative rolling.
   * @param {Array|string} ids - The combatant IDs for which to roll initiative.
   */
  async rollInitiative(ids, options = {}) {
    ids = typeof ids === "string" ? [ids] : Array.from(ids ?? []);
    if (!factionMode()) return this._rollIndividualInitiative(ids);

    // Faction initiative (CR I p. 105, 121-123, 390): only the PCs roll. Monsters use their fixed
    // Initiative value. The best PC result is compared with the highest enemy value; ties go to the PCs.
    // Double 6 counts only as 12 (no automatic success); double 1 is an automatic failure.
    // A player may only update the combatants they own: everything else (enemy values, which faction
    // goes first, the turn) is done by the active GM in decideFactionOrder, triggered by the update.
    const updates = [];
    for (const id of ids) {
      const combatant = this.combatants.get(id);
      const actor = combatant?.actor;
      if (!actor || !combatant.isOwner) continue;
      if (factionOf(combatant) === "pc") {
        const roll = new Roll(actor.system.initiativeFormula || "2d6", actor.getRollData());
        await roll.evaluate();
        const dice = roll.dice?.[0]?.results?.map((r) => r.result) ?? [];
        const fumble = dice.length === 2 && dice.every((r) => r === 1);
        updates.push({ _id: id, initiative: roll.total, "flags.sw25.fumble": fumble });
        const flavor = `${actor.name} - ${effectInitPC}${fumble ? ` (${game.i18n.localize("SW25.FactionInitiative.Fumble")})` : ""}`;
        await roll.toMessage({ speaker: ChatMessage.getSpeaker({ actor, token: combatant.token }), flavor });
      } else {
        updates.push({ _id: id, initiative: Number(actor.system.preemptive) || 0, "flags.sw25.fumble": false });
      }
    }
    if (updates.length > 0) await this.updateEmbeddedDocuments("Combatant", updates);
    // The GM's own client gets no updateCombatant echo for a no-op update, so decide here as well.
    if (game.user === game.users.activeGM) await decideFactionOrder(this);
    return this;
  }

  /** The original behaviour: every combatant rolls its own initiative and acts in that order. */
  async _rollIndividualInitiative(ids) {
    const combatants = ids.map((id) => this.combatants.get(id)).filter((c) => c?.isOwner);
    const updates = [];
    for (const combatant of combatants) {
      const actor = combatant?.actor;
      if (!actor) continue;
      const actorData = actor.system;

      let initiativeFormula = actorData.initiativeFormula;

      // Initiative roll
      const roll = new Roll(initiativeFormula, actor.getRollData());
      await roll.evaluate();
      updates.push({
        _id: combatant.id,
        initiative: roll.total,
      });

      // Chat message
      let flavor =
        `${actor.name}` + " - " + game.i18n.localize("SW25.Monster.Preemptive");
      if (actor.type == "character")
        flavor = `${actor.name}` + " - " + effectInitPC;
      roll.toMessage({
        speaker: ChatMessage.getSpeaker({ actor: actor }),
        flavor: flavor,
      });
    }

    // Update combat tracker
    if (updates.length > 0) {
      await this.updateEmbeddedDocuments("Combatant", updates);
    }
    return this;
  }

  /** A new encounter starts without a decided faction order. */
  async resetAll(options) {
    if (this.getFlag("sw25", "pcFirst") !== undefined) await this.unsetFlag("sw25", "pcFirst");
    if (this.getFlag("sw25", "factionSignature") !== undefined) await this.unsetFlag("sw25", "factionSignature");
    return super.resetAll(options);
  }
}

/** Enemies enter the tracker with their fixed Initiative value (no die to roll). */
export function presetEnemyInitiative(combatant, data) {
  if (!factionMode()) return;
  if (Number.isNumeric(data?.initiative)) return;
  const actor = combatant.actor;
  if (!actor || factionOf(combatant) === "pc") return;
  combatant.updateSource({ initiative: Number(actor.system.preemptive) || 0 });
}

/** Combat tracker: a header before each faction, in turn order. */
export function decorateFactionHeaders(app, html) {
  if (!factionMode()) return;
  const root = html instanceof HTMLElement ? html : html?.[0];
  const combat = game.combats?.viewed;
  const pcFirst = combat?.getFlag("sw25", "pcFirst");
  if (!root || !combat || (pcFirst !== true && pcFirst !== false)) return;
  root.querySelectorAll(".sw25-faction-header").forEach((e) => e.remove());
  let last = null;
  for (const li of root.querySelectorAll("li[data-combatant-id]")) {
    const c = combat.combatants.get(li.dataset.combatantId);
    if (!c) continue;
    const f = factionOf(c);
    if (f === last) continue;
    last = f;
    const first = (f === "pc") === pcFirst;
    const h = document.createElement("li");
    h.className = `sw25-faction-header sw25-faction-${f}`;
    h.textContent = game.i18n.localize(`SW25.FactionInitiative.${first ? "First" : "Then"}`) + " " + game.i18n.localize(`SW25.FactionInitiative.${f === "pc" ? "Pcs" : "Enemies"}`);
    li.parentElement.insertBefore(h, li);
  }
}

/**
 * Active GM only: give enemies their fixed Initiative value, decide which faction acts first and
 * keep the current turn on the same combatant. Posts the result to chat only when it changes.
 * @param {Combat} combat
 */
export async function decideFactionOrder(combat) {
  if (!factionMode() || !combat || game.user !== game.users.activeGM) return;

  const enemyUpdates = [];
  for (const c of combat.combatants) {
    if (!c.actor || factionOf(c) === "pc" || Number.isNumeric(c.initiative)) continue;
    enemyUpdates.push({ _id: c.id, initiative: Number(c.actor.system.preemptive) || 0, "flags.sw25.fumble": false });
  }
  if (enemyUpdates.length) await combat.updateEmbeddedDocuments("Combatant", enemyUpdates, { sw25FactionSync: true });

  let bestPc = null;
  let bestEnemy = null;
  for (const c of combat.combatants) {
    if (!c.actor) continue;
    if (factionOf(c) === "pc") {
      if (!Number.isNumeric(c.initiative)) continue;
      const fumble = !!c.getFlag("sw25", "fumble");
      const score = fumble ? -Infinity : c.initiative;
      if (!bestPc || score > bestPc.score) bestPc = { c, score, shown: c.initiative, fumble };
    } else {
      const value = Number(c.actor.system.preemptive) || 0;
      if (!bestEnemy || value > bestEnemy.score) bestEnemy = { c, score: value };
    }
  }
  if (!bestPc) return;

  const pcFirst = !bestEnemy || bestPc.score >= bestEnemy.score;
  const signature = `${bestPc.c.id}:${bestPc.shown}:${bestPc.fumble}|${bestEnemy?.c.id ?? ""}:${bestEnemy?.score ?? ""}|${pcFirst}`;
  if (combat.getFlag("sw25", "factionSignature") === signature) return;

  const current = combat.combatant?.id;
  await combat.update({ "flags.sw25.pcFirst": pcFirst, "flags.sw25.factionSignature": signature });

  const L = (k) => game.i18n.localize(k);
  const pcTxt = `${bestPc.c.name} ${bestPc.shown}${bestPc.fumble ? ` (${L("SW25.FactionInitiative.Fumble")})` : ""}`;
  const enTxt = bestEnemy ? `${bestEnemy.c.name} ${bestEnemy.score}` : "-";
  const result = pcFirst ? L("SW25.FactionInitiative.PcFirst") : L("SW25.FactionInitiative.EnemyFirst");
  await ChatMessage.create({
    speaker: { alias: L("SW25.FactionInitiative.Title") },
    content: `<p><b>${L("SW25.FactionInitiative.Title")}</b></p><p>${L("SW25.FactionInitiative.BestPc")}: ${pcTxt}<br>${L("SW25.FactionInitiative.BestEnemy")}: ${enTxt}</p><p><b>${result}</b></p>`,
  });

  if (combat.started && current) {
    combat.setupTurns();
    const idx = combat.turns.findIndex((t) => t.id === current);
    if (idx >= 0 && idx !== combat.turn) await combat.update({ turn: idx });
  }
}

/** Hooks for faction initiative: the GM reacts to players' rolls, every client re-sorts on a new order. */
export function registerFactionInitiative() {
  const pending = new Map();
  Hooks.on("updateCombatant", (combatant, changed, options) => {
    if (options?.sw25FactionSync || !factionMode() || game.user !== game.users.activeGM) return;
    if (!("initiative" in changed) && !foundry.utils.hasProperty(changed, "flags.sw25.fumble")) return;
    const combat = combatant.parent;
    if (!combat) return;
    // One decision for a whole batch of rolls ("Roll All", several players at once).
    clearTimeout(pending.get(combat.id));
    pending.set(combat.id, setTimeout(() => {
      pending.delete(combat.id);
      decideFactionOrder(combat).catch((e) => console.error("sw25 | faction initiative", e));
    }, 250));
  });
  Hooks.on("updateCombat", (combat, changed) => {
    if (!foundry.utils.hasProperty(changed, "flags.sw25.pcFirst")) return;
    combat.setupTurns();
    if (combat === game.combats?.viewed) ui.combat?.render();
  });
}
