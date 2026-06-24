import AsyncStorage from '@react-native-async-storage/async-storage';

export type SavedIdea = {
  id: string;
  title: string;
  description: string;
  materials: string[];
  estimated_time: string;
  difficulty: string;
  category: string;
  mood: string;
  created_at: string;
  saved_at: string;
  image_base64?: string;
  image_mime?: string;
  style?: string;
};

const KEY = 'sketchspark:saved_ideas:v1';
const ONBOARD_KEY = 'sketchspark:onboarded:v1';
const MODE_KEY = 'sketchspark:gen_mode:v1';
const STYLE_KEY = 'sketchspark:style:v1';

export type GenMode = 'text' | 'image';

export async function getSavedIdeas(): Promise<SavedIdea[]> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveIdea(idea: Omit<SavedIdea, 'saved_at'>): Promise<SavedIdea[]> {
  const existing = await getSavedIdeas();
  if (existing.some((i) => i.id === idea.id)) return existing;
  const next: SavedIdea = { ...idea, saved_at: new Date().toISOString() };
  const updated = [next, ...existing];
  await AsyncStorage.setItem(KEY, JSON.stringify(updated));
  return updated;
}

export async function deleteIdea(id: string): Promise<SavedIdea[]> {
  const existing = await getSavedIdeas();
  const updated = existing.filter((i) => i.id !== id);
  await AsyncStorage.setItem(KEY, JSON.stringify(updated));
  return updated;
}

export async function isOnboarded(): Promise<boolean> {
  const raw = await AsyncStorage.getItem(ONBOARD_KEY);
  return raw === '1';
}

export async function markOnboarded(): Promise<void> {
  await AsyncStorage.setItem(ONBOARD_KEY, '1');
}

export async function getGenMode(): Promise<GenMode> {
  const raw = await AsyncStorage.getItem(MODE_KEY);
  return raw === 'text' ? 'text' : 'image';
}

export async function setGenMode(mode: GenMode): Promise<void> {
  await AsyncStorage.setItem(MODE_KEY, mode);
}

export async function getStyle(): Promise<string> {
  const raw = await AsyncStorage.getItem(STYLE_KEY);
  return raw || 'Pencil Sketch';
}

export async function setStyle(style: string): Promise<void> {
  await AsyncStorage.setItem(STYLE_KEY, style);
}
