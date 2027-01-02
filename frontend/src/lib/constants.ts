import type { EventCharacteristicId, ServiceId } from '../types';

export type PilotDivision = 'vijayawada' | 'nandigama' | 'tiruvuru';

export interface MandalOption {
  id: string;
  en: string;
  te: string;
  division: PilotDivision;
  pilotStage: 1 | 2 | 3;
}

/**
 * NTR District — 3 Revenue Divisions / Pilot Clusters (20 mandals overview)
 * Stage 1: Vijayawada Division | Stage 2: Nandigama Division | Stage 3: Tiruvuru Division
 */
export const NTR_DISTRICT_MANDALS: MandalOption[] = [
  // Vijayawada Division (Stage 1 initial pilot)
  { id: 'vijayawada', en: 'Vijayawada (Urban/Central/East/West/North)', te: 'విజయవాడ', division: 'vijayawada', pilotStage: 1 },
  { id: 'vijayawada_rural', en: 'Vijayawada Rural', te: 'విజయవాడ రూరల్', division: 'vijayawada', pilotStage: 1 },
  { id: 'ibrahimpatnam', en: 'Ibrahimpatnam', te: 'ఇబ్రహీంపట్నం', division: 'vijayawada', pilotStage: 1 },
  { id: 'g_konduru', en: 'G. Konduru', te: 'జి. కొండూరు', division: 'vijayawada', pilotStage: 1 },
  { id: 'mylavaram', en: 'Mylavaram', te: 'మైలవరం', division: 'vijayawada', pilotStage: 1 },
  { id: 'kondapalli', en: 'Kondapalli (Municipality)', te: 'కొండపల్లి', division: 'vijayawada', pilotStage: 1 },
  // Nandigama Division (Stage 2 expansion)
  { id: 'nandigama', en: 'Nandigama', te: 'నందిగామ', division: 'nandigama', pilotStage: 2 },
  { id: 'jaggaiahpet', en: 'Jaggaiahpet', te: 'జగ్గయ్యపేట', division: 'nandigama', pilotStage: 2 },
  { id: 'kanchikacherla', en: 'Kanchikacherla', te: 'కంచికచర్ల', division: 'nandigama', pilotStage: 2 },
  { id: 'penuganchiprolu', en: 'Penuganchiprolu', te: 'పెనుగంచిప్రోలు', division: 'nandigama', pilotStage: 2 },
  { id: 'chandarlapadu', en: 'Chandarlapadu', te: 'చందర్లపాడు', division: 'nandigama', pilotStage: 2 },
  { id: 'veerullapadu', en: 'Veerullapadu', te: 'వీరుల్లపాడు', division: 'nandigama', pilotStage: 2 },
  { id: 'vatsavai', en: 'Vatsavai', te: 'వత్సవాయి', division: 'nandigama', pilotStage: 2 },
  // Tiruvuru Division (Stage 3 expansion)
  { id: 'tiruvuru', en: 'Tiruvuru', te: 'తిరువూరు', division: 'tiruvuru', pilotStage: 3 },
  { id: 'a_konduru', en: 'A. Konduru', te: 'ఎ. కొండూరు', division: 'tiruvuru', pilotStage: 3 },
  { id: 'gampalagudem', en: 'Gampalagudem', te: 'గంపలగూడెం', division: 'tiruvuru', pilotStage: 3 },
  { id: 'reddigudem', en: 'Reddigudem', te: 'రెడ్డిగూడెం', division: 'tiruvuru', pilotStage: 3 },
  { id: 'vissannapet', en: 'Vissannapet', te: 'విస్సన్నపేట', division: 'tiruvuru', pilotStage: 3 },
];

export const DIVISION_LABELS: Record<PilotDivision, { en: string; te: string }> = {
  vijayawada: { en: 'Vijayawada Division (Stage 1 Pilot)', te: 'విజయవాడ డివిజన్ (దశ 1 పైలట్)' },
  nandigama: { en: 'Nandigama Division (Stage 2)', te: 'నందిగామ డివిజన్ (దశ 2)' },
  tiruvuru: { en: 'Tiruvuru Division (Stage 3)', te: 'తిరువూరు డివిజన్ (దశ 3)' },
};

export interface EventTypeOption {
  id: string;
  en: string;
  te: string;
}

export const EVENT_TYPES: EventTypeOption[] = [
  { id: 'wedding', en: 'Wedding (Pelli)', te: 'పెళ్లి / వివాహం' },
  { id: 'engagement', en: 'Engagement (Nischitartham)', te: 'నిశ్చితార్థం' },
  { id: 'naming', en: 'Naming Ceremony (Namakaranam)', te: 'నామకరణం' },
  { id: 'housewarming', en: 'Housewarming (Gruhapravesam)', te: 'గృహప్రవేశం' },
  { id: 'birthday', en: 'Birthday / Anniversary', te: 'పుట్టినరోజు / వార్షికోత్సవం' },
  { id: 'corporate', en: 'Corporate Event / Product Launch', te: 'కార్పొరేట్ ఈవెంట్' },
  { id: 'conference', en: 'Conference / Seminar (MICE)', te: 'కాన్ఫరెన్స్ / సెమినార్ (MICE)' },
  { id: 'exhibition', en: 'Exhibition / Trade Show (MICE)', te: 'ఎగ్జిబిషన్ / ట్రేడ్ షో' },
  { id: 'institutional', en: 'College / Hospital / Institutional Event', te: 'సంస్థాగత / కళాశాల వేడుక' },
  { id: 'community', en: 'Community / Public Cultural Gathering', te: 'సాంస్కృతిక / ప్రజా వేడుక' },
];

