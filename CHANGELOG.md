# CHANGELOG

## 2.4.1-v14.21 (unofficial)
- Fix: players could not roll Initiative from the combat tracker with faction initiative on. The roll also tried to change enemy combatants and the encounter, which only the GM may do, so the player's own result was never saved. Players now update only their own combatant; the active GM's client then fills in the enemies' fixed values, decides which faction acts first and posts the result (only when it changes).
- The spell damage types 断空 / 衝撃 are now named "Cut" and "Impact" (literal translations) instead of "Slashing" and "Bludgeoning", which were mistaken for edged and blunt weapons. Weak point texts written either way are still recognised.
- Weak points: texts in Italian and texts starting with "Weak Point:" are recognised. Ticking the box shows what will be applied, or warns if the text is not understood.
- New setting "Folder for revealed monsters" (default "Compendio"): revealing a monster's sheet creates a copy visible to all players in that actor folder (created if missing); the original stays private where it was. Revealing again does not duplicate it. Empty = old behaviour (the original is made visible).
- system.json: verified on Foundry v14 (removes the "compatibility risk" warning).

## 2.4.1-v14.20 (unofficial)
- Fix: the modifier summary on the sheet (and the Defense / Damage Reduction totals shown next to them) counted every effect on the actor's items, including those meant for others ("Transfer to actor" off), such as a Conjurer's Dark Mist or Enchant Weapon. The caster's sheet then listed modifiers it did not really have. The summary now counts only effects that actually apply to the owner. Rolls were not affected.

