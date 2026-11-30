// The Keeper's islands, as they are written: for each island of the bank, the scene set on
// it by hand (SCENES) and three riddles in order (easy, tricky, hard), each with the square
// its cache is buried on (DRAFT). `node --experimental-strip-types --no-warnings
// scripts/bank.mjs build` checks all of it and writes src/shared/bank.ts.
//
// What a riddle is here:
//  - A riddle, not directions. It never tells the player what to do with the map ("walk",
//    "count", "due south of"). It says something true and strange about a thing, or about
//    what happened in the scene, and the player works out what is meant. Good ones turn on
//    a contrast ("I have a neck and no head"), misdirect toward another thing on the same
//    chart, and are fair: once solved, every word fits and nothing else on the island does.
//  - No puns on a word's sound, no jokes for answers, and nothing that needs a story from
//    outside the island, except what everybody knows (three little pigs, a countdown).
//    Only old tales and sayings nobody owns: no character, brand or title that belongs to
//    somebody (Reddit's rules for apps forbid it).
//  - Easy and tricky: the answer is one thing on the chart, the only one of its kind there,
//    and the cache is buried under it. Easy has one reading. Tricky has a wrong one too:
//    something else on the chart fits the first half.
//  - Hard: about the island's scene. The scene is a few things set down by hand that tell
//    a small story with a hole in it: a ring with one place empty, three doors of which
//    one tells the truth, a row of names. What is written on a thing can be read by
//    tapping it. The cache is in the hole (open ground) or under the thing the story
//    singles out. No two islands have the same scene.
//  - No two riddles alike: no sentence, ending or turn of phrase is used twice, and no kind
//    of thing is the answer on two islands.
//  - Nothing still under the fog may change an answer once it is uncovered.
//  - Never a colon, a semicolon or a dash. No more than 130 letters, and no more than 70
//    written on a thing.
//  - Every set is given to a blind judge (a fresh agent with each island as a player sees
//    it, the riddles shuffled and unlabelled, no answers) who solves each one, rates it 1
//    to 5 and reports any clue that fits two things. The island for the judge has to be
//    built from the bank (siteOf), not grown again.
//
// SCENES: island number to [square, kind, { says, west }]. Squares are written A1 to AM40.
export const SCENES = {
  1: [['AE16', 'camp'], ['AE14', 'tent'], ['AG16', 'tent'], ['AE18', 'tent']],
  2: [['Q16', 'tablet', { says: 'From this stone: barrel, barrel, cross, barrel.' }], ['S16', 'barrels'], ['T16', 'barrels'], ['U16', 'barrels'], ['V16', 'barrels']],
  3: [['N28', 'door', { says: 'It is under me.' }], ['Q28', 'door', { says: 'It is not under the door to the west of me.' }], ['S28', 'door', { says: 'It is not under me.' }]],
  4: [['R27', 'drum'], ['V27', 'gong'], ['R31', 'organ'], ['V31', 'gramophone']],
  5: [['AD18', 'headstone', { says: 'Olaf. 1702 to 1742.' }], ['AD20', 'headstone', { says: 'Bjorn. 1733 to 1742.' }], ['AD22', 'headstone', { says: 'Sigrid. 1671 to 1742.' }]],
  6: [['R20', 'crate', { says: 'It is under the pot' }], ['T20', 'crate', { says: 'that a witch would stir.' }]],
  7: [['S31', 'churn', { says: '1' }], ['T31', 'churn', { says: '2' }], ['U31', 'churn', { says: '5' }], ['V31', 'churn', { says: '3' }], ['W31', 'churn', { says: '4' }]],
  8: [['R21', 'obelisk']],
  9: [['X14', 'sundial'], ['X13', 'candles'], ['Y14', 'candles'], ['W14', 'candles']],
  10: [['S21', 'arrowsign'], ['Y21', 'arrowsign', { west: true }]],
  11: [['W29', 'fountain'], ['S29', 'starfish'], ['U29', 'barrels'], ['Y29', 'barrels']],
  12: [['X29', 'cow'], ['Y29', 'cow'], ['Z29', 'cow'], ['AA29', 'horse'], ['AB29', 'cow']],
  13: [['R29', 'headstone', { says: 'Ann. She feared the dark.' }], ['T29', 'headstone', { says: 'Will. He feared his wife.' }], ['V29', 'headstone', { says: 'Meg. She feared nothing.' }], ['X29', 'headstone', { says: 'Tom. He feared the sea.' }]],
  14: [['R24', 'mask', { says: 'The one beside me is older than I am.' }], ['T24', 'mask', { says: 'I am not the oldest.' }], ['V24', 'mask', { says: 'I have watched this island longest.' }]],
  15: [['H31', 'table'], ['G31', 'chair'], ['J31', 'chair', { west: true }], ['M33', 'chair']],
  16: [['T18', 'idol'], ['U19', 'shield'], ['V20', 'key']],
  17: [['L30', 'sheep'], ['M30', 'sheep'], ['L31', 'sheep'], ['M31', 'sheep'], ['R32', 'sheep']],
  18: [['Y24', 'mirror'], ['W24', 'statue']],
  19: [['L8', 'door', { says: 'Kitchen' }], ['N8', 'door', { says: 'Cellar' }], ['Q8', 'door', { says: 'Vault' }], ['T8', 'key', { says: 'Kitchen' }]],
  20: [['N31', 'sign', { says: 'North. East. South. West.' }], ['N30', 'net'], ['P31', 'easel'], ['N32', 'shield']],
  21: [['K20', 'well'], ['M20', 'tablet', { says: 'Ten paces from the well toward the midday sun. I only count to five.' }]],
  22: [['L26', 'sled'], ['N26', 'reindeer', { says: 'Donner' }], ['Q26', 'reindeer', { says: 'Cupid' }], ['S26', 'reindeer', { says: 'Blitzen' }]],
  23: [['V22', 'footprints'], ['W22', 'footprints'], ['X22', 'footprints']],
  24: [['R17', 'clock', { says: 'Five minutes slow' }], ['V17', 'clock', { says: 'Ten minutes fast' }], ['T19', 'clock', { says: 'Stopped at noon' }]],
  25: [['K19', 'monkey', { says: 'I see no evil.' }], ['K21', 'monkey', { says: 'I hear no evil.' }], ['K23', 'monkey', { says: '...' }]],
  26: [['L19', 'boat', { says: 'Unsinkable II' }], ['N19', 'boat', { says: 'Hope' }], ['Q19', 'boat', { says: 'Faith' }]],
  27: [['W14', 'hut', { says: 'Built of straw' }], ['Z14', 'hut', { says: 'Built of sticks' }], ['AC14', 'hut', { says: 'Built of bricks' }], ['W15', 'pig'], ['Z15', 'pig'], ['AC15', 'pig']],
  28: [['P16', 'camel', { says: 'Silk' }], ['R16', 'camel', { says: 'Salt' }], ['T16', 'camel', { says: 'Sand' }]],
  29: [['P19', 'bed', { says: 'Too hard' }], ['P21', 'bed', { says: 'Too soft' }], ['P23', 'bed', { says: 'Just right' }]],
  30: [['Q21', 'cannon'], ['S21', 'cannon', { west: true }], ['U21', 'cannon']],
  31: [['Q13', 'bottle', { says: 'Marooned. I saved one thing to keep the sun off. It is under that.' }]],
  32: [['X26', 'cocoa', { says: 'For the yeti' }], ['AB26', 'cocoa', { says: 'For the owl' }], ['Z28', 'cocoa', { says: 'For the one reading this' }]],
};

