/**
 * Revealed monsters folder.
 *
 * When the GM reveals a monster's sheet to the players, a copy of the world
 * actor is created in the folder named in the "revealFolder" setting, visible
 * to all players (Observer). The original stays where it was, with its
 * permissions unchanged, so the GM keeps it private. Revealing the same
 * monster again does not make a second copy. The folder is created if it does
 * not exist. With the setting empty, the original itself is made visible to
 * the players (the system's old behaviour).
 */

const SETTING = "revealFolder";
const OBSERVER = () => CONST.DOCUMENT_OWNERSHIP_LEVELS.OBSERVER;

/**
 * Reveal a world actor to the players (GM only).
 * @returns {Promise<Actor|null>} the actor the players can open (the copy, or the original)
 */
export async function revealActor(actor) {
  if (!game.user.isGM || !actor || actor.isToken || actor.pack) return null;
  const name = String(game.settings.get("sw25", SETTING) ?? "").trim();

  if (!name) {
    if (actor.ownership.default < OBSERVER()) await actor.update({ "ownership.default": OBSERVER() });
    return actor;
  }

  const existing = game.actors.find((a) => a.getFlag("sw25", "revealedFrom") === actor.id);
  if (existing) return existing;

  let folder = game.folders.find((f) => f.type === "Actor" && f.name === name);
  if (!folder) folder = await Folder.implementation.create({ name, type: "Actor" });

  const data = actor.toObject();
  delete data._id;
  data.folder = folder?.id ?? null;
  data.ownership = { default: OBSERVER() };
  foundry.utils.setProperty(data, "flags.sw25.revealedFrom", actor.id);
  return Actor.implementation.create(data);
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
}
