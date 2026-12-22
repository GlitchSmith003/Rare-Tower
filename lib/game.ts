import { MORE_PROMPTS } from "./more-prompts.ts";
import type { Spec } from "./prompt-types.ts";

export const TIERS = ["basic", "builder", "professional", "world"] as const;

export type Tier = (typeof TIERS)[number];

export const TIER_LABEL: Record<Tier, string> = {
  basic: "Basic",
  builder: "Builder",
  professional: "Professional",
  world: "World class",
};

export const TIER_STORIES: Record<Tier, number> = {
  basic: 1,
  builder: 2,
  professional: 3,
  world: 4,
};

export const CLIMB_LENGTH = 10;
export const PROMPT_SECONDS = 25;
export const GOOD_SCORE = 20;

export function crewMood(stories: number): "happy" | "sad" {
  return stories >= GOOD_SCORE ? "happy" : "sad";
}

export type Answer = {
  label: string;
  aliases: string[];
  tier: Tier;
};

export type Prompt = {
  id: string;
  text: string;
  answers: Answer[];
};

export type Match =
  | { kind: "hit"; answer: Answer; stories: number }
  | { kind: "miss" };

export function normalizeAnswer(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^(a|an|the)\s+/, "");
}

function answer(tier: Tier, spec: Spec): Answer {
  if (typeof spec === "string") return { label: spec, aliases: [], tier };
  const [label, ...aliases] = spec;
  return { label, aliases, tier };
}

export function prompt(
  id: string,
  text: string,
  basic: readonly Spec[],
  builder: readonly Spec[],
  professional: readonly Spec[],
  world: readonly Spec[],
): Prompt {
  return {
    id,
    text,
    answers: [
      ...basic.map((spec) => answer("basic", spec)),
      ...builder.map((spec) => answer("builder", spec)),
      ...professional.map((spec) => answer("professional", spec)),
      ...world.map((spec) => answer("world", spec)),
    ],
  };
}

export function matchAnswer(prompt: Prompt, raw: string): Match {
  const needle = normalizeAnswer(raw);
  if (!needle) return { kind: "miss" };
  for (const item of prompt.answers) {
    const keys = [item.label, ...item.aliases].map(normalizeAnswer);
    if (keys.includes(needle)) {
      return { kind: "hit", answer: item, stories: TIER_STORIES[item.tier] };
    }
  }
  return { kind: "miss" };
}

export function drawClimb(bank: readonly Prompt[], count = CLIMB_LENGTH, avoid: readonly string[] = []): Prompt[] {
  const fresh = bank.filter((item) => !avoid.includes(item.id));
  const copy = fresh.length >= count ? fresh : [...bank];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    const current = copy[index];
    copy[index] = copy[swap];
    copy[swap] = current;
  }
  return copy.slice(0, Math.min(count, copy.length));
}

export function phrasesOf(item: Answer): string[] {
  return [item.label, ...item.aliases].map(normalizeAnswer);
}

