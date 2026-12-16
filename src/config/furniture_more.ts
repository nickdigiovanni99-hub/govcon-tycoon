// The extended build-mode catalog: about 180 more pieces for homes and offices (sprites from art/catmore.py).
// Every piece has a price, where it can go (home, office or any), a category tab, a footprint (from its sprite),
// and an effect where it makes sense: comfort at home, collaboration, focus and morale in an office,
// and things to do (cook, coffee, work out, relax, play).
import type { Furn, Part } from './furniture';

const R4 = [0, 90, 180, 270], R2 = [0, 90], R1 = [0];
const one = (s: string, solid = true): Part[] => [{ s, solid }];
const flat = (s: string): Part[] => [{ s, solid: false }];
type X = Partial<Furn>;
const it = (id: string, name: string, price: number, where: Furn['where'], group: string, rots: number[], parts: string | Part[], desc: string, x: X = {}): Furn =>
  ({ id, name, price, where, group, rots, parts: typeof parts === 'string' ? one(parts) : parts, desc, ...x });
/** A color variant of a base piece: same stats, its own sprite and swatch. */
const variant = (base: Furn, id: string, name: string, swatch: string, price = base.price): Furn =>
  ({ ...base, id, name, price, swatch, variantOf: base.id, parts: base.parts.map((p, i) => i === 0 ? { ...p, s: id } : p) });
const chair = (dx: number, dy: number, dr: number, s = 'office_chair'): Part => ({ s, dx, dy, dr, solid: false });
const seatsOf = (ps: Part[]) => ps.filter(p => p.s === 'office_chair' || p.s === 'exec_chair').map(p => ({ dx: p.dx || 0, dy: p.dy || 0 }));

// ---------------- seating ----------------
const sofaNavy = it('sofa_navy', 'Track-arm sofa', 1600, 'any', 'Seating', R4, 'sofa_navy', 'Deep seats, a real down-blend cushion, walnut legs. A power nap spot that also seats a guest.', { act: 'nap', comfort: 2.5, morale: 0.5, space: 'lounge', swatch: '#2b3a55', tags: 'couch' });
const loveseat = it('loveseat', 'Loveseat', 950, 'any', 'Seating', R4, 'loveseat', 'Two seats for a small corner. Fits where a sofa will not.', { act: 'nap', comfort: 1.5, morale: 0.4, space: 'lounge', swatch: '#c9bfae', tags: 'couch sofa' });
const chester = it('chesterfield', 'Chesterfield sofa', 3400, 'any', 'Seating', R4, 'chesterfield', 'Tufted leather with rolled arms and brass buttons. Looks like a law firm, sits like a cloud.', { act: 'nap', comfort: 3.5, morale: 1, space: 'lounge', swatch: '#5a2f22', tags: 'couch leather' });
const sectional = it('sectional', 'L-shaped sectional', 3800, 'any', 'Seating', R4, 'sectional', 'A long sofa with a chaise end. Movie nights for six, team socials for ten.', { act: 'nap', comfort: 4, morale: 1.2, collab: 0.6, space: 'lounge', swatch: '#8c8a83', tags: 'couch sofa' });
const midChair = it('mid_chair', 'Mid-century lounge chair', 1100, 'any', 'Seating', R4, 'mid_chair', 'Walnut frame, tapered legs, a seat that tilts you back just enough.', { comfort: 1.8, morale: 0.3, swatch: '#c0703a', tags: 'armchair' });
const beanbag = it('beanbag', 'Bean bag', 180, 'any', 'Seating', R1, 'beanbag', 'Sink in. Getting out is a separate project.', { comfort: 1, morale: 0.4, swatch: '#c0563a' });
const gamingChair = it('gaming_chair', 'Racing gaming chair', 450, 'any', 'Seating', R4, 'gaming_chair', 'Wings, lumbar pillow and a stripe that adds 5 FPS.', { comfort: 0.8, focus: 0.2, swatch: '#c42b38' });

// ---------------- desks: office desks carry separate chairs so people sit in them ----------------
const cubeParts = (s: string): Part[] => [{ s }, chair(0.05, -0.25, 180)];
const cube = it('cube_modern', 'Workstation cube', 2400, 'office', 'Office', R4, cubeParts('cube_modern'), 'Fabric panels with aluminum caps, an L-shaped worksurface, a pedestal and a monitor arm. The modern cube.', { seats: [{ dx: 0.05, dy: -0.25 }], desks: 1, focus: 0.8, swatch: '#8a96a3', tags: 'cubicle desk' });
const quadParts: Part[] = [{ s: 'cube_quad' }, chair(-0.77, -1.07, 180), chair(0.87, -1.07, 180), chair(-0.87, 1.07, 0), chair(0.77, 1.07, 0)];
const benchParts: Part[] = [{ s: 'bench_desks' }, chair(-0.7, -1.02, 180), chair(0.7, -1.02, 180), chair(-0.7, 1.02, 0), chair(0.7, 1.02, 0)];
const writing = it('writing_desk', 'Walnut writing desk', 700, 'home', 'Desks', R4, 'writing_desk', 'A slim desk with a brass lamp and a chair. Your laptop lives here.', { act: 'laptop', comfort: 0.5, swatch: '#6b4a32' });

// ---------------- bedroom ----------------
const bedOak = it('bed_oak', 'Oak platform bed', 1300, 'home', 'Bedroom', R4, 'bed_oak', 'Solid oak, a linen duvet and a knit throw. Sleep here.', { act: 'sleep', comfort: 3.5, swatch: '#c79b6b' });
const dresser = it('dresser', 'Six-drawer dresser', 900, 'home', 'Bedroom', R2, 'dresser', 'With a mirror on top. Change clothes here.', { act: 'wardrobe', comfort: 1, swatch: '#c79b6b' });

