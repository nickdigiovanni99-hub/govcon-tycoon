// Outfits for the Rocketbox people (art/rbparts.py, art/rbpeople.py). Anyone can wear any outfit of their gender:
// the game keeps their own head (face, hair, skin) and puts it on the donor's clothed body, with the bare skin on
// the hands, arms and legs recoloured to match. 'own' is the clothes the person comes with.
export interface RbOutfit { label: string; kind: 'business' | 'bizcas' | 'casual' | 'gym'; g: 'm' | 'f'; donor: string }
export const RB_OUTFITS: Record<string, RbOutfit> = {
  m_suit: { label: 'Black suit', kind: 'business', g: 'm', donor: 'Business_Male_01' },
  m_navy: { label: 'Navy suit', kind: 'business', g: 'm', donor: 'Business_Male_02' },
  m_vest: { label: 'Waistcoat and tie', kind: 'business', g: 'm', donor: 'Business_Male_04' },
  m_shirt: { label: 'Shirt and slacks', kind: 'bizcas', g: 'm', donor: 'Business_Male_06' },
  m_chinos: { label: 'Shirt and chinos', kind: 'bizcas', g: 'm', donor: 'Male_Adult_14' },
  m_sweater: { label: 'Sweater and jeans', kind: 'bizcas', g: 'm', donor: 'Male_Adult_13' },
  m_tee: { label: 'Tee and jeans', kind: 'casual', g: 'm', donor: 'Male_Adult_16' },
  m_denim: { label: 'Denim jacket', kind: 'casual', g: 'm', donor: 'Male_Adult_12' },
  m_hoodie: { label: 'Hoodie', kind: 'casual', g: 'm', donor: 'Male_Adult_17' },
  m_gym: { label: 'Tank and shorts', kind: 'gym', g: 'm', donor: 'Sports_Male_04' },
  f_suit: { label: 'Black pantsuit', kind: 'business', g: 'f', donor: 'Business_Female_01' },
  f_skirt: { label: 'Skirt suit', kind: 'business', g: 'f', donor: 'Business_Female_03' },
  f_red: { label: 'Burgundy suit', kind: 'business', g: 'f', donor: 'Business_Female_02' },
  f_blouse: { label: 'Blouse and skirt', kind: 'bizcas', g: 'f', donor: 'Female_Adult_15' },
  f_sweater: { label: 'Sweater and skirt', kind: 'bizcas', g: 'f', donor: 'Female_Adult_02' },
  f_cardigan: { label: 'Cardigan', kind: 'bizcas', g: 'f', donor: 'Female_Adult_14' },
  f_tee: { label: 'Tee and jeans', kind: 'casual', g: 'f', donor: 'Female_Adult_17' },
  f_jacket: { label: 'Leather jacket', kind: 'casual', g: 'f', donor: 'Female_Adult_04' },
  f_hoodie: { label: 'Hoodie and shorts', kind: 'casual', g: 'f', donor: 'Female_Adult_12' },
  f_gym: { label: 'Gym tank and joggers', kind: 'gym', g: 'f', donor: 'Sports_Female_02' },
};
export const RB_KINDS: [RbOutfit['kind'], string][] = [['business', 'Business'], ['bizcas', 'Business casual'], ['casual', 'Casual'], ['gym', 'Gym']];
/** The body to draw for a look: an outfit donor's id, or the person's own avatar id. */
export function rbBody(rb: string, outfit?: string | null): string {
  const o = outfit && RB_OUTFITS[outfit];
  return o ? o.donor : rb;
}
/** Staff dress codes (Office settings): which outfits each code allows, by gender. */
export const RB_DRESS: Record<string, Record<string, string[]>> = {
  suits: { m: ['m_suit', 'm_navy', 'm_vest'], f: ['f_suit', 'f_skirt', 'f_red'] },
  bizcas: { m: ['m_shirt', 'm_chinos', 'm_sweater'], f: ['f_blouse', 'f_sweater', 'f_cardigan'] },
  casual: { m: ['m_tee', 'm_denim', 'm_hoodie', 'm_sweater'], f: ['f_tee', 'f_jacket', 'f_sweater', 'f_cardigan'] },
};
