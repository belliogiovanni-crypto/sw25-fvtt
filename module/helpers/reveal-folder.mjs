/**
 * Revealed monsters folder.
 *
 * When the GM reveals a monster's sheet to the players (the reveal button on
 * the sheet, or by giving all players Observer permission), the world actor is
 * moved into the folder named in the "revealFolder" setting, so revealed
 * monsters gather in one place the players can browse. The folder is created
 * if it does not exist. Leave the setting empty to keep actors where they are.
 */

const SETTING = "revealFolder";

/** Move a world monster actor into the reveal folder (GM only). */
export async function moveToRevealFolder(actor) {
  if (!game.user.isGM || !actor || actor.isToken || actor.pack || actor.type !== "monster") return;
  const name = String(game.settings.get("sw25", SETTING) ?? "").trim();
  if (!name) return;
  let folder = game.folders.find((f) => f.type === "Actor" && f.name === name);
  if (!folder) folder = await Folder.implementation.create({ name, type: "Actor" });
  if (!folder || actor.folder?.id === folder.id) return;
  await actor.update({ folder: folder.id });
}

export function registerRevealFolder() {
  game.settings.register("sw25", SETTING, {
    name: "SETTING.revealFolder.name",
    hint: "SETTING.revealFolder.hint",
    scope: "world",
    config: true,
    type: String,
    default: "Compendio",
  });

  // Also when the permission is changed by hand from the Ownership dialog.
  Hooks.on("updateActor", (actor, changes, options, userId) => {
    if (userId !== game.user.id) return;
    const level = foundry.utils.getProperty(changes, "ownership.default");
    if (level === undefined || level < CONST.DOCUMENT_OWNERSHIP_LEVELS.OBSERVER) return;
    moveToRevealFolder(actor).catch((e) => console.error("sw25 | reveal folder", e));
  });
}
