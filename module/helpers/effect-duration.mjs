/**
 * Effects applied from items (spells, techniques, evocations...).
 *
 * - Same name on the same target: the old effect is replaced, so the new
 *   duration takes over and the bonuses do not stack (CR I p.166).
 * - Round durations follow CR I p.122 and p.165: one round passes each time
 *   the turn of the character who created the effect starts, and the effect
 *   ends at that moment. The caster is stored on the effect and the GM's
 *   client counts the rounds down as the combat tracker moves forward.
 */

const MODULE = "sw25";

/** Plain data of an effect, whatever form it arrives in. */
function effectData(effect) {
  const data = typeof effect?.toObject === "function" ? effect.toObject() : foundry.utils.deepClone(effect);
  delete data._id;
  return data;
}

/**
 * Apply effects to a target actor on behalf of a caster.
 * @param {Actor} targetActor
 * @param {Array} effects         ActiveEffect documents or plain data
 * @param {object} caster         { name, id, uuid }
 */
export async function applyEffectsToActor(targetActor, effects, caster) {
  const created = [];
  for (const effect of effects) {
    const data = effectData(effect);
    data.disabled = false;
    data.transfer = false;
    const rounds = Number(data.duration?.rounds) || 0;
    data.flags = foundry.utils.mergeObject(data.flags ?? {}, {
      [MODULE]: {
        sourceName: caster.name,
        sourceId: `Actor.${caster.id}`,
        casterUuid: caster.uuid ?? null,
        roundsLeft: rounds > 0 ? rounds : null,
      },
    });
    if (data.origin === undefined || data.origin === null) data.origin = caster.uuid ?? null;

    const old = targetActor.effects.filter((e) => e.name === data.name && e.getFlag(MODULE, "sourceName") !== undefined);
    if (old.length) await targetActor.deleteEmbeddedDocuments("ActiveEffect", old.map((e) => e.id));
    created.push(...(await targetActor.createEmbeddedDocuments("ActiveEffect", [data])));
  }
  return created;
}

/** Actors whose effects may need counting: every token of the combat's scene. */
function sceneActors(combat) {
  const scene = combat.scene ?? canvas.scene;
  const actors = new Set();
  for (const t of scene?.tokens ?? []) if (t.actor) actors.add(t.actor);
  for (const c of combat.combatants) if (c.actor) actors.add(c.actor);
  return actors;
}

async function onTurnStart(combat) {
  const caster = combat.combatant?.actor;
  if (!caster) return;
  const ended = [];
  for (const actor of sceneActors(combat)) {
    const deletions = [];
    const updates = [];
    for (const effect of actor.effects) {
      if (effect.getFlag(MODULE, "casterUuid") !== caster.uuid) continue;
      const left = effect.getFlag(MODULE, "roundsLeft");
      if (!left) continue;
      if (left <= 1) {
        deletions.push(effect.id);
        ended.push(`${foundry.utils.escapeHTML(effect.name)} → ${foundry.utils.escapeHTML(actor.token?.name ?? actor.name)}`);
      } else {
        updates.push({ _id: effect.id, [`flags.${MODULE}.roundsLeft`]: left - 1 });
      }
    }
    if (deletions.length) await actor.deleteEmbeddedDocuments("ActiveEffect", deletions);
    if (updates.length) await actor.updateEmbeddedDocuments("ActiveEffect", updates);
  }
  if (ended.length) {
    ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor: caster }),
      content: `<p><strong>${game.i18n.localize("SW25.EffectDuration.Ended")}</strong></p><p>${ended.join("<br>")}</p>`,
    });
  }
}

export function registerEffectDurations() {
  Hooks.on("updateCombat", (combat, changes, options) => {
    if (!("turn" in changes || "round" in changes)) return;
    if (options?.direction !== undefined && options.direction < 0) return;
    if (!combat.started) return;
    if (game.users.activeGM?.id !== game.user.id) return;
    onTurnStart(combat);
  });
}