// ---------------- storage ----------------
const sideboard = it('sideboard', 'Slatted sideboard', 1200, 'any', 'Storage', R2, 'sideboard', 'Mid-century credenza on brass legs, with records and a vase on top.', { comfort: 1, morale: 0.2, swatch: '#6b4a32', tags: 'credenza' });
const bookcase = it('bookcase_dark', 'Library bookcase', 1500, 'any', 'Storage', R2, 'bookcase_dark', 'Two bays, six shelves, real books. Reading counts as resting.', { comfort: 1.5, focus: 0.8, swatch: '#3a2a20', tags: 'books shelf' });
const cabinet = it('china_cabinet', 'Glass display cabinet', 1100, 'any', 'Storage', R2, 'china_cabinet', 'Glass doors, the good plates.', { comfort: 0.8, swatch: '#e9e5dc' });

// ---------------- kitchen ----------------
const kitchenRun = it('kitchen_run', 'Full kitchen wall (3 m)', 14000, 'any', 'Kitchen', R2, 'kitchen_run', 'Base and upper cabinets, stone top, tiled backsplash, sink, induction hob, hood, dishwasher, kettle and toaster. Cook real meals. In an office it is the break room.', { act: 'cook', comfort: 3, collab: 2.5, morale: 2, space: 'kitchen', moveFee: 900, swatch: '#f1efea', tags: 'cabinets counter' });

// ---------------- rugs and decor ----------------
const roundRug = it('round_rug', 'Round wool rug', 450, 'any', 'Rugs', R1, flat('round_rug'), 'Soft underfoot, a quiet ring pattern.', { flat: true, comfort: 1, swatch: '#c9bfae' });
const shag = it('shag', 'Shag rug', 650, 'any', 'Rugs', R2, flat('shag'), 'Deep pile. Lose a sock in it.', { flat: true, comfort: 1.4, swatch: '#e9e2d4' });
const wallArt = it('wall_art', 'Abstract canvas', 600, 'any', 'Decor', R2, flat('wall_art'), 'Hang it on a wall. Color blocks someone paid a lot for.', { comfort: 0.8, morale: 0.3, swatch: '#1e2024', tags: 'painting art' });
const neon = it('neon_open', 'Neon sign: OPEN', 380, 'any', 'Lighting', R2, flat('neon_open'), 'Pink neon on clear acrylic. Hang it on a wall.', { comfort: 0.6, morale: 0.5, swatch: '#ff4fa3' });
const drywall = it('drywall', 'Drywall partition (2 m)', 1100, 'any', 'Walls & doors', R2, 'drywall', 'A real wall: build rooms, closets, a quiet corner. Full height.', { focus: 0.5, swatch: '#e8e4dc', tags: 'wall room' });
const acoustic = it('acoustic_panel', 'Acoustic screen', 700, 'office', 'Walls & doors', R2, 'acoustic_panel', 'Freestanding felt panel. Cuts open-office noise.', { focus: 0.6, swatch: '#3f6f6a', tags: 'partition divider' });
const kitchenNavy = variant(kitchenRun, 'kitchen_navy', 'Full kitchen wall, navy', '#2f4a5e', 15000);

