// The Keeper's riddles, written by hand: for each island an easy one, a tricky one and a hard one,
// each with the relation that fixes its square (see rlib.mjs).
export const ALL = {
  1: [
    ['step giant snake@E,E,1', 'The giant snake is looking due east. Dig on the square right in front of its head.'],
    ['slide flamingo,S', 'The flamingo walks due south until the longship is in its way. Dig where it stops.'],
    ['cross traffic light,crate', 'One thing here tells you when to stop and when to go. Dig due south of it, level with the crate.'],
  ],
  2: [
    ['open rainbow', 'Dig on the bare ground under the rainbow.'],
    ['step milk churn,S,#door', 'Count the doors. Walk that many squares due south from the milk churn and dig.'],
    ['across great stone ring,S', 'Walk due south from the great stone ring to the water. Swim on and dig on the first dry square.'],
  ],
  3: [
    ['move dinosaur tracks@S,1,1', 'The dinosaur was walking to the south east. Dig where its next footprint would be.'],
    ['slide chess rook,N', 'The chess rook slides due north until the armchair stops it. Dig on the last square it reaches.'],
    ['mid palm tree,sarcophagus', 'Dig exactly halfway between the palm tree and the stone coffin.'],
  ],
  4: [
    ['step hedge maze,S,1', 'The way into the hedge maze is in the middle of its south side. Dig one square outside it.'],
    ['knight chess knight,water pump', 'The chess knight makes one move and lands as near the water pump as it can. Dig there.'],
    ['move ruined wall@W,1,-1', 'Stand in the corner of the ruined wall, with wall to your south and to your west. Dig there.'],
  ],
  5: [
    ['open great stone ring', 'Dig in the middle of the great stone ring.'],
    ['step weather vane,N,#tent', 'Count the tents. Walk that many squares due north from the weather vane and dig.'],
    ['ext gong,weather vane', 'The weather vane is exactly halfway between the gong and what I buried.'],
  ],
  6: [
    ['sea giant tortoise@W,W', 'The giant tortoise plods due west until the water stops it. Dig on the last dry square.'],
    ['slide telescope,E', 'The telescope looks due east. Dig on the last empty square before the life ring.'],
    ['cross sandcastle,telescope', 'Carry the sandcastle due north until the telescope is level with you. Dig there.'],
  ],
  7: [
    ['step tractor@W,W,1', 'The tractor faces due west. Dig on the square right in front of it.'],
    ['step dog,S,#door', 'Count the doors. The dog walks that many squares due south. Dig where it stops.'],
    ['cross duck,hen', 'Two birds live here. Dig due north of the one that quacks, level with the one that clucks.'],
  ],
  8: [
    ['mid brazier,golden idol', 'The golden idol is due west of the brazier. Dig exactly halfway between them.'],
    ['knight chess knight,rune stone', 'The chess knight makes one move and lands as near the rune stone as it can. Dig there.'],
    ['cross brazier,pumpkin', 'One thing here is on fire. Dig due south of it, level with the pumpkin.'],
  ],
  9: [
    ['step great pyramid,S,1', 'The great pyramid has one door. Dig on its doorstep, one square due south of it.'],
    ['slide robot,W', 'The robot rolls due west until the armchair is in its way. Dig where it stops.'],
    ['ext piano,phone box', 'Stand at the phone box with the piano right behind you. Walk straight on, just as far again.'],
  ],
  10: [
    ['step sphinx@W,W,3', 'The sphinx looks due west. Dig three squares in front of its paws.'],
    ['step apple tree,N,#flag', 'Count the flags. Walk that many squares due north from the apple tree and dig.'],
    ['cross obelisk,jetty', 'One thing here is a needle of stone. Dig due north of it, level with the jetty.'],
  ],
  11: [
    ['step boardwalk@W,W,1', 'Walk the boardwalk due west and step off its end. Dig on the first square past it.'],
    ['slide shipwreck,N', 'The crew left the shipwreck and walked due north until the gong stopped them. Dig where they stood.'],
    ['cross birdhouse,lava lamp', 'Dig due south of the birdhouse, level with the lava lamp.'],
  ],
  12: [
    ['open rainbow', 'A pot of gold? No, a cache. Dig right under the rainbow.'],
    ['step paper dragon@W,W,2', 'The paper dragon’s head points due west. Dig two squares in front of it.'],
    ['across catapult,S', 'The catapult threw a stone due south, clean over the water. Dig on the first dry square beyond.'],
  ],
  13: [
    ['mid graves,sword in the stone', 'The sword in the stone is due north of the graves. Dig exactly halfway between them.'],
    ['step geyser,N,#balloon', 'Count the balloons. Walk that many squares due north from the geyser and dig.'],
    ['across crashed plane@N,N', 'The crashed plane points due north. Carry on that way, over the lagoon. Dig on the first dry square.'],
  ],
  14: [
    ['step giraffe,S,2', 'Dig two squares due south of the giraffe’s feet.'],
    ['slide chess rook,E', 'The chess rook slides due east until the giant snake stops it. Dig on the last square it reaches.'],
    ['cross magnet,easel', 'One thing here would pull a nail out of your pocket. Dig due north of it, level with the easel.'],
  ],
  15: [
    ['step aqueduct@E,E,1', 'Water once ran along the aqueduct and off its broken east end. Dig one square past that end.'],
    ['slide dice,S', 'The dice roll due south until the starfish stops them. Dig where they come to rest.'],
    ['cross totem pole,owl', 'Dig due south of the totem pole, where the owl would land if it flew due west.'],
  ],
  16: [
    ['step dinosaur bones@W,W,2', 'Dig two squares in front of the dinosaur’s nose. It is looking due west.'],
    ['slide balloon,N', 'The balloon drifts due north until the dinosaur bones stop it. Dig under where it hangs.'],
    ['mid diving helmet,ship’s wheel', 'One thing here you wear under the sea and one steers a ship. Dig exactly halfway between them.'],
  ],
  17: [
    ['open rainbow', 'The rainbow stands over one empty square. Dig there.'],
    ['slide cart,N', 'Push the cart due north until the hedge maze stops it. Dig under the cart.'],
    ['across kennel,E', 'The dog leaves its kennel due east and swims the river. Dig on the first dry square it reaches.'],
  ],
  18: [
    ['step avenue of poplars@S,S,2', 'Walk down the avenue of poplars due south and keep going. Dig two squares past the last tree.'],
    ['slide throne,N', 'The king walks due north from his throne until the castle ruin stops him. Dig where he stands.'],
    ['across meteorite,N', 'The meteorite bounced due north, clean over the river. Dig on the first dry square beyond.'],
  ],
  19: [
    ['step whale@W,W,2', 'The whale is facing due west. Dig two squares in front of its nose.'],
    ['slide goat,W', 'The goat trots due west until the brazier is in its way. Dig where it stops.'],
    ['cross phone box,television', 'One thing here you call from and one you watch. Dig due north of the first, level with the second.'],
  ],
  20: [
    ['mid deckchair,geyser', 'The geyser is due south of the deckchair. Dig exactly halfway between them.'],
    ['move dinosaur tracks@S,1,1', 'Three dinosaur tracks run to the south east. Dig where the fourth would be.'],
    ['cross kennel,birdhouse', 'One home here is for a dog and one is for birds. Dig due north of the first, level with the second.'],
  ],
  21: [
    ['sea campfire,N', 'Smoke drifts due north from the campfire to the shore. Dig on the last square before the sea.'],
    ['slide carousel horse,E', 'The carousel horse gallops due east until the life ring stops it. Dig where it pulls up.'],
    ['across giraffe,E', 'The giraffe wades due east across the water. Dig on the first dry square it reaches.'],
  ],
  22: [
    ['open great stone ring', 'The great stone ring has one empty square in its middle. Dig there.'],
    ['slide fox,S', 'The fox runs due south and stops just short of the signpost. Dig where it stops.'],
    ['across statue,E', 'The statue stares due east across the frozen river. Dig on the first square on the far bank.'],
  ],
  23: [
    ['step crashed plane@N,N,2', 'The crashed plane’s nose points due north. Dig two squares in front of it.'],
    ['move ruined wall@W,1,-1', 'The ruined wall makes a corner. Stand inside it, touching both arms of the wall, and dig.'],
    ['mid golden idol,gong', 'One thing here is made of gold and one rings when you hit it. Dig exactly halfway between them.'],
  ],
  24: [
    ['mid skull rock,submarine', 'Dig exactly halfway between the skull rock and the submarine.'],
    ['step robot,S,#door', 'Count the doors. The robot walks that many squares due south. Dig where it stops.'],
    ['cross bathtub,cake', 'Dig due south of the bathtub, level with the cake.'],
  ],
  25: [
    ['slide anvil,W', 'Push the anvil due west until it bumps into the crocodile. Dig under the anvil.'],
    ['knight chess knight,rabbit', 'The chess knight makes one move and lands as near the rabbit as it can. Dig there.'],
    ['step barrels,E,#bridge', 'Count the bridges. Walk that many squares due east from the barrels and dig.'],
  ],
  26: [
    ['sea surfboard,N', 'Carry the surfboard due north to the sea. Dig on the last square of land.'],
    ['step cabbages,S,#rowboat', 'Count the rowboats. Walk that many squares due south from the cabbages and dig.'],
    ['cross cannon,duck', 'Dig due north of the cannon, level with the duck.'],
  ],
  27: [
    ['mid dog,old well', 'The old well is due east of the dog. Dig exactly halfway between them.'],
    ['slide postbox,N', 'The postman walks due north from the postbox until the barn stops him. Dig where he stands.'],
    ['across fox,E', 'The fox swims due east to the next islet. Dig on the first dry square it reaches.'],
  ],
  28: [
    ['sea sundial,E', 'The sundial’s shadow points due east. Follow it to the shore and dig on the last square of land.'],
    ['step campfire,E,#tent', 'Count the tents. Walk that many squares due east from the campfire and dig.'],
    ['cross goat,ammonite', 'The goat walks due south until the ammonite is level with it. Dig there.'],
  ],
  29: [
    ['open great stone ring', 'Stones stand in a ring with one square of grass in the middle. Dig there.'],
    ['slide chess rook,W', 'The chess rook slides due west until the traffic light stops it. Dig on the last square it reaches.'],
    ['step traffic light,E,#bridge', 'Count the bridges. Walk that many squares due east from the traffic light and dig.'],
  ],
  30: [
    ['sea deckchair,S', 'Walk due south from the deckchair until the land ends. Dig on the last square.'],
    ['move ruined wall@W,1,-1', 'Stand inside the corner of the ruined wall, with wall due south and due west of you. Dig there.'],
    ['step pumpkin,W,#door', 'Count the doors. Roll the pumpkin that many squares due west and dig under it.'],
  ],
  31: [
    ['mid bell,throne', 'The throne is due west of the bell. Dig exactly halfway between them.'],
    ['step brazier,S,#flag', 'Count the flags. Walk that many squares due south from the brazier and dig.'],
    ['across throne,N', 'The king leaves his throne due north and swims the lagoon. Dig on the first dry square.'],
  ],
  32: [
    ['open rainbow', 'Dig on the one square the rainbow arches over.'],
    ['slide snowman,N', 'The snowman slides due north until the windmill stops it. Dig where it comes to rest.'],
    ['across scarecrow,S', 'The scarecrow walks due south to the strait and swims across. Dig on the first dry square.'],
  ],
};
