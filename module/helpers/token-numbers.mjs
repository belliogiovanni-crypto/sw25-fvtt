/**
 * Token numbers.
 *
 * When a scene holds two or more unlinked tokens of the same monster or NPC
 * actor, each gets a number at the end of its name ("Renguard 1",
 * "Renguard 2"...). The number is also drawn as a badge in the corner of the
 * token, so identical creatures can be told apart on the map, in the target
 * dialog and in the damage chat cards even when names are hidden.
 */

const SETTING = "numberTokens";
const NUMBER_RE = /^(.*?)\s+(\d+)$/;

/** Only unlinked monster/NPC tokens are numbered. */
function isNumberable(tokenDoc) {
  if (!tokenDoc || tokenDoc.actorLink) return false;
  const type = tokenDoc.actor?.type ?? game.actors.get(tokenDoc.actorId)?.type;
  return type === "monster" || type === "npc";
}

function baseName(tokenDoc) {
  const proto = game.actors.get(tokenDoc.actorId)?.prototypeToken?.name;
  if (proto) return proto;
  const m = tokenDoc.name.match(NUMBER_RE);
  return m ? m[1] : tokenDoc.name;
}

/** The number at the end of a token's name, or null. */
export function tokenNumber(tokenDoc) {
  if (!isNumberable(tokenDoc)) return null;
  const base = baseName(tokenDoc);
  const m = tokenDoc.name.match(NUMBER_RE);
  if (!m || m[1] !== base) return null;
  return Number(m[2]);
}

/** Give a number to every unnumbered duplicate in the scene (active GM only). */
async function numberScene(scene) {
  if (!scene || !game.settings.get("sw25", SETTING)) return;
  if (game.users.activeGM?.id !== game.user.id) return;

  const groups = new Map();
  for (const t of scene.tokens) {
    if (!isNumberable(t)) continue;
    const key = `${t.actorId}|${baseName(t)}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(t);
  }

  const updates = [];
  for (const tokens of groups.values()) {
    if (tokens.length < 2) continue;
    const used = new Set(tokens.map((t) => tokenNumber(t)).filter((n) => n !== null));
    let next = 1;
    for (const t of tokens) {
      // Leave numbered tokens and tokens the GM renamed by hand alone.
      if (tokenNumber(t) !== null || t.name !== baseName(t)) continue;
      while (used.has(next)) next++;
      used.add(next);
      updates.push({ _id: t.id, name: `${baseName(t)} ${next}` });
    }
  }
  if (updates.length) await scene.updateEmbeddedDocuments("Token", updates);
}

/** Draw or refresh the number badge on a token. */
function drawBadge(token) {
  const n = game.settings.get("sw25", SETTING) ? tokenNumber(token.document) : null;
  if (n === null) {
    if (token.sw25Badge) {
      token.sw25Badge.destroy({ children: true });
      token.sw25Badge = null;
    }
    return;
  }

  const size = Math.max(18, Math.round(Math.min(token.w, token.h) * 0.3));
  if (!token.sw25Badge || token.sw25Badge.destroyed || token.sw25Badge.sw25Size !== size) {
    token.sw25Badge?.destroy({ children: true });
    const badge = new PIXI.Container();
    const bg = new PIXI.Graphics();
    const TextClass = foundry.canvas?.containers?.PreciseText ?? PIXI.Text;
    const style = CONFIG.canvasTextStyle.clone();
    style.fontSize = Math.round(size * 0.62);
    style.fontWeight = "bold";
    style.fill = 0xffffff;
    style.stroke = 0x000000;
    style.strokeThickness = 3;
    const text = new TextClass("", style);
    text.anchor.set(0.5);
    badge.addChild(bg, text);
    badge.sw25Bg = bg;
    badge.sw25Text = text;
    badge.sw25Size = size;
    badge.eventMode = "none";
    token.sw25Badge = token.addChild(badge);
  }

  const badge = token.sw25Badge;
  const label = String(n);
  if (badge.sw25Text.text !== label) badge.sw25Text.text = label;
  const w = Math.max(size, badge.sw25Text.width + size * 0.45);
  const bg = badge.sw25Bg;
  bg.clear();
  if (typeof bg.beginFill === "function") {
    bg.lineStyle(2, 0xffffff, 0.9);
    bg.beginFill(0x7a1f1f, 0.92);
    bg.drawRoundedRect(-w / 2, -size / 2, w, size, size / 2);
    bg.endFill();
  } else {
    // PIXI v8 drawing API
    bg.roundRect(-w / 2, -size / 2, w, size, size / 2).fill({ color: 0x7a1f1f, alpha: 0.92 });
    bg.stroke({ width: 2, color: 0xffffff, alpha: 0.9 });
  }
  badge.position.set(w / 2 - size * 0.1, size / 2 - size * 0.1);
  badge.visible = token.isVisible !== false;
}

export function registerTokenNumbers() {
  game.settings.register("sw25", SETTING, {
    name: "SETTING.numberTokens.name",
    hint: "SETTING.numberTokens.hint",
    scope: "world",
    config: true,
    type: Boolean,
    default: true,
    onChange: () => {
      numberScene(canvas.scene);
      for (const t of canvas.tokens?.placeables ?? []) drawBadge(t);
    },
  });

  // Several tokens dropped together fire one hook each: number them once.
  const timers = new Map();
  Hooks.on("createToken", (doc) => {
    const scene = doc.parent;
    if (!scene) return;
    clearTimeout(timers.get(scene.id));
    timers.set(scene.id, setTimeout(() => {
      timers.delete(scene.id);
      numberScene(scene);
    }, 100));
  });
  Hooks.on("canvasReady", (cvs) => numberScene(cvs.scene));
  Hooks.on("refreshToken", (token) => drawBadge(token));
  Hooks.on("updateToken", (doc, changes) => {
    if ("name" in changes || "actorLink" in changes) doc.object && drawBadge(doc.object);
  });

  // The canvas may already be ready when this runs (it is called from "ready").
  if (canvas.ready) {
    numberScene(canvas.scene);
    for (const t of canvas.tokens.placeables) drawBadge(t);
  }
}
