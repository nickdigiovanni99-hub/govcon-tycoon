// Build mode: everything you can buy and place in your home or office.
// A piece is one or more sprite parts from the catalog atlas (assets/catalog), placed relative to the
// piece's anchor and turned with it. Seats are where people sit (office desks) or what the piece does (home).
export interface Part { s: string; dx?: number; dy?: number; dr?: number; solid?: boolean }
export interface Furn {
  id: string; name: string; price: number; where: 'home' | 'office' | 'any'; group: string;
  rots: number[]; parts: Part[]; seats?: { dx: number; dy: number }[]; desc: string;
  act?: 'sleep' | 'laptop' | 'coffee' | 'cook' | 'tv' | 'play' | 'nap' | 'wardrobe' | 'mydesk' | 'gym' | 'stretch' | 'relax';
  /** Overrides the prompt shown when you use it (e.g. "Play the piano"). */
  label?: string;
  /** Color variants: the base piece lists its swatch; each variant names the base it belongs to. */
  swatch?: string; variantOf?: string;
  /** Where a visiting partner sits at a meeting table, relative to the piece. */
  guestSeat?: [number, number];
  /** Extra words that build-mode search should match. */
  tags?: string;
  /** In an office: what kind of gathering space it makes (hosting partners, socializing with staff). */
  space?: 'meet' | 'lounge' | 'play' | 'kitchen' | 'private';
  /** Home gym: the exercises this equipment allows (ids from the gym minigames). */
  gym?: string[];
  moveFee?: number; comfort?: number; collab?: number; focus?: number; morale?: number; desks?: number; flat?: boolean;
}
import { MORE } from './furniture_more';
export const R4 = [0, 90, 180, 270], R2 = [0, 90], R1 = [0];
export const one = (s: string, solid = true): Part[] => [{ s, solid }];
export const deskWithChair = (s: string, cy = -0.7): Part[] => [{ s }, { s: 'office_chair', dy: cy, dr: 180, solid: false }];
export const FURN: Furn[] = [
  // ---- home ----
  { id: 'bed', name: 'Queen bed', price: 900, where: 'home', group: 'Bedroom', rots: R4, parts: one('bed'), act: 'sleep', comfort: 3, desc: 'Sleep here. A real bed beats the couch.' },
  { id: 'nightstand', name: 'Nightstand with lamp', price: 150, where: 'home', group: 'Bedroom', rots: R1, parts: one('nightstand'), comfort: 1, desc: 'A warm lamp for winding down.' },
  { id: 'bookshelf', name: 'Bookshelf', price: 350, where: 'any', group: 'Storage', rots: R4, parts: one('bookshelf'), act: 'wardrobe', comfort: 1, focus: 0.5, desc: 'Books, and the closet is behind it. Change clothes here.' },
  { id: 'home_desk', name: 'Home desk', price: 400, where: 'home', group: 'Desks', rots: R4, parts: deskWithChair('home_desk'), act: 'laptop', desc: 'Your laptop lives here.' },
  { id: 'gaming_desk', name: 'Gaming battlestation', price: 3200, where: 'home', group: 'Entertainment', rots: R4, parts: deskWithChair('gaming_desk'), act: 'play', comfort: 2, desc: 'Two monitors, RGB, a tower that hums. Game nights burn off stress.' },
  { id: 'kitchen', moveFee: 400, name: 'Kitchen counter', price: 6000, where: 'any', group: 'Kitchen', rots: R4, parts: one('kitchen'), act: 'cook', collab: 2, morale: 1.5, space: 'kitchen', desc: 'Cook at home: cheaper than eating out and counts as lunch. In an office it is the break room: team lunches, and guests get fed.' },
  { id: 'fridge', name: 'Refrigerator', price: 1800, where: 'any', group: 'Kitchen', rots: R4, parts: one('fridge'), act: 'cook', morale: 0.5, desc: 'Stocked snacks.' },
  { id: 'coffee_maker', name: 'Espresso machine', price: 450, where: 'home', group: 'Kitchen', rots: R4, parts: one('coffee_maker'), act: 'coffee', comfort: 1, desc: 'Coffee at home for a dollar. No more walking to Daily Grind.' },
  { id: 'dining_table', name: 'Dining table', price: 1400, where: 'home', group: 'Tables', rots: R2, parts: one('dining_table'), comfort: 2, desc: 'A real table for real meals.' },
  { id: 'sofa', swatch: '#7b6a8c', name: 'Sofa', price: 1200, where: 'any', group: 'Seating', rots: R4, parts: one('sofa'), act: 'nap', comfort: 2, morale: 0.5, space: 'lounge', desc: 'Power naps: an hour for a burst of energy. In an office, somewhere to sit a guest or hang out with the team.' },
  { id: 'sofa_big', swatch: '#3f6f6a', name: 'Big sectional', price: 2400, where: 'any', group: 'Seating', rots: R4, parts: one('sofa_big'), act: 'nap', comfort: 3, morale: 1, collab: 0.5, space: 'lounge', desc: 'Room for everyone. In an office it counts as lounge seating for guests and team socials.' },
  { id: 'armchair', name: 'Leather armchair', price: 700, where: 'any', group: 'Seating', rots: R4, parts: one('armchair'), comfort: 1.5, desc: 'For reading capture plans with a scotch.' },
  { id: 'coffee_table', name: 'Coffee table', price: 300, where: 'any', group: 'Tables', rots: R2, parts: one('coffee_table'), comfort: 0.5, desc: 'Somewhere to put your feet.' },
  { id: 'tv_console', name: 'TV and soundbar', price: 1500, where: 'home', group: 'Entertainment', rots: R4, parts: one('tv_console'), act: 'tv', comfort: 2, desc: 'Watch something. Time for yourself lowers burnout.' },
  { id: 'rug', name: 'Area rug', price: 400, where: 'any', group: 'Rugs', rots: R2, parts: [{ s: 'rug', solid: false }], flat: true, comfort: 1, desc: 'Ties the room together.' },
  { id: 'floor_lamp', name: 'Floor lamp', price: 180, where: 'any', group: 'Lighting', rots: R1, parts: one('floor_lamp'), comfort: 1, desc: 'Warm light in the evening.' },
  { id: 'aquarium', moveFee: 150, name: 'Aquarium', price: 1200, where: 'any', group: 'Decor', rots: R4, parts: one('aquarium'), comfort: 2, morale: 1, desc: 'Fish are calming. Proven science, probably.' },
  { id: 'bar_cart', name: 'Bar cart', price: 600, where: 'any', group: 'Kitchen', rots: R2, parts: one('bar_cart'), comfort: 1, morale: 0.5, desc: 'For closing celebrations.' },
  { id: 'arcade', name: 'Arcade cabinet', price: 2800, where: 'any', group: 'Entertainment', rots: R4, parts: one('arcade'), act: 'play', comfort: 1.5, morale: 1.5, space: 'play', desc: 'One more credit. In an office, team socials and hanging out land better.' },
  { id: 'pool_table', moveFee: 250, name: 'Pool table', price: 4500, where: 'any', group: 'Entertainment', rots: R2, parts: one('pool_table'), act: 'play', comfort: 2, morale: 2, collab: 1, space: 'play', desc: 'Rack them up. In an office: team socials, and partners who come by relax over a game.' },
  // ---- home gym: work out at home with the gym minigames, limited to what you own ----
  { id: 'treadmill', name: 'Treadmill', price: 2200, where: 'home', group: 'Gym', rots: R4, parts: one('treadmill'), act: 'gym', gym: ['tread'], desc: 'Cardio at home: treadmill intervals, no drive to the gym. Home workouts earn a bit less fitness than a real gym.' },
  { id: 'rower', name: 'Rowing machine', price: 1300, where: 'home', group: 'Gym', rots: R4, parts: one('rower'), act: 'gym', gym: ['row'], desc: 'Cardio at home: rowing intervals. Quieter than the treadmill, says your downstairs neighbor.' },
  { id: 'bench_rack', name: 'Weight bench and rack', price: 1600, where: 'home', group: 'Gym', rots: R4, parts: one('bench_press'), act: 'gym', gym: ['bench', 'squat', 'dead'], desc: 'Strength at home: bench press, squats and deadlifts. The floor is rated for it. Probably.' },
  { id: 'dumbbells', name: 'Dumbbell set and rack', price: 700, where: 'home', group: 'Gym', rots: R4, parts: one('dumbbell_rack'), act: 'gym', gym: ['curl'], desc: 'Strength at home: dumbbell curls. Pair with cardio for the mix bonus.' },
  { id: 'yoga_mat', name: 'Yoga mat', price: 80, where: 'home', group: 'Gym', rots: R2, parts: [{ s: 'yoga_mat', solid: false }], flat: true, act: 'stretch', comfort: 0.5, desc: 'Stretch for 30 minutes once a day: a little energy back and a little less burnout.' },
  { id: 'plant', name: 'Potted plant', price: 60, where: 'any', group: 'Plants', rots: R1, parts: one('plant'), comfort: 0.5, morale: 0.3, desc: 'Green things make people happier.' },
  { id: 'tall_plant', name: 'Fiddle-leaf fig', price: 140, where: 'any', group: 'Plants', rots: R1, parts: one('tall_plant'), comfort: 0.7, morale: 0.4, desc: 'The official tree of startups.' },
  // ---- office ----
  { id: 'workstation', name: 'Open desk', price: 1200, where: 'office', group: 'Office', rots: R4, parts: deskWithChair('workstation'), seats: [{ dx: 0, dy: -0.7 }], desks: 1, collab: 0.4, desc: 'One seat on an open floor. Easy to collaborate, noisy to focus.' },
  { id: 'cubicle', name: 'Cubicle', price: 1800, where: 'office', group: 'Office', rots: R4, parts: deskWithChair('cubicle'), seats: [{ dx: 0, dy: -0.7 }], desks: 1, focus: 0.5, desc: 'Panels for focus. The classic.' },
  { id: 'cubicle_pod', name: 'Cubicle pod (2)', price: 3400, where: 'office', group: 'Office', rots: R4, parts: [{ s: 'cubicle_pod' }, { s: 'office_chair', dy: -0.7, dr: 180, solid: false }, { s: 'office_chair', dy: 2.3, dr: 0, solid: false }], seats: [{ dx: 0, dy: -0.7 }, { dx: 0, dy: 2.3 }], desks: 2, focus: 0.8, desc: 'Two facing cubes on a shared spine.' },
  { id: 'standing_desk', name: 'Standing desk', price: 1600, where: 'office', group: 'Office', rots: R4, parts: one('standing_desk'), seats: [{ dx: 0, dy: -0.6 }], desks: 1, morale: 0.5, collab: 0.3, desc: 'For the person who brings up their step count.' },
  { id: 'exec_desk', name: 'Executive desk', price: 2500, where: 'any', group: 'Desks', rots: R4, parts: deskWithChair('exec_desk', -0.75), seats: [{ dx: 0, dy: -0.75 }], desks: 1, act: 'mydesk', desc: 'Walnut. The first one you place is yours.' },
  { id: 'private_office', moveFee: 1500, name: 'Glass private office', price: 9000, where: 'office', group: 'Office', rots: R4, parts: one('private_office'), seats: [{ dx: 0, dy: -0.1 }], desks: 1, focus: 2.5, morale: 1, space: 'private', desc: 'Wall someone off. Big focus boost for leaders, and a quiet room for one-on-ones with visiting partners.' },
  { id: 'glass_wall', name: 'Glass wall (2 m)', price: 900, where: 'office', group: 'Walls & doors', rots: R2, parts: one('glass_wall'), focus: 0.4, desc: 'Build your own rooms.' },
  { id: 'phone_booth', name: 'Phone booth', price: 4500, where: 'office', group: 'Office', rots: R4, parts: one('phone_booth'), focus: 2, morale: 0.5, desc: 'A quiet box for calls and deep work.' },
  { id: 'conf_table', name: 'Conference table', price: 3000, where: 'office', group: 'Meetings', rots: R2, parts: one('conf_table'), collab: 3, space: 'meet', desc: 'Color team reviews happen here. Host partner executives for a formal meeting: bigger relationship gain, more teaming offers.' },
  { id: 'conf_big', name: 'Boardroom table', price: 6000, where: 'office', group: 'Meetings', rots: R2, parts: one('conf_big'), collab: 5, space: 'meet', desc: 'Seats the whole capture team. Host partner executives for a formal meeting.' },
  { id: 'whiteboard', name: 'Whiteboard', price: 300, where: 'office', group: 'Meetings', rots: R4, parts: [{ s: 'whiteboard', solid: false }], collab: 1, desc: 'Win themes, drawn badly.' },
  { id: 'lounge_set', name: 'Lounge (sofa and table)', price: 3000, where: 'office', group: 'Meetings', rots: R4, parts: one('lounge_set'), collab: 2, morale: 1, space: 'lounge', desc: 'Where the real decisions get made. Host partners socially, hang out with staff, run team socials.' },
  { id: 'coffee_bar', moveFee: 300, name: 'Coffee bar', price: 5000, where: 'office', group: 'Break room', rots: R4, parts: one('coffee_bar'), act: 'coffee', collab: 2, morale: 2, space: 'kitchen', desc: 'The center of office life. Free coffee for everyone, coffee with staff lands better, and guests feel looked after.' },
  { id: 'water_cooler', name: 'Water cooler', price: 200, where: 'office', group: 'Break room', rots: R1, parts: one('water_cooler'), collab: 0.5, desc: 'Gossip hub.' },
  { id: 'vending', name: 'Vending machine', price: 1500, where: 'office', group: 'Break room', rots: R4, parts: one('vending'), morale: 1, desc: 'Snacks at 3 PM.' },
  { id: 'ping_pong', name: 'Ping pong table', price: 1200, where: 'office', group: 'Break room', rots: R2, parts: one('ping_pong'), morale: 2, collab: 1, space: 'play', act: 'play', desc: 'Recruiting says it helps. It does. Team socials and hanging out land better.' },
  { id: 'reception', moveFee: 200, name: 'Reception desk', price: 3500, where: 'office', group: 'Front office', rots: R4, parts: one('reception'), morale: 0.5, desc: 'Makes a first impression on candidates and customers.' },
  { id: 'printer', name: 'Printer', price: 800, where: 'office', group: 'Front office', rots: R4, parts: one('printer'), focus: 0.3, desc: 'Proposals still get printed for gold team.' },
];
export const CATEGORIES = ['Seating', 'Tables', 'Desks', 'Bedroom', 'Storage', 'Kitchen', 'Bathroom', 'Lighting', 'Decor', 'Plants', 'Rugs', 'Entertainment', 'Gym', 'Office', 'Meetings', 'Break room', 'Front office', 'Outdoor', 'Walls & doors'];
FURN.push(...MORE);
export const FURN_BY_ID: Record<string, Furn> = Object.fromEntries(FURN.map(f => [f.id, f]));