// WORDS: what is written on things an island already has, by square.
export const WORDS = {
  17: { AC25: 'Dear finder. It is under the one that left the flock.' },
  19: { K34: 'A voice says it is under the door that the dropped key opens.' },
  28: { H23: 'Your treasure, master, is under the basket where a snake is sleeping.' },
  32: { AF31: 'It is under the mug that was poured for the reader.' },
};

export const DRAFT = {
  1: [
    ['G21', 'It repeats whatever you tell it, and it has never meant a word.'],
    ['H35', 'Sailors empty me, fill me with a letter and throw me away, and I travel further than they ever will.'],
    ['AC16', 'Four came to the fire and three brought a roof. The fourth lay on bare ground, as far from the flames as the others. So do I.'],
  ],
  2: [
    ['Z8', 'It turns all day and goes nowhere, and the wind pays for it.'],
    ['X15', 'Born on a cold day, dead on a warm one, and nobody digs it a grave.'],
    ['U16', 'Someone carved a small map of this very row into a stone and marked one place with a cross. The row has not moved.'],
  ],
  3: [
    ['AA20', 'I carry my own water and a hill on my back.'],
    ['AF20', 'It circles and waits. It has never killed anything, and it has never gone hungry.'],
    ['S28', 'Three doors stand in the sand, each with something to say, and only one of them tells the truth. One of them hides me.'],
  ],
  4: [
    ['AB12', 'Everyone counts backwards before I go, and nobody waves me home.'],
    ['N14', 'Stand before me and there are two of you. Walk away and I forget you at once.'],
    ['T29', 'Four made music from the corners of a square and left the middle for a singer who never came. I wait on her mark.'],
  ],
  5: [
    ['G24', 'What is hot in a land of ice, and gone in ten sips?'],
    ['Y17', 'I am only a gap, and dinner comes out of me. The colder it gets, the better I work.'],
    ['AD20', 'The snow keeps three sleepers, and each stone gives its owner’s years. I share a bed with the one who had the fewest.'],
  ],
  6: [
    ['P28', 'The ship stays when I am dropped and leaves when I am lifted.'],
    ['Z31', 'I have never had a thought of my own, and yet every word on the page went through me.'],
    ['S13', 'A message was torn in two and each half was nailed to a crate. Neither half says much alone.'],
  ],
  7: [
    ['R11', 'I lay your breakfast, I cannot swim, and I am never invited to eat it.'],
    ['P14', 'My needle never sews and my horn was never on a bull. Wind me up and the dead will sing.'],
    ['U31', 'The churns were lined up by number, and one has pushed in where it does not belong. It is standing on me.'],
  ],
  8: [
    ['K21', 'Turn me on my head and I begin again. I run out, and I never run away.'],
    ['M8', 'Anyone may pull me. Only one ever will.'],
    ['R20', 'A needle of stone throws its shortest shadow once a day. At that moment the shadow is one step long, and I am at the end of it.'],
  ],
  9: [
    ['AB16', 'Every country in the world is here, and you could carry them all under one arm.'],
    ['AE12', 'Somebody keeps a small winter shut in a box here, in case of hunger.'],
    ['X15', 'A candle burns at twelve, at three and at nine around the sundial. Six o’clock has no flame, and something better.'],
  ],
  10: [
    ['AA28', 'I am full of nothing, and that is why I rise.'],
    ['V21', 'Two arrows point at each other across bare ground, and neither will say what at. I lie exactly where they agree.'],
    ['L19', 'Three things here cross the desert and never touch it. One has wings, one has fire, one needs only belief. I am under the last.'],
  ],
  11: [
    ['T13', 'It has one eye and never sleeps, and every ship is afraid of what lies at its feet.'],
    ['W11', 'When it is full you climb in. When it is empty you climb out.'],
    ['AA29', 'Whatever stands on one side of the fountain has a twin on the other. One twin never arrived. Look where it should be standing.'],
  ],
  12: [
    ['K15', 'A thousand live in me and none pays rent, yet I am full of gold.'],
    ['U11', 'I am beaten every working day with red hot iron on my back, and I never bruise.'],
    ['AA29', 'Five stand in line to be milked, and the farmer will have no luck with one of them. I am under it.'],
  ],
  13: [
    ['V29', 'Every stone in this row confesses what its owner dreaded. One of them had nothing to confess. I keep company with the brave.'],
    ['L17', 'My mouth only gives, and the more you draw from me the lower I sink.'],
    ['N15', 'Of all the winged things here, living, built or folded, only one was carved. It has never left its perch, and I am under it.'],
  ],
  14: [
    ['X24', 'It pulls at things that never asked, and it has no hand to pull with.'],
    ['AE12', 'Something is locked inside me with no key, and one morning it will let itself out.'],
    ['R24', 'Three masks stand in a row and none of them lies. Hear them out. The youngest is sitting on something.'],
  ],
  15: [
    ['AB25', 'It turns its head right round to look at you, and it sees best when you see nothing.'],
    ['M18', 'I sing when I am ready, and I pour from my nose.'],
    ['M33', 'A table laid for three, and only two chairs drawn up to it. The third guest left in a temper and took the chair. I lie under it.'],
  ],
  16: [
    ['U30', 'You spend a third of your life on me and remember almost none of it.'],
    ['R26', 'I take this island’s temperature all day long and I never catch its fever.'],
    ['W21', 'A thief fled the dragon, dropping his loot at every step. Three pieces lie where they fell. I am what he dropped next.'],
  ],
  17: [
    ['AC25', 'It is fed letters all day long and has never read one.'],
    ['AA33', 'It has a tongue and one word, and it only speaks when it is swung.'],
    ['R32', 'A letter about me was posted and never collected. It is still waiting where letters wait, for whoever digs it out.'],
  ],
  18: [
    ['AC11', 'I weep while I work, and my work is to disappear.'],
    ['V29', 'I go to every battle on somebody’s arm, and I never strike a blow.'],
    ['AA24', 'A mirror shows everything twice. The stone figure stands before it and nothing stands behind. I lie where its twin should be.'],
  ],
  19: [
    ['K34', 'Step inside it to talk to someone who is not here.'],
    ['G19', 'On a good night a rabbit lives in me.'],
    ['L8', 'Someone left a message about me in the glass box where voices travel. It only plays for whoever uncovers the box.'],
  ],
  20: [
    ['Z13', 'It stands in a field all year and frightens nothing clever.'],
    ['X9', 'A box made for a king who is never coming out.'],
    ['M31', 'North keeps a net, east an easel, south a shield. West lost its own, though its name began the same way. Something took its place.'],
  ],
  21: [
    ['N25', 'Hit me as hard as you like. All I do is sing.'],
    ['F25', 'A hat for a place with no air.'],
    ['K25', 'A pirate cut his directions into a stone, and an apology. Follow them only as far as the pirate could.'],
  ],
  22: [
    ['Q26', 'The sled has a team of three, each with a name on its collar. Two are named for a storm. I am under the one named for love.'],
    ['AE28', 'I wake when the sun goes down and stand on one leg all night, and I never sleep on the job.'],
    ['S17', 'One of us asks who, all night. One of us gives water only when its arm is worked. I lie halfway from the question to the drink.'],
  ],
  23: [
    ['AF30', 'I stand full of water on an island of fire, and nobody asks me for a drop.'],
    ['Y22', 'Someone took three steps toward the sunrise and left a print for each. The fourth step never came down. I lie where it would have.'],
    ['X16', 'One of us is prayed to and never answers. One of us is a bowl always full of fire. I lie between them, no nearer to either.'],
  ],
  24: [
    ['X22', 'Made to be cut and wished upon.'],
    ['X18', 'I have one arm and no hand. Shake it up and down and I weep.'],
    ['T19', 'One of these clocks is right twice a day, which is more than the other two ever manage. It is also hiding something.'],
  ],
  25: [
    ['K23', 'Two of these monkeys remember their lines. The last should speak no evil, and has forgotten even that. I am under the silent one.'],
    ['AC5', 'I am a bed with no legs. I hold you up by hanging down.'],
    ['J16', 'One of us is all beak and colour. One of us is all air and string. I am buried halfway between the two.'],
  ],
  26: [
    ['AF22', 'A bird in a suit, and it only flies under water.'],
    ['S18', 'I speak once, in thunder, and then I must be fed again.'],
    ['L19', 'Each boat on the sand wears its name. One name admits there was a boat before it. Whichever wears it has a secret under its keel.'],
  ],
  27: [
    ['AC14', 'Each pig built a home and wrote on it what it is made of. A wolf is on his way. I am safe under the only one he cannot blow down.'],
    ['V28', 'It holds all that is left of somebody, and it weighs almost nothing.'],
    ['AF10', 'Plenty of things on this farm have four legs. Only one of them never had a heartbeat. I am under it.'],
  ],
  28: [
    ['H23', 'Rub it the right way and it owes you three.'],
    ['T16', 'Silk, salt and sand cross the desert on three camels. Only a fool pays to carry one of those. I ride under the fool’s camel.'],
    ['V16', 'Rub the lamp and something answers. It has no wishes left to give, only a secret for whoever digs it up.'],
  ],
  29: [
    ['P23', 'Someone has been sleeping in these beds and left her verdict on each. I am under the one she chose.'],
    ['N27', 'My strings are for fingers, and my song has no words.'],
    ['Q17', 'Three things here show you a face. One gives you your own, one gives you strangers. I am under the one whose face has hands.'],
  ],
  30: [
    ['L19', 'I throw water at the sky only to catch it again.'],
    ['S21', 'The cannons guard the shore together, and all but one aim at the sunrise. I lie under the mutineer.'],
    ['AB19', 'One of us sells all day and never eats. One of us burns on a pole to light a feast. I am buried between the shop and the flame.'],
  ],
  31: [
    ['AB31', 'Feed me a coin and I sing someone else’s song.'],
    ['AF19', 'A ship that sinks on purpose.'],
    ['Z7', 'Somebody was marooned here, wrote down where it was and gave the letter to the sea. The sea gave it back. I am what it tells of.'],
  ],
  32: [
    ['AF31', 'Carved out of water, and one warm day will finish it.'],
    ['Q12', 'I am a house with one round door and no stairs. My guests arrive by air and sing for their supper.'],
    ['Z28', 'Somebody carved a figure out of winter and told it a secret. Dig it out and it will give the secret up.'],
  ],
};
