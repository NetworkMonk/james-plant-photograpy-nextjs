export type Collection = {
  id: string;
  label: string;
  sort_order: number;
  created_at: string;
};

export type Photo = {
  id: string;
  r2_key: string;
  collection_id: string | null;
  sort_order: number;
  in_slideshow: 0 | 1;
  alt_text: string | null;
  created_at: string;
};

export type PhotoWithCollection = Photo & {
  collection_label: string | null;
};

export type CollectionWithPhotos = Collection & {
  photos: Photo[];
};
