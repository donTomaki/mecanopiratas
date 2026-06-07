import type { Profile } from '../core/types';
import type { ThemeId } from '../data/themes/types';
import { DEFAULT_THEME } from '../data/themes/registry';

const STORE_KEY = 'mecanopiratas:v3';
const LEGACY_V2_KEY = 'mecanopiratas:v2';
const LEGACY_V1_KEY = 'mecanopiratas:v1';
const VERSION = 3;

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

const prefixItem = (id: string) => (id.includes('/') ? id : `pirates/${id}`);

/** v2→v3: cada perfil gana theme='pirates' y los ids de tienda llevan prefijo. */
function toV3(profiles: any[]): Profile[] {
  return profiles.map((p) => ({
    ...p,
    theme: (p.theme as ThemeId) ?? 'pirates',
    activeShip: prefixItem(p.activeShip ?? 'ship-classic'),
    activePet: p.activePet ? prefixItem(p.activePet) : null,
    ownedItems: (p.ownedItems ?? []).map(prefixItem),
  })) as Profile[];
}

/** v1→v2: añade history y keyStats vacíos. */
function v1ToV2(profiles: any[]): any[] {
  return profiles.map((p) => ({ ...p, history: p.history ?? [], keyStats: p.keyStats ?? {} }));
}

function migrateLegacy(): Profile[] | null {
  const v2raw = localStorage.getItem(LEGACY_V2_KEY);
  if (v2raw) {
    const v2 = parseStore(v2raw, 2);
    if (v2) {
      const migrated = toV3(v2);
      persist(migrated);
      localStorage.removeItem(LEGACY_V2_KEY);
      return migrated;
    }
  }
  const v1 = parseStore(localStorage.getItem(LEGACY_V1_KEY), 1);
  if (v1) {
    const migrated = toV3(v1ToV2(v1));
    persist(migrated);
    localStorage.removeItem(LEGACY_V1_KEY);
    return migrated;
  }
  return null;
}

/** Carga los perfiles. Datos ausentes, corruptos o de versión desconocida → []. */
export function loadProfiles(): Profile[] {
  try {
    const v3 = parseStore(localStorage.getItem(STORE_KEY), VERSION);
    if (v3) return v3;
    // Si hay un valor v3 inválido (corrupto/versión rara) no intentamos migrar encima
    if (localStorage.getItem(STORE_KEY) !== null) return [];
    return migrateLegacy() ?? [];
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

export function createProfile(name: string, avatar: string, theme: ThemeId = DEFAULT_THEME): Profile {
  return {
    id: `${Date.now().toString(36)}-${(idCounter++).toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    name,
    avatar,
    theme,
    doubloons: 0,
    islands: {},
    ownedItems: [],
    activeShip: `${theme}/ship-classic`,
    activePet: null,
    settings: { sound: true, voice: true },
    createdAt: new Date().toISOString(),
    history: [],
    keyStats: {},
  };
}
