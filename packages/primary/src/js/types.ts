import type { BaseCityStats } from "@prn-parking-lots/shared/src/js/model/types";

export interface Reforms {
  status: string;
  url: string;
}

export type CityStats = BaseCityStats & {
  cityType: string;
  urbanizedAreaPopulation: number;
  parkingScore: number | null;
  reforms: Reforms | null;
  maintainerEmail: string | null;
};
