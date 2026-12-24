
export type Room = {
  id: number;
  roomCode: string;
  roomName: string;
  description: string | null;
  area: number;
  monthlyPrice: number;
  deposit: number;
  addressLine: string;
  ward: string | null;
  district: string | null;
  city: string;
  status: "AVAILABLE" | "RENTED" | "MAINTENANCE";
  isFeatured: boolean;
  coverImageUrl: string | null;
};

export type PagedResult<T> = {
  items: T[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
};
