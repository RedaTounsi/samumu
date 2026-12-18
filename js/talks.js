// Dialogues de Lila (l'interview, puis l'anecdote payée 100 balles)
// et d'Auriane (la photo souvenir, payante).

import * as ui from './ui.js';
import { sfx } from './audio.js';
import { save, persist, bodycount, allDone } from './storage.js';
import { NPCS, LILA, AURIANE, MONEY_LABEL } from './content.js';
import { unlockTrophy } from './trophies.js';
import { showHaremPhoto } from './photo.js';

const say = (who, lines) => ui.dialogue(lines.map((text) => ({ who, text })));

// ---------- Lila ----------

async function interview(lila) {
  await say(lila, [LILA.happy]);
  const answers = [];
  for (const question of LILA.questions) {
    const answer = await ui.askText({ who: lila, text: question.text, placeholder: question.placeholder, maxLength: 60 });
    answers.push(answer.trim());
  }
  await say(lila, [LILA.summary(...answers), LILA.thinking, ...LILA.verdict]);
  save.lilaInterviewed = true;
  persist();
}

async function tellAnecdote(lila) {
  await say(lila, [LILA.anecdoteAsk]);
  await ui.dialogue([{ who: '', text: LILA.anecdoteTold }]);
  await say(lila, LILA.anecdoteReaction);
  // L'animation de la caisse se joue sur la carte (hub), après le dialogue
  save.money += 100;
  save.lilaPaid = true;
  persist();
  unlockTrophy('anecdote');
}

export async function talkToLila() {
  const lila = NPCS.b.name;
  if (save.lilaPaid) return say(lila, [LILA.hello, LILA.afterPaid]);

  if (!save.lilaInterviewed) {
    const choice = await ui.dialogue(
      [LILA.hello, ...LILA.pitch, LILA.ask].map((text) => ({ who: lila, text })),
      [
        { label: LILA.no, value: false },
        { label: LILA.yes, value: true, primary: true },
      ],
    );
    if (!choice) return say(lila, [LILA.refused]);
    await interview(lila);
    return;
  }

  // Déjà interviewé : la rebelote dans la chapelle, ça, c'est croustillant
  if (save.secondStain) {
    await say(lila, [LILA.hello]);
    await tellAnecdote(lila);
    return;
  }
  await say(lila, [LILA.hello, ...LILA.waiting]);
}

// ---------- Auriane ----------

async function offerPhoto(auriane) {
  await say(auriane, [...AURIANE.done, ...AURIANE.price.slice(0, -1)]);
  const lastPrice = AURIANE.price[AURIANE.price.length - 1];
  if (save.money < 100) {
    await say(auriane, [lastPrice, AURIANE.noMoney]);
    return;
  }
  const pay = await ui.dialogue([{ who: auriane, text: lastPrice }], [
    { label: AURIANE.later, value: false },
    { label: AURIANE.pay, value: true, primary: true },
  ]);
  if (!pay) {
    await say(auriane, [AURIANE.waitLater]);
    return;
  }
  const moneyBefore = save.money;
  save.money -= 100;
  save.photoTaken = true;
  persist();
  await ui.spendMoney(moneyBefore, save.money, MONEY_LABEL); // ka-ching
  await say(auriane, [AURIANE.shoot]);
  sfx.clank(); // le déclic
  unlockTrophy('harem');
  await showHaremPhoto();
}

export async function talkToAuriane() {
  const auriane = NPCS.c.name;
  if (save.photoTaken) return say(auriane, [AURIANE.hello, AURIANE.afterPhoto]);

  if (!save.aurianeMet) {
    save.aurianeMet = true;
    persist();
    await say(auriane, [AURIANE.hello, ...AURIANE.first]);
    if (!allDone()) return;
  }
  if (allDone()) {
    await offerPhoto(auriane);
    return;
  }
  const count = bodycount();
  await say(auriane, [AURIANE.hello, count ? AURIANE.progress(count) : AURIANE.none]);
}
