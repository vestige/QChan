export interface NamedLocation {
  name: string;
  aliases: string[];
  latitudeDeg: number;
  longitudeDeg: number;
}

export const JAPAN_LOCATIONS: NamedLocation[] = [
  { name: "東京都（東京駅付近）", aliases: ["東京", "東京都", "tokyo"], latitudeDeg: 35.6812, longitudeDeg: 139.7671 },
  { name: "栃木県（宇都宮市付近）", aliases: ["栃木", "栃木県", "宇都宮", "utsunomiya", "tochigi"], latitudeDeg: 36.5551, longitudeDeg: 139.8828 },
  { name: "北海道（札幌市付近）", aliases: ["北海道", "札幌", "sapporo", "hokkaido"], latitudeDeg: 43.0618, longitudeDeg: 141.3545 },
  { name: "宮城県（仙台市付近）", aliases: ["宮城", "仙台", "sendai", "miyagi"], latitudeDeg: 38.2682, longitudeDeg: 140.8694 },
  { name: "愛知県（名古屋市付近）", aliases: ["愛知", "名古屋", "nagoya", "aichi"], latitudeDeg: 35.1815, longitudeDeg: 136.9066 },
  { name: "大阪府（大阪市付近）", aliases: ["大阪", "大阪府", "osaka"], latitudeDeg: 34.6937, longitudeDeg: 135.5023 },
  { name: "広島県（広島市付近）", aliases: ["広島", "広島県", "hiroshima"], latitudeDeg: 34.3853, longitudeDeg: 132.4553 },
  { name: "福岡県（福岡市付近）", aliases: ["福岡", "福岡県", "fukuoka"], latitudeDeg: 33.5904, longitudeDeg: 130.4017 },
  { name: "沖縄県（那覇市付近）", aliases: ["沖縄", "那覇", "naha", "okinawa"], latitudeDeg: 26.2124, longitudeDeg: 127.6809 }
];

export function findNamedLocation(query: string): NamedLocation | undefined {
  const normalized = query.trim().toLocaleLowerCase("ja");
  if (!normalized) return undefined;
  return JAPAN_LOCATIONS.find((location) =>
    location.name.toLocaleLowerCase("ja").includes(normalized)
    || location.aliases.some((alias) => alias.toLocaleLowerCase("ja").includes(normalized))
  );
}
