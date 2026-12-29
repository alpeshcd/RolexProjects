import type { CasinoTable } from '../types'
import { LOBBY_PROVIDERS, lobbyProvider } from './tiles'

export interface LobbyGame {
    id: string
    name: string
    provider: string
    // The game types it is listed under (see GAME_TYPES in CasinoLobby)
    types: string[]
    // Missing on a game that is only shown: the casino provider doesn't have it yet
    table?: CasinoTable
}

// mastan99.com's lobby, provider by provider: "@provider", then a line of names
// for each game type. It only fills the page while the casino provider lists a
// handful of tables. The longest lists are cut short.
const LISTED = parse(`
@FANTASY11
others=Fantasy Lobby
@MAC88 LIVE
lightning=Lightning Turbo Auto Roulette|Lightning Andar Bahar|Lightning Dragon Tiger|Lightning Amar Akbar Anthony|Lightning Bollywood Casino|Lightning Instant Super over|LIGHTNING 20-20 TEENPATTI|Lightning Dragon Tiger 2|Lightning Baccarat|Lightning Lucky 5|Lightning Sicbo|Lightning Lucky7|Lightning 20-20 Teenpatti 2
teenpatti=Teenpatti 20-20|Teenpatti One Day|Test Teenpatti|2 Card Teenpatti One day|Muflis TeenPatti One day|INSTANT 2 Cards Teenpatti|Open Teenpatti|Muflis Teenpatti|Instant Teen Patti|20 20 Teenpatti 2|AK47 Teenpatti|Teenpatti Joker 20-20|Joker Teenpatti One Day|Poison Teenpatti 20 20|Unique Teenpatti
baccarat=Baccarat|29 card Baccarat
dragon tiger=Dragon Tiger Lion|1 Day Dragon Tiger|Dragon Tiger|Dragon Tiger 2
sicbo=Sic Bo
lucky7=Lucky 7|Lucky 5
roulette=Roulette|Turbo Auto Roulette|Speed Auto Roulette
poker=Poker 20-20|Poker 1 Day|6 player poker
andarbahar=Andar Bahar|Andar Bahar 50
32cards=32 Cards
others=Amar Akbar Anthony|3 Cards Judgement|Queen Race|Race 20-20|Casino War|Worli Matka|Trio|Bollywood Casino|Dus Ka Dum|One Card 20 20|One Card One Day|Race to 17|Note Number|Center card|High Card|FootBall Studio Dice
lottery=Lottery
cricketwar=Super Over 1 day|5 FIVE CRICKET|Cricket Match 20-20|10-10 CRICKET|Instant Super Over
hi low=High Low
live game show=Dream Wheel
@MAC88 FUN GAMES
others=Crazy Spin|Rooster Knockout|Golden Gems|Money Heist|Moles|Snakes and Ladders|Gemdrop|Prism|Marble Run|Olympus Realms|Lootboxes|Balloon Rush|Dragon Rites|Race Track|Unc Ball|Hand Cricket|Tower Rush|Volt Run|Wicket Blast|Ice Fishing|Rang Racer|Solitaire|Money Heist Expanded Bets|Golden Garuda 1000|Bomb Defuse|Golden Kick|Coin Flip|Fortune Wheel|Jhandi Munda|Pump|Deal Or No Deal|The Voice|Barrel Blast|Card Stopper
aviator=Aviator X|Aviator X2|Jet XT|Sky fall|Aviator|Naughty Button|Crash Man|Plane Crash
mini=Mini Rock Paper Scissors|Mini MAC88 Lobby|Mini Aviator|Mini JetX|Mini Dice|Mini Limbo|Mini Fortune Wheel|Mini Coin Flip|Mini Crash X|Mini Xroulette
crash=Skyward Storm|Patang Baazi|Pushpa|Dhamaka|Roadster|Football X|Crash
fun games=Lankesh
slots=Snakes|Candy Bonanza|Dragon Tower|Diamonds|Dice|Limbo|Plinko|X Roulette|twistx|Rock Paper Scissors|Lucky Tiger Spin|Packs
mines=Lucky Tiger Mines|Mines
hi low=Hilo
blackjack=Blackjack
@MAC88 VIRTUALS
blackjack=Infinite Blackjack|Blackjack Multiplayer A|Blackjack Multiplayer B|Blackjack Multiplayer C|Blackjack Multiplayer D
others=Speed Matka|Goal|Center Card VR|Royal Pictures|Cricket Battle|VR Instant Worli|VR Trio|VR Bollywood Casino|VR Amar Akbar Anthony|Casino Meter VR|VR Queen Race|VR Race T20|VR Worli Matka|High Card VR|VR Ball by Ball
lightning=VR Lightning Sicbo|VR Lightning Roulette
teenpatti=VR Joker Teenpatti Oneday|VR Muflis Teenpatti|VR 20-20 Teenpatti|VR 2 Card TP|VR AK47 Teenpatti
craps=Craps
rummy=Instant Rummy
lucky7=VR Lucky 7|VR Lucky 5|VR Lucky 15
dragon tiger=VR 20-20 DTL|VR Dragon Tiger
32cards=VR 32 Cards
andarbahar=VR Andar Bahar
poker=VR Poker
roulette=VR Auto Roulette
baccarat=VR 29 card baccarat
hi low=VR High low
@COLOR AND CHICKEN GAMES
7 up and 7 down=7 Up and 7 Down 30sec|7 Up and 7 Down 1min
color prediction=WINGO 30sec|WINGO 1min|WINGO 3min|WINGO 5min|5D Lottery 30sec|5D Lottery 1min|5D Lottery 3min|5D Lottery 5min|K3 Lottery 30sec|K3 Lottery 1min|K3 Lottery 3min|K3 Lottery 5min|Color Game 30sec|Color Game 1min|Color Game 3min|Pick3 1min|Pick3 3min|Jalwa Color Game 30sec
chicken games=Chicken Subway|Chicken Road Cross 2|Chicken Road Cross|Chicken X|Uncrossable Rush
@MAC88 LIVE PREDICTION
virtual=TRADE RNG 24×7|Trade88 RNG2
live=BSE STOCK MATKA ... MON - FRI
@MACSEXY
baccarat=Sexy No Commission Baccarat|Sexy Baccarat
teenpatti=Sexy Teenpatti One Day|Sexy Teenpatti 20-20|Sexy 2 Card Teenpatti
lightning=Sexy Lightning Baccarat|Sexy Lightning Dragon Tiger
amar akbar anthony=Sexy Amar Akbar Anthony
dragon tiger=Sexy Dragon Tiger-1|Sexy Dragon tiger 2|Sexy Dragon tiger 3
hi low=Sexy High Low-1|Sexy High Low 2
lucky7=Sexy Lucky 7|Sexy Lucky 7 -2|Sexy Lucky 7 -3
@TURBOGAMES
crash=Chicken Route|Crash X|Hamsta|Towers|Fury Stairs|Turbo Plinko|Fruit Towers|Donny King|PumpedX|Cricket Boom|Balloon Doggo|Vortex Aero|Chicken Pirate Route|Chicken Goal
mines=Mines|Turbo Mines|1Tap Mines|BOOK OF MINES
slots=Ball & Ball|Limbo Rider|Wicket Blast|Fast Fielder|Bubbles|VORTEX|Jewel Clicker|Dice Twice|Catanza|Mysteco|Vortex Safari|Vortex Halloween|Vortex 2|Vortex PowerPlay|Chu Wow 1000
aviator=Crash X Football Edition|AERO
others=HiLo|Crystal Poker|Rings Of Olympus|Tapinata|AeroMasters
casual games=Chicken Route: Ro-co-co|Vortex Power Kick|Cloud Piggies|Thimbles 10000|Jewel Clicker: Rockageddon|Kitty Rush|Teen Patii 20-20|Aero Lite|Plinko 3000|Chicken Zap!|Vault Express
lottery=Turbo Keno
@EZUGI GAMING
fun=Big Cock Knockout
roulette=Arcade Roulette|American Football Auto Roulette|Auto Claw Roulette|Auto Roulette|Casino Marina Roulette 1|Casino Marina Roulette 2|Christmas Auto Roulette|Diamond Roulette|Cricket Auto Roulette|Diwali Auto Roulette|EZ Dealer Roleta Brazileira|EZ Dealer Roulette Bengali|EZ Dealer Roulette Diwali|EZ Dealer Roulette|EZ Dealer Roulette Hindi|EZ Dealer Roulette Japanese|EZ Dealer Roulette Latina|EZ Dealer Roulette Mandarin
andarbahar=Andar Bahar|Casino Marina Andar Bahar|Ultimate Andar Bahar
baccarat=Baccarat A|Baccarat B|Casino Marina Baccarat A|Casino Marina Baccarat B|Casino Marina Baccarat C|Casino Marina Baccarat D|EZ Baccarat|Knockout Baccarat|No Commission Baccarat A|No Commission Baccarat B|No Commission Over Under Baccarat|Over Under Baccarat|Super 6 Baccarat
teenpatti=Bet on Teen Patti|One Day Teen Patti|Teen Patti 3 Card
blackjack=Blackjack da Sorte|Canada Blackjack|Gold Blackjack 1|Gold Blackjack 3|Gold Blackjack 5|Rumba Blackjack 1|Rumba Blackjack 2|Rumba Blackjack 3|Rumba Blackjack 4|Salon Prive Blackjack|Spanish Unlimited Blackjack|Unlimited Blackjack|VIP Surrender Blackjack|VIP Diamond Blackjack|Ride Free Blackjack Gold
cricketwar=Cricket War
dragon tiger=Dragon Tiger|Dragon Tiger da Sorte
others=EZ Bingo Speed 90|Marble Race Las Vegas|Marble Race Monaco|Ultimate Flip|Xoc Dia|Casino Hold'em
lucky7=Lucky 7
sicbo=Sic Bo|Ultimate Sic Bo
@JILI
slots=Super Ace Mr.360|Money Coming|Fortune Gems 3|Fortune Gems 2|Fortune Gems|Super Ace|Money Coming Expanded Bets|Crazy777|Fortune Coins 2|3 Coin Wild Horse|Boxing King|Charge Buffalo|Charge Buffalo ASCENT|Circus Joker 4096|Clover Coins 3x3|Coin Tree|Crazy777 2|Fortune Coins
fun=Fortune Garuda 1000|7 UP 7 DOWN|10 Sparkling Crown|3 Charge Buffalo|3 Coin Treasures|3 Coin Treasures 2|3 LUCKY LION|3 LUCKY PIGGY|3 Pot Dragons|Agent Ace|Ali Baba|Arena Fighter|Aztec Priestess|Bangla Beauty|Bao boon chin|Bone Fortune|Bonus Hunter|Book of Gold
card=Rummy|Pusoy Go|Tongits Go
crash-instant game=Pappu|Go Rush|Chicken Dash|Crash Bonus|Crash Cricket|Crash Goal|Crash Puck|Crash Touchdown|Drop Ball|Fortune Gems Scratch|Go For Champion|Golden Treasure Lightning|HIlo|Limbo|Mines|Mines Gold|Mines Grand|Number King
casino-bingo=Baccarat|Color Game|Color Game Extreme|Cricket Roulette|Cricket War|Dragon & Tiger|European Roulette|Fish Prawn Crab|Fortune Roulette|Jhandi Munda|Sic Bo|Teenpatti 20-20|Thai HIlo
@BIKINI GAMES
baccarat=Bien Hoa|Berlin|Blaze|Brasília|Brazil|Broadway Macau|Brussels|Bucharest|Budapest|Buon Ma Thuot|Busan|Campinas|Can Tho|Changwon|Copenhagen|Croatia|Crown Macau|Curitiba
matching lace=Smoke|Yacht|Snowfield|Runway|Pool|Octagon|KTV|India|Iceland|Halloween|GirlGroup|Girls|Castle
sicbo=Nina|Anna
dragon tiger=DragonRise|Casino Waldo|Altira Macau|SeaBreeze Intl.|Ponte 16|Emerald Bay|Pearl Bay|Dukes|Fortune Macau|L'Arc Casino|Four Seasons|Golden Coast|Golden Dragon|Golden Lily|Harborview Resort|Royal Palace|Ruby Red|Saigon Nights
roulette=Starya|Satomi|Moonlight|Mina|Ji Soo|Aanya
lightning baccarat=Glow|Ace|Aileen|Nova|Ember|Diamond|Alice
crash type=Surf Crash|Space Crash|Zombie Escape|Ghost Overload|Football Rush|Delivery Rush|Free Kick|Skydive Crash|Shark Escape|Monster Catch|Rift Road
lucky lace=Pool|Yacht|Snowfield|Smoke|Runway|Octagon|Manor|KTV|Iceland|Halloween|Girls|India
blackjack=Blackjack 01|Blackjack 02|Blackjack 03|Blackjack 04|Blackjack 05|Blackjack 06|Blackjack 07
lottery=3 Minute|Hourly Lottery|10 Minute
live baccarat=LiveBac 03|LiveBac 04|LiveBac 02|LiveBac 01|LiveBac 05
fastgames=Goal
football goddess=Football Goddess
football goddess lite=Football Goddess Lite
prediction=Kitchen Escape|Mystery Egg|Kitty Picks|Lizard Feast|Slap Fight|Slap Revenge|Dream Collapse|Kiss Or Slap
@GAMZIX
video slots=Buffalo Coin: Hold The Spin|3X3: Hold The Spin|Pilot|3X3: Hell Spin|Pilot Cup|3X3: 27 Ways|Pilot Coin|Fruit Story|Sunny Coin 2: Hold The Spin|Ruby Win: Hold The Spin|Ultra Luck|Juicy Win: Hold The Spin|Royal Hot|Billie Wild|Only Coins|Yummy Dumplings|3x5 Hold The Spin|Jack O'Wild
crash games=Coin Win: Hold The Spin|Olympus of Luck: Hold The Spin|RedJet
slots=Egypt Sphere: Hold The Spin|Sticky Coin: Hold The Spin
casual games=Mines TNT
@PASCAL
slots=Fortune Calico|Fortune Dragao|Juicy Storm|Golden Tree Buy Bonus 20000|Fortune Ronaldinho|Fortune Tao Panda|Fortune Capinho|Fishing: The Golden Net|Chicken Revenge
slot=Tornado Roulette|Blackjack 3 hands|Wheel|Mines|777 Poker|Wild Weed|Fruity Clover 20|Fruity Clover 40|The Time|Inner Eye|Pumpkin Payday|Fruity Clover 5|Fruity Clover 100|Golden Tree|Honey-Money|Spicy Seven|Spicy Seven 20|20 Hot Seven
aviator=Aviabet
video slots=Victory Coins|Dazzling Crown|Book of The Sun
others=Avinho R10|Fortune Pots|Rock Bet
@BETGAMES
lobby=BetGames Lobby
others=Lucky 7
live=Lucky 5|Bet On Poker|Bet On Baccarat|Wheel Of Fortune|War Of Bets|Lucky 6|Dice Duel|6+ Poker|Classic Wheel|Football Grid|Skyward|Instant Lucky 7|Classic Roulette|Lucky Kicks|Flash Roulette
slots=Penguin Rush|Dragon's Fate|Bad Baboons|Citrus Splash|Candy Coins|Lotus Wealth Wonders|Crypt Of Giza - Secrets Unveiled|Crypt of Giza|Lucky Loki|Crypt of Giza Secrets Unveiled Deluxe|Forest Frenzy|Lotus Wealth Wonders Deluxe|Instant Roulette|Bad Baboons Deluxe|Gold Adventure|Lucky Lenny|Olympus Gold|Buffalo Wilds
live roulette=Live Roulette
crash games=Skyward Deluxe|Skyward Storm
live baccarat=Speed Baccarat|All in Baccarat
casual games=Immortal Blackjack|Crash POP|Limbo POP|Mines POP|Chicken POP|Keno POP|Dice POP|Hilo POP|Blackjack POP|Plinko POP
baccarat=Gold Raid
@KING MIDAS
slots=African Buffalo 5000|Aphrodite's Blessing|Aztec Fortune|Bunny VIP Night|Cleopatra's Fortune Ways|Cleopatra's Treasure|Dear Senpai|Dracula's Castle Banquet|Dragon Fortune|Flame of Fortune|Gold Rush Bonanza|Golden Fortune Horse|Heavenly Feast With Wu kong|Hunk Cai Shen|Lucky Tiger|Mahjong Beauty|Mahjong Dragon Ways|Maya: Temple of Fortune
classic=32 Cards|7 Up 7 Down|7 Up 7 Down Rush|Andar Bahar|Baccarat|Baccarat: Multi|Bai Cao Black & Red|Bai Cao Mystic Four|Belangkai 2|Bicho|Blackjack|Bonus Dice|Burmese 6 Animals|Chicken Crossy|Coin Pusher|Colour Game|Colour Game Mega Bonus|Dice Duet
fun=Coin Toss|Tower Up|Mines|Up Down|Heads Tails|Coin Rush Deluxe|Prosperity Express|Pirates! Waves of Fortune|Caishen Double Fortune|Wild Bounty Ways|Farm Frenzy 1000|Aztec Rush Bonanza
baccarat=Baccarat: Swipe
@TRISTAR
others=Diwali Rocket|Dice Matka|Diwali Dhamaka|Haunted Halloween|Dilwale Jackpot Le Jayenge|Pocket Money|Casino Royale|Pirates Bounty|Savanna Royale|Gokuldham Hungama|Live Wire|Ladi Race|Ludo Last Mile|Coin Flip|Santa's Adventure|Teen Patti 20-20|Dragon Tiger 20-20|32 Cards|Bollywood Casino|Mogambo Teenpatti|Aalam Doodh Soda|Lucky 5|Paper Toss|Amar Akbar Anthony|Chicken Chase|Jhandi Munda|Jhandi Munda Lightning|Jhandi Munda Pirates Bay|Jhandi Munda Jackpot|Street Racer|Candy Pop|Golden Ticket|Thunders of Olympus
lucky7=Lucky 7
dragon tiger=Dragon Tiger Lion
slots=Football Mania|Sholay Magic|BDLJ|Rock Paper Scissors
andarbahar=Andar Bahar
@CREEDROOMZ
andar bahar=Andar Bahar
dragon tiger=Dragon Tiger
teen patti=Teen Patti
roulette=Aurum Auto Roulette|Aurum Auto Roulette Luxe|Aurum Auto Roulette Speed|Aurum Immersion Roulette|Aurum Roulette Arabic|Aurum Roulette Arabic B|Aurum Roulette Armenian|Aurum Roulette Persian|Aurum Roulette PopOK|Aurum Roulette Swahili|Aurum Roulette Turkish|Aurum Roulette Turkish B|Aurum Roulette Vision VIP|Auto Roulette|Auto Roulette B|Auto Roulette Luxe|Auto Roulette Speed|Immersion Roulette
fun=Aurum Bac Dice|Aurum Sic Bo|Avi Crash|Bac Dice|Casino Holdem|Casino Holdem Eclipse|Crypto Market|Gol Ya Pooch|Keno Live|Lucky Colors|Maradona Run|Marble Cup Ronaldinho|Richie Wheel|The Choice|The Road To Eldorado
baccarat=Baccarat Eclipse|Baccarat FTV|Classic Baccarat|Filipino Speed Baccarat A|Filipino Speed Baccarat B|Korean Speed Baccarat A|Korean Speed Baccarat B|Speed Baccarat|Speed Baccarat A|Speed Baccarat B|Speed Baccarat C|Speed Baccarat D|Speed Baccarat E|Speed Baccarat F|Speed Baccarat G|Two Moons Baccarat
blackjack=BlackJack A|BlackJack Arabic A|BlackJack Arabic B|BlackJack Arabic C|BlackJack Arabic D|BlackJack Arabic E|BlackJack Armenian A|BlackJack Armenian B|BlackJack Atrium A|BlackJack Atrium B|BlackJack Atrium C|BlackJack Atrium D|BlackJack Atrium Turkish E|BlackJack B|BlackJack Brazilian A|BlackJack Brazilian B|BlackJack Brazilian C|BlackJack C
poker=Russian Poker A
sicbo=Sic Bo
32 cards=Card Race
@SMARTSOFT
video slots=Genie's Bonanza|Foxy Hot 20|Wilds & Gods|Hot Samba|Wild Multi Stars|Safari Simba|Sugar Fiesta|Dracula's Fortune|Book of Bonanza|Mad Slot|Bao Slot 5X|Habesha Fortune 5|Dragon's Code|Farm's Fortune|Jungle Sisters Deluxe|Chicken Highway|Dice Jungle|Gems Crown Charging Wilds
crash games=TowerX|SlicerX|Multi Hot Ways|Crash Duel X|Smash X|Fortune Catch|Multi Hot 40|Propel X|Multi Hot 10|Multi Hot 20|Plinko X Classic|MineIsland2|Mystery Chicken|PopX|SplitX|JetX|JetX3|Balloon
others=Roll X|Book of Futuria
casual games=4 Bonuses Bonanza|Cricketer X|Bonus Time|Bottle Mania|Cheesy Road Classic|Chicken Ways|CarX|Cai Balao Cappadocia|Plinko X Classic|World Champion X|BalloonX|PlinkoX
@POPOK
slot=Goddesses of Zeus|Eye on the Money|Diamond Flash Buy Bonus|Royal Flash Buy Bonus|Avi|777 Triple Sevens|YO Dragon|Crash Poki|Papai Noel da Fortuna|Hezarfen Crash|Book of Sherlock|Fiesta|Xmas Crash|Diamond Phantom|Sumo Baby|Frozen Fruits|Lost Treasure|Lucky Jungle
video slots=Roulette|Multi Fruit|Diamond Fruits|Black Booze|Age of Vikings|Akn of Providence|Lions Legacy|Rico Rabbit|Rico DJ|Alpaca Pays|Fiery Fruits Sixfold|Rico Tiger|Paradise Beach|Bon Bon|Holi Fest|Jaguar Dojo|Rico Toucano|Night Wolf
crash games=Crash Infinity|Crash Extreme|Fortune Crash|Trader
instant game=Mega Wheel|Color Hunt|Tappy Bird|Fruit X|Chicky Choice|Corrida Rica|Matatu Juu|Rede Juu|Garuda Da Fortuna 1000|Range Wheel
card game=Andar Bahar Extra
@EVOLUTION
crazy pachinko=Crazy Pachinko
fun=Red Baron|EVO PowerBall|Red Baron RNG|Ice Fishing|MONOPOLY Roll 'em|Bac Bo Ao Vivo|Balloon Race|Craps|Crazy Balls|Crazy Coin Flip|Crazy Time|Crazy Time A|Dream Catcher|Extra Chilli Epic Spins|Extreme Texas Hold'em|Fan Tan|Fireball Roulette|First Person Bac Bo
baccarat=Always 9 Baccarat|Super Speed Baccarat A|Korean Salon Prive Baccarat|Japanese Salon Prive Baccarat|Baccarat Rápido ao Vivo 1|Always 8 Baccarat|Bac Bo|Bacará Rápido|Baccarat A|Baccarat B|Baccarat Control Squeeze|Elite VIP Speed Baccarat 1|Elite VIP Speed Baccarat 2|Emperor Golden Wealth Baccarat|Emperor Speed Baccarat A|Emperor Speed Baccarat B|Emperor Speed Baccarat C|Emperor Speed Baccarat D
roulette=Monopoly Roulette|Salon Privé Auto-Roulette B|American Roulette|Bucharest Auto Roulette|Auto-Roulette VIP|Emperor Roulette|First Person American Roulette|First Person Lightning Roulette|First Person Roulette|First Person XXXtreme Lightning Roulette|Instant Roulette|Lightning Roulette|Lotus Roulette|Red Door Roulette|Roleta ao Vivo|Roulette|Ruleta Bola Rapida en Vivo|Ruleta en Español
blackjack=Speed VIP Blackjack W|Speed VIP Blackjack X|Speed VIP Blackjack Y|Free Bet Blackjack 9|Free Bet Blackjack 10|Free Bet Blackjack 11|Free Bet Blackjack 8|VIP Bet Stacker Blackjack 5|VIP Bet Stacker Blackjack 6|VIP Bet Stacker Blackjack 7|VIP Bet Stacker Blackjack 8|Classic Bet Stacker Blackjack 11|Classic Bet Stacker Blackjack 12|Classic Bet Stacker Blackjack 13|Classic Bet Stacker Blackjack 14|Classic Always 6 Blackjack 1|Classic Always 6 Blackjack 2|Classic Always 6 Blackjack 3
dragon tiger=Dragon Dragon|Dragon Tiger Phoenix|Emperor Dragon Tiger|First Person Dragon Tiger|Super Speed Dragon Tiger|Dragon Tiger
32 cards=2 Hand Casino Hold'em
poker=Caribbean Stud Poker
others=Casino Hold'em
sicbo=Emperor Sic Bo|Emperor Sic Bo A|Lightning Sic Bo|Lightning Storm|Lotus Sic Bo|Speed Super Sic Bo
teen patti=Teen Patti
@SPRIBE
crash=Dice|Mini Roulette|Goal|Plinko|Hi Lo|Keno|Hotline|Keno 80|Pilot Chicken
aviator=Aviator
mines=Mines
others=Balloon|Trader
@EVOPLAY ENTERTAINMENT
video slots=Egypt Gods|Basketball|Talismans of Fortune|Robin Hood|Clash of Pirates|Vegas Nights|Indiana's Quest|Ace Round|Elven Princesses|Fruit Burst|Legend of Ra|The Emperor's Tomb|Epic Gladiators|Candy Dreams|Roll The Dice|Heads & Tails|BlackJack Lucky Sevens|Oasis Poker Classic
crash games=Christmas Crash|Hockey Shootout|Mary's Mining Mania|Penalty Shoot - out: Street|Avia Rush|Plinko Blast|Uncrossable Rush XMas|Cricket Duel|Uncrossable Rush Eggster|Caramelo Dog: Lucky Run
scratch cards=Elven Princesses: Crown Quest|Jhana Of God: Scratch|Pumpkin Master|Lucky Card|Football Scratch|Scratch Match Deluxe
video poker=Video Poker
casual games=Lucky Crumbling|Goblin Run|B-Ball Blitz|Hercules: Sports Legend
others=Patrik's Magic Field
crash=Treasures Of The Gods|Cursed Castle|Adrenaline Rush: XCrash
roulette=European Christmas Roulette
blackjack=Blackjack Lucky 7s Xmas
@MARBLE
others=Marbles Lobby|Marble Plinko - Classic|Rolling Dunes - Classic|Snake-Classic|Stair Pong|Fast Lane
casual games=Rush Hour|Fish Tank|Coin Flip|Survivor|Duck River|Snow Run|Foot Fall
@SEXY
baccarat=Baccarat Classic
dragon tiger=DragonTiger
fun=Sedie|Thai Fish Prawn Crab|Thai Hi Lo
roulette=Roulette
sicbo=Extra Sicbo
@MILLION GAMES
others=Perfect Catch|Million Baccarat|Million Blackjack Peek|Thorfinn's Journey|Million Plinko|Captain's Curse|Vault Rush|Island Ices|Farm Frenzy|Fortune Fairies|Ghost Harbour
video slots=Gatsby Gold|Freak Show Hotel|Million Dice|Piggy Rush
casual games=Million HiLo
crash games=Chicken X & Friends
@MAC EXCITE
dragon tiger=Dragon Tiger|Dragon Tiger Lion|1 Day Dragon Tiger|Dragon Tiger 2
roulette=Roulette|Speed Auto Roulette|Turbo Auto Roulette
poker=Poker 20-20|Poker 1-Day|6 Player Poker
lucky7=lucky7|Lucky 5
andarbahar=Andar Bahar|Andar Bahar 50
teenpatti=Teenpatti One Day|Test Teenpatti|Two Card Teenpatti|Muflis Teenpatti One Day|20-20 Teenpatti|Instant 2 Cards Teenpatti|Open Teen patti|20 20 Teenpatti 2|Muflis Teenpatti|AK47 Teenpatti|Instant Teenpatti|Joker Teenpatti 20-20|Joker Teenpatti One Day|Unique Teenpatti|Poison Teenpatti 20 20
32cards=32 Cards
others=Amar Akbar Anthony|3 Cards Judgement|Queen Race|Race 20|Casino War|Worli Matka|Trio|Bollywood Casino|Dus Ka Dum|One Card 20 20|Race to 17|Note Number|One Card One Day|Center Card|FootBall Studio Dice|High Card
lottery=Lottery
baccarat=29 Baccarat|Baccarat
cricketwar=Super Over 1 day|5 Five Cricket|Cricket Match 20-20|10 - 10 cricket|Instant Super Over
hi low=High Low
live game show=Dream Wheel
sicbo=Sic Bo
lightning=Lightning Dragon Tiger|Lightning Baccarat|Lightning Sic Bo|Lightning Dragon Tiger 2|Lightning 20-20 Teenpatti|Lightning 20-20 Teenpatti 2|Lightning Amar Akbar Anthony|Lightning Lucky7|Lightning Lucky5
@INSTA LIVE
others=Word Hunt|Flower Frenzy|Grand Slam|Bingo Border|Funky Fridays|Majestic Bingo|Magic Square Bingo|Fortune 40|Sporty 60|Crazy 80|Bingo Party|Cold Jewels|Flip And Win|Puzzle Museum|Star Dust Bingo|Mighty 90|Shiny Diamonds Bingo|Bling Bingo|Flash Bingo
slots=Cats And Couches|Circus Cashablanca|Fishing For Gold|Golden Action Bingo|Lucky Bubbles|Quick Keno|Gold Craze|Platinum Payout|Love & Luxury|Voyage of Wealth|Lucky Leaf|Marble Works|Tasty Memory|Solo Bingo|Speedy Memory|Ocean Memory|Emoji Riches
@COCK FIGHT
chicken games=CockFight
@PREDIX
prediction=PrediX
@WORLI MATKA
others=Matka
`)

