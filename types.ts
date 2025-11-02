export interface ArtStyle {
  id: string;
  name: string;
  prompt: string;
  imageUrl?: string;
}

export interface Character {
  name: string;
  image?: string; // base64
  description?: string;
}

export interface StoryConfig {
  prompt: string;
  pages: number;
  useTashkeel: boolean;
  useSaj: boolean;
  artStyle: ArtStyle;
  characters: Character[];
  autoModifyText: boolean;
  authorName?: string;
  authorLogo?: string; // base64
}

export interface StoryPage {
  pageNumber: number;
  text: string;
  imagePrompt: string;
  imageUrl: string | null;
}

export enum StoryGenerationStatus {
  IDLE = 'IDLE',
  GENERATING_TEXT = 'GENERATING_TEXT',
  GENERATING_IMAGES = 'GENERATING_IMAGES',
  COMPLETED = 'COMPLETED',
  ERROR = 'ERROR',
}

export interface Story {
    id: string;
    title: string;
    config: StoryConfig;
    pages: StoryPage[];
    coverImageUrl: string | null;
    createdAt: string;
}