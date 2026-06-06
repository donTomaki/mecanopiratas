import type { Profile } from '../core/types';

const STORE_KEY = 'mecanopiratas:v2';
const LEGACY_KEY = 'mecanopiratas:v1';
const VERSION = 2;

interface StoreShape {
  version: number;
  profiles: Profile[];
}

function parseStore(raw: string | null, expectedVersion: number): Profile[] | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      (parsed as StoreShape).version !== expectedVersion ||
      !Array.isArray((parsed as StoreShape).profiles)
    ) {
      return null;
    }
    return (parsed as StoreShape).profiles;
  } catch {
    return null;
  }
}

/** Migración v1→v2: los perfiles ganan history y keyStats vacíos. */
function migrateFromV1(): Profile[] | null {
  const v1 = parseStore(localStorage.getItem(LEGACY_KEY), 1);
  if (!v1) return null;
  const migrated = v1.map((p) => ({ ...p, history: p.history ?? [], keyStats: p.keyStats ?? {} }));
  persist(migrated);
  localStorage.removeItem(LEGACY_KEY);
  return migrated;
}

/** Carga los perfiles. Datos ausentes, corruptos o de versión desconocida → []. */
export function loadProfiles(): Profile[] {
  try {
    const v2 = parseStore(localStorage.getItem(STORE_KEY), VERSION);
    if (v2) return v2;
    // Si hay un valor v2 inválido (corrupto/versión rara) no intentamos migrar encima
    if (localStorage.getItem(STORE_KEY) !== null) return [];
    return migrateFromV1() ?? [];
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
    history: [],
    keyStats: {},
  };
}
