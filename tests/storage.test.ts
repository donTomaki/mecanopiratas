import { describe, it, expect, beforeEach, vi } from 'vitest';
import { loadProfiles, saveProfile, deleteProfile, createProfile } from '../src/services/storage';

// Stub de localStorage en memoria
function makeLocalStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
    clear: () => store.clear(),
  };
}

beforeEach(() => {
  vi.stubGlobal('localStorage', makeLocalStorage());
});

describe('storage', () => {
  it('sin datos devuelve lista vacía', () => {
    expect(loadProfiles()).toEqual([]);
  });

  it('roundtrip: guardar y cargar un perfil', () => {
    const p = createProfile('Vera', '🦜');
    saveProfile(p);
    const loaded = loadProfiles();
    expect(loaded).toHaveLength(1);
    expect(loaded[0]).toEqual(p);
  });

  it('saveProfile hace upsert sin duplicar', () => {
    const p = createProfile('Vera', '🦜');
    saveProfile(p);
    saveProfile({ ...p, doubloons: 50 });
    const loaded = loadProfiles();
    expect(loaded).toHaveLength(1);
    expect(loaded[0].doubloons).toBe(50);
  });

  it('deleteProfile elimina por id', () => {
    const a = createProfile('Vera', '🦜');
    const b = createProfile('Leo', '🦈');
    saveProfile(a);
    saveProfile(b);
    deleteProfile(a.id);
    const loaded = loadProfiles();
    expect(loaded).toHaveLength(1);
    expect(loaded[0].name).toBe('Leo');
  });

  it('JSON corrupto → [] sin lanzar', () => {
    localStorage.setItem('mecanopiratas:v1', '{corrupto!!');
    expect(loadProfiles()).toEqual([]);
  });

  it('versión desconocida → []', () => {
    localStorage.setItem('mecanopiratas:v1', JSON.stringify({ version: 99, profiles: [{}] }));
    expect(loadProfiles()).toEqual([]);
  });

  it('createProfile genera ids únicos y defaults correctos', () => {
    const a = createProfile('Vera', '🦜');
    const b = createProfile('Vera', '🦜');
    expect(a.id).not.toBe(b.id);
    expect(a.doubloons).toBe(0);
    expect(a.activeShip).toBe('ship-classic');
    expect(a.activePet).toBeNull();
    expect(a.settings).toEqual({ sound: true, voice: true });
    expect(a.islands).toEqual({});
  });
});
