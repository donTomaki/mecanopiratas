import type { Profile } from '../core/types';

const STORE_KEY = 'mecanopiratas:v1';
const VERSION = 1;

interface StoreShape {
  version: number;
  profiles: Profile[];
}

/** Carga los perfiles. Datos ausentes, corruptos o de versión desconocida → []. */
export function loadProfiles(): Profile[] {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      (parsed as StoreShape).version !== VERSION ||
      !Array.isArray((parsed as StoreShape).profiles)
    ) {
      return [];
    }
    return (parsed as StoreShape).profiles;
  } catch {
    return [];
  }
}

function persist(profiles: Profile[]): void {
  const data: StoreShape = { version: VERSION, profiles };
  localStorage.setItem(STORE_KEY, JSON.stringify(data));
}

/** Inserta o actualiza un perfil por id. */
export function saveProfile(profile: Profile): void {
  const profiles = loadProfiles();
  const index = profiles.findIndex((p) => p.id === profile.id);
  if (index >= 0) profiles[index] = profile;
  else profiles.push(profile);
  persist(profiles);
}

export function deleteProfile(id: string): void {
  persist(loadProfiles().filter((p) => p.id !== id));
}

let idCounter = 0;

export function createProfile(name: string, avatar: string): Profile {
  return {
    id: `${Date.now().toString(36)}-${(idCounter++).toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    name,
    avatar,
    doubloons: 0,
    islands: {},
    ownedItems: [],
    activeShip: 'ship-classic',
    activePet: null,
    settings: { sound: true, voice: true },
    createdAt: new Date().toISOString(),
  };
}
