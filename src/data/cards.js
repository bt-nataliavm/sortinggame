/* The "December Magic" album: 15 sets. art/cards/s<n>.webp holds a set's pictures (3 x 3), art/cards/books.webp the covers (5 x 3).
   Two cards (Cottage, Bag Charms) have a name but no picture yet in Figma, so their sets have 8 cards. */
export const ALBUM = "December Magic";
export const SETS = [
  [
    "Winter Tree Farm",
    [
      "Snowy Tree",
      "Sleigh Ride",
      "Christmas Bell",
      "Tree Ornaments",
      "Tree Farm Sign",
      "Watering Can",
      "Tree Wagon",
      "Pruning Shears",
      "Lantern",
    ],
  ],
  [
    "Gift Wrapping",
    ["Ribbon", "Ribbon Rolls", "Gift Tags", "Scissors", "Christmas Bow", "Tape Dispenser", "Ginger Gift", "Gift Wrap", "Present"],
  ],
  ["Winter Bakery", ["Xmas Cocoa", "Cookies", "Yule Log", "Cookie Jar", "Cupcake", "Mixer", "Cookie Dough", "Utensils", "Piping Bag"]],
  ["Winter Village", ["Gift Shop", "Snowy Bridge", "Streetlamp", "Winter Station", "Christmas Tree", "Postbox", "Fountain", "Snowman"]],
  ["Winter Wardrobe", ["Sweaters", "Winter Boots", "Earmuffs", "Mittens", "Ugly Sweater", "Beanie", "Scarf", "Cozy Socks"]],
  [
    "Advent Traditions",
    [
      "Advent Wreath",
      "Advent Calendar",
      "Stocking",
      "Advent Window",
      "Snow Globe",
      "Santa Letter",
      "Cookie Cutters",
      "Ornaments",
      "Advent Treats",
    ],
  ],
  [
    "Ice Skating",
    [
      "Ice Skater",
      "Ice Skates",
      "Skate Rental",
      "Snack Stand",
      "Skating Duo",
      "Frozen Lake",
      "Skating Feet",
      "Winter Treats",
      "Ice Village",
    ],
  ],
  [
    "Gingerbread House",
    ["Dough Shapes", "Candy Bowl", "Icing Bowl", "House Walls", "Candy Decor", "Candy House", "Candy Train", "Candy Carousel", "Windmill"],
  ],
  [
    "Santa's Workshop",
    ["Wish List", "Rudolph", "Christmas Elf", "North Pole", "Toy Painting", "Gift Sack", "Toy Airplane", "Mrs. Claus", "Santa"],
  ],
  ["Snow Day", ["Icicles", "Snow Angel", "Snowy Branch", "Sled", "Winter Robin", "Snowy Mailbox", "Snowball", "Snowy Cabin", "Snow Dog"]],
  [
    "Winter Market",
    ["Christmas Star", "Mulled Wine", "Chestnuts", "Nutcracker", "Carousel", "Toy Stall", "Winter Scarves", "Market Sign", "Candy Apples"],
  ],
  [
    "Holiday Movie Night",
    ["Cozy Blanket", "Popcorn", "Movie DVDs", "Candy Cocoa", "Cozy Pillow", "Remote", "Movie Ticket", "Blanket Fort", "Christmas Movie"],
  ],
  ["Winter Wildlife", ["Reindeer", "Cardinal", "Squirrel", "Raccoon", "Winter Rabbit", "Snowy Owl", "Arctic Fox", "Chipmunk", "Moose"]],
  [
    "Dinner Celebration",
    ["Roast Turkey", "Napkin Ring", "Roast Potatoes", "Festive Salad", "Candles", "Glazed Ham", "Gravy Boat", "Crackers", "Xmas Pudding"],
  ],
  [
    "New Year's Eve",
    ["Champagne", "Toast", "Disco Ball", "Party Hat", "Countdown", "Cocktail", "Sparkler", "Party Snacks", "Party Blower"],
  ],
].map(([name, cards], i) => ({ id: i, name, cards }));
/** 1 to 5 stars: how rare a card is; later cards of a set are rarer */
export const rarity = (set, card) => Math.min(5, 1 + Math.floor((card + set / 5) / 2.4));
export const TOTAL_CARDS = SETS.reduce((n, s) => n + s.cards.length, 0);
