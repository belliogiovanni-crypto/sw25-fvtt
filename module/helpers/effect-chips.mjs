/**
 * Effect chips in chat (in the style of PF2e).
 *
 * When an item with effects meant for others (spells, techniques, evocations,
 * monster abilities... with "Transfer to actor" off) is posted or rolled in
 * chat, each of its effects is shown as a small chip with its name and icon.
 *  - Drag a chip onto a token to give it that effect.
 *  - Click a chip to give it to the tokens you are targeting.
 * The effect is applied with applyEffectsToActor, so it remembers who cast it,
 * counts its rounds down at the caster's turn and replaces an older copy.
 * Players who do not own the target send the request to the GM.
 */

import { applyEffectsToActor } from "./effect-duration.mjs";

const DRAG_TYPE = "sw25EffectChip";

/** Effects of an item that are meant to be given to others. */
function chipEffects(item) {
  return (item?.effects ?? []).filter((e) => !e.transfer);
}

function roundsLabel(effect) {
  const r = Number(effect.duration?.rounds) || 0;
  return r > 0 ? `${r}R` : "";
}

/** Who cast it: the actor that posted the message. */
function casterOf(message) {
  const actor = ChatMessage.getSpeakerActor(message.speaker);
  return actor ? { name: actor.token?.name ?? actor.name, id: actor.id, uuid: actor.uuid } : null;
}

/** Give the effect to the actors of these tokens (directly, or through the GM). */
async function giveEffect(effect, tokens, caster) {
  tokens = tokens.filter((t) => t?.actor);
  if (!tokens.length) return;
  const data = effect.toObject();
  const own = tokens.filter((t) => t.actor.isOwner);
  const others = tokens.filter((t) => !t.actor.isOwner);

  for (const t of own) await applyEffectsToActor(t.actor, [data], caster ?? { name: "", id: "", uuid: null });
  if (others.length) {
    if (!game.users.activeGM) {
      ui.notifications.warn(game.i18n.localize("SW25.EffectChip.NoGM"));
    } else {
      game.socket.emit("system.sw25", {
        method: "applyEffect",
        sceneId: others[0].document.parent?.id ?? canvas.scene?.id,
        targetTokens: others.map((t) => t.id),
        targetEffects: [data],
        orgActor: caster?.name ?? "",
        orgId: caster?.id ?? "",
        casterUuid: caster?.uuid ?? null,
      });
    }
  }

  const names = tokens.map((t) => foundry.utils.escapeHTML(t.document.name)).join(", ");
  ChatMessage.create({
    speaker: caster?.uuid ? ChatMessage.getSpeaker({ actor: fromUuidSync(caster.uuid) }) : ChatMessage.getSpeaker(),
    content: `<div class="sw25-effect-given"><img src="${foundry.utils.escapeHTML(effect.img ?? "")}" width="20" height="20"> <strong>${foundry.utils.escapeHTML(effect.name)}</strong> → ${names}</div>`,
  });
}

/** The topmost visible token under a canvas point. */
function tokenAt(x, y) {
  const hits = canvas.tokens.placeables.filter((t) => t.visible && t.bounds?.contains(x, y));
  hits.sort((a, b) => (a.document.elevation - b.document.elevation) || (a.document.sort - b.document.sort));
  return hits.at(-1) ?? null;
}

function addChips(message, element) {
  const uuid = message.flags?.sw25?.effectItem;
  if (!uuid) return;
  const item = fromUuidSync(uuid);
  const effects = chipEffects(item);
  if (!effects.length) return;
  const root = element instanceof HTMLElement ? element : element[0];
  if (!root || root.querySelector(".sw25-effect-chips")) return;

  const box = document.createElement("div");
  box.className = "sw25-effect-chips";
  const hint = game.i18n.localize("SW25.EffectChip.Hint");
  for (const effect of effects) {
    const chip = document.createElement("a");
    chip.className = "sw25-effect-chip";
    chip.draggable = true;
    chip.dataset.effectUuid = effect.uuid;
    chip.title = hint;
    const r = roundsLabel(effect);
    chip.innerHTML = `<img src="${foundry.utils.escapeHTML(effect.img ?? "")}" alt=""><span>${foundry.utils.escapeHTML(effect.name)}</span>${r ? `<em>${r}</em>` : ""}`;

    chip.addEventListener("dragstart", (event) => {
      event.stopPropagation();
      event.dataTransfer.setData(
        "text/plain",
        JSON.stringify({ type: DRAG_TYPE, effectUuid: effect.uuid, caster: casterOf(message) })
      );
    });
    chip.addEventListener("click", async (event) => {
      event.preventDefault();
      const targets = Array.from(game.user.targets);
      if (!targets.length) return ui.notifications.info(game.i18n.localize("SW25.EffectChip.NoTarget"));
      const eff = await fromUuid(effect.uuid);
      if (eff) giveEffect(eff, targets, casterOf(message));
    });
    box.appendChild(chip);
  }
  const content = root.querySelector(".message-content") ?? root;
  content.appendChild(box);
}

export function registerEffectChips() {
  Hooks.on("renderChatMessageHTML", (message, element) => addChips(message, element));

  Hooks.on("dropCanvasData", (cvs, data) => {
    if (data?.type !== DRAG_TYPE) return;
    const token = tokenAt(data.x, data.y);
    if (!token) {
      ui.notifications.info(game.i18n.localize("SW25.EffectChip.NoToken"));
      return false;
    }
    fromUuid(data.effectUuid).then((effect) => {
      if (effect) giveEffect(effect, [token], data.caster);
    });
    return false;
  });
}