## 2.4.1-v14.19 (unofficial)
- New: effect chips in chat, in the style of PF2e. When an item with effects meant for others (spells, techniques, evocations, monster abilities... with "Transfer to actor" off) is posted or rolled in chat, each effect appears under the message as a chip with its name, icon and round duration. Drag a chip onto a token to give it the effect, or click it to give it to the tokens you are targeting. A short chat line says who received it. Players can give effects to tokens they do not own: the request goes to the GM.
- The effect durations from the previous entry (caster's turn countdown, no stacking) were committed after the v14.18 release was built, so they ship with this version.

## 2.4.1-v14.18 (unofficial)
- New: identical monsters are numbered. When a scene holds two or more unlinked tokens of the same monster or NPC, each gets a number at the end of its name (Renguard 1, Renguard 2...) and a number badge on the token, so they can be told apart in the target dialog, in roll cards and in damage cards. Tokens renamed by hand are left alone. World setting "Number identical monsters" (on by default).
- New: the monster weak point is applied automatically once its box is ticked on the monster sheet:
  - "Accuracy +X" is added to melee/ranged accuracy checks against it (sheet accuracy, weapon and monster accuracy rolls with that target selected);
  - "Physical damage +X" / "Magic damage +X" is added when physical / magic damage is applied to it;
  - "<element> damage +X" is added when damage of that element is applied to it;
  - the bonus is listed in the damage card. "HP Recovery Damage" weak points are still resolved by hand.
  Ticking or unticking the box on one token does the same on every token of that monster in the scene and on its world actor.
- New: effects applied from an item's "Apply effects" button (spells, techniques, evocations...) keep track of who applied them. A round duration counts down at the start of that character's turn and the effect is removed when it runs out, with a chat note (CR I p.122, p.165). Applying an effect with the same name to the same target replaces the old one instead of stacking (CR I p.166).
- Fix: monster abilities rolled by clicking their name with "dice 1/2/3" used the wrong check value (the generic check value instead of that row's value).
- Fix: applying damage with no target selected and closing the target dialog no longer throws an error.

## 2.4.1-v14.17 (unofficial)
- Fix: the roll buttons of an item chat card (Check, Accuracy, Damage, Evasion...) rolled with the world actor instead of the token that posted the card. For an unlinked token (most monsters) its own Active Effects, such as a -4 penalty, showed on the sheet but were left out of the roll. The buttons now use the speaking token's actor. Monster Knowledge and Initiative rolls from the sheet also use the sheet's own actor.

## 2.4.1-v14.16 (unofficial)
- Protection for world actors (setting "Protect world actors from deletion", on by default). Every deletion of world actors needs an extra confirmation that lists the actors and says where it came from (sidebar, folder, a module or a macro). Deletions made in one go are grouped in a single dialog. Deleting an actor folder "with its contents" asks the same way. Every deletion, confirmed or refused, is whispered to the GMs and written to the console, so an unexpected mass deletion can be traced. Compendium actors and token actors are not affected.

## 2.4.1-v14.15 (unofficial)
- Macro bar: dragging an owned item (spell, weapon, ability...) onto the macro bar now always creates the system item macro, with the item icon, that rolls the item. Before, the drop handler was asynchronous, so the core also created its own "Display <item>" macro in the same slot and players often ended up with that one. Players without the "Create Script Macros" permission get a warning instead of a broken macro.
- MP/HP cost buttons (chat card and sheet): no token on the canvas is needed any more. One selected token still pays; with nothing selected, the caster of the card (or the sheet's actor) pays if the user owns it, then the user's own character. Owners update their own MP/HP directly; otherwise the GM applies it through the socket, finding the actor by UUID, so it also works when the GM is on another scene. The target-count (x N), ±1 and cancel buttons on the MP card follow the same actor.

## 2.4.1-v14.14 (unofficial)
- Fix: opening a journal with links to compendium actors (or any document loaded from a locked compendium) showed "You may not update documents in the locked compendium". The empty refresh update done while preparing data is now skipped for documents inside a compendium and for documents the user does not own.

## 2.4.1-v14.13 (unofficial)
- Faction initiative, combat tracker:
  - enemies enter the tracker with their fixed Initiative value (no die to roll), and any enemy still without a value gets it as soon as a PC rolls;
  - the tracker shows a header before each faction ("First: the PCs" / "Then: the enemies") in turn order;
  - the faction order is also enforced after the core turn setup, in case the core does not use the custom comparator.

## 2.4.1-v14.12 (unofficial)
- Simplified Combat battle board (Core Rulebook I p. 128–130, 145–146, 160–164). A scene with the flag `flags.sw25.areas.enabled` is split into three horizontal bands: enemy rearguard (top), front line, PC rearguard (bottom); `enemySide: "bottom"` swaps the rearguards.
  - The combat tracker shows each combatant's area and refreshes when tokens move.
  - Rolls with targets show the target's area in the chat card, plus a warning when the target is out of reach (melee/Touch only in the same area, Range N up to N areas), when [Hawk Eye] is needed to shoot past enemies on the front line, when an Area: Line effect targets your own area, or when a shot into a skirmish may stray without [Targeting]. Warnings never block the roll.

## 2.4.1-v14.11 (unofficial)
- Combat tracker: faction initiative as in the SW2.5 rules (Core Rulebook I p. 105, 121–123, 390), on by default (world setting "Faction initiative").
  - Only the PCs roll; monsters and other enemies use their fixed Initiative value.
  - The best PC result is compared with the highest enemy Initiative value; ties go to the PCs. Double 6 counts as 12, double 1 is an automatic failure. The result is posted in chat.
  - The winning faction is placed first in the turn order and the other faction after it, every round. PCs and friendly tokens form one faction, everyone else the other.
  - Turning the setting off restores the previous behaviour (each combatant in individual order).

## 2.4.1-v14.10 (unofficial)
- Character sheet, Check tab: new "Skill Checks" section listing every named skill check (Core Rulebook I p. 102–113, II p. 38–40, III p. 81–82, Magus Arts, Barbarous Rage) with its Standard Value already calculated. Click to roll.
  - When several classes can be used (e.g. Search: Scout or Ranger), the highest value is used; the tooltip shows the class used, the other options, the time required, notes and the source page.
  - Adventurer Checks (Detect, Jump, Climb, Strength, Swim, Death Check) use Adventurer Level; the Barbarous PC Weakness check appears only for Barbarous races.
  - Checks the character has no class for are listed under "Straight rolls" (Standard Value 0, CR I p. 91). Riding and the mount's Weakness check need the Rider class.
  - Package effects (Technique/Movement/Observation/Knowledge), all-check bonuses and the Initiative/Monster Knowledge effects are applied.
- The automatic Initiative and Monster Knowledge checks no longer roll 2d6+0 when no class was chosen: they use Scout/Tactician + Agility and Sage/Rider + Intelligence.

## 2.4.1-v14.9 (unofficial)
- Monster/NPC sheet (original theme): HP/MP bars no longer overlap the portrait, their numbers are centred, and the Mod inputs are visible.
- Monster abilities: the item roll for check 3 now respects its own "Fix" toggle (it was reading check 2's).

## 2.4.1-v14.8 (unofficial)
- JRPG theme: the Adventurer Level box now matches the stat boxes (brown label band, dark number on parchment) and the number stays inside the box.
- JRPG theme: HP/MP numbers are centred in their bars, in both view and edit mode.

## 2.4.1-v14.7 (unofficial)
- Fix "You may not update documents in the locked compendium" errors: combat feat timing flags are now applied in memory and only saved when they change on an editable document.

## 2.4.1-v14.6 (unofficial)
- JRPG theme: checkbox labels on item sheets use the condensed font so they no longer get cut off.

## 2.4.1-v14.5 (unofficial)
- Fix Active Effects not applying on Foundry v14: SW25Actor.prepareBaseData() now calls super, so v14 can reset its effect application phases.

## 2.4.1-v14.4 (unofficial)
- English ability abbreviations capitalised (Dex, Agi, Str, Vit, Int, Spi).

## 2.4.1-v14.3 (unofficial)
- New optional JRPG sheet theme (client setting "JRPG sheet theme", on by default) for character, monster, NPC and item sheets. CSS only: no template, field or label changes. Turn it off in Configure Settings to get the original look back.
- Bundled OFL fonts (Silkscreen, Pixelify Sans, Oswald) in fonts/jrpg.

## 2.4.1-v14.2 (unofficial community patch)
- Re-add the {{#select}} Handlebars helper removed in Foundry v14 (fixes the character sheet not opening)

## 2.4.1-v14.1 (unofficial community patch)
- Foundry VTT v14 compatibility attempt (minimum v13)
- Replaced global aliases deprecated in v13 with namespaced APIs (renderTemplate, loadTemplates, ActorSheet, ItemSheet, Actors, Items, DocumentSheetConfig, ActiveEffectConfig, Dialog)
- renderChatMessage -> renderChatMessageHTML
- Removed APIs retired in v14 (CONFIG.ActiveEffect.legacyTransferral, global mergeObject/getProperty/setProperty, Roll#evaluate({async}))
- Manifest/download point to the belliogiovanni-crypto fork releases

## 2.4.1
- Korean support  by [CC8788](https://github.com/CC8788)

## 2.4.0
- ビブリオマンサー対応  by [keyslock](https://github.com/keyslock)  from [#50](https://github.com/jeannjeann/sw25-fvtt/pull/50)
- UXアップデート  by [keyslock](https://github.com/keyslock)  from [#50](https://github.com/jeannjeann/sw25-fvtt/pull/50)

## 2.3.2
- loot count bug fix & daemon cancel Mp add  by [keyslock](https://github.com/keyslock)  from [#49](https://github.com/jeannjeann/sw25-fvtt/pull/49)

## 2.3.1
- UXアップデート  by [keyslock](https://github.com/keyslock)  from [#48](https://github.com/jeannjeann/sw25-fvtt/pull/48)
- Bug fix  by [keyslock](https://github.com/keyslock)  from [#48](https://github.com/jeannjeann/sw25-fvtt/pull/48)

## 2.3.0
- UXアップデート  by [keyslock](https://github.com/keyslock)  from [#47](https://github.com/jeannjeann/sw25-fvtt/pull/47)

## 2.2.2
- bug fix

## 2.2.1
- English localize update  by [kuouvadis](https://github.com/kuouvadis)  from [#44](https://github.com/jeannjeann/sw25-fvtt/pull/44)
- bug fix  by [keyslock](https://github.com/keyslock)  from [#45](https://github.com/jeannjeann/sw25-fvtt/pull/45)

## 2.2.0
- UXアップデート  by [keyslock](https://github.com/keyslock)  from [#42](https://github.com/jeannjeann/sw25-fvtt/pull/42)
- 複数の機能追加  by [keyslock](https://github.com/keyslock)  from [#42](https://github.com/jeannjeann/sw25-fvtt/pull/42)
- 各アイテムデータ構造変更  by [keyslock](https://github.com/keyslock)  from [#42](https://github.com/jeannjeann/sw25-fvtt/pull/42)
- bug fix  by [keyslock](https://github.com/keyslock)  from [#42](https://github.com/jeannjeann/sw25-fvtt/pull/42)

**！注意！**  アイテムデータの変更が行われており、自動または手動でのデータ変換をできるようにしています。しかし、データ破損の可能性もあるため、ワールドデータや辞典データはバックアップを行ってから導入してください。

## 2.1.5
- bug fix

## 2.1.4
- bug fix

## 2.1.3
- bug fix

## 2.1.2
- bug fix

## 2.1.1
- bug fix  by [keyslock](https://github.com/keyslock)  from [#40](https://github.com/jeannjeann/sw25-fvtt/pull/40)

## 2.1.0
- v13一部対応  by [Ryotai](https://github.com/ryotai-trpg)  from [#38](https://github.com/jeannjeann/sw25-fvtt/pull/38)
- bug fix

## 2.0.0  Rquire Foundry VTT ver.12 or newer
- v12互換性向上  by [Ryotai](https://github.com/ryotai-trpg)  from [#35](https://github.com/jeannjeann/sw25-fvtt/pull/35)
- v11非互換
- bug fix

## 1.4.1
- UX修正  by [keyslock](https://github.com/keyslock)  from [#37](https://github.com/jeannjeann/sw25-fvtt/pull/37)
- bug fix  by [keyslock](https://github.com/keyslock)  from [#37](https://github.com/jeannjeann/sw25-fvtt/pull/37)
- bug fix

## 1.4.0
- 複数のUX修正  by [keyslock](https://github.com/keyslock)  from [#34](https://github.com/jeannjeann/sw25-fvtt/pull/34)
- 複数のアイテムの仕様変更  by [keyslock](https://github.com/keyslock)  from [#34](https://github.com/jeannjeann/sw25-fvtt/pull/34)
- bug fix  by [keyslock](https://github.com/keyslock)  from [#34](https://github.com/jeannjeann/sw25-fvtt/pull/34)

## 1.3.0
- 複数のUX修正  by [keyslock](https://github.com/keyslock)  from [#33](https://github.com/jeannjeann/sw25-fvtt/pull/33)

## 1.2.1
- ローカライズ修正  by [Ryotai](https://github.com/ryotai-trpg)

## 1.2.0
- アイテムのデフォルトアイコンを設定  by [Ryotai](https://github.com/ryotai-trpg)
- MP消費のキャンセル機能追加  by [keyslock](https://github.com/keyslock)
- 適用時のチャット表示変更  by [keyslock](https://github.com/keyslock)
- 「種族特徴」アイテムに詳細を追加  by [keyslock](https://github.com/keyslock)
- HPとMPが上限を越えないように修正  by [keyslock](https://github.com/keyslock)
- 魔物アクターの召還魔神化に対応  by [keyslock](https://github.com/keyslock)
- ターゲット未選択時のダイアログ表示機能を追加  by [keyslock](https://github.com/keyslock)
- ロール結果およびバフを適用後にターゲットを解除するよう挙動を変更
- 同梱マニュアルを削除してリンク先を参照するよう変更
- 同梱サンプルとマクロを削除
- bug and UX fix  by [keyslock](https://github.com/keyslock)
- bug fix  by [Ryotai](https://github.com/ryotai-trpg)
- bug fix

## 1.1.0
- フェロー、魔神行動表に対応
- NPC設定項目追加
- UX fix
- bug fix  by [keyslock](https://github.com/keyslock)
- bug fix

## 1.0.0
- 魔装、蛮族特殊能力、奈落魔法、操気に対応
- UX Fix by [Airamhh](https://github.com/Airamhh)
- bug fix
- β表記を削除

## 0.13.0
- 複数のターゲットへの適用機能を追加
- bug fix

## 0.12.2
- UI fix by [Airamhh](https://github.com/Airamhh)
- bug fix

## 0.12.1
- bug fix

## 0.12.0
- 武器の矢弾消費機能を追加  by [Airamhh](https://github.com/Airamhh)
- bug fix

## 0.11.1
- bug fix

## 0.11.0
- リソースの上限と下限の設定を追加
- NPCに言語の項目を追加
- Polyglotモジュールに対応
- bug fix

## 0.10.6
- bug fix

## 0.10.5
- 適用ボタンのカスタム機能を追加  by [Airamhh](https://github.com/Airamhh)
- bug fix

## 0.10.4
- 判定結果の微調整機能と適用あり時の半減機能を追加  by [keyslock](https://github.com/keyslock)
- バフ・デバフ「魔法行使」「魔法威力」に「すべて」を追加
- bug fix

## 0.10.3
- 魔法リストの折りたたみ機能を追加
- 魔物能力の威力ロールに魔力バフが影響するよう修正
- 能力値バフが命中とダメージに反映されない問題を修正
- bug fix

## 0.10.2
- バフ・デバフ「魔法行使」と「魔法威力」を追加
- バフ・デバフ「特技等」を追加し、「呪歌・終律 / 演奏」「呪歌・終律 / 威力」「賦術」を追加
- 成長ロール機能を調整  by [keyslock](https://github.com/keyslock)
- bug fix

## 0.10.1
- 半減後修正の計算ロジック変更
- バフ・デバフ「戦闘関連」に「武器半減後修正」「魔法半減後修正」を追加
- 技能による判定アイテムのグループ化を追加
- ゆとシートインポートマクロを削除
- update English manual by [kuouvadis](https://github.com/kuouvadis)
- bug fix

## 0.10.0
- ロール要求機能を追加
- 威力ロール結果の微調整機能を追加
- 成長ロール機能を追加  by [keyslock](https://github.com/keyslock)
- バフ参照元を修正  by [keyslock](https://github.com/keyslock)
- マニュアルアップデート
- UI fix
- bug fix

## 0.9.2
- 戦利品ロールに対応
- バフ・デバフの「判定」カテゴリに「戦利品」を追加
- 汎用の「その他の特技」アイテムを追加
- ゆとシートIIインポートマクロ更新  by [keyslock](https://github.com/keyslock)
- マニュアルアップデート
- bug fix

## 0.9.1
- バフ・デバフ「MP軽減」に「すべて」を追加（練技アイテムのMP消費再設定が必要）
- ゆとシートIIインポートマクロ更新  by [keyslock](https://github.com/keyslock)
- マニュアルアップデート
- update English manual by [kuouvadis](https://github.com/kuouvadis)
- bug fix

## 0.9.0
- 薬草、ポーション、修理具における判定と威力ロールの技能、能力値のデフォルト値を設定
- MP消費機能を追加
- バフ・デバフに「MP軽減」を追加（魔法アイテムのMP消費再設定が必要）
- 魔法の属性に「精神効果、毒」を追加
- ゆとシートIIインポートマクロ更新  by [keyslock](https://github.com/keyslock)
  - 複数部位魔物対応
  - 魔物特殊能力対応（β版）
- マニュアルアップデート
- bug fix

## 0.8.1
- Token Action HUDサポート
- バフ・デバフ参照元表示修正
- Add English sample
- bug fix

## 0.8.0
- v12サポート（α版、警告残存）
- Minor bug fix

## 0.7.5
- bug fix (Monster sheet, NPC sheet, Monster effect)

## 0.7.4
- UI fix by [HikariNoTsurugi](https://github.com/HikariNoTsurugi)
- UI minor fix
- bug fix

## 0.7.3
- UI fix by [HikariNoTsurugi](https://github.com/HikariNoTsurugi)

## 0.7.2
- ゆとシートIIインポートマクロ更新
- 武器カテゴリに投擲追加
- 武器と魔法における判定と威力ロールの技能、能力値のデフォルト値を設定
- マニュアルアップデート
- UI fix
- bug fix


## 0.7.1
- バフ・デバフ属性キーに魔法C値修正を追加
- 装備品の装備チェックとバフ・デバフの連動機能追加
- 威力ロール後の操作ボタンにクリティカル有効な半減ボタンを追加
- 威力ロールのクリレイパラメーターにオプション追加（運命変転に対応）
- キャラクターのイニシアチブロールを設定
- ゆとシートIIインポートマクロの機能更新
- マニュアルアップデート
- update English localization by [kuouvadis](https://github.com/kuouvadis)
- update English manual by [kuouvadis](https://github.com/kuouvadis)
- UI fix
- bug fix

## 0.7.0
- UIを一部変更
- ゲーム設定を新設（バフ・デバフ用の設定項目を追加）
- バフ・デバフの属性キーを拡張
- 魔物へのバフ・デバフの適用項目を拡大
- 一部バフの挙動変更（バフ・デバフ属性キーの再設定が必要な項目あり）
- マニュアルアップデート
- bug fix

## 0.6.7
- マニュアルアップデート
- update English localization by [kuouvadis](https://github.com/kuouvadis)
- update English manual by [kuouvadis](https://github.com/kuouvadis)
- bug fix

## 0.6.6
- 威力ロール用チャットコマンドを追加（要「Chat Commander」モジュール）
- マニュアルアップデート

## 0.6.5
- PC作成時にデフォルトの判定アイテムを追加
- 魔物作成時にデフォルトの魔物能力を追加
- コマ設定の初期値を調整
- マニュアルアップデート

## 0.6.4
- ロール結果適用に確定ダメージボタンを追加
- bug fix（魔法データ処理）

## 0.6.3
- バフ・デバフにおいて各能力値のボーナスだけを変化させる属性キーを追加
- 魔物へのバフ・デバフにおいて、一部の属性キー（最大HP、最大MP、防護点、魔法防御、ダメージ軽減）が適用可能に変更
- UI改良（魔物能力一覧に修正値入力欄追加）
- マニュアルアップデート
- bug fix

## 0.6.2
- bug fix（他キャラクターへのロール結果適用とバフ適用のバグフィックス）

## 0.6.1
- update English localization by [kuouvadis](https://github.com/kuouvadis)
- update English manual by [kuouvadis](https://github.com/kuouvadis)

## 0.6.0
- バフ・デバフ機能実装
- マニュアルアップデート
- bug fix（威力ロール計算ロジック他）
- beta version

## 0.5.2
- ゆとシートIIから一部データをインポートするマクロを同梱
- マニュアルアップデート

## 0.5.1
- English localization by [kuouvadis](https://github.com/kuouvadis)
- add English manual by [kuouvadis](https://github.com/kuouvadis)

## 0.5.0
- 汎用威力表に対応
- 威力ロールでの首切り刀対応
- マニュアルアップデート

## 0.4.0
- ロール結果をターゲットアクターに適用する機能を追加
- マニュアルアップデート
- bug fix

## 0.3.0
- キャラクターシートの一覧で、技能、判定、リソース、言語を除くアイテムの名前クリックで説明展開
- キャラクターシートの一覧に編集、削除ボタンがないリストで、説明展開時に各ボタンを表示
- 各アイテムでのアイコンクリック時の選択肢に「すべて」を追加
- 「すべて」選択時に説明と有効にしているロールを行うボタンを表示
- 威力ロール結果のチャット表示部分に「半減」「Cなし」ボタンを追加
- マニュアルアップデート

## 0.2.0
- 限定的権限での表示内容を調整
- 魔物の防護点項目を独立
- サンプルデータの不具合修正
- マニュアルアップデート

## 0.1.0
- first release, alpha version