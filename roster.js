/* The other members of the club: who they are, their rank, how they like to play and what they say at the table.
   How well they play follows from the rank (bots.js). */
(function (root) {
'use strict';

/* Personalities. attack and duel change what they go for; taste: cards they enjoy playing, a nudge between moves that
   are about equally good; pace: how long they think. None of them is stronger than another. */
const STYLE = {
  bold: { name: 'Attacker', text: 'Goes after the others, and most of all whoever is about to win.', attack: 1.45, duel: .8, pace: .9, taste: { 7: 3, 0: 2 }, say: {
    duel: ['You and me. Now.', 'Enough waiting. Duel!'], hit: ['You will get that back.', 'Now I am angry.'], low: ['Nearly there. Try and stop me.', 'Who wants to stand in my way?'], out: ['Next time I hit first.', 'You all ganged up on me!'], won: ['Too easy.', 'That is how you do it.'] } },
  calm: { name: 'Peacemaker', text: 'Stays out of trouble and avoids duels.', attack: .7, duel: -1.4, pace: 1.05, taste: { 5: 3, 6: 1 }, say: {
    duel: ['I would rather not, but here we are.', 'Sorry about this.'], hit: ['Oh well. It is only cards.', 'That is fine. Really.'], low: ['Just a few left. No hard feelings.', 'Almost done here.'], out: ['Good game, everyone.', 'I enjoyed that anyway.'], won: ['Well played, all of you.', 'That went nicely.'] } },
  sly: { name: 'Planner', text: 'Keeps cards that belong together and waits for the right turn.', attack: 1, duel: 0, pace: 1.1, taste: { 6: 2, 0: 1 }, say: {
    duel: ['I have been waiting for this.', 'Right on schedule.'], hit: ['I had planned for that.', 'Hm. New plan.'], low: ['Everything is going to plan.', 'You did not see this coming, did you?'], out: ['One card off. One!', 'I will rethink this.'], won: ['Exactly as I planned.', 'Four moves ago I knew it.'] } },
  duelist: { name: 'Duelist', text: 'Never says no to a duel, and starts them gladly.', attack: 1.1, duel: 1.6, pace: .95, taste: { 11: 4, 8: 1 }, say: {
    duel: ['Three rounds. Good luck.', 'Finally, a real fight.'], hit: ['Say that again in a duel.', 'I have had worse.'], low: ['Anyone brave enough to challenge me?', 'Last chance to stop me.'], out: ['A fair fight. Well done.', 'I want a rematch.'], won: ['Another one for my collection.', 'Who is next?'] } },
  rusher: { name: 'Speedster', text: 'Plays fast and wants the hand empty as soon as possible.', attack: .85, duel: -.2, pace: .6, taste: { 8: 3, 6: 2, 5: 2 }, say: {
    duel: ['Quick one? Quick one.', 'Let us get this over with.'], hit: ['No, no, no! So many cards!', 'That is going to slow me down.'], low: ['Almost out! Go, go, go!', 'Blink and I am gone.'], out: ['Too fast for my own good.', 'Again! Start another one!'], won: ['Done! What took you so long?', 'New record!'] } },
  thinker: { name: 'Thinker', text: 'Takes their time and counts every card on the table.', attack: 1, duel: -.3, pace: 1.45, taste: { 9: 2, 4: 2 }, say: {
    duel: ['By my count, this should work.', 'The numbers are on my side.'], hit: ['Interesting. I did not expect that.', 'That changes the odds.'], low: ['Let me see. Yes, this will do.', 'Two turns, if I counted right.'], out: ['So that was the mistake.', 'I will remember that one.'], won: ['As calculated.', 'It was the only logical result.'] } },
  gambler: { name: 'Gambler', text: 'Trusts their luck and likes it when anything can happen.', attack: 1.05, duel: .5, pace: .85, taste: { 9: 4, 2: 2, 11: 1 }, say: {
    duel: ['Heads or tails? Duel!', 'I feel lucky today.'], hit: ['Easy come, easy go.', 'More cards, more chances!'], low: ['I would bet on me now.', 'Luck is with me tonight.'], out: ['You win some, you lose some.', 'Double or nothing?'], won: ['Jackpot!', 'I knew this was my day.'] } },
  trickster: { name: 'Trickster', text: 'Swaps, turns and changes things until nobody knows what is going on.', attack: 1.1, duel: .1, pace: .9, taste: { 2: 4, 1: 3, 10: 3 }, say: {
    duel: ['Surprise!', 'You did not expect that, did you?'], hit: ['Hey, tricks are my job!', 'Who wants to swap?'], low: ['Now watch closely.', 'Nothing up my sleeve.'], out: ['Ah. The trick was on me.', 'I will get you for that.'], won: ['Ta-da!', 'And you never saw how.'] } },
};

/* Name, rank from 0 (Wood) to 8 (Conqueror), division from 0 (IV) to 3 (I), personality, portrait, a few words about them.
   A portrait without a colour turns gold from Silver up. */
const ROSTER = [
  // Wood
  ['Nova', 0, 2, 'sly', 'rogue', 'Has a plan for every card. Most of them do not work yet.'],
  ['Juno', 0, 3, 'bold', 'laureate', 'Learned the 7 first and has played little else since.'],
  ['Silas', 0, 0, 'calm', 'inventor', 'Came for the coffee and stayed for the cards.'],
  ['Odette', 0, 1, 'sly', 'sage', 'Writes down every game in a small green book.'],
  ['Pip', 0, 0, 'rusher', 'archer', 'Plays before reading the card. Reads it afterwards.'],
  ['Tilda', 0, 2, 'gambler', 'king', 'Has lost every bet so far, and is sure the next one will turn it around.'],
  ['Oskar', 0, 1, 'duelist', 'warrior', 'Has never won a duel. Has never turned one down.'],
  ['Wren', 0, 3, 'trickster', 'knight', 'Swaps hands just to see the look on your face.'],
  // Bronze
  ['Atlas', 1, 2, 'bold', 'king', 'Carries the whole table, or so they say.'],
  ['Vega', 1, 1, 'calm', 'archer', 'Always wishes you luck, and means it.'],
  ['Caspian', 1, 3, 'sly', 'knight', 'Saves their best cards for so long that the game ends first.'],
  ['Noor', 1, 0, 'calm', 'warrior', 'Plays one game every evening, with tea.'],
  ['Hugo', 1, 1, 'thinker', 'inventor', 'Counts the cards out loud and hopes nobody listens.'],
  ['Maeve', 1, 3, 'bold', 'rogue', 'Remembers who gave them that first 7, and still has not forgiven it.'],
  ['Tobias', 1, 0, 'gambler', 'sage', 'Picks the pile by flipping a coin.'],
  ['Sunniva', 1, 2, 'rusher', 'laureate', 'Has a bus to catch. Always.'],
  ['Rafe', 1, 1, 'trickster', 'archer', 'Reversed the direction five times in one game, and lost it.'],
  // Silver
  ['Lyra', 2, 1, 'sly', 'rogue', 'Keeps three 6s and waits for the fourth.'],
  ['Orion', 2, 2, 'bold', 'laureate', 'Hunts whoever holds the fewest cards.'],
  ['Bastien', 2, 0, 'calm', 'inventor', 'Repairs clocks, and is never in a hurry.'],
  ['Ines', 2, 3, 'bold', 'sage', 'Friendly right up to the moment the cards are dealt.'],
  ['Nikolai', 2, 1, 'duelist', 'king-ruby', 'Keeps a list of everyone they still owe a duel.'],
  ['Esme', 2, 2, 'thinker', 'archer-sapphire', 'Solves chess problems between turns.'],
  ['Jasper', 2, 0, 'gambler', 'knight', 'Won a whole evening on nothing but 9s. Has tried to repeat it ever since.'],
  ['Linnea', 2, 3, 'calm', 'warrior-sapphire', 'Grows roses. Has the patience for it.'],
  ['Corvin', 2, 1, 'trickster', 'rogue-ruby', 'Used to do card tricks. Still does, some say.'],
  // Gold
  ['Mirelle', 3, 2, 'calm', 'king', 'Settles every quarrel at the table except their own.'],
  ['Cassian', 3, 0, 'sly', 'archer', 'Says nothing, sees everything.'],
  ['Marlowe', 3, 3, 'bold', 'knight', 'Thinks defence is something other people do.'],
  ['Zadie', 3, 1, 'sly', 'warrior', 'Smiles just before you lose.'],
  ['Astrid', 3, 2, 'duelist', 'warrior-ruby', 'Asks for a duel the way others ask for the salt.'],
  ['Felix', 3, 1, 'gambler', 'inventor-ruby', 'Nine lives, and has used about six.'],
  ['Imani', 3, 3, 'thinker', 'sage-sapphire', 'Knows what you drew. Knows what you will do about it.'],
  ['Soren', 3, 0, 'rusher', 'archer-ruby', 'The fastest hands in Gold. Not always the wisest.'],
  ['Beatrix', 3, 2, 'trickster', 'laureate-sapphire', 'Gives you their worst cards with the kindest smile.'],
  // Emerald
  ['Isolde', 4, 2, 'calm', 'rogue', 'Has not raised their voice at a table in ten years.'],
  ['Dorian', 4, 1, 'sly', 'laureate', 'Collects old card backs and new victories.'],
  ['Leopold', 4, 0, 'bold', 'inventor', 'Built their own card table, and dislikes losing at it.'],
  ['Vesper', 4, 3, 'sly', 'sage', 'Only plays after dark.'],
  ['Rowan', 4, 1, 'thinker', 'archer', 'Waits a long time. Misses very little.'],
  ['Kaia', 4, 2, 'rusher', 'warrior-ruby', 'Runs in the morning, and through your defence in the evening.'],
  ['Emeric', 4, 3, 'duelist', 'knight-sapphire', 'Bows before every duel, and after most of them.'],
  ['Sabine', 4, 0, 'gambler', 'king-sapphire', 'Knows the odds exactly and ignores them.'],
  ['Idris', 4, 2, 'trickster', 'sage-ruby', 'Will take your hand and thank you for it.'],
  // Diamond
  ['Selene', 5, 2, 'calm', 'king', 'Wins so quietly that people keep on playing.'],
  ['Magnus', 5, 0, 'bold', 'archer', 'Four 0s in one game, twice. Mentions it often.'],
  ['August', 5, 3, 'sly', 'knight', 'Has your next three turns worked out.'],
  ['Delphine', 5, 1, 'bold', 'warrior', 'Never lets anybody play their last card in peace.'],
  ['Ingrid', 5, 1, 'thinker', 'laureate', 'Teaches mathematics. Do not play cards with the teacher.'],
  ['Callum', 5, 2, 'rusher', 'rogue-sapphire', 'Has thrown the card before you have seen it.'],
  ['Yara', 5, 0, 'trickster', 'inventor-sapphire', 'Whatever pile you were waiting for, it is the other one now.'],
  ['Percival', 5, 3, 'duelist', 'knight-ruby', 'Took up cards when swords went out of fashion.'],
  // Elite
  ['Freya', 6, 2, 'bold', 'rogue', 'Leads from the first card and seldom looks back.'],
  ['Viktor', 6, 1, 'calm', 'laureate', 'Has all the time in the world, and wins with it.'],
  ['Raphael', 6, 3, 'sly', 'inventor', 'Wrote a book about the 4. It sold well.'],
  ['Colette', 6, 0, 'calm', 'sage', 'You forget they are there until they are out of cards.'],
  ['Sigrid', 6, 2, 'duelist', 'warrior-sapphire', 'Forty duels in a row. Then somebody turned off the lights.'],
  ['Matteo', 6, 0, 'gambler', 'king-ruby', 'Lucky, says Matteo. Too lucky, says everyone else.'],
  ['Anouk', 6, 1, 'trickster', 'archer-sapphire', 'Leaves every table more confused than they found it.'],
  ['Darius', 6, 3, 'thinker', 'knight', 'Has not been surprised by a card since last winter.'],
  // High Elite
  ['Octavia', 7, 2, 'sly', 'king', 'Runs the club. Sets the table. Usually wins at it.'],
  ['Lucian', 7, 0, 'calm', 'archer', 'Has never started a duel, and has won most of them.'],
  ['Anton', 7, 3, 'bold', 'knight', 'If you hold one card, they have a 7 for you.'],
  ['Thalia', 7, 1, 'sly', 'warrior', 'Lets you think you are ahead.'],
  ['Valeria', 7, 2, 'duelist', 'laureate-ruby', 'Undefeated on Thursdays.'],
  ['Leif', 7, 1, 'rusher', 'inventor-ruby', 'Shortest game: forty-one seconds.'],
  ['Ophelia', 7, 3, 'thinker', 'sage-sapphire', 'Remembers every card from every final since the first.'],
  ['Konrad', 7, 0, 'gambler', 'rogue-ruby', 'Bet their own title on a 9 once. Still has it.'],
  // Conqueror
  ['Seraphine', 8, 3, 'sly', 'rogue', 'The name at the top of the board, and it has been there for a while.'],
  ['Ragnar', 8, 2, 'bold', 'laureate', 'Three championships, all of them loud.'],
  ['Evander', 8, 2, 'calm', 'inventor', 'Calm, polite and very nearly unbeatable.'],
  ['Celeste', 8, 1, 'sly', 'sage', 'Knows how the game ends. Lets you find out.'],
  ['Aurelia', 8, 3, 'thinker', 'king', 'Took a full minute over one card in the final. It was the right one.'],
  ['Halvard', 8, 0, 'duelist', 'warrior-ruby', 'Old champion. Still accepts every challenge.'],
  ['Zephyr', 8, 1, 'rusher', 'archer-sapphire', 'Gone before you have sorted your hand.'],
  ['Morwenna', 8, 0, 'trickster', 'knight-sapphire', 'Nobody has ever left their table with the hand they were dealt.'],
].map(([name, tier, div, style, photo, about]) => ({ name, tier, div, style, photo, about }));
/* The titles they wear, some of the same ones that you can earn or find: by personality, for the lower, the middle and the highest ranks. */
const WORN = {
  bold: ['The Initiate', 'Unbreakable', 'The Conqueror'], calm: ['The Initiate', 'The Architect', 'The Eternal'], sly: ['The Phantom', 'Tactician', 'Mastermind'], duelist: ['Champion', 'Unbreakable', 'Dominius'],
  rusher: ['The Initiate', 'Fortune\u2019s Favourite', 'Ascendant'], thinker: ['The Architect', 'Tactician', 'Master of Trinity'], gambler: ['High Roller', 'The Gambler', 'Necrosis'], trickster: ['The Phantom', 'Night Sovereign', 'Kingmaker'],
};
for (const b of ROSTER) b.title = WORN[b.style][Math.floor(b.tier / 3)];
const BY_NAME = new Map(ROSTER.map(b => [b.name, b]));

const api = { ROSTER, STYLE, person: name => BY_NAME.get(name) || null };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
else root.TrinityRoster = api;
})(typeof self !== 'undefined' ? self : this);