export interface ServiceOption {
  id: ServiceId;
  en: string;
  te: string;
  suggestedBudget: number;
}

export const SERVICE_CATALOG: ServiceOption[] = [
  { id: 'venue', en: 'Venue / Convention Hall', te: 'వేదిక / కన్వెన్షన్ హాల్', suggestedBudget: 60000 },
  { id: 'decor', en: 'Floral & Stage Decor', te: 'పూల & స్టేజ్ అలంకరణ', suggestedBudget: 40000 },
  { id: 'catering', en: 'Catering & Food Service', te: 'క్యాటరింగ్ & భోజన ఏర్పాట్లు', suggestedBudget: 85000 },
  { id: 'sound_lighting', en: 'Sound & Lighting', te: 'సౌండ్ & లైటింగ్', suggestedBudget: 25000 },
  { id: 'led_power', en: 'LED Walls, Generators & Power', te: 'LED వాల్స్, జనరేటర్లు & విద్యుత్', suggestedBudget: 30000 },
  { id: 'photography', en: 'Photography & Video', te: 'ఫోటోగ్రఫీ & వీడియో', suggestedBudget: 35000 },
  { id: 'seating_tent', en: 'Shamiyana, Seating & Tent', te: 'షామియానా, సీటింగ్ & టెంట్', suggestedBudget: 20000 },
  { id: 'priest_rituals', en: 'Traditional Ritual Supplies', te: 'సంప్రదాయ పూజా సామగ్రి', suggestedBudget: 12000 },
  { id: 'hospitality', en: 'Guest Hospitality & Valet', te: 'అతిథి ఆతిథ్యం & వాలెట్', suggestedBudget: 18000 },
  { id: 'transport_stay', en: 'Accommodation & Transportation', te: 'వసతి & రవాణా ఏర్పాట్లు', suggestedBudget: 28000 },
  { id: 'event_manager', en: 'Event Manager / Anchor / Artist', te: 'ఈవెంట్ మేనేజర్ / యాంకర్ / కళాకారులు', suggestedBudget: 25000 },
];

export interface EventCharacteristicOption {
  id: EventCharacteristicId;
  en: string;
  te: string;
}

/** Characteristics used by the preliminary department-routing engine (PDF §7.3–§7.4) */
export const EVENT_CHARACTERISTICS: EventCharacteristicOption[] = [
  { id: 'large_gathering', en: 'Big crowd (250+ people)', te: 'పెద్ద ప్రజా సమూహం (250+ అతిథులు)' },
  { id: 'temporary_stage', en: 'Stage or tent / pandal setup', te: 'తాత్కాలిక స్టేజ్ / పందిరి నిర్మాణం' },
  { id: 'public_road_use', en: 'Using a public road, procession, or street parking', te: 'పబ్లిక్ రోడ్డు వినియోగం / ఊరేగింపు' },
  { id: 'temporary_electrical', en: 'Extra power lines or generator', te: 'తాత్కాలిక విద్యుత్ / జనరేటర్ ఏర్పాటు' },
  { id: 'food_service', en: 'Food / catering at the event', te: 'ఆన్-సైట్ క్యాటరింగ్ / ఆహార సేవలు' },
  { id: 'amplified_sound', en: 'Loudspeaker, mike, or DJ sound', te: 'మైక్ / సౌండ్ సిస్టమ్ / DJ' },
  { id: 'fireworks_effects', en: 'Fireworks or smoke / spark effects', te: 'బాణసంచా లేదా ప్రత్యేక ఎఫెక్ట్‌లు' },
];

export function getServiceLabel(id: ServiceId, lang: 'en' | 'te'): string {
  const found = SERVICE_CATALOG.find((s) => s.id === id);
  return found ? found[lang] : id;
}

export function getEventTypeLabel(id: string, lang: 'en' | 'te'): string {
  const found = EVENT_TYPES.find((e) => e.id === id);
  return found ? found[lang] : id;
}

export function getMandalLabel(mandal: string, lang: 'en' | 'te'): string {
  const found = NTR_DISTRICT_MANDALS.find(
    (m) => m.id === mandal || m.en.toLowerCase() === mandal.toLowerCase()
  );
  return found ? found[lang] : mandal;
}

export function getMandalDivision(mandal: string): PilotDivision {
  const found = NTR_DISTRICT_MANDALS.find(
    (m) => m.id === mandal || m.en.toLowerCase() === mandal.toLowerCase()
  );
  return found?.division ?? 'vijayawada';
}