export const MORE: Furn[] = [
  // ---------------- seating ----------------
  sofaNavy, variant(sofaNavy, 'sofa_sage', 'Track-arm sofa, sage', '#8a9a7b'), variant(sofaNavy, 'sofa_rust', 'Track-arm sofa, rust velvet', '#a5532e', 1800),
  loveseat, variant(loveseat, 'loveseat_pink', 'Loveseat, blush', '#d8a7a0'),
  chester, variant(chester, 'chesterfield_green', 'Chesterfield, bottle green', '#2f4a3e'),
  sectional, variant(sectional, 'sectional_navy', 'L-shaped sectional, navy', '#2b3a55'),
  midChair, variant(midChair, 'mid_chair_teal', 'Mid-century lounge chair, teal', '#3f6f6a'), variant(midChair, 'mid_chair_mustard', 'Mid-century lounge chair, mustard', '#c9a23a'),
  it('recliner', 'Leather recliner', 1400, 'home', 'Seating', R4, 'recliner', 'Kick up the footrest. Naps here are elite.', { act: 'nap', comfort: 2.5 }),
  it('rocking', 'Windsor rocking chair', 650, 'home', 'Seating', R4, 'rocking', 'Oak spindles and a cushion. Rock while you read the RFP.', { comfort: 1.4 }),
  beanbag, variant(beanbag, 'beanbag_blue', 'Bean bag, denim', '#2f6b9a'), variant(beanbag, 'beanbag_grey', 'Bean bag, grey', '#8c8a83'),
  it('pouf', 'Round pouf', 160, 'any', 'Seating', R1, 'pouf', 'Footrest, extra seat, cat bed.', { comfort: 0.5 }),
  it('ottoman_sq', 'Tufted ottoman', 380, 'any', 'Seating', R2, 'ottoman_sq', 'Button-tufted, walnut feet.', { comfort: 0.7 }),
  it('chaise', 'Chaise longue', 1500, 'home', 'Seating', R4, 'chaise', 'Recline like a novelist.', { act: 'nap', comfort: 2 }),
  it('dining_chair', 'Spindle dining chair', 180, 'any', 'Seating', R4, 'dining_chair', 'Oak, with a spindle back.', { comfort: 0.3 }),
  it('bar_stool', 'Bar stool', 220, 'any', 'Seating', R1, 'bar_stool', 'Leather seat on chrome, with a foot ring.', { comfort: 0.2, collab: 0.1 }),
  gamingChair, variant(gamingChair, 'gaming_chair_blue', 'Racing gaming chair, blue', '#2f6bd0'),
  it('entry_bench', 'Entry bench', 320, 'home', 'Seating', R2, 'entry_bench', 'Somewhere to sit and take your shoes off, with a shelf for them.', { comfort: 0.6 }),
  it('egg_chair', 'Egg chair', 2600, 'any', 'Seating', R4, 'egg_chair', 'A white shell on a chrome swivel. Sit inside it and think.', { comfort: 2, focus: 0.5, morale: 0.5 }),
  it('floor_cushions', 'Floor cushions and tea tray', 240, 'home', 'Seating', R1, 'floor_cushions', 'Three big cushions round a tray. Low-key hangouts.', { comfort: 1 }),
  it('massage_chair', 'Massage chair', 4200, 'any', 'Seating', R4, 'massage_chair', 'Rollers, air bags, heat. Twenty minutes and burnout melts.', { act: 'relax', label: 'Use the massage chair (1h, eases burnout)', comfort: 3, morale: 1.5 }),

  // ---------------- tables ----------------
  it('round_dining', 'Round dining table for four', 1600, 'any', 'Tables', R1, 'round_dining', 'Pedestal table, four chairs, flowers. Meals at a table count for something.', { comfort: 2, collab: 0.8 }),
  it('farm_table', 'Farmhouse table for six', 2400, 'any', 'Tables', R2, 'farm_table', 'Trestle legs, six chairs, a bowl of fruit. Dinner parties.', { comfort: 2.5, collab: 1.2, morale: 0.5 }),
  it('glass_coffee', 'Glass coffee table', 650, 'any', 'Tables', R2, 'glass_coffee', 'Brass frame, glass top, walnut shelf.', { comfort: 0.8 }),
  it('side_round', 'Marble side table', 280, 'any', 'Tables', R1, 'side_round', 'A drink goes here.', { comfort: 0.4 }),
  it('side_square', 'Walnut end table', 240, 'any', 'Tables', R1, 'side_square', 'One drawer for the remote.', { comfort: 0.4 }),
  it('console_table', 'Console table with lamp', 520, 'any', 'Tables', R2, 'console_table', 'For the hallway: keys, a lamp, a basket.', { comfort: 0.8 }),
  it('bistro_set', 'Bistro set', 450, 'any', 'Tables', R1, 'bistro_set', 'Marble table and two cafe chairs.', { comfort: 0.8, collab: 0.4 }),
  it('nesting', 'Nesting tables', 300, 'any', 'Tables', R1, 'nesting', 'Two round tables that tuck together.', { comfort: 0.4 }),

  // ---------------- desks ----------------
  writing, variant(writing, 'writing_desk_oak', 'Oak writing desk', '#c79b6b'),
  it('l_desk', 'L-shaped desk', 1700, 'any', 'Desks', R4, [{ s: 'l_desk' }, chair(-0.2, -0.7, 180)], 'Two monitors, a return and a drawer pedestal. Room to spread out a proposal.', { act: 'laptop', seats: [{ dx: -0.2, dy: -0.7 }], desks: 1, focus: 0.6, comfort: 0.5 }),
  it('sitstand', 'Sit-stand desk', 1300, 'any', 'Desks', R4, 'sitstand', 'Electric lift, dual monitors, anti-fatigue mat.', { act: 'laptop', seats: [{ dx: 0, dy: -0.6 }], desks: 1, focus: 0.4, morale: 0.4, comfort: 0.5 }),
  it('exec_desk2', 'Partners desk', 5200, 'any', 'Desks', R4, [{ s: 'exec_desk2' }, chair(0, -0.85, 180, 'exec_chair')], 'Twin pedestals, a leather inlay, a banker\'s lamp and a high-back chair. The first executive desk you place is yours.', { act: 'mydesk', seats: [{ dx: 0, dy: -0.85 }], desks: 1, focus: 0.5, morale: 0.5 }),
  it('exec_chair', 'High-back leather chair', 900, 'any', 'Seating', R4, 'exec_chair', 'Chrome arms, channel-stitched leather.', { comfort: 0.8 }),

  // ---------------- bedroom ----------------
  it('bed_king', 'Upholstered king bed', 2600, 'home', 'Bedroom', R4, 'bed_king', 'A tall fabric headboard, a king mattress and too many pillows.', { act: 'sleep', comfort: 5, swatch: '#8c8a83' }),
  bedOak, variant(bedOak, 'bed_navy', 'Velvet queen bed, navy', '#2b3a55', 1700),
  it('bed_single', 'Single bed', 600, 'home', 'Bedroom', R4, 'bed_single', 'For the guest room. Or for you, no judgment.', { act: 'sleep', comfort: 2 }),
  it('bunk', 'Bunk beds', 1100, 'home', 'Bedroom', R4, 'bunk', 'Ladder, guard rail, two mattresses. Summer camp energy.', { act: 'sleep', comfort: 2 }),
  it('daybed', 'Metal daybed', 900, 'home', 'Bedroom', R4, 'daybed', 'A sofa by day, a bed for guests.', { act: 'nap', comfort: 2 }),
  dresser, variant(dresser, 'dresser_white', 'Six-drawer dresser, white', '#ece7dd'),
  it('wardrobe2', 'Two-door wardrobe', 1000, 'home', 'Bedroom', R2, 'wardrobe2', 'Hanging space and boxes on top. Change clothes here.', { act: 'wardrobe', comfort: 0.6 }),
  it('vanity', 'Vanity table and stool', 750, 'home', 'Bedroom', R2, 'vanity', 'A round mirror, a marble top and a velvet stool.', { comfort: 1 }),
  it('floor_mirror', 'Floor mirror', 300, 'any', 'Bedroom', R2, 'floor_mirror', 'Check the suit before the orals presentation.', { comfort: 0.5, morale: 0.1 }),

  // ---------------- storage ----------------
  sideboard, variant(sideboard, 'sideboard_oak', 'Slatted sideboard, oak', '#c79b6b'),
  it('cube_shelf', 'Cube shelf', 260, 'any', 'Storage', R2, 'cube_shelf', 'Nine cubes: bins, books, plants.', { comfort: 0.6 }),
  it('ladder_shelf', 'Ladder shelf', 220, 'any', 'Storage', R2, 'ladder_shelf', 'Leans on the wall, holds plants and paperbacks.', { comfort: 0.6 }),
  cabinet, variant(cabinet, 'cabinet_navy', 'Tall cabinet, navy', '#2f4a5e'),
  bookcase, variant(bookcase, 'bookcase_white', 'Library bookcase, white', '#ece7dd'),
  it('file_cabs', 'Filing cabinets (3)', 900, 'office', 'Storage', R2, 'file_cabs', 'Four-drawer steel cabinets with labels. Past performance lives here.', { focus: 0.4, tags: 'files' }),
  it('lockers', 'Staff lockers', 1400, 'office', 'Storage', R2, 'lockers', 'Four steel lockers and a bench. Good for gym-goers and hot-deskers.', { morale: 0.5 }),
  it('shoe_rack', 'Shoe rack', 140, 'home', 'Storage', R2, 'shoe_rack', 'Shoes off at the door.', { comfort: 0.4 }),
  it('coat_rack', 'Coat rack', 120, 'any', 'Storage', R1, 'coat_rack', 'With a coat, a scarf and a hat already on it.', { comfort: 0.3 }),

  // ---------------- kitchen and appliances ----------------
  kitchenRun, kitchenNavy, variant(kitchenRun, 'kitchen_sage', 'Full kitchen wall, sage', '#8a9a7b', 15000),
  it('range', 'Gas range', 2200, 'any', 'Kitchen', R2, 'range', 'Five burners, a convection oven, a pot already on. Cook here.', { act: 'cook', comfort: 1, morale: 0.4, tags: 'stove oven' }),
  it('island', 'Kitchen island with stools', 7500, 'any', 'Kitchen', R2, 'island', 'Marble top, prep sink, three stools. Everyone ends up here at parties.', { act: 'cook', comfort: 3, collab: 2, morale: 1.5, space: 'kitchen', moveFee: 600 }),
  it('fridge2', 'French-door fridge', 2800, 'any', 'Kitchen', R2, 'fridge2', 'Ice, water, a crisper you will forget about. Snacks for everyone.', { act: 'cook', comfort: 1, morale: 0.8, tags: 'refrigerator' }),
  it('wine_fridge', 'Wine fridge', 1200, 'any', 'Kitchen', R2, 'wine_fridge', 'Twenty-four bottles behind glass, softly lit.', { comfort: 1, morale: 0.6 }),
  it('coffee_station', 'Espresso station', 3200, 'any', 'Kitchen', R2, 'coffee_station', 'Dual-boiler espresso, a grinder, cups and jars of beans on a counter. Barista-level coffee.', { act: 'coffee', comfort: 1.5, collab: 1, morale: 1, space: 'kitchen' }),
  it('drip_coffee', 'Drip coffee maker', 90, 'any', 'Kitchen', R2, 'drip_coffee', 'Twelve cups, auto-start. Coffee for a dollar.', { act: 'coffee', comfort: 0.3, tags: 'coffee machine' }),
  it('pantry', 'Pantry cabinet', 900, 'any', 'Kitchen', R2, 'pantry', 'Tall shaker cabinet. Stock up, cook more.', { comfort: 0.5 }),
  it('microwave_cart', 'Microwave cart', 350, 'any', 'Kitchen', R2, 'microwave_cart', 'Microwave, toaster, a basket of snacks.', { act: 'cook', comfort: 0.4 }),
  it('bins', 'Trash, recycling, compost', 160, 'any', 'Kitchen', R2, 'bins', 'Three bins. Sort responsibly.', { morale: 0.1 }),
  it('breakfast_bar', 'Breakfast bar', 700, 'any', 'Kitchen', R2, 'breakfast_bar', 'High table and two stools by the window.', { comfort: 1, collab: 0.5 }),

  // ---------------- bathroom ----------------
  it('clawfoot', 'Clawfoot tub', 3600, 'home', 'Bathroom', R2, 'clawfoot', 'Cast iron, brass feet, already full. Soak for an hour.', { act: 'relax', label: 'Take a bath (1h, eases burnout)', comfort: 3 }),
  it('shower', 'Walk-in shower', 2800, 'home', 'Bathroom', R2, 'shower', 'Glass, subway tile, a rain head.', { comfort: 2 }),
  it('toilet', 'Toilet', 450, 'any', 'Bathroom', R2, 'toilet', 'Every home needs one. Some offices too.', { comfort: 1, morale: 0.2 }),
  it('bath_vanity', 'Bathroom vanity', 1400, 'any', 'Bathroom', R2, 'bath_vanity', 'Walnut cabinet, marble top, vessel sink, brass tap and mirror.', { comfort: 1.2 }),
  it('towel_rack', 'Towel rack', 140, 'home', 'Bathroom', R2, 'towel_rack', 'Brass, with fluffy towels.', { comfort: 0.4 }),

  // ---------------- lighting ----------------
  it('arc_lamp', 'Arc floor lamp', 480, 'any', 'Lighting', R2, 'arc_lamp', 'Marble base, chrome arc, a pool of light over the sofa.', { comfort: 1.2, morale: 0.2 }),
  it('tripod_lamp', 'Tripod lamp', 260, 'any', 'Lighting', R1, 'tripod_lamp', 'Walnut legs, a linen drum shade.', { comfort: 1 }),
  it('torchiere', 'Torchiere', 160, 'any', 'Lighting', R1, 'torchiere', 'Bounces light off the ceiling.', { comfort: 0.6, focus: 0.1 }),
  it('paper_lantern', 'Paper lantern lamp', 120, 'any', 'Lighting', R1, 'paper_lantern', 'Soft, round, cheap, perfect.', { comfort: 0.8 }),
  it('table_lamp', 'Side table with lamp', 380, 'any', 'Lighting', R1, 'table_lamp', 'A ceramic lamp on a walnut end table.', { comfort: 1 }),
  neon, it('neon_vibes', 'Neon sign: GOOD VIBES', 420, 'any', 'Lighting', R2, flat('neon_vibes'), 'Cyan neon. The office will post it.', { comfort: 0.6, morale: 0.6, swatch: '#4fd0ff', variantOf: 'neon_open' }),
  it('pendants', 'Pendant light trio', 700, 'any', 'Lighting', R2, flat('pendants'), 'Three brass pendants. Hang them over a table or the island.', { comfort: 1, morale: 0.3 }),

  // ---------------- decor ----------------
  wallArt, it('wall_art2', 'Portrait canvas', 520, 'any', 'Decor', R2, flat('wall_art2'), 'Tall canvas in a gold frame.', { comfort: 0.8, morale: 0.3, swatch: '#c9a23a', variantOf: 'wall_art' }),
  it('wall_art3', 'Panoramic canvas', 750, 'any', 'Decor', R2, flat('wall_art3'), 'Wide canvas in a white frame.', { comfort: 0.9, morale: 0.3, swatch: '#f1efea', variantOf: 'wall_art' }),
  it('gallery_wall', 'Gallery wall', 900, 'any', 'Decor', R2, flat('gallery_wall'), 'Six framed prints arranged just so.', { comfort: 1.2, morale: 0.4 }),
  it('round_mirror', 'Round brass mirror', 350, 'any', 'Decor', R2, flat('round_mirror'), 'Makes the room feel bigger.', { comfort: 0.6 }),
  it('wall_clock', 'Wall clock', 90, 'any', 'Decor', R2, flat('wall_clock'), 'Walnut rim. It is always later than you think.', { comfort: 0.2, focus: 0.1 }),
  it('world_map', 'World map', 260, 'any', 'Decor', R2, flat('world_map'), 'Pins in the places you have delivered.', { comfort: 0.4, morale: 0.3 }),
  it('globe', 'Library globe', 450, 'any', 'Decor', R1, 'globe', 'Brass meridian, walnut stand.', { comfort: 0.6, focus: 0.1 }),
  it('sculpture', 'Brass sculpture on plinth', 1800, 'any', 'Decor', R1, 'sculpture', 'Nobody knows what it is. Everyone has an opinion.', { comfort: 1, morale: 0.5 }),
  it('flower_vase', 'Fresh flowers', 80, 'any', 'Decor', R1, 'flower_vase', 'A ceramic vase of seasonal flowers.', { comfort: 0.6, morale: 0.3 }),
  it('pampas', 'Pampas grass vase', 150, 'any', 'Decor', R1, 'pampas', 'Tall dried plumes in a clay vase.', { comfort: 0.6 }),
  it('fireplace', 'Electric fireplace', 2200, 'any', 'Decor', R2, 'fireplace', 'Marble surround, flickering logs, art on the mantel. Instantly cozy.', { comfort: 3, morale: 1 }),
  it('guitar', 'Acoustic guitar on stand', 600, 'home', 'Decor', R1, 'guitar', 'Play a few chords and forget about the protest.', { act: 'play', label: 'Play guitar (1h, eases burnout)', comfort: 1 }),
  it('turntable', 'Record console', 1400, 'any', 'Entertainment', R2, 'turntable', 'Turntable, bookshelf speakers, a crate of vinyl.', { act: 'play', label: 'Put on a record (1h, eases burnout)', comfort: 1.5, morale: 0.6 }),
  it('piano', 'Upright piano', 5200, 'any', 'Entertainment', R2, 'piano', 'Gloss black, with a bench. Play to unwind.', { act: 'play', label: 'Play the piano (1h, eases burnout)', comfort: 2, morale: 1 }),
  it('grand_piano', 'Grand piano', 26000, 'any', 'Entertainment', R4, 'grand_piano', 'A baby grand with the lid up. The most expensive way to relax.', { act: 'play', label: 'Play the grand (1h, eases burnout)', comfort: 4, morale: 2, moveFee: 1200 }),
  it('dog_bed', 'Dog bed (with dog)', 300, 'home', 'Decor', R1, 'dog_bed', 'A golden retriever is included. He is a very good boy.', { comfort: 2.5, morale: 0.5, tags: 'pet' }),
  it('cat_tree', 'Cat tree (with cat)', 260, 'home', 'Decor', R1, 'cat_tree', 'Sisal posts, a cave and a judgmental cat.', { comfort: 2, tags: 'pet' }),
  it('trophy_case', 'Trophy case', 1600, 'any', 'Decor', R2, 'trophy_case', 'Cups and plaques for every contract win. Visitors notice.', { comfort: 0.6, morale: 0.8 }),
  it('flag_us', 'Flag on stand', 400, 'any', 'Decor', R1, 'flag_us', 'Brass pole and eagle finial. Every federal contractor needs one.', { morale: 0.3 }),

  // ---------------- plants ----------------
  it('snake_plant', 'Snake plant', 70, 'any', 'Plants', R1, 'snake_plant', 'Impossible to kill.', { comfort: 0.5, morale: 0.3 }),
  it('monstera', 'Monstera', 160, 'any', 'Plants', R1, 'monstera', 'Big split leaves, big personality.', { comfort: 0.8, morale: 0.4 }),
  it('cactus_trio', 'Cactus trio', 60, 'any', 'Plants', R1, 'cactus_trio', 'Three cacti in colored pots.', { comfort: 0.4, morale: 0.2 }),
  it('olive_tree', 'Olive tree', 260, 'any', 'Plants', R1, 'olive_tree', 'Silvery leaves, a twisted trunk.', { comfort: 0.9, morale: 0.4 }),
  it('palm', 'Kentia palm', 220, 'any', 'Plants', R1, 'palm', 'Hotel-lobby energy.', { comfort: 0.9, morale: 0.4 }),
  it('bonsai', 'Bonsai on stand', 380, 'any', 'Plants', R1, 'bonsai', 'Patience, in a tray.', { comfort: 0.8, focus: 0.3 }),
  it('planter_box', 'Long planter', 300, 'any', 'Plants', R2, 'planter_box', 'A row of shrubs in a wood box. Makes a soft divider.', { comfort: 0.8, morale: 0.5 }),
  it('fern_stand', 'Fern on plant stand', 140, 'any', 'Plants', R1, 'fern_stand', 'A Boston fern spilling over a stand.', { comfort: 0.7, morale: 0.3 }),

  // ---------------- rugs ----------------
  roundRug, variant(roundRug, 'round_rug_rust', 'Round wool rug, terracotta', '#c0703a'),
  it('persian', 'Persian rug', 2400, 'any', 'Rugs', R2, flat('persian'), 'Hand-knotted look, a medallion, fringe.', { flat: true, comfort: 2 }),
  shag, variant(shag, 'shag_grey', 'Shag rug, grey', '#8c8a83'),
  it('runner', 'Striped runner', 220, 'any', 'Rugs', R2, flat('runner'), 'For hallways.', { flat: true, comfort: 0.5 }),
  it('kilim', 'Kilim rug', 800, 'any', 'Rugs', R2, flat('kilim'), 'Flat-woven diamonds in rust, navy and green.', { flat: true, comfort: 1.2 }),

  // ---------------- electronics and entertainment ----------------
  it('media_wall', 'Home theater wall', 6500, 'any', 'Entertainment', R2, 'media_wall', '75-inch screen, soundbar, tower speakers, a console. Watch something. In an office it doubles as a demo screen.', { act: 'tv', comfort: 3.5, morale: 1, collab: 0.5 }),
  it('projector', 'Projector screen', 1800, 'any', 'Entertainment', R2, flat('projector'), 'Pull-down screen. Movie night, or a briefing.', { act: 'tv', comfort: 2, collab: 0.8 }),
  it('speakers', 'Bookshelf speakers on stands', 900, 'any', 'Entertainment', R2, 'speakers', 'Walnut cabinets, real bass.', { comfort: 1, morale: 0.4 }),
  it('jukebox', 'Jukebox', 5500, 'any', 'Entertainment', R2, 'jukebox', 'Bubble tubes and a glowing arch. Three plays for a quarter.', { act: 'play', label: 'Play the jukebox (1h, eases burnout)', comfort: 1.5, morale: 1.5, space: 'play' }),
  it('pinball', 'Pinball machine', 6500, 'any', 'Entertainment', R4, 'pinball', 'Bumpers, a backglass, one more ball.', { act: 'play', comfort: 1.5, morale: 1.5, space: 'play' }),
  it('foosball', 'Foosball table', 1100, 'any', 'Entertainment', R2, 'foosball', 'No spinning. In an office: team socials land better.', { act: 'play', comfort: 1, morale: 1.5, collab: 0.8, space: 'play' }),
  it('air_hockey', 'Air hockey table', 2600, 'any', 'Entertainment', R2, 'air_hockey', 'LED scoreboard, two mallets, endless rematches.', { act: 'play', comfort: 1.2, morale: 1.8, collab: 0.8, space: 'play' }),
  it('dartboard', 'Dartboard cabinet', 350, 'any', 'Entertainment', R2, flat('dartboard'), 'Hang it on a wall. Mind the throw line.', { act: 'play', comfort: 0.6, morale: 0.8, space: 'play' }),
  it('poker_table', 'Poker table', 3200, 'any', 'Entertainment', R2, 'poker_table', 'Felt, a padded rail, chips and six chairs. Friday game.', { act: 'play', comfort: 2, morale: 1.5, collab: 1, space: 'play' }),
  it('dj_booth', 'DJ booth', 4800, 'any', 'Entertainment', R2, 'dj_booth', 'Two decks, a mixer, LED trim. Holiday party sorted.', { act: 'play', label: 'Mix a set (1h, eases burnout)', comfort: 1.5, morale: 2, space: 'play' }),
  it('vr_mat', 'VR play space', 1100, 'home', 'Entertainment', R1, flat('vr_mat'), 'A padded mat with glowing corners and a headset.', { act: 'play', flat: true, comfort: 1 }),
  it('gaming_couch', 'Gaming couch', 1500, 'home', 'Entertainment', R4, 'gaming_couch', 'Low sofa with two controllers on the cushions.', { act: 'play', comfort: 2, swatch: '#2b3a55' }),

  // ---------------- gym ----------------
  it('spin_bike', 'Spin bike', 1500, 'any', 'Gym', R4, 'spin_bike', 'Chrome flywheel and a screen. Cardio at home: intervals like the treadmill.', { act: 'gym', gym: ['tread'], label: 'Ride the spin bike (cardio intervals)', morale: 0.4 }),
  it('elliptical', 'Elliptical', 2100, 'any', 'Gym', R4, 'elliptical', 'Low impact cardio. Intervals like the treadmill.', { act: 'gym', gym: ['tread'], label: 'Work out on the elliptical (cardio intervals)', morale: 0.4 }),
  it('stair_climber', 'Stair climber', 3800, 'any', 'Gym', R4, 'stair_climber', 'A revolving staircase. Brutal. Cardio intervals.', { act: 'gym', gym: ['tread'], label: 'Climb (cardio intervals)', morale: 0.4 }),
  it('power_rack', 'Power rack and bench', 3200, 'any', 'Gym', R4, 'power_rack', 'Full cage, pull-up bar, loaded barbell, bench, lifting platform. Squats, bench and deadlifts.', { act: 'gym', gym: ['squat', 'bench', 'dead'], morale: 0.6 }),
  it('kettlebells', 'Kettlebell rack', 650, 'any', 'Gym', R2, 'kettlebells', 'Ten bells on a two-tier rack. Curls and swings.', { act: 'gym', gym: ['curl'], morale: 0.2 }),
  it('cable_machine', 'Cable crossover', 4200, 'any', 'Gym', R2, 'cable_machine', 'Two weight stacks and pulleys. Curls and presses.', { act: 'gym', gym: ['curl', 'bench'], morale: 0.5 }),
  it('pullup', 'Pull-up and dip station', 450, 'any', 'Gym', R2, 'pullup', 'Pull-ups, dips, knee raises. Curls count too.', { act: 'gym', gym: ['curl'], morale: 0.2 }),
  it('punching_bag', 'Heavy bag on stand', 500, 'any', 'Gym', R1, 'punching_bag', 'Hit it after a debrief. Eases burnout.', { act: 'relax', label: 'Hit the heavy bag (1h, eases burnout)', morale: 0.4 }),
  it('stretch_zone', 'Stretch zone', 220, 'any', 'Gym', R2, flat('stretch_zone'), 'Two mats, a ball, a roller, a block. Stretch daily.', { act: 'stretch', flat: true, comfort: 0.6, morale: 0.3 }),
  it('sauna', 'Home sauna', 9500, 'any', 'Gym', R2, 'sauna', 'Cedar benches, hot rocks, a glass door. Sweat out the quarter.', { act: 'relax', label: 'Sit in the sauna (1h, eases burnout)', comfort: 4, morale: 1.5, moveFee: 1500 }),

  // ---------------- office systems ----------------
  cube, variant(cube, 'cube_blue', 'Workstation cube, navy panels', '#3f5e7a'), variant(cube, 'cube_green', 'Workstation cube, sage panels', '#5f7d6a'),
  { ...variant(cube, 'cube_low', 'Low-panel cube', '#c9bfae', 2100), focus: 0.5, collab: 0.3 },
  it('cube_quad', 'Cube pod (4)', 8800, 'office', 'Office', R2, quadParts, 'Four workstation cubes on a shared spine. The fastest way to seat a team.', { seats: seatsOf(quadParts), desks: 4, focus: 2.8, tags: 'cubicle' }),
  it('bench_desks', 'Benching desks (4)', 5600, 'office', 'Office', R2, benchParts, 'Four seats on one long top with a low screen. Open and collaborative.', { seats: seatsOf(benchParts), desks: 4, collab: 1.6, focus: 0.4, tags: 'desk open' }),
  it('pod2', 'Meeting pod (2)', 12000, 'office', 'Office', R4, 'pod2', 'A felt-lined glass pod with two benches, a table and a screen. Private calls and one-on-ones.', { focus: 2, collab: 1.5, morale: 0.6, space: 'private', tags: 'booth phone' }),
  it('focus_pod', 'Focus pod', 9500, 'office', 'Office', R4, 'focus_pod', 'A one-person pod with a desk and a door. Deep work.', { seats: [{ dx: -0.1, dy: -0.15 }], desks: 1, focus: 3, morale: 0.4, tags: 'booth' }),
  it('walled_office', 'Walled private office', 11000, 'office', 'Office', R4, 'walled_office', 'Real drywall, a door, a desk, two guest chairs and a bookcase. Big focus boost, and somewhere quiet for one-on-ones.', { seats: [{ dx: 0, dy: -0.1 }], desks: 1, focus: 3, morale: 1.2, space: 'private', moveFee: 2500, tags: 'room' }),
  it('exec_office', 'Executive corner office', 24000, 'office', 'Office', R4, 'exec_office', 'Wood-paneled 3.6 m office with a partners desk and two armchairs. Wall yourself off in style.', { seats: [{ dx: 0, dy: -0.35 }], desks: 1, focus: 3.5, morale: 2, space: 'private', moveFee: 4000, tags: 'room' }),
  it('nap_pod', 'Nap pod', 8000, 'office', 'Office', R4, 'nap_pod', 'Twenty minutes in the pod and the afternoon is saved.', { act: 'nap', morale: 1.5, focus: 0.5 }),
  it('server_rack', 'Server racks', 15000, 'office', 'Office', R2, 'server_rack', 'Two racks of blinking lights. Your own lab for demos and dev work.', { focus: 1, collab: 0.5, tags: 'it computer' }),

  // ---------------- meetings ----------------
  it('conf_room', 'Glass conference room', 32000, 'office', 'Meetings', R1, 'conf_room', 'A 4.5 by 3.5 m glass room with a table for eight and a wall screen. Host partner executives for formal meetings.', { collab: 6, focus: 1, space: 'meet', moveFee: 5000, guestSeat: [-0.8, 0.8] }),
  it('conf_setup', 'Boardroom setup', 14000, 'office', 'Meetings', R2, 'conf_setup', 'Boat-shaped table, eight leather chairs, a 65-inch display with a camera. Host partner executives for formal meetings.', { collab: 5.5, space: 'meet', moveFee: 800, guestSeat: [-0.75, 0.85] }),
  it('round_meet', 'Round meeting table', 2200, 'office', 'Meetings', R1, 'round_meet', 'Four chairs round a white table. Quick syncs.', { collab: 2, space: 'meet', guestSeat: [-0.6, 0.6] }),
  it('huddle', 'Huddle table with screen', 3400, 'office', 'Meetings', R2, 'huddle', 'Standing-height table, stools and a screen on a felt panel.', { collab: 2.5, focus: 0.3 }),
  it('tv_cart', 'Video conference cart', 2600, 'office', 'Meetings', R2, 'tv_cart', 'Screen, camera, soundbar on wheels. Remote staff join meetings.', { collab: 1.5 }),
  it('mobile_wb', 'Mobile whiteboard', 450, 'office', 'Meetings', R4, 'mobile_wb', 'Double-sided, on casters, already full of win themes.', { collab: 1.2 }),
  it('flipchart', 'Flip chart easel', 180, 'office', 'Meetings', R4, 'flipchart', 'For brainstorming. The markers are all dry.', { collab: 0.6 }),
  it('lectern', 'Lectern', 900, 'office', 'Meetings', R4, 'lectern', 'Practice your orals presentation here.', { collab: 0.5, focus: 0.3 }),

  // ---------------- break room ----------------
  it('communal_table', 'Communal table', 3200, 'office', 'Break room', R2, 'communal_table', 'A long wood table with benches. Lunch, laptops, gossip.', { collab: 2.2, morale: 1, space: 'kitchen' }),
  it('espresso_cart', 'Espresso cart', 2400, 'any', 'Break room', R2, 'espresso_cart', 'A red espresso machine on a marble-top cart. Free coffee.', { act: 'coffee', collab: 1, morale: 1 }),
  it('micro_station', 'Microwave station', 2200, 'office', 'Break room', R2, 'micro_station', 'Two microwaves, a toaster, a kettle, a passive-aggressive sign.', { act: 'cook', collab: 1, morale: 0.8, space: 'kitchen' }),
  it('glass_fridge', 'Drinks fridge', 2600, 'office', 'Break room', R2, 'glass_fridge', 'Glass door, rows of cans, glowing header. Free drinks.', { morale: 1.5 }),
  it('snack_wall', 'Snack wall', 2400, 'office', 'Break room', R2, 'snack_wall', 'Thirty jars of snacks. Recruiting calls it a perk.', { morale: 1.8, collab: 0.5 }),
  it('kegerator', 'Kegerator', 2000, 'office', 'Break room', R2, 'kegerator', 'Three taps. Friday afternoons, responsibly.', { morale: 2, collab: 0.8 }),
  it('tea_bar', 'Tea and fruit bar', 1800, 'office', 'Break room', R2, 'tea_bar', 'Hot water tap, a dozen teas, a fruit bowl.', { morale: 1, collab: 0.5 }),

  // ---------------- front office ----------------
  it('reception2', 'Curved reception desk', 9500, 'office', 'Front office', R2, 'reception2', 'Slatted walnut, a stone top, a lit logo wall. Candidates and customers are impressed.', { morale: 1, collab: 0.5, moveFee: 600 }),
  it('waiting_chairs', 'Waiting area', 1300, 'office', 'Front office', R2, 'waiting_chairs', 'Three beam chairs and a side table with magazines.', { morale: 0.3 }),
  it('copier', 'Multifunction copier', 4200, 'office', 'Front office', R2, 'copier', 'Prints, scans, staples, jams. Gold-team binders in minutes.', { focus: 0.6 }),
  it('shredder', 'Shredder', 300, 'office', 'Front office', R1, 'shredder', 'CUI goes in. Confetti comes out.', { focus: 0.1 }),
  it('mail_shelves', 'Mailroom shelves', 1100, 'office', 'Front office', R2, 'mail_shelves', 'Cubbies, a cabinet, boxes waiting for pickup.', { focus: 0.2 }),
  it('bulletin', 'Bulletin board', 160, 'office', 'Front office', R2, flat('bulletin'), 'Cork with notes, flyers and a lost-and-found plea. Hang it on a wall.', { collab: 0.4, morale: 0.2 }),

  // ---------------- outdoor / balcony ----------------
  it('patio_set', 'Patio dining set', 1600, 'any', 'Outdoor', R1, 'patio_set', 'Glass table, umbrella, four chairs.', { comfort: 2, collab: 0.8 }),
  it('adirondack', 'Adirondack chair', 280, 'any', 'Outdoor', R4, 'adirondack', 'Slatted and low. Lake-house energy on a balcony.', { comfort: 1 }),
  it('grill', 'Gas grill', 1100, 'any', 'Outdoor', R2, 'grill', 'Four burners, side shelves, tongs. Cook here.', { act: 'cook', comfort: 1, morale: 0.8 }),
  it('hammock', 'Hammock on stand', 650, 'any', 'Outdoor', R2, 'hammock', 'A striped hammock on a curved wood stand. Nap here.', { act: 'nap', comfort: 2 }),
  it('fire_pit', 'Fire pit', 1200, 'any', 'Outdoor', R1, 'fire_pit', 'Stone ring, crackling logs.', { act: 'relax', label: 'Sit by the fire (1h, eases burnout)', comfort: 2.5, morale: 1 }),
  it('herb_garden', 'Raised herb garden', 400, 'any', 'Outdoor', R2, 'herb_garden', 'Basil, mint, rosemary and a watering can.', { comfort: 1, morale: 0.4 }),
  it('hot_tub', 'Hot tub', 12000, 'home', 'Outdoor', R1, 'hot_tub', 'Six seats, glowing water, steps and a towel. The best seat in the house.', { act: 'relax', label: 'Soak in the hot tub (1h, eases burnout)', comfort: 5, moveFee: 1500 }),
  it('lounger', 'Sun lounger', 500, 'any', 'Outdoor', R4, 'lounger', 'Teak frame, thick pad, a pool towel.', { act: 'nap', comfort: 1.2 }),
  it('bike', 'Commuter bike', 900, 'any', 'Outdoor', R2, 'bike', 'Parked by the door. A reminder that you could ride in.', { comfort: 0.3, morale: 0.2 }),

  // ---------------- walls, partitions, doors ----------------
  drywall, variant(drywall, 'drywall_navy', 'Drywall partition, navy', '#2f4a5e'),
  it('brick_half', 'Brick half wall (2 m)', 1600, 'any', 'Walls & doors', R2, 'brick_half', 'Waist-high brick with a wood cap. Divides without closing in.', { focus: 0.3, comfort: 0.5 }),
  it('half_wall_planter', 'Planter half wall (2 m)', 1300, 'any', 'Walls & doors', R2, 'half_wall_planter', 'Wood half wall topped with greenery.', { focus: 0.3, morale: 0.5, comfort: 0.6 }),
  it('glass_door', 'Glass door (1.2 m)', 1500, 'any', 'Walls & doors', R2, flat('glass_door'), 'A framed glass door, standing open. Put it in a gap in your walls.', { focus: 0.2 }),
  it('wood_door', 'Wood door (1.1 m)', 900, 'any', 'Walls & doors', R2, flat('wood_door'), 'A paneled door with a brass knob, half open. Put it in a gap in your walls.', { comfort: 0.2 }),
  it('folding_screen', 'Folding screen', 420, 'any', 'Walls & doors', R2, 'folding_screen', 'Four linen panels in a walnut frame. A changing corner or a privacy nook.', { comfort: 0.6, focus: 0.3 }),
  acoustic, variant(acoustic, 'acoustic_grey', 'Acoustic screen, grey', '#8c8a83'),
  it('shelf_divider', 'Shelving divider', 900, 'any', 'Walls & doors', R2, 'shelf_divider', 'Open oak shelves with books and plants. Divides a room and holds stuff.', { focus: 0.4, comfort: 0.8 }),
  it('stanchions', 'Rope stanchions', 450, 'any', 'Walls & doors', R2, 'stanchions', 'Brass posts and velvet rope. VIPs only.', { morale: 0.2 }),
];