function parse(text: string): LobbyGame[] {
    let provider = ''
    return text.trim().split('\n').flatMap((line) => {
        if (line.startsWith('@')) {
            provider = line.slice(1).trim()
            return []
        }
        const [type, names] = line.trim().split('=')
        return names.split('|').map((name) => ({ id: `${provider}|${type}|${name}`, name, provider, types: [type] }))
    })
}

// The backend's categories (CATEGORY_KEYWORDS) under the lobby's own names
const TYPE_OF: Record<string, string> = {
    teen_patti: 'teenpatti',
    andar_bahar: 'andarbahar',
    '32_cards': '32cards',
    '7_up_down': '7 up and 7 down',
    sic_bo: 'sicbo',
    game_show: 'live game show',
    instant: 'fun games',
    other: 'others',
}
// Game types the backend has no category for are told by the name
const BY_NAME: [string, RegExp][] = [
    ['cricketwar', /cricket ?war/i],
    ['mini', /\bmini\b/i],
    ['amar akbar anthony', /amar akbar/i],
    ['chicken games', /chicken/i],
    ['casino-bingo', /bingo/i],
    ['lightning baccarat', /lightning baccarat/i],
    ['football goddess', /football goddess/i],
    ['crazy pachinko', /pachinko/i],
    ['scratch cards', /scratch/i],
    ['video poker', /video poker/i],
]