export const PROMPTS: readonly Prompt[] = [
  prompt(
    "handle",
    "Name something you pick up by its handle.",
    ["bucket", ["mug", "coffee mug", "coffee cup"], "suitcase", ["cup", "teacup"]],
    [["shovel", "spade"], "toolbox", ["paint can", "paint bucket"], "broom", "hammer"],
    ["kettlebell", ["skillet", "frying pan", "pan"], "umbrella", "briefcase", "lantern"],
    [["rifle case", "gun case"], ["branding iron", "brandingiron"], "scythe", "tankard", ["sword", "saber"]],
  ),
  prompt(
    "lid",
    "Name something that comes with a lid.",
    [["jar", "mason jar"], ["pot", "cooking pot"], "box", ["trash can", "garbage can", "bin"]],
    [["cooler", "ice chest"], "teapot", "toolbox", ["paint can", "paint bucket"]],
    [["thermos", "flask"], "humidor", "casket", ["dutch oven"]],
    [["reliquary"], ["snuff box", "snuffbox"], ["samovar"], ["chafing dish"]],
  ),
  prompt(
    "teeth",
    "Name something that has teeth.",
    [["comb"], ["saw"], ["zipper"], ["person", "human", "people"]],
    [["fork"], ["gear", "cog"], ["rake"], ["shark"]],
    [["crocodile", "alligator"], ["key"], ["chainsaw"], ["escalator"]],
    [["pinking shears"], ["combine", "combine harvester"], ["portcullis"], ["carding machine", "wool carder"]],
  ),
  prompt(
    "pair",
    "Name something that comes as a pair.",
    [["shoes", "shoe"], ["socks", "sock"], ["gloves", "glove"], ["chopsticks", "chopstick"]],
    [["earrings", "earring"], ["dice", "die"], ["binoculars"], ["crutches", "crutch"]],
    [["cufflinks", "cufflink"], ["castanets", "castanet"], ["oxen", "ox"], ["bookends", "bookend"]],
    [["clappers", "bones"], ["nunchucks", "nunchaku"], ["bellows"], ["calipers", "caliper"]],
  ),
  prompt(
    "drawer",
    "Name something you find in a kitchen drawer.",
    [["spoon"], ["fork"], ["knife"], ["can opener", "tin opener"]],
    [["spatula"], ["whisk"], ["peeler", "vegetable peeler"], ["corkscrew"], ["measuring spoons", "measuring spoon"]],
    [["zester"], ["thermometer", "meat thermometer"], ["twine", "kitchen twine"], ["pastry brush"]],
    [["truffle slicer", "mandoline"], ["cherry pitter"], ["apple corer"], ["bench scraper", "dough scraper"]],
  ),
  prompt(
    "uniform",
    "Name a job where people wear a uniform.",
    [["police officer", "police", "cop"], ["nurse"], ["firefighter", "fireman"], ["soldier", "army"]],
    [["pilot"], ["chef", "cook"], ["referee", "ref"], ["mail carrier", "mailman", "postal worker"]],
    [["conductor", "train conductor"], ["park ranger", "ranger"], ["doorman"], ["crossing guard"]],
    [["yeoman warder", "beefeater"], ["gondolier"], ["town crier"], ["swiss guard"]],
  ),
  prompt(
    "spins",
    "Name something that spins.",
    [["wheel"], ["fan"], ["top", "spinning top"], ["earth", "planet"]],
    [["record", "vinyl"], ["dryer", "clothes dryer"], ["carousel", "merry go round"], ["coin"]],
    [["gyroscope"], ["pottery wheel", "potters wheel"], ["windmill"], ["roulette wheel", "roulette"], ["dreidel", "dreidl"]],
    [["orrery"], ["lazy susan"], ["prayer wheel"], ["zoetrope"]],
  ),
  prompt(
    "wall",
    "Name something people hang on a wall.",
    [["picture", "photo", "photograph"], ["clock"], ["mirror"], ["painting"]],
    [["calendar"], ["shelf"], ["coat rack", "coat hook"], ["diploma", "certificate"]],
    [["tapestry"], ["antlers", "deer antlers"], ["quilt"], ["sconce"]],
    [["cartouche"], ["samurai sword", "katana"], ["death mask"], ["hunting trophy"]],
  ),
  prompt(
    "late",
    "Name a reason someone might be late.",
    [["traffic"], ["alarm", "overslept", "sleeping in"], ["weather", "rain", "snow"], ["bus", "missed the bus"]],
    [["flat tire", "flat tyre"], ["train delay", "delayed train"], ["lost keys"], ["long line", "queue"]],
    [["detour"], ["ferry"], ["parade"], ["drawbridge", "bridge"]],
    [["cattle drive"], ["mud season"], ["signal failure"], ["whiteout"]],
  ),
  prompt(
    "shell",
    "Name something that has a shell.",
    [["egg"], ["turtle"], ["snail"], ["nut", "walnut", "peanut"]],
    [["crab"], ["lobster"], ["clam"], ["coconut"]],
    [["armadillo"], ["pistachio"], ["nautilus"], ["tortoise"]],
    [["pangolin"], ["horseshoe crab"], ["chambered nautilus"], ["geoduck"]],
  ),
  prompt(
    "key",
    "Name something you do with a key.",
    [["unlock a door", "open a door", "unlock", "open the door"], ["lock a door", "lock"], ["start a car", "start the car"]],
    [["open a padlock", "padlock"], ["wind a clock", "wind a watch"], ["open a diary", "diary"]],
    [["tune a piano", "piano"], ["tighten a skate", "skate key"], ["open a radiator"]],
    [["wind a music box", "music box"], ["set a metronome"], ["open a pocket watch", "pocket watch"]],
  ),
  prompt(
    "stairs",
    "Name a place with a lot of stairs.",
    [["stadium"], ["apartment", "apartment building"], ["school"], ["subway", "metro"]],
    [["lighthouse"], ["pyramid"], ["courthouse"], ["parking garage"]],
    [["campanile", "bell tower"], ["ziggurat"], ["stepwell"], ["minaret"]],
    [["potala palace"], ["chand baori"], ["wat arun"], ["mont saint michel"]],
  ),
  prompt(
    "melts",
    "Name something that melts.",
    [["ice"], ["butter"], ["chocolate"], ["snow"], ["candle", "wax"]],
    [["cheese"], ["crayon"], ["ice cream"], ["marshmallow"]],
    [["solder"], ["glass"], ["lead"], ["gelato"]],
    [["gallium"], ["sealing wax"], ["pitch", "bitumen"], ["beeswax"]],
  ),
  prompt(
    "red-food",
    "Name something red that you can eat.",
    [["apple"], ["strawberry"], ["tomato"], ["cherry"]],
    [["raspberry"], ["watermelon"], ["red pepper", "bell pepper"], ["pomegranate"]],
    [["beet", "beetroot"], ["rhubarb"], ["radish"], ["blood orange"]],
    [["prickly pear"], ["sumac"], ["rowan berry", "rowan"], ["hawthorn berry", "haw"]],
  ),
  prompt(
    "hike",
    "Name something you take on a hike.",
    [["water", "water bottle"], ["backpack", "pack"], ["snack", "snacks"], ["shoes", "boots", "hiking boots"]],
    [["map"], ["compass"], ["sunscreen"], ["first aid kit", "first aid"]],
    [["trekking poles", "hiking poles"], ["headlamp"], ["bear spray"], ["whistle"]],
    [["altimeter"], ["bivy", "bivy sack"], ["clinometer"], ["trail register"]],
  ),
  prompt(
    "house-sound",
    "Name a sound a house makes.",
    [["creak", "creaking"], ["door", "door slam"], ["drip", "dripping faucet"], ["wind"]],
    [["pipe", "pipes knocking", "knocking pipes"], ["furnace"], ["floorboard", "floorboards"], ["radiator"]],
    [["settling", "house settling"], ["ice maker"], ["sump pump"], ["attic fan"]],
    [["joist tick", "ticking joist"], ["chimney moan"], ["well pump"], ["cistern"]],
  ),
  prompt(
    "garage",
    "Name something stored in a garage.",
    [["car"], ["bike", "bicycle"], ["tools", "tool"], ["boxes", "box"]],
    [["lawn mower", "mower"], ["ladder"], ["paint"], ["freezer", "chest freezer"]],
    [["kayak"], ["workbench"], ["snowblower", "snow blower"], ["air compressor", "compressor"], ["jack stands", "jack stand"]],
    [["engine hoist", "cherry picker"], ["floor jack"], ["creeper", "mechanics creeper"], ["torque wrench"]],
  ),
  prompt(
    "wheels",
    "Name something with wheels that is not a car.",
    [["bike", "bicycle"], ["bus"], ["skateboard"], ["shopping cart", "cart", "trolley"]],
    [["wheelchair"], ["wagon"], ["scooter"], ["train"], ["stroller"]],
    [["rickshaw"], ["forklift"], ["unicycle"], ["zamboni"]],
    [["funicular"], ["handcar", "pump car"], ["caisson"], ["draisine"]],
  ),
  prompt(
    "blow",
    "Name something you blow on.",
    [["candles", "candle", "birthday candles"], ["soup", "hot soup"], ["coffee", "hot coffee"], ["bubbles", "bubble wand"]],
    [["dice"], ["dandelion"], ["whistle"], ["balloon"]],
    [["harmonica"], ["pinwheel"], ["campfire", "embers"], ["tea"]],
    [["shofar"], ["glass", "molten glass", "glassblowing"], ["didgeridoo"], ["conch", "conch shell"]],
  ),
  prompt(
    "zipper",
    "Name something that opens with a zipper.",
    [["jacket", "coat"], ["backpack", "bag"], ["pants", "jeans"], ["suitcase"]],
    [["tent"], ["pencil case", "pencil pouch"], ["boots"], ["sleeping bag"]],
    [["wetsuit"], ["beanbag", "bean bag"], ["duffel", "duffel bag"], ["guitar case"]],
    [["hazmat suit"], ["bee suit"], ["drysuit", "dry suit"], ["parachute bag"]],
  ),
  prompt(
    "ball-sport",
    "Name a sport played with a ball.",
    [["soccer"], ["basketball"], ["baseball"], ["tennis"], ["football", "american football"]],
    [["volleyball"], ["golf"], ["bowling"], ["cricket"], ["hockey"]],
    [["lacrosse"], ["polo"], ["rugby"], ["water polo"], ["squash"]],
    [["jai alai"], ["hurling"], ["pelota"], ["sepak takraw", "takraw"]],
  ),
  prompt(
    "toolbox",
    "Name something in a toolbox.",
    [["hammer"], ["screwdriver"], ["nails", "nail"], ["tape measure", "tape"]],
    [["pliers"], ["wrench"], ["level"], ["utility knife", "box cutter"], ["drill bit", "drill"]],
    [["chalk line"], ["stud finder"], ["tin snips", "snips"], ["socket", "socket wrench"]],
    [["plumb bob"], ["beater chisel", "mortise chisel"], ["pin vise"], ["dividers"]],
  ),
  prompt(
    "charge",
    "Name something you charge overnight.",
    [["phone", "cell phone", "cellphone"], ["laptop"], ["toothbrush", "electric toothbrush"], ["tablet"]],
    [["headphones", "earbuds"], ["watch", "smartwatch"], ["camera"], ["speaker", "bluetooth speaker"]],
    [["drone"], ["e bike", "ebike", "electric bike"], ["razor", "electric razor"], ["game controller", "controller"]],
    [["hearing aid", "hearing aids"], ["ham radio battery"], ["survey rover"], ["insulin pump"]],
  ),
  prompt(
    "cook-liquid",
    "Name a liquid you cook with.",
    [["water"], ["oil", "olive oil", "vegetable oil"], ["milk"], ["broth", "stock"]],
    [["butter"], ["vinegar"], ["wine"], ["soy sauce"], ["cream"]],
    [["mirin"], ["verjus"], ["ghee"], ["fish sauce"]],
    [["verjuice"], ["aquafaba"], ["whey"], ["black vinegar", "chinkiang vinegar"]],
  ),
  prompt(
    "board-game",
    "Name a board game.",
    [["monopoly"], ["chess"], ["checkers", "draughts"], ["scrabble"], ["sorry"]],
    [["catan", "settlers of catan"], ["risk"], ["clue", "cluedo"], ["ticket to ride"], ["battleship"]],
    [["carcassonne"], ["azul"], ["pandemic"], ["go"], ["backgammon"]],
    [["tigris and euphrates", "tigris"], ["the estates"], ["pax pamir"], ["food chain magnate"]],
  ),
  prompt(
    "fold",
    "Name something you fold.",
    [["laundry", "clothes", "shirt"], ["paper"], ["towel"], ["blanket"]],
    [["map"], ["napkin"], ["origami", "paper crane"], ["fitted sheet", "sheet"]],
    [["flag"], ["omelet", "omelette"], ["dough"], ["stroller"]],
    [["parachute"], ["futon"], ["bellows"], ["camp cot", "cot"]],
  ),
  prompt(
    "metal",
    "Name a metal.",
    [["iron"], ["gold"], ["silver"], ["aluminum", "aluminium"], ["copper"]],
    [["steel"], ["tin"], ["bronze"], ["lead"], ["nickel"]],
    [["titanium"], ["zinc"], ["platinum"], ["brass"], ["tungsten"]],
    [["bismuth"], ["osmium"], ["iridium"], ["pewter"], ["niobium"]],
  ),
  prompt(
    "underground",
    "Name something that grows underground.",
    [["potato", "potatoes"], ["carrot", "carrots"], ["onion", "onions"], ["peanut", "peanuts"]],
    [["beet", "beets"], ["radish"], ["garlic"], ["ginger"], ["sweet potato"]],
    [["turnip"], ["yam"], ["truffle", "truffles"], ["horseradish"], ["parsnip"]],
    [["wasabi"], ["salsify"], ["jerusalem artichoke", "sunchoke"], ["cassava", "yuca"]],
  ),
  prompt(
    "river",
    "Name a way to get across a river.",
    [["bridge"], ["boat"], ["swim", "swimming"], ["ferry"]],
    [["canoe"], ["kayak"], ["raft"], ["ford", "fording"], ["stepping stones"]],
    [["cable car", "gondola"], ["zip line", "zipline"], ["pontoon"], ["rope bridge"]],
    [["coracle"], ["aerial ferry", "transporter bridge"], ["clapper bridge"], ["inflatable packraft", "packraft"]],
  ),
  prompt(
    "screen",
    "Name something with a screen.",
    [["phone", "cell phone"], ["tv", "television"], ["laptop"], ["computer", "monitor"]],
    [["tablet"], ["watch", "smartwatch"], ["camera"], ["atm"]],
    [["oscilloscope"], ["radar"], ["pinball machine", "pinball"], ["gps"]],
    [["vectorscope"], ["planetarium projector"], ["teleprompter"], ["night vision", "night vision goggles"]],
  ),
  prompt(
    "bakery",
    "Name a smell you notice in a bakery.",
    [["bread"], ["cookies", "cookie"], ["cake"], ["sugar"], ["cinnamon"]],
    [["yeast"], ["butter"], ["vanilla"], ["croissant"], ["coffee"]],
    [["cardamom"], ["almond", "almond extract"], ["caramel"], ["rye"]],
    [["orange blossom", "orange blossom water"], ["mastic"], ["tonka", "tonka bean"], ["browned butter", "beurre noisette"]],
  ),
  prompt(
    "lock",
    "Name something you lock.",
    [["door"], ["car"], ["bike", "bicycle"], ["phone"], ["house"]],
    [["locker"], ["diary"], ["safe"], ["gate"], ["toolbox"]],
    [["gun safe", "gun cabinet"], ["display case"], ["piano"], ["boat"]],
    [["humidor"], ["reliquary"], ["seed vault"], ["evidence locker"]],
  ),
  prompt(
    "squeak",
    "Name something that squeaks.",
    [["door", "door hinge", "hinge"], ["mouse", "mice"], ["sneaker", "sneakers", "shoes"], ["bed"]],
    [["chalk", "chalk on a board"], ["swing", "swing set"], ["shopping cart", "cart wheel"], ["floorboard"]],
    [["dog toy", "squeaky toy"], ["violin", "bow"], ["brake", "brakes"], ["leather", "leather jacket"]],
    [["capstan"], ["weather vane", "weathervane"], ["bellows"], ["rush seat", "rush chair"]],
  ),
  prompt(
    "container",
    "Name a container.",
    [["box"], ["bag"], ["bottle"], ["jar"], ["cup"]],
    [["crate"], ["barrel"], ["bucket"], ["basket"], ["can"]],
    [["amphora"], ["hopper"], ["silo"], ["tureen"], ["humidor"]],
    [["reliquary"], ["demijohn"], ["scuttle", "coal scuttle"], ["carboy"]],
  ),
  prompt(
    "sharpen",
    "Name something you sharpen.",
    [["pencil"], ["knife", "knives"], ["scissors"], ["crayon"]],
    [["axe", "ax"], ["chisel"], ["lawn mower blade", "mower blade"], ["skate", "ice skate"]],
    [["plane iron", "hand plane"], ["hoe"], ["chainsaw chain", "chainsaw"], ["gouge"]],
    [["scythe"], ["drawknife", "draw knife"], ["adze"], ["kiridashi"]],
  ),
  prompt(
    "dance",
    "Name a dance.",
    [["waltz"], ["salsa"], ["ballet"], ["hip hop", "hiphop"], ["tango"]],
    [["swing"], ["square dance", "square dancing"], ["breakdance", "breaking"], ["flamenco"], ["line dance"]],
    [["foxtrot"], ["rumba"], ["polka"], ["kathak"], ["hula"]],
    [["morris dance", "morris"], ["hora"], ["kathakali"], ["gumboot dance", "gumboot"]],
  ),
  prompt(
    "roof",
    "Name something found on a roof.",
    [["shingles", "shingle"], ["chimney"], ["antenna", "tv antenna"], ["gutter", "gutters"]],
    [["vent", "roof vent"], ["solar panel", "solar panels"], ["skylight"], ["satellite dish"], ["weathervane", "weather vane"]],
    [["cupola"], ["widow walk", "widows walk"], ["lightning rod"], ["green roof", "sod roof"]],
    [["finial"], ["anemometer"], ["clerestory"], ["roof hatch"]],
  ),
  prompt(
    "breakfast",
    "Name a breakfast food.",
    [["eggs", "egg"], ["toast"], ["cereal"], ["bacon"], ["pancakes", "pancake"]],
    [["oatmeal", "porridge"], ["bagel"], ["yogurt", "yoghurt"], ["waffle", "waffles"], ["fruit"]],
    [["congee"], ["shakshuka"], ["kedgeree"], ["chilaquiles"], ["huevos rancheros"]],
    [["full scottish", "lorne sausage"], ["nasi lemak"], ["hoppers", "appa"], ["migas"]],
  ),
  prompt(
    "pocket",
    "Name something people keep in a pocket.",
    [["phone", "cell phone"], ["keys", "key"], ["wallet"], ["gum"], ["cash", "money"]],
    [["receipt"], ["tissue", "tissues"], ["lighter"], ["earbuds", "headphones"], ["pen"]],
    [["pocket knife", "knife"], ["compass"], ["harmonica"], ["rosary"], ["flask"]],
    [["worry stone"], ["lodestone"], ["snuff box", "snuffbox"], ["pocket sundial", "sundial"]],
  ),
  prompt(
    "cold",
    "Name something that is cold.",
    [["ice"], ["snow"], ["fridge", "refrigerator"], ["ice cream"], ["winter"]],
    [["freezer"], ["popsicle", "ice lolly"], ["marble", "marble floor"], ["river", "cold river"]],
    [["dry ice"], ["glacier"], ["liquid nitrogen"], ["igloo"]],
    [["permafrost"], ["cryostat"], ["firn"], ["absolute zero"]],
  ),
  prompt(
    "string",
    "Name something that uses a string.",
    [["guitar"], ["kite"], ["yo yo", "yoyo"], ["puppet", "marionette"]],
    [["violin"], ["bow", "bow and arrow"], ["necklace"], ["tea bag", "teabag"], ["balloon"]],
    [["harp"], ["cello"], ["banjo"], ["plumb bob"], ["crossbow"]],
    [["aeolian harp", "wind harp"], ["clavecin", "harpsichord"], ["sitar"], ["astrolabe"]],
  ),
  prompt(
    "night",
    "Name something you might see at night.",
    [["moon"], ["stars", "star"], ["streetlight", "street light"], ["headlights"], ["owl"]],
    [["fireflies", "firefly", "lightning bugs"], ["bats", "bat"], ["neon sign", "neon"], ["lighthouse"]],
    [["aurora", "northern lights"], ["meteor", "shooting star"], ["satellite"], ["moth"]],
    [["zodiacal light"], ["bioluminescence", "sea sparkle"], ["noctilucent clouds"], ["airglow"]],
  ),
  ...MORE_PROMPTS.map((item) => prompt(item.id, item.text, item.basic, item.builder, item.professional, item.world)),
];
