import type { BaseCityStats } from "@prn-parking-lots/shared/src/js/model/types";

export type CityStats = BaseCityStats & {
  transitStation: string | null;
  county: string;
};