const own = (table: CasinoTable): LobbyGame => ({
    id: table.id,
    name: table.name,
    provider: lobbyProvider(table.provider),
    types: [TYPE_OF[table.category] ?? table.category.replace(/_/g, ' '), ...BY_NAME.filter(([, name]) => name.test(table.name)).map(([type]) => type)],
    table,
})

// One spelling for a table's name: "Teen Patti T20" is "Teenpatti 20-20"
const spelling = (name: string) =>
    name
        .toLowerCase()
        .replace(/teen patti/g, 'teenpatti')
        .replace(/\bt20\b|\b20[- ]20\b/g, '2020')
        .replace(/\b(one|1)[- ]?day\b/g, '1day')
        .replace(/\bhi\b/g, 'high')
        .split(/[^a-z0-9]+/)
        .sort()
        .join(' ')
        .trim()

// From here on the casino provider's own list is a lobby by itself
const FULL_CATALOG = 100

// A listed game the provider does have opens its table; its other tables come
// first, as they can be played.
export function lobbyGames(tables: CasinoTable[]): LobbyGame[] {
    const games = tables.map(own)
    if (games.length >= FULL_CATALOG) return games
    const left = new Map(games.map((g) => [g, spelling(g.name)]))
    const take = (game: LobbyGame, name: string): LobbyGame => {
        for (const [g, itsName] of left) {
            if (itsName !== name || (g.provider !== game.provider && LOBBY_PROVIDERS.includes(g.provider))) continue
            left.delete(g)
            return { ...game, id: g.id, table: g.table }
        }
        return game
    }
    const listed = LISTED.map((g) => take(g, spelling(g.name)))
    // "Poker" is Poker 20-20 when no other table is
    const all = listed.map((g) => (g.table ? g : take(g, spelling(g.name).replace('2020 ', ''))))
    return [...left.keys(), ...all]
}
